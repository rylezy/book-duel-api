'use strict';

const { pageRules, sortRules, queryText } = require('./list.validator');

const listRules = [
  ...pageRules,
  ...sortRules(['user_id', 'school_id', 'full_name', 'created_at']),

  queryText('q')
    .trim()
    .isLength({ max: 100 })
    .withMessage('q must be at most 100 characters long'),

  queryText('role')
    .isIn(['PLAYER', 'HOST', 'ADMIN'])
    .withMessage('role must be PLAYER, HOST, or ADMIN'),
];

module.exports = { listRules };