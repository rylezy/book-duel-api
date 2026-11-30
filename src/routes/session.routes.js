'use strict';

const { Router } = require('express');

const requireUser = require('../middlewares/require-user');
const validate = require('../middlewares/validate');

const sessionRules = require('../validators/session.validator');
const sessionController = require('../controllers/session.controller');

const playerRules = require('../validators/player.validator');
const playerController = require('../controllers/player.controller');

const gameplayRules = require('../validators/gameplay.validator');
const gameplayController = require('../controllers/gameplay.controller');

const router = Router();

// Sessions
router.post(
  '/',
  requireUser('HOST'),
  sessionRules.createRules,
  validate,
  sessionController.create
);

router.get(
  '/:code',
  sessionRules.codeParam,
  validate,
  sessionController.get
);

router.patch(
  '/:code',
  requireUser('HOST'),
  sessionRules.statusRules,
  validate,
  sessionController.changeStatus
);

// Players
router.post(
  '/:code/players',
  requireUser(),
  playerRules.joinRules,
  validate,
  playerController.join
);

router.get(
  '/:code/players',
  playerRules.listRules,
  validate,
  playerController.list
);

// Gameplay
router.get(
  '/:code/question',
  requireUser(),
  gameplayRules.questionRules,
  validate,
  gameplayController.question
);

router.post(
  '/:code/answers',
  requireUser(),
  gameplayRules.answerRules,
  validate,
  gameplayController.answer
);

router.get(
  '/:code/leaderboard',
  gameplayRules.leaderboardRules,
  validate,
  gameplayController.leaderboard
);

module.exports = router;