'use strict';

const repo = require('../repositories/question-set.repository');
const {
  notFound,
  forbidden,
  conflict,
} = require('../errors/app-error');

async function findOrFail(id, transaction, lock = false) {
  const questionSet = await repo.findById(id, transaction, lock);

  if (!questionSet) {
    throw notFound(
      'QUESTION_SET_NOT_FOUND',
      `No question set has the id ${id}.`
    );
  }

  return questionSet;
}

async function findOwned(id, user, transaction, lock = false) {
  const questionSet = await findOrFail(id, transaction, lock);

  if (questionSet.host_id !== user.user_id) {
    throw forbidden('This question set belongs to another host.');
  }

  return questionSet;
}

async function assertEditable(id, user, transaction, lock = false) {
  const questionSet = await findOwned(id, user, transaction, lock);

  if (await repo.hasSessions(id, transaction)) {
    throw conflict(
      'QUESTION_SET_IN_USE',
      'A set used by a session cannot be changed.'
    );
  }

  return questionSet;
}

function editable(id, user, work) {
  return repo.withTransaction(async transaction => {
    const questionSet = await assertEditable(
      id,
      user,
      transaction,
      true
    );

    return work(questionSet, transaction);
  });
}

const list = (user, options = {}) =>
  repo.findAllByHost(user.user_id, options);

const create = (data, user) =>
  repo.create({ ...data, host_id: user.user_id });

const get = (id, user) => findOwned(id, user);

async function update(id, changes, user) {
  return editable(id, user, (questionSet, transaction) =>
    repo.update(questionSet, changes, transaction)
  );
}

async function remove(id, user) {
  return editable(id, user, async (questionSet, transaction) => {
    await repo.remove(questionSet, transaction);
    return questionSet;
  });
}

async function setCover(id, url, user) {
  return editable(id, user, async (questionSet, transaction) => {
    const previousUrl = questionSet.cover_url;

    const updated = await repo.update(
      questionSet,
      { cover_url: url },
      transaction
    );

    return {
      questionSet: updated,
      previousUrl,
    };
  });
}

module.exports = {
  list,
  create,
  get,
  update,
  remove,
  assertEditable,
  setCover,
};