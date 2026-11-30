'use strict';

const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');

const {
  notFound,
  forbidden,
} = require('../errors/app-error');

function generateCode() {
  return String(
    Math.floor(100000 + Math.random() * 900000)
  );
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);

  if (!session) {
    throw notFound(
      'SESSION_NOT_FOUND',
      `No game has the code ${code}.`
    );
  }

  return session;
}

async function create({ question_set_id }, user) {
  const questionSet = await questionSetRepository.findById(
    question_set_id
  );

  if (!questionSet) {
    throw notFound(
      'QUESTION_SET_NOT_FOUND',
      `No question set has the id ${question_set_id}.`
    );
  }

  if (questionSet.host_id !== user.user_id) {
    throw forbidden(
      'This question set belongs to another host.'
    );
  }

  let code;

  do {
    code = generateCode();
  } while (await sessionRepository.findByCode(code));

  return sessionRepository.create({
    host_id: user.user_id,
    question_set_id,
    join_code: code,
    status: 'waiting',
  });
}

async function changeStatus(code, status, user, currentPosition) {
  return require('./gameplay.service').change(
    code,
    {
      status,
      current_position: currentPosition,
    },
    user
  );
}

module.exports = {
  findOrFail,
  create,
  changeStatus,
};