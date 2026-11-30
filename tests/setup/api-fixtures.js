'use strict';

const crypto = require('node:crypto');
const { app, request, bearer } = require('./helpers');
const { User, sequelize } = require('../../src/models');
const password = require('../../src/security/password');

const BASE = '/api/v1';
const PASS = 'Api-Test-Password-2026';
const tokens = new Map();

async function authorization(id = '2099-0001') {
  if (!tokens.has(id)) {
    tokens.set(id, await bearer(id));
  }

  return tokens.get(id);
}

async function identity() {
  let school_id;

  do {
    school_id = '2026-' + crypto.randomInt(1000, 10000);
  } while (await User.count({ where: { school_id } }));

  return {
    school_id,
    full_name: 'API Test Reader',
    email: crypto.randomUUID() + '@bookduel.test',
    password: PASS,
  };
}

async function account(role = 'PLAYER') {
  const data = await identity();

  const user = await User.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role,
    password_hash: await password.hash(PASS),
  });

  const login = await request(app)
    .post(BASE + '/auth/login')
    .send({
      school_id: data.school_id,
      password: PASS,
    });

  expect(login.status).toBe(200);

  return {
    user,
    token: 'Bearer ' + login.body.token,
    data,
  };
}

function check(res, status, code) {
  expect(res.status).toBe(status);
  expect(res.body.error.code).toBe(code);
}

async function makeSet() {
  const token = await authorization();

  const res = await request(app)
    .post(BASE + '/question-sets')
    .set('Authorization', token)
    .send({
      title: 'API Set ' + crypto.randomUUID().slice(0, 8),
      subject: 'Literature',
      grade_level: 'College',
    });

  expect(res.status).toBe(201);

  return { ...res.body, token };
}

async function addQuestion(set) {
  const res = await request(app)
    .post(BASE + '/question-sets/' + set.id + '/questions')
    .set('Authorization', set.token)
    .send({
      text: 'Books can have chapters.',
      type: 'true_false',
      time_limit_sec: 60,
      choices: [
        { text: 'True', is_correct: true },
        { text: 'False', is_correct: false },
      ],
    });

  expect(res.status).toBe(201);

  return res.body;
}

async function makeGame({
  questions = 2,
  players = 2,
  start = false,
} = {}) {
  const set = await makeSet();
  const content = [];

  for (let i = 0; i < questions; i++) {
    content.push(await addQuestion(set));
  }

  const res = await request(app)
    .post(BASE + '/sessions')
    .set('Authorization', set.token)
    .send({ question_set_id: set.id });

  expect(res.status).toBe(201);

  const code = res.body.code;
  const seats = [];

  for (let i = 0; i < players; i++) {
    const person = await account();

    const joined = await request(app)
      .post(BASE + '/sessions/' + code + '/players')
      .set('Authorization', person.token)
      .send({ nickname: 'ApiPlayer' + i });

    expect(joined.status).toBe(201);

    seats.push({
      ...person,
      seat: joined.body,
    });
  }

  if (start) {
    const started = await request(app)
      .patch(BASE + '/sessions/' + code)
      .set('Authorization', set.token)
      .send({ status: 'playing' });

    expect(started.status).toBe(200);
  }

  return {
    set,
    code,
    questions: content,
    players: seats,
    token: set.token,
  };
}

module.exports = {
  app,
  request,
  sequelize,
  BASE,
  PASS,
  authorization,
  identity,
  account,
  check,
  makeSet,
  addQuestion,
  makeGame,
};