'use strict';

const {
  sequelize,
  Session,
  Question,
  Choice,
  Player,
  Round,
  Answer,
} = require('../models');

const { toOffset } = require('../utils/paginate');

const transaction = work => sequelize.transaction(work);

const session = (code, t) => Session.findOne({
  where: { join_code: code },
  transaction: t,
  lock: t.LOCK.UPDATE,
});

const questions = (id, t) => Question.findAll({
  where: { question_set_id: id },
  order: [['position', 'ASC']],
  transaction: t,
});

const rounds = (id, t) => Round.findAll({
  where: { session_id: id },
  order: [['round_no', 'ASC']],
  transaction: t,
});

const players = (id, t) => Player.findAll({
  where: { session_id: id },
  order: [['session_player_id', 'ASC']],
  transaction: t,
});

const choices = (id, t) => Choice.findAll({
  where: { question_id: id },
  order: [['position', 'ASC']],
  transaction: t,
});

const answers = (id, t) => Answer.findAll({
  where: { round_id: id },
  transaction: t,
});

const addRound = (data, t) =>
  Round.create(data, { transaction: t });

const addAnswer = (data, t) =>
  Answer.create(data, { transaction: t });

const update = (row, data, t) =>
  row.update(data, { transaction: t });

const incrementScore = (row, amount, t) =>
  row.increment('score', {
    by: amount,
    transaction: t,
  });

const leaderboard = (id, options, t) =>
  Player.findAndCountAll({
    attributes: [
      'session_player_id',
      'nickname',
      'hp',
      'score',
      'is_eliminated',
      'is_winner',
    ],
    where: { session_id: id },
    ...toOffset(options),
    order: [
      ['score', 'DESC'],
      ['nickname', 'ASC'],
      ['session_player_id', 'ASC'],
    ],
    transaction: t,
  });

module.exports = {
  transaction,
  session,
  questions,
  rounds,
  players,
  choices,
  answers,
  addRound,
  addAnswer,
  update,
  incrementScore,
  leaderboard,
};