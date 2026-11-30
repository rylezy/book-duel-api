'use strict';

const { Router } = require('express');
const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');
const rules = require('../validators/question.validator');
const controller = require('../controllers/question.controller');

const router = Router({ mergeParams: true });

router.use(requireUser('HOST'));

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:questionId', rules.questionParam, validate, controller.get);
router.patch('/:questionId', rules.updateRules, validate, controller.update);
router.delete('/:questionId', rules.questionParam, validate, controller.remove);

module.exports = router;