'use strict';

const { Router } = require('express');
const { query } = require('express-validator');

const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const uploadCover = require('../middlewares/upload-cover');

const rules = require('../validators/question-set.validator');
const controller = require('../controllers/question-set.controller');

const router = Router();

router.use(requireUser('HOST'));

router.use(
  '/:setId/questions',
  require('./question.routes')
);

router.get(
  '/',
  rules.listRules,
  validate,
  controller.list
);

router.post(
  '/',
  rules.createRules,
  validate,
  controller.create
);

router.get(
  '/:id',
  rules.idParam,
  query('include')
    .optional()
    .isString()
    .bail()
    .isIn(['questions'])
    .withMessage('include must be questions'),
  validate,
  controller.get
);

router.patch(
  '/:id',
  rules.updateRules,
  validate,
  controller.update
);

router.delete(
  '/:id',
  rules.idParam,
  validate,
  controller.remove
);

router.put(
  '/:id/cover',
  rules.idParam,
  validate,
  controller.prepareCover,
  uploadCover,
  controller.uploadCover
);

module.exports = router;