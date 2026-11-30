'use strict';

const { matchedData } = require('express-validator');
const userService = require('../services/user.service');
const { envelope } = require('../utils/paginate');

async function list(req, res) {
  const options = matchedData(req, {
    locations: ['query'],
  });

  const { rows, count } = await userService.list(options);

  res.status(200).json(envelope(rows, count, options));
}

async function changeRole(req, res) {
  const { id, role } = matchedData(req);

  const user = await userService.changeRole(
    id,
    role,
    req.user
  );

  res.status(200).json({ user });
}

module.exports = { list, changeRole };