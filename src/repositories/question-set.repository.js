'use strict';

const { Op } = require('sequelize');
const { sequelize, QuestionSet, Session } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAllByHost(hostId, options = {}) {
  const {
    q = '',
    subject,
    grade_level,
    sort = 'question_set_id',
    order = 'asc',
  } = options;

  const where = { host_id: hostId };

  if (q) {
    const pattern = `%${q}%`;

    where[Op.or] = [
      { title: { [Op.iLike]: pattern } },
      { description: { [Op.iLike]: pattern } },
      { subject: { [Op.iLike]: pattern } },
      { grade_level: { [Op.iLike]: pattern } },
    ];
  }

  if (subject) where.subject = subject;
  if (grade_level) where.grade_level = grade_level;

  const sorting = [[sort, order.toUpperCase()]];

  if (sort !== 'question_set_id') {
    sorting.push(['question_set_id', 'ASC']);
  }

  return QuestionSet.findAndCountAll({
    where,
    ...toOffset(options),
    order: sorting,
  });
}

function findById(id, transaction, lock = false) {
  const options = { transaction };

  if (lock) {
    options.lock = transaction.LOCK.UPDATE;
  }

  return QuestionSet.findByPk(id, options);
}

const withTransaction = work => sequelize.transaction(work);

const hasSessions = async (id, transaction) =>
  (await Session.count({
    where: { question_set_id: id },
    transaction,
  })) > 0;

const create = data => QuestionSet.create(data);

const update = (questionSet, changes, transaction) =>
  questionSet.update(changes, { transaction });

const remove = (questionSet, transaction) =>
  questionSet.destroy({ transaction });

module.exports = {
  findAllByHost,
  findById,
  create,
  update,
  remove,
  withTransaction,
  hasSessions,
};