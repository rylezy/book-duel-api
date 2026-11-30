'use strict';

const { Op } = require('sequelize');
const { Player, Session } = require('../models');
const { toOffset } = require('../utils/paginate');

const findSeat = (sessionId, userId) =>
  Player.findOne({
    where: {
      session_id: sessionId,
      user_id: userId,
    },
  });

const countBySession = (sessionId) =>
  Player.count({
    where: { session_id: sessionId },
  });

const create = (data) => Player.create(data);

function listBySession(sessionId, options = {}) {
  const {
    q = '',
    is_eliminated,
    sort = 'score',
    order = 'desc',
  } = options;

  const where = { session_id: sessionId };

  if (q) {
    where.nickname = { [Op.iLike]: `%${q}%` };
  }

  if (typeof is_eliminated === 'boolean') {
    where.is_eliminated = is_eliminated;
  }

  const sorting = [[sort, order.toUpperCase()]];

  if (sort !== 'session_player_id') {
    sorting.push(['session_player_id', 'ASC']);
  }

  return Player.findAndCountAll({
    attributes: [
      'session_player_id',
      'nickname',
      'hp',
      'score',
      'is_eliminated',
      'is_winner',
    ],
    where,
    ...toOffset(options),
    order: sorting,
  });
}

const findPlayingSeatElsewhere = (userId, sessionId) =>
  Player.findOne({
    where: {
      user_id: userId,
      session_id: { [Op.ne]: sessionId },
    },
    include: [{
      model: Session,
      where: { status: 'playing' },
      attributes: ['join_code'],
    }],
  });

module.exports = {
  findSeat,
  countBySession,
  create,
  listBySession,
  findPlayingSeatElsewhere,
};