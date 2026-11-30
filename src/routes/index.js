'use strict';

const { Router } = require('express');
const currentUser = require('../middlewares/current-user');

const router = Router();

// Public API documentation.
router.use(require('./docs.routes'));

// Hub endpoints use their own access rules.
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/results', require('./results.routes'));

// Registration and login are public.
// /auth/me checks its own token.
router.use('/auth', require('./auth.routes'));

// Resolve the caller for the remaining modules.
router.use(currentUser);

router.use('/users', require('./user.routes'));
router.use('/question-sets', require('./question-set.routes'));
router.use('/sessions', require('./session.routes'));

module.exports = router;