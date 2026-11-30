'use strict';

const {
  app,
  request,
  sequelize,
  BASE,
  account,
  check,
  makeGame,
} = require('../setup/api-fixtures');

afterAll(() => sequelize.close());

test('joining creates a seat and rejoining preserves its ID and state', async () => {
  const game = await makeGame({
    questions: 1,
    players: 0,
  });

  const person = await account();
  const url = BASE + '/sessions/' + game.code + '/players';

  const first = await request(app)
    .post(url)
    .set('Authorization', person.token)
    .send({ nickname: 'Reader' });

  expect(first.status).toBe(201);

  expect(first.body).toMatchObject({
    hp: 5,
    score: 0,
    rejoined: false,
  });

  const again = await request(app)
    .post(url)
    .set('Authorization', person.token)
    .send({ nickname: 'ChangedName' });

  expect(again.status).toBe(200);

  expect(again.body).toMatchObject({
    player_id: first.body.player_id,
    hp: 5,
    score: 0,
    nickname: 'Reader',
    rejoined: true,
  });
});

test('two accounts cannot use the same nickname in one session', async () => {
  const game = await makeGame({
    questions: 1,
    players: 1,
  });

  const person = await account();

  const res = await request(app)
    .post(BASE + '/sessions/' + game.code + '/players')
    .set('Authorization', person.token)
    .send({ nickname: 'ApiPlayer0' });

  check(res, 409, 'NICKNAME_TAKEN');
});

test('player lists support paging, nickname search and sorting', async () => {
  const game = await makeGame({
    questions: 1,
    players: 2,
  });

  const url = BASE + '/sessions/' + game.code + '/players';

  const page = await request(app)
    .get(url)
    .query({
      page: 2,
      limit: 1,
      sort: 'session_player_id',
      order: 'asc',
    });

  expect(page.status).toBe(200);
  expect(page.body.meta.total).toBe(2);

  expect(page.body.data[0].player_id).toBe(
    game.players[1].seat.player_id
  );

  const filtered = await request(app)
    .get(url)
    .query({
      q: 'APIPLAYER1',
      is_eliminated: 'false',
      sort: 'nickname',
      order: 'desc',
    });

  expect(filtered.status).toBe(200);
  expect(filtered.body.meta.total).toBe(1);
});

test('joining requires authentication and a valid nickname', async () => {
  const game = await makeGame({
    questions: 1,
    players: 0,
  });

  const url = BASE + '/sessions/' + game.code + '/players';

  check(
    await request(app)
      .post(url)
      .send({ nickname: 'Reader' }),
    401,
    'AUTH_REQUIRED'
  );

  const person = await account();

  check(
    await request(app)
      .post(url)
      .set('Authorization', person.token)
      .send({ nickname: 'a' }),
    400,
    'VALIDATION_FAILED'
  );
});

test('a new player cannot join after the game starts', async () => {
  const game = await makeGame({
    questions: 1,
    players: 1,
    start: true,
  });

  const person = await account();

  const res = await request(app)
    .post(BASE + '/sessions/' + game.code + '/players')
    .set('Authorization', person.token)
    .send({ nickname: 'LateReader' });

  check(res, 409, 'SESSION_NOT_JOINABLE');
});