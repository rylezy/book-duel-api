'use strict';

const { matchedData } = require('express-validator');
const service = require('../services/question.service');
const { envelope } = require('../utils/paginate');

async function list(req, res) {
  const { setId } = matchedData(req, {
    locations: ['params'],
  });

  const options = matchedData(req, {
    locations: ['query'],
  });

  const { rows, count } = await service.list(
    setId,
    options,
    req.user
  );

  res.json(
    envelope(rows.map(service.toPublicQuestion), count, options)
  );
}

async function get(req, res) {
  const { setId, questionId } = matchedData(req, {
    locations: ['params'],
  });

  const question = await service.get(setId, questionId, req.user);
  res.json(service.toPublicQuestion(question));
}

async function create(req, res) {
  const { setId } = matchedData(req, {
    locations: ['params'],
  });

  const data = matchedData(req, {
    locations: ['body'],
  });

  const question = await service.create(setId, data, req.user);
  res.status(201).json(service.toPublicQuestion(question));
}

async function update(req, res) {
  const { setId, questionId } = matchedData(req, {
    locations: ['params'],
  });

  const changes = matchedData(req, {
    locations: ['body'],
  });

  const question = await service.update(
    setId,
    questionId,
    changes,
    req.user
  );

  res.json(service.toPublicQuestion(question));
}

async function remove(req, res) {
  const { setId, questionId } = matchedData(req, {
    locations: ['params'],
  });

  await service.remove(setId, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, get, create, update, remove };