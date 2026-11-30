'use strict';

const { body } = require('express-validator');
const { codeParam } = require('./session.validator');
const { pageRules, sortRules, queryText } = require('./list.validator');

const joinRules = [
  ...codeParam,

  body('nickname')
    .exists().withMessage('nickname is required').bail()
    .isString().withMessage('nickname must be text').bail()
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage('nickname must be 2 to 20 characters long'),
];

const listRules = [
  ...codeParam,
  ...pageRules,
  ...sortRules([
    'session_player_id',
    'nickname',
    'hp',
    'score',
    'joined_at',
  ]),

  queryText('q')
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must be at most 100 characters long'),

  queryText('is_eliminated')
    .isIn(['true', 'false'])
    .withMessage('is_eliminated must be true or false').bail()
    .toBoolean(),
];

module.exports = { joinRules, listRules, codeParam };