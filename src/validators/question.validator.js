'use strict';

const { body, param } = require('express-validator');

const {
  pageRules,
  sortRules,
  queryText,
} = require('./list.validator');

const id = name => param(name)
  .isInt({ min: 1, max: 2147483647 })
  .withMessage(name + ' must be a positive integer')
  .bail()
  .toInt();

const setParam = [id('setId')];

const questionParam = [
  ...setParam,
  id('questionId'),
];

function fields(required) {
  const field = name => required
    ? body(name)
      .exists()
      .withMessage(name + ' is required')
      .bail()
    : body(name).optional();

  return [
    field('text')
      .isString()
      .bail()
      .trim()
      .isLength({ min: 1 })
      .withMessage('Question text cannot be blank'),

    field('type')
      .isString()
      .bail()
      .isIn(['multiple_choice', 'true_false'])
      .withMessage('type must be multiple_choice or true_false'),

    body('time_limit_sec')
      .optional()
      .custom(value =>
        Number.isInteger(value) &&
        value >= 5 &&
        value <= 60
      )
      .withMessage(
        'time_limit_sec must be a JSON integer from 5 to 60'
      ),

    field('choices')
      .isArray({ min: 2, max: 4 })
      .withMessage('choices must contain 2 to 4 items'),

    body('choices.*.text')
      .isString()
      .bail()
      .trim()
      .isLength({ min: 1, max: 120 })
      .withMessage('Choice text must be 1 to 120 characters'),

    body('choices.*.is_correct')
      .custom(value => typeof value === 'boolean')
      .withMessage('is_correct must be a JSON boolean'),
  ];
}

const listRules = [
  ...setParam,
  ...pageRules,
  ...sortRules([
    'question_id',
    'position',
    'time_limit_sec',
  ]),

  queryText('q')
    .trim()
    .isLength({ max: 100 }),

  queryText('type')
    .isIn(['multiple_choice', 'true_false']),
];

module.exports = {
  listRules,
  questionParam,
  createRules: [
    ...setParam,
    ...fields(true),
  ],
  updateRules: [
    ...questionParam,
    ...fields(false),
  ],
};