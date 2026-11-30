'use strict';

const { body } = require('express-validator');
const { codeParam } = require('./session.validator');
const { pageRules } = require('./list.validator');

const answerRules = [
  ...codeParam,

  body()
    .custom(value =>
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every(key =>
        ['question_id', 'choice_id'].includes(key)
      )
    )
    .withMessage('Send only question_id and choice_id'),

  body('question_id')
    .isInt({ min: 1, max: 2147483647 })
    .toInt(),

  body('choice_id')
    .isInt({ min: 1, max: 2147483647 })
    .toInt(),
];

module.exports = {
  answerRules,
  questionRules: codeParam,
  leaderboardRules: [
    ...codeParam,
    ...pageRules,
  ],
};