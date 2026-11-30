'use strict';

const { matchedData } = require('express-validator');
const service = require('../services/gameplay.service');

async function question(req, res) {
  const { code } = matchedData(req, {
    locations: ['params'],
  });

  res.json(await service.question(code, req.user));
}

async function answer(req, res) {
  const { code } = matchedData(req, {
    locations: ['params'],
  });

  const data = matchedData(req, {
    locations: ['body'],
  });

  res.status(201).json(
    await service.answer(code, data, req.user)
  );
}

async function leaderboard(req, res) {
  const { code } = matchedData(req, {
    locations: ['params'],
  });

  const options = matchedData(req, {
    locations: ['query'],
  });

  res.json(await service.leaderboard(code, options));
}

module.exports = {
  question,
  answer,
  leaderboard,
};