'use strict';

const { matchedData } = require('express-validator');
const playerService = require('../services/player.service');
const { envelope } = require('../utils/paginate');

function toJson(player) {
  return {
    player_id: player.session_player_id,
    nickname: player.nickname,
    hp: player.hp,
    score: player.score,
    is_eliminated: player.is_eliminated,
    is_winner: player.is_winner,
  };
}

async function join(req, res) {
  const { code, nickname } = matchedData(req);

  const { session, player, created } =
    await playerService.join(code, nickname, req.user);

  res.status(created ? 201 : 200).json({
    ...toJson(player),
    rejoined: !created,
    session: {
      code: session.join_code,
      status: session.status,
    },
  });
}

async function list(req, res) {
  const { code } = matchedData(req, {
    locations: ['params'],
  });

  const options = matchedData(req, {
    locations: ['query'],
  });

  const { rows, count } = await playerService.list(
    code,
    options
  );

  res.json(
    envelope(rows.map(toJson), count, options)
  );
}

module.exports = { join, list };