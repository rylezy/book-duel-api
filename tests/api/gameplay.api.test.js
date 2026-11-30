'use strict';

const {
  Round,
  Player,
  Answer,
} = require('../../src/models');

const {
  app,
  request,
  sequelize,
  BASE,
  authorization,
  check,
  makeGame,
} = require('../setup/api-fixtures');

let game;

beforeEach(async () => {
  game = await makeGame({ start: true });
});

afterAll(() => sequelize.close());

const url = () => BASE + '/sessions/' + game.code;

const body = (i = 0, choice = 0) => ({
  question_id: game.questions[i].question_id,
  choice_id: game.questions[i].choices[choice].choice_id,
});

const submit = (player = 0, i = 0, choice = 0) =>
  request(app)
    .post(url() + '/answers')
    .set('Authorization', game.players[player].token)
    .send(body(i, choice));

test('current question hides correctness and requires membership', async () => {
  const res = await request(app)
    .get(url() + '/question')
    .set('Authorization', game.players[0].token);

  expect(res.status).toBe(200);

  expect(res.body.question_id).toBe(
    game.questions[0].question_id
  );

  expect(
    res.body.choices.every(c =>
      !Object.prototype.hasOwnProperty.call(c, 'is_correct')
    )
  ).toBe(true);

  check(
    await request(app)
      .get(url() + '/question')
      .set('Authorization', await authorization('2099-0002')),
    403,
    'FORBIDDEN'
  );

  check(
    await request(app).get(url() + '/question'),
    401,
    'AUTH_REQUIRED'
  );
});

test('answering the wrong question or using its choice is rejected', async () => {
  check(
    await submit(0, 1),
    409,
    'NOT_CURRENT_QUESTION'
  );

  check(
    await request(app)
      .post(url() + '/answers')
      .set('Authorization', game.players[0].token)
      .send({
        question_id: game.questions[0].question_id,
        choice_id: game.questions[1].choices[0].choice_id,
      }),
    400,
    'CHOICE_NOT_IN_QUESTION'
  );
});

test('a correct answer scores once and a duplicate cannot add points', async () => {
  const first = await submit();

  expect(first.status).toBe(201);

  expect(first.body).toMatchObject({
    score_earned: 100,
    score: 100,
    hp: 5,
  });

  check(
    await submit(),
    409,
    'ANSWER_ALREADY_SUBMITTED'
  );

  const seat = await Player.findByPk(
    game.players[0].seat.player_id
  );

  expect(seat.score).toBe(100);
});

test('a full game produces tied ranks and completed Hub results', async () => {
  for (let i = 0; i < 2; i++) {
    for (let player = 0; player < 2; player++) {
      expect((await submit(player, i)).status).toBe(201);
    }

    if (i === 0) {
      const next = await request(app)
        .patch(url())
        .set('Authorization', game.token)
        .send({ current_position: 2 });

      expect(next.status).toBe(200);
    }
  }

  check(
    await request(app)
      .patch(url())
      .set('Authorization', game.token)
      .send({ current_position: 3 }),
    409,
    'NO_MORE_QUESTIONS'
  );

  const ended = await request(app)
    .patch(url())
    .set('Authorization', game.token)
    .send({ status: 'ended' });

  expect(ended.status).toBe(200);
  expect(ended.body.end_reason).toBe('questions_ran_out');

  const board = await request(app)
    .get(url() + '/leaderboard?limit=10');

  expect(board.status).toBe(200);

  expect(
    board.body.data.every(p =>
      p.rank === 1 &&
      p.score === 200 &&
      p.is_winner
    )
  ).toBe(true);

  const results = await request(app)
    .get(BASE + '/results')
    .set('X-Hub-Key', process.env.HUB_API_KEY);

  expect(results.status).toBe(200);

  const completed = results.body.results.find(
    g => g.session_code === game.code
  );

  expect(completed.players).toHaveLength(2);

  expect(
    completed.players.every(p =>
      p.completed && p.rank === 1
    )
  ).toBe(true);
});

test('host advancement cannot skip or bypass pending answers', async () => {
  check(
    await request(app)
      .patch(url())
      .set('Authorization', game.token)
      .send({ current_position: 3 }),
    409,
    'NOT_NEXT_QUESTION'
  );

  check(
    await request(app)
      .patch(url())
      .set('Authorization', game.token)
      .send({ current_position: 2 }),
    409,
    'ROUND_OPEN'
  );

  check(
    await request(app)
      .patch(url())
      .set('Authorization', game.players[0].token)
      .send({ current_position: 2 }),
    403,
    'FORBIDDEN'
  );
});

test('a wrong answer removes one HP without awarding points', async () => {
  const res = await submit(0, 0, 1);

  expect(res.status).toBe(201);

  expect(res.body).toMatchObject({
    score_earned: 0,
    damage_taken: 1,
    score: 0,
    hp: 4,
  });
});

test('expired rounds reject late answers and apply timeout damage on advance', async () => {
  const round = await Round.findOne({
    where: {
      question_id: game.questions[0].question_id,
    },
  });

  await round.update({
    started_at: new Date(Date.now() - 10000),
    deadline_at: new Date(Date.now() - 5000),
  });

  check(
    await submit(),
    409,
    'ANSWER_TOO_LATE'
  );

  const next = await request(app)
    .patch(url())
    .set('Authorization', game.token)
    .send({ current_position: 2 });

  expect(next.status).toBe(200);

  const seat = await Player.findByPk(
    game.players[0].seat.player_id
  );

  expect(seat.hp).toBe(3);

  const timeout = await Answer.findOne({
    where: {
      round_id: round.round_id,
      session_player_id: game.players[0].seat.player_id,
    },
  });

  expect(timeout.choice_id).toBeNull();
  expect(timeout.damage_taken).toBe(2);
});

test('client scores and unseated answers are rejected; aborting is incomplete', async () => {
  check(
    await request(app)
      .post(url() + '/answers')
      .set('Authorization', game.players[0].token)
      .send({
        ...body(),
        score: 9000,
      }),
    400,
    'VALIDATION_FAILED'
  );

  check(
    await request(app)
      .post(url() + '/answers')
      .set('Authorization', await authorization('2099-0002'))
      .send(body()),
    403,
    'FORBIDDEN'
  );

  check(
    await request(app)
      .post(url() + '/answers')
      .send(body()),
    401,
    'AUTH_REQUIRED'
  );

  const ended = await request(app)
    .patch(url())
    .set('Authorization', game.token)
    .send({ status: 'ended' });

  expect(ended.body.end_reason).toBe('host_ended');

  const results = await request(app)
    .get(BASE + '/results')
    .set('X-Hub-Key', process.env.HUB_API_KEY);

  const aborted = results.body.results.find(
    g => g.session_code === game.code
  );

  expect(
    aborted.players.every(p => !p.completed)
  ).toBe(true);
});