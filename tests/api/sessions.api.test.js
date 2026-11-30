'use strict';

const {
  app,
  request,
  sequelize,
  BASE,
  authorization,
  account,
  check,
  makeGame,
} = require('../setup/api-fixtures');

afterAll(() => sequelize.close());

test('a session can be read without a token', async () => {
  const game = await makeGame({
    questions: 1,
    players: 0,
  });

  const res = await request(app)
    .get(BASE + '/sessions/' + game.code);

  expect(res.status).toBe(200);
  expect(res.body.status).toBe('waiting');
});

test('starting requires a player; a started session cannot start twice', async () => {
  const game = await makeGame({
    questions: 1,
    players: 0,
  });

  const url = BASE + '/sessions/' + game.code;

  check(
    await request(app)
      .patch(url)
      .set('Authorization', game.token)
      .send({ status: 'playing' }),
    409,
    'NOT_ENOUGH_PLAYERS'
  );

  const person = await account();

  expect(
    (await request(app)
      .post(url + '/players')
      .set('Authorization', person.token)
      .send({ nickname: 'Starter' })).status
  ).toBe(201);

  expect(
    (await request(app)
      .patch(url)
      .set('Authorization', game.token)
      .send({ status: 'playing' })).status
  ).toBe(200);

  check(
    await request(app)
      .patch(url)
      .set('Authorization', game.token)
      .send({ status: 'playing' }),
    409,
    'SESSION_NOT_JOINABLE'
  );
});

test('only the host can end a game; ending twice is rejected', async () => {
  const game = await makeGame({
    questions: 1,
    players: 0,
  });

  const url = BASE + '/sessions/' + game.code;

  check(
    await request(app)
      .patch(url)
      .set('Authorization', await authorization('2099-0002'))
      .send({ status: 'ended' }),
    403,
    'FORBIDDEN'
  );

  expect(
    (await request(app)
      .patch(url)
      .set('Authorization', game.token)
      .send({ status: 'ended' })).status
  ).toBe(200);

  check(
    await request(app)
      .patch(url)
      .set('Authorization', game.token)
      .send({ status: 'ended' }),
    409,
    'SESSION_ENDED'
  );
});

test('session creation rejects invalid and missing question sets', async () => {
  const token = await authorization();

  check(
    await request(app)
      .post(BASE + '/sessions')
      .set('Authorization', token)
      .send({ question_set_id: 'invalid' }),
    400,
    'VALIDATION_FAILED'
  );

  check(
    await request(app)
      .post(BASE + '/sessions')
      .set('Authorization', token)
      .send({ question_set_id: 2147483647 }),
    404,
    'QUESTION_SET_NOT_FOUND'
  );
});

test('starting an empty question set is rejected', async () => {
  const game = await makeGame({
    questions: 0,
    players: 1,
  });

  check(
    await request(app)
      .patch(BASE + '/sessions/' + game.code)
      .set('Authorization', game.token)
      .send({ status: 'playing' }),
    409,
    'NO_QUESTIONS'
  );
});