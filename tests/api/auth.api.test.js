'use strict';

const {
  app,
  request,
  sequelize,
  BASE,
  authorization,
  identity,
  account,
  check,
} = require('../setup/api-fixtures');

afterAll(() => sequelize.close());

test('register creates a PLAYER and hides password fields', async () => {
  const data = await identity();

  const res = await request(app)
    .post(BASE + '/auth/register')
    .send({ ...data, role: 'ADMIN' });

  expect(res.status).toBe(201);

  expect(res.body.user).toMatchObject({
    school_id: data.school_id,
    role: 'PLAYER',
  });

  expect(res.body.user).not.toHaveProperty('password_hash');
  expect(res.body.user).not.toHaveProperty('password');
});

test('duplicate school ID is 409', async () => {
  const existing = await account();
  const data = await identity();

  const res = await request(app)
    .post(BASE + '/auth/register')
    .send({
      ...data,
      school_id: existing.user.school_id,
    });

  check(res, 409, 'SCHOOL_ID_TAKEN');
});

test('weak password is 400', async () => {
  const res = await request(app)
    .post(BASE + '/auth/register')
    .send({
      ...await identity(),
      password: 'short',
    });

  check(res, 400, 'VALIDATION_FAILED');
});

test('wrong password and unknown account have identical errors', async () => {
  const wrong = await request(app)
    .post(BASE + '/auth/login')
    .send({
      school_id: '2099-0001',
      password: 'Incorrect-2026',
    });

  const unknown = await request(app)
    .post(BASE + '/auth/login')
    .send({
      school_id: (await identity()).school_id,
      password: 'Incorrect-2026',
    });

  check(wrong, 401, 'INVALID_CREDENTIALS');
  check(unknown, 401, 'INVALID_CREDENTIALS');

  expect(unknown.body).toEqual(wrong.body);
});

test('me returns the token account without its hash', async () => {
  const res = await request(app)
    .get(BASE + '/auth/me')
    .set('Authorization', await authorization());

  expect(res.status).toBe(200);
  expect(res.body.user.school_id).toBe('2099-0001');
  expect(res.body.user).not.toHaveProperty('password_hash');
});

test('me requires authentication', async () => {
  check(
    await request(app).get(BASE + '/auth/me'),
    401,
    'AUTH_REQUIRED'
  );
});

test('a changed token is rejected', async () => {
  const res = await request(app)
    .get(BASE + '/auth/me')
    .set(
      'Authorization',
      await authorization() + 'changed'
    );

  check(res, 401, 'INVALID_TOKEN');
});

test('malformed JSON uses the error format', async () => {
  const res = await request(app)
    .post(BASE + '/auth/login')
    .set('Content-Type', 'application/json')
    .send('{');

  check(res, 400, 'INVALID_JSON');
});