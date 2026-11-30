'use strict';

const { Op } = require('sequelize');

const {
  sequelize,
  QuestionSet,
  Question,
  Choice,
  Session,
} = require('../models');

const { toOffset } = require('../utils/paginate');

const withTransaction = work => sequelize.transaction(work);

function findSet(id, transaction, lock = false) {
  const options = { transaction };

  if (lock) {
    options.lock = transaction.LOCK.UPDATE;
  }

  return QuestionSet.findByPk(id, options);
}

const hasSession = async (id, transaction) =>
  (await Session.count({
    where: { question_set_id: id },
    transaction,
  })) > 0;

async function findPositions(setId, transaction) {
  const rows = await Question.findAll({
    where: { question_set_id: setId },
    attributes: ['position'],
    transaction,
    raw: true,
  });

  return rows.map(row => row.position);
}

const choiceInclude = () => [{
  model: Choice,
  as: 'choices',
  separate: true,
  order: [['position', 'ASC']],
}];

function findQuestion(setId, id, transaction) {
  return Question.findOne({
    where: {
      question_set_id: setId,
      question_id: id,
    },
    include: choiceInclude(),
    transaction,
  });
}

function list(setId, options = {}) {
  const {
    q = '',
    type,
    sort = 'position',
    order = 'asc',
  } = options;

  const where = { question_set_id: setId };

  if (q) {
    where.text = { [Op.iLike]: '%' + q + '%' };
  }

  if (type) {
    where.type = type;
  }

  const sorting = [[sort, order.toUpperCase()]];

  if (sort !== 'question_id') {
    sorting.push(['question_id', 'ASC']);
  }

  return Question.findAndCountAll({
    where,
    ...toOffset(options),
    order: sorting,
  });
}

const findSetIncluded = setId => QuestionSet.findByPk(setId, {
  include: [{
    model: Question,
    as: 'questions',
    include: [{
      model: Choice,
      as: 'choices',
    }],
  }],
  order: [
    [
      { model: Question, as: 'questions' },
      'position',
      'ASC',
    ],
    [
      { model: Question, as: 'questions' },
      { model: Choice, as: 'choices' },
      'position',
      'ASC',
    ],
  ],
});

async function create(setId, fields, choices, transaction) {
  const question = await Question.create({
    ...fields,
    question_set_id: setId,
  }, { transaction });

  await Choice.bulkCreate(
    choices.map(choice => ({
      ...choice,
      question_id: question.question_id,
    })),
    { transaction }
  );

  return findQuestion(
    setId,
    question.question_id,
    transaction
  );
}

async function update(question, fields, choices, transaction) {
  await question.update(fields, { transaction });

  if (choices !== undefined) {
    await Choice.destroy({
      where: { question_id: question.question_id },
      transaction,
    });

    await Choice.bulkCreate(
      choices.map(choice => ({
        ...choice,
        question_id: question.question_id,
      })),
      { transaction }
    );
  }

  return findQuestion(
    question.question_set_id,
    question.question_id,
    transaction
  );
}

const remove = (question, transaction) =>
  question.destroy({ transaction });

module.exports = {
  withTransaction,
  findSet,
  hasSession,
  findPositions,
  findQuestion,
  list,
  findSetIncluded,
  create,
  update,
  remove,
};