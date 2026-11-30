'use strict';

const repo = require('../repositories/gameplay.repository');
const { pointsFor } = require('../utils/points-for');
const { envelope } = require('../utils/paginate');

const {
  notFound,
  forbidden,
  conflict,
  badRequest,
} = require('../errors/app-error');

// Lock the session so simultaneous gameplay writes are serialized.
function game(code, work) {
  return repo.transaction(async t => {
    const s = await repo.session(code, t);

    if (!s) {
      throw notFound(
        'SESSION_NOT_FOUND',
        `No game has the code ${code}.`
      );
    }

    return work(s, t);
  });
}

function owner(s, user) {
  if (s.host_id !== user.user_id) {
    throw forbidden('This game belongs to another host.');
  }
}

async function currentRound(s, t) {
  const rounds = await repo.rounds(s.session_id, t);

  return rounds.find(r => r.status === 'open');
}

async function openRound(s, question, number, t) {
  const now = new Date();

  return repo.addRound({
    session_id: s.session_id,
    question_id: question.question_id,
    round_no: number,
    status: 'open',
    is_voided: false,
    started_at: now,
    deadline_at: new Date(
      now.getTime() + question.time_limit_sec * 1000
    ),
  }, t);
}

async function closeRound(s, round, t, force = false) {
  const players = await repo.players(s.session_id, t);
  const answers = await repo.answers(round.round_id, t);

  const answered = new Set(
    answers.map(a => a.session_player_id)
  );

  const missing = players.filter(p =>
    !p.is_eliminated &&
    !answered.has(p.session_player_id)
  );

  const expired =
    Date.now() >= new Date(round.deadline_at).getTime();

  if (missing.length && !expired && !force) {
    throw conflict(
      'ROUND_OPEN',
      'Wait for the remaining answers or the deadline.'
    );
  }

  // An unfinished round cancelled by the host is void.
  const voided = force && (
    players.length === 0 ||
    (missing.length > 0 && !expired)
  );

  if (!voided) {
    for (const p of missing) {
      const damage = Math.min(2, p.hp);

      await repo.addAnswer({
        round_id: round.round_id,
        session_player_id: p.session_player_id,
        choice_id: null,
        answered_at: null,
        is_correct: false,
        damage_taken: damage,
        score_earned: 0,
      }, t);

      await repo.update(p, {
        hp: p.hp - damage,
        is_eliminated: p.hp - damage === 0,
      }, t);
    }
  }

  await repo.update(round, {
    status: 'closed',
    closed_at: new Date(),
    is_voided: voided,
  }, t);

  return voided;
}

async function finish(s, reason, t) {
  const players = await repo.players(s.session_id, t);
  const alive = players.filter(p => !p.is_eliminated);

  const best = alive.length
    ? Math.max(...alive.map(p => p.score))
    : null;

  for (const p of players) {
    await repo.update(p, {
      is_winner:
        reason !== 'host_ended' &&
        !p.is_eliminated &&
        p.score === best,
    }, t);
  }

  return repo.update(s, {
    status: 'ended',
    end_reason: reason,
    ended_at: new Date(),
  }, t);
}

async function change(code, data, user) {
  return game(code, async (s, t) => {
    owner(s, user);

    if (s.status === 'ended') {
      throw conflict(
        'SESSION_ENDED',
        'This game has already ended.'
      );
    }

    if (data.status === 'playing') {
      if (s.status !== 'waiting') {
        throw conflict(
          'SESSION_NOT_JOINABLE',
          'This game has already started.'
        );
      }

      const questions = await repo.questions(
        s.question_set_id,
        t
      );

      if (!questions.length) {
        throw conflict(
          'NO_QUESTIONS',
          'Add questions before starting.'
        );
      }

      const players = await repo.players(s.session_id, t);

      if (!players.length) {
        throw conflict(
          'NOT_ENOUGH_PLAYERS',
          'At least one player must join before starting.'
        );
      }

      await repo.update(s, {
        status: 'playing',
        started_at: new Date(),
      }, t);

      await openRound(s, questions[0], 1, t);

      return s;
    }

    if (data.status === 'ended') {
      const r = await currentRound(s, t);
      let reason = 'host_ended';

      if (r) {
        const voided = await closeRound(s, r, t, true);

        const questions = await repo.questions(
          s.question_set_id,
          t
        );

        if (!voided && r.round_no === questions.length) {
          reason = 'questions_ran_out';
        }
      }

      return finish(s, reason, t);
    }

    if (s.status !== 'playing') {
      throw conflict(
        'SESSION_NOT_PLAYING',
        'Start the game first.'
      );
    }

    const r = await currentRound(s, t);

    if (!r) {
      throw conflict(
        'NO_OPEN_ROUND',
        'There is no current round.'
      );
    }

    const questions = await repo.questions(
      s.question_set_id,
      t
    );

    if (data.current_position !== r.round_no + 1) {
      throw conflict(
        'NOT_NEXT_QUESTION',
        'Advance only to the next question.'
      );
    }

    if (r.round_no >= questions.length) {
      throw conflict(
        'NO_MORE_QUESTIONS',
        'This is the last question.'
      );
    }

    await closeRound(s, r, t);

    const players = await repo.players(s.session_id, t);
    const alive = players.filter(p => !p.is_eliminated);

    if (players.length > 1 && alive.length <= 1) {
      return finish(s, 'last_player_standing', t);
    }

    await openRound(
      s,
      questions[r.round_no],
      r.round_no + 1,
      t
    );

    return s;
  });
}

async function question(code, user) {
  return game(code, async (s, t) => {
    if (s.status !== 'playing') {
      throw conflict(
        'SESSION_NOT_PLAYING',
        'This game is not playing.'
      );
    }

    const players = await repo.players(s.session_id, t);

    const seated = players.some(
      p => p.user_id === user.user_id
    );

    if (s.host_id !== user.user_id && !seated) {
      throw forbidden(
        'Join this game before reading its current question.'
      );
    }

    const r = await currentRound(s, t);

    if (!r) {
      throw conflict(
        'NO_OPEN_ROUND',
        'There is no current round.'
      );
    }

    const questions = await repo.questions(
      s.question_set_id,
      t
    );

    const q = questions.find(
      q => q.question_id === r.question_id
    );

    const choices = await repo.choices(q.question_id, t);

    return {
      round_no: r.round_no,
      started_at: r.started_at,
      deadline_at: r.deadline_at,
      question_id: q.question_id,
      text: q.text,
      type: q.type,
      time_limit_sec: q.time_limit_sec,
      choices: choices.map(c => ({
        choice_id: c.choice_id,
        text: c.text,
        position: c.position,
      })),
    };
  });
}

async function answer(code, data, user) {
  return game(code, async (s, t) => {
    if (s.status !== 'playing') {
      throw conflict(
        'SESSION_NOT_PLAYING',
        'This game is not playing.'
      );
    }

    const players = await repo.players(s.session_id, t);
    const p = players.find(p => p.user_id === user.user_id);

    if (!p) {
      throw forbidden('Join this game before answering.');
    }

    const r = await currentRound(s, t);

    if (!r || r.question_id !== data.question_id) {
      throw conflict(
        'NOT_CURRENT_QUESTION',
        'Answer the current question.'
      );
    }

    const answers = await repo.answers(r.round_id, t);

    if (answers.some(
      a => a.session_player_id === p.session_player_id
    )) {
      throw conflict(
        'ANSWER_ALREADY_SUBMITTED',
        'You already answered this question.'
      );
    }

    if (p.is_eliminated) {
      throw conflict(
        'PLAYER_ELIMINATED',
        'You have been eliminated.'
      );
    }

    const choices = await repo.choices(r.question_id, t);

    const choice = choices.find(
      c => c.choice_id === data.choice_id
    );

    if (!choice) {
      throw badRequest(
        'CHOICE_NOT_IN_QUESTION',
        'Choose an option from the current question.'
      );
    }

    const now = new Date();

    if (now >= new Date(r.deadline_at)) {
      throw conflict(
        'ANSWER_TOO_LATE',
        'The answer deadline has passed.'
      );
    }

    const questions = await repo.questions(
      s.question_set_id,
      t
    );

    const q = questions.find(
      q => q.question_id === r.question_id
    );

    const points = pointsFor(
      q,
      choice.is_correct,
      now - new Date(r.started_at)
    );

    const damage = choice.is_correct
      ? 0
      : Math.min(1, p.hp);

    await repo.addAnswer({
      round_id: r.round_id,
      session_player_id: p.session_player_id,
      choice_id: choice.choice_id,
      answered_at: now,
      is_correct: choice.is_correct,
      damage_taken: damage,
      score_earned: points,
    }, t);

    await repo.incrementScore(p, points, t);
    await p.reload({ transaction: t });

    await repo.update(p, {
      hp: p.hp - damage,
      is_eliminated: p.hp - damage === 0,
    }, t);

    return {
      question_id: q.question_id,
      score_earned: points,
      damage_taken: damage,
      score: p.score,
      hp: p.hp,
    };
  });
}

async function leaderboard(code, options) {
  return game(code, async (s, t) => {
    const { rows, count } = await repo.leaderboard(
      s.session_id,
      options,
      t
    );

    const all = await repo.players(s.session_id, t);

    const data = rows.map(row => ({
      ...row.toJSON(),
      rank: 1 + all.filter(p => p.score > row.score).length,
    }));

    return envelope(data, count, options);
  });
}

module.exports = {
  change,
  question,
  answer,
  leaderboard,
};