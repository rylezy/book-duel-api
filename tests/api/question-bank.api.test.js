'use strict';

const path = require('node:path');

const {
  app,
  request,
  sequelize,
  BASE,
  authorization,
  check,
  makeSet,
  addQuestion,
} = require('../setup/api-fixtures');

let set;

beforeEach(async () => {
  set = await makeSet();
});

afterAll(() => sequelize.close());

const url = () => BASE + '/question-sets/' + set.id;

const fixture = name => path.resolve(
  __dirname,
  '../../postman/fixtures',
  name
);

test('host can search and filter their paged sets', async () => {
  const res = await request(app)
    .get(BASE + '/question-sets')
    .set('Authorization', set.token)
    .query({
      q: set.title,
      subject: 'Literature',
      grade_level: 'College',
      sort: 'question_set_id',
      order: 'desc',
    });

  expect(res.status).toBe(200);
  expect(res.body.meta.total).toBe(1);
  expect(res.body.data[0].id).toBe(set.id);
});

test('short set titles are rejected', async () => {
  const res = await request(app)
    .post(BASE + '/question-sets')
    .set('Authorization', set.token)
    .send({ title: 'a' });

  check(res, 400, 'VALIDATION_FAILED');
});

test('missing sets return 404', async () => {
  const res = await request(app)
    .get(BASE + '/question-sets/2147483647')
    .set('Authorization', set.token);

  check(res, 404, 'QUESTION_SET_NOT_FOUND');
});

test('host reads included questions, choices and a paged question list', async () => {
  const q = await addQuestion(set);

  const included = await request(app)
    .get(url() + '?include=questions')
    .set('Authorization', set.token);

  expect(included.status).toBe(200);

  expect(included.body.questions[0].question_id).toBe(
    q.question_id
  );

  expect(
    included.body.questions[0].choices.map(c => c.position)
  ).toEqual([0, 1]);

  const one = await request(app)
    .get(url() + '/questions/' + q.question_id)
    .set('Authorization', set.token);

  expect(one.status).toBe(200);
  expect(one.body.position).toBe(1);

  const list = await request(app)
    .get(url() + '/questions')
    .set('Authorization', set.token)
    .query({
      q: 'BOOKS',
      type: 'true_false',
      sort: 'position',
      order: 'desc',
      page: 1,
      limit: 1,
    });

  expect(list.status).toBe(200);
  expect(list.body.meta.total).toBe(1);
});

test('two correct choices are rejected without storing a question', async () => {
  const res = await request(app)
    .post(url() + '/questions')
    .set('Authorization', set.token)
    .send({
      text: 'Books have pages.',
      type: 'true_false',
      choices: [
        { text: 'True', is_correct: true },
        { text: 'False', is_correct: true },
      ],
    });

  check(res, 400, 'VALIDATION_FAILED');

  const list = await request(app)
    .get(url() + '/questions')
    .set('Authorization', set.token);

  expect(list.body.meta.total).toBe(0);
});

test('unused questions can be edited and deleted', async () => {
  const q = await addQuestion(set);
  const questionUrl = url() + '/questions/' + q.question_id;

  const res = await request(app)
    .patch(questionUrl)
    .set('Authorization', set.token)
    .send({
      text: 'Updated question',
      time_limit_sec: 30,
    });

  expect(res.status).toBe(200);
  expect(res.body.text).toBe('Updated question');

  const removed = await request(app)
    .delete(questionUrl)
    .set('Authorization', set.token);

  expect(removed.status).toBe(204);
});

test('another host cannot edit the set and a player cannot add questions', async () => {
  const other = await request(app)
    .patch(url())
    .set('Authorization', await authorization('2099-0002'))
    .send({ title: 'Hijacked title' });

  check(other, 403, 'FORBIDDEN');

  const player = await request(app)
    .post(url() + '/questions')
    .set('Authorization', await authorization('2099-1005'))
    .send({});

  check(player, 403, 'FORBIDDEN');
});

test('a set used by a session rejects metadata changes', async () => {
  const session = await request(app)
    .post(BASE + '/sessions')
    .set('Authorization', set.token)
    .send({ question_set_id: set.id });

  expect(session.status).toBe(201);

  const res = await request(app)
    .patch(url())
    .set('Authorization', set.token)
    .send({ title: 'Frozen edit' });

  check(res, 409, 'QUESTION_SET_IN_USE');
});

test('cover replacement and set deletion remove the old files', async () => {
  const png = await request(app)
    .put(url() + '/cover')
    .set('Authorization', set.token)
    .attach('cover', fixture('cover.png'));

  expect(png.status).toBe(200);

  expect(
    (await request(app).get(png.body.cover_url)).status
  ).toBe(200);

  const jpeg = await request(app)
    .put(url() + '/cover')
    .set('Authorization', set.token)
    .attach('cover', fixture('cover.jpg'));

  expect(jpeg.status).toBe(200);
  expect(jpeg.body.cover_url).not.toBe(png.body.cover_url);

  expect(
    (await request(app).get(png.body.cover_url)).status
  ).toBe(404);

  expect(
    (await request(app)
      .delete(url())
      .set('Authorization', set.token)).status
  ).toBe(204);

  expect(
    (await request(app).get(jpeg.body.cover_url)).status
  ).toBe(404);
});

test('upload validation rejects text, oversized files, fake PNGs and missing files', async () => {
  check(
    await request(app)
      .put(url() + '/cover')
      .set('Authorization', set.token)
      .attach('cover', fixture('not-a-picture.txt')),
    400,
    'INVALID_FILE_TYPE'
  );

  check(
    await request(app)
      .put(url() + '/cover')
      .set('Authorization', set.token)
      .attach('cover', fixture('too-large.png')),
    413,
    'FILE_TOO_LARGE'
  );

  check(
    await request(app)
      .put(url() + '/cover')
      .set('Authorization', set.token)
      .attach('cover', fixture('fake-cover.png')),
    400,
    'INVALID_FILE_TYPE'
  );

  check(
    await request(app)
      .put(url() + '/cover')
      .set('Authorization', set.token),
    400,
    'COVER_REQUIRED'
  );
});