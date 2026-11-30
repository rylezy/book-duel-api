'use strict';

const { matchedData } = require('express-validator');
const service = require('../services/question-set.service');
const questionService = require('../services/question.service');
const { envelope } = require('../utils/paginate');
const { removeCover } = require('../utils/cover-files');

function toJson(q) {
  return {
    id: q.question_set_id,
    title: q.title,
    description: q.description,
    subject: q.subject,
    grade_level: q.grade_level,
    cover_url: q.cover_url || null,
    host_id: q.host_id,
    created_at: q.created_at,
  };
}

async function list(req, res) {
  const options = matchedData(req, {
    locations: ['query'],
  });

  const { rows, count } = await service.list(req.user, options);

  res.json(envelope(rows.map(toJson), count, options));
}

async function create(req, res) {
  const data = matchedData(req, {
    locations: ['body'],
  });

  const questionSet = await service.create(data, req.user);

  res.status(201).json(toJson(questionSet));
}

async function get(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  const { include } = matchedData(req, {
    locations: ['query'],
  });

  if (include === 'questions') {
    const questionSet = await questionService.getIncludedSet(
      id,
      req.user
    );

    const result = toJson(questionSet);

    result.questions = questionSet.questions.map(
      questionService.toPublicQuestion
    );

    return res.json(result);
  }

  res.json(toJson(await service.get(id, req.user)));
}

async function update(req, res) {
  const { id, ...changes } = matchedData(req);

  const questionSet = await service.update(
    id,
    changes,
    req.user
  );

  res.json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  const questionSet = await service.remove(id, req.user);

  await removeCover(questionSet.cover_url);

  res.status(204).end();
}

async function prepareCover(req, res, next) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  await service.assertEditable(id, req.user);

  next();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, {
    locations: ['params'],
  });

  const url = '/uploads/covers/' + req.file.filename;

  let saved;

  try {
    saved = await service.setCover(id, url, req.user);
  } catch (error) {
    await removeCover(url);
    throw error;
  }

  await removeCover(saved.previousUrl);

  res.json(toJson(saved.questionSet));
}

module.exports = {
  list,
  create,
  get,
  update,
  remove,
  prepareCover,
  uploadCover,
};