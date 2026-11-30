'use strict';

const { User } = require('../../src/models');

const {
  app,
  request,
  sequelize,
  BASE,
  authorization,
  account,
  check,
} = require('../setup/api-fixtures');

afterAll(() => sequelize.close());

test('admin can search and filter a paged user list', async () => {
  const target = await account();

  const res = await request(app)
    .get(BASE + '/users')
    .set('Authorization', await authorization('2099-9000'))
    .query({
      q: target.user.school_id,
      role: 'PLAYER',
      sort: 'user_id',
      order: 'desc',
      limit: 1,
    });

  expect(res.status).toBe(200);
  expect(res.body.meta.total).toBe(1);

  expect(res.body.data[0].user_id).toBe(
    target.user.user_id
  );

  expect(res.body.data[0]).not.toHaveProperty('password_hash');
});

test('player cannot list users', async () => {
  const res = await request(app)
    .get(BASE + '/users')
    .set('Authorization', await authorization('2099-1005'));

  check(res, 403, 'FORBIDDEN');
});

test('user lists require a token', async () => {
  check(
    await request(app).get(BASE + '/users'),
    401,
    'AUTH_REQUIRED'
  );
});

test('unsafe sort is rejected', async () => {
  const res = await request(app)
    .get(BASE + '/users?sort=password_hash')
    .set('Authorization', await authorization('2099-9000'));

  check(res, 400, 'VALIDATION_FAILED');
});

test('admin can change another account role', async () => {
  const target = await account();

  const res = await request(app)
    .patch(BASE + '/users/' + target.user.user_id + '/role')
    .set('Authorization', await authorization('2099-9000'))
    .send({ role: 'HOST' });

  expect(res.status).toBe(200);
  expect(res.body.user.role).toBe('HOST');
});

test('admin cannot change their own role', async () => {
  const admin = await User.findOne({
    where: { school_id: '2099-9000' },
  });

  const res = await request(app)
    .patch(BASE + '/users/' + admin.user_id + '/role')
    .set('Authorization', await authorization('2099-9000'))
    .send({ role: 'PLAYER' });

  check(res, 409, 'CANNOT_CHANGE_OWN_ROLE');
});

test('changing a missing user returns 404', async () => {
  const res = await request(app)
    .patch(BASE + '/users/2147483647/role')
    .set('Authorization', await authorization('2099-9000'))
    .send({ role: 'HOST' });

  check(res, 404, 'USER_NOT_FOUND');
});

test('an unknown role is rejected', async () => {
  const target = await account();

  const res = await request(app)
    .patch(BASE + '/users/' + target.user.user_id + '/role')
    .set('Authorization', await authorization('2099-9000'))
    .send({ role: 'MODERATOR' });

  check(res, 400, 'VALIDATION_FAILED');
});