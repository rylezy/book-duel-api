'use strict';

const repo = require('../repositories/question.repository');

const {
  notFound,
  forbidden,
  conflict,
} = require('../errors/app-error');

function invalid(message) {
  const error = new Error(message);
  error.status = 400;
  error.code = 'VALIDATION_FAILED';
  return error;
}

async function ownedSet(setId, user, transaction, lock = false) {
  const set = await repo.findSet(setId, transaction, lock);

  if (!set) {
    throw notFound(
      'QUESTION_SET_NOT_FOUND',
      'That question set does not exist.'
    );
  }

  if (set.host_id !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }

  return set;
}

async function findOrFail(setId, id, transaction) {
  const question = await repo.findQuestion(
    setId,
    id,
    transaction
  );

  if (!question) {
    throw notFound(
      'QUESTION_NOT_FOUND',
      'That question is not in this question set.'
    );
  }

  return question;
}

function writable(setId, user, work) {
  return repo.withTransaction(async transaction => {
    await ownedSet(setId, user, transaction, true);

    if (await repo.hasSession(setId, transaction)) {
      throw conflict(
        'QUESTION_SET_IN_USE',
        'Questions cannot change after a session uses this set.'
      );
    }

    return work(transaction);
  });
}

const cleanChoices = choices =>
  choices.map((choice, position) => ({
    text: choice.text,
    position,
    is_correct: choice.is_correct,
  }));

function validateChoices(type, choices) {
  const count = type === 'multiple_choice' ? 4 : 2;

  if (choices.length !== count) {
    throw invalid(
      'multiple_choice needs 4 choices; true_false needs 2.'
    );
  }

  const correctCount = choices.filter(
    choice => choice.is_correct === true
  ).length;

  if (correctCount !== 1) {
    throw invalid('Exactly one choice must be correct.');
  }

  if (type === 'true_false') {
    const labels = choices
      .map(choice => choice.text.toLowerCase())
      .sort();

    if (labels[0] !== 'false' || labels[1] !== 'true') {
      throw invalid('true_false choices must be True and False.');
    }
  }
}

async function create(setId, data, user) {
  const choices = cleanChoices(data.choices);

  validateChoices(data.type, choices);

  return writable(setId, user, async transaction => {
    const used = new Set(
      await repo.findPositions(setId, transaction)
    );

    const position = Array.from(
      { length: 50 },
      (_, index) => index + 1
    ).find(value => !used.has(value));

    if (!position) {
      throw conflict(
        'QUESTION_SET_FULL',
        'A set can contain at most 50 questions.'
      );
    }

    const fields = {
      text: data.text,
      type: data.type,
      time_limit_sec:
        data.time_limit_sec === undefined
          ? 20
          : data.time_limit_sec,
      position,
    };

    return repo.create(
      setId,
      fields,
      choices,
      transaction
    );
  });
}

async function update(setId, id, changes, user) {
  if (Object.keys(changes).length === 0) {
    throw invalid('Send at least one question field.');
  }

  return writable(setId, user, async transaction => {
    const question = await findOrFail(
      setId,
      id,
      transaction
    );

    const fields = {};

    for (const key of ['text', 'type', 'time_limit_sec']) {
      if (changes[key] !== undefined) {
        fields[key] = changes[key];
      }
    }

    const choices = changes.choices === undefined
      ? undefined
      : cleanChoices(changes.choices);

    validateChoices(
      fields.type || question.type,
      choices || cleanChoices(question.choices)
    );

    return repo.update(
      question,
      fields,
      choices,
      transaction
    );
  });
}

async function remove(setId, id, user) {
  return writable(setId, user, async transaction => {
    const question = await findOrFail(
      setId,
      id,
      transaction
    );

    await repo.remove(question, transaction);
  });
}

async function list(setId, options, user) {
  await ownedSet(setId, user);
  return repo.list(setId, options);
}

async function get(setId, id, user) {
  await ownedSet(setId, user);
  return findOrFail(setId, id);
}

async function getIncludedSet(setId, user) {
  const set = await repo.findSetIncluded(setId);

  if (!set) {
    throw notFound(
      'QUESTION_SET_NOT_FOUND',
      'That question set does not exist.'
    );
  }

  if (set.host_id !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }

  return set;
}

function toPublicQuestion(question) {
  const data = {
    question_id: question.question_id,
    question_set_id: question.question_set_id,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    position: question.position,
  };

  if (Array.isArray(question.choices)) {
    data.choices = question.choices.map(choice => ({
      choice_id: choice.choice_id,
      text: choice.text,
      position: choice.position,
      is_correct: choice.is_correct,
    }));
  }

  return data;
}

module.exports = {
  create,
  update,
  remove,
  list,
  get,
  getIncludedSet,
  toPublicQuestion,
};