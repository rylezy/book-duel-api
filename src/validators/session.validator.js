'use strict';

const { body, param } = require('express-validator');

const codeParam = [
  param('code')
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('the join code must be six digits'),
];

const createRules = [
  body('question_set_id')
    .exists()
    .withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1, max: 2147483647 })
    .withMessage(
      'question_set_id must be an integer from 1 to 2147483647'
  )
    .toInt(),
];

const statusRules = [
  ...codeParam,

  body('status')
    .optional()
    .isIn(['playing', 'ended'])
    .withMessage('status must be playing or ended'),

  body('current_position')
    .optional()
    .custom(value =>
      Number.isInteger(value) &&
      value >= 1 &&
      value <= 51
    ),

  body()
    .custom(value =>
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every(key =>
        ['status', 'current_position'].includes(key)
      ) &&
      (
        (value.status !== undefined) !==
        (value.current_position !== undefined)
      )
    )
    .withMessage('Send either status or current_position'),
];

module.exports = {
  codeParam,
  createRules,
  statusRules,
};