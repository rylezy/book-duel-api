'use strict';

const fs = require('node:fs');
const path = require('node:path');

const file = path.join(
  __dirname,
  '..',
  'postman',
  'book-duel.postman_collection.json'
);

const collection = JSON.parse(fs.readFileSync(file, 'utf8'));
const name = '06 Questions and choices';

const bearer = token => ({
  type: 'bearer',
  bearer: [{
    key: 'token',
    value: '{{' + token + '}}',
    type: 'string',
  }],
});

const items = [];

function add(number, status, label, method, url, body, lines = [], token) {
  const request = {
    method,
    url: '{{baseUrl}}' + url,
  };

  if (token === false) {
    request.auth = { type: 'noauth' };
  } else if (token) {
    request.auth = bearer(token);
  }

  if (body !== undefined) {
    request.header = [{
      key: 'Content-Type',
      value: 'application/json',
    }];

    request.body = {
      mode: 'raw',
      raw: JSON.stringify(body),
      options: { raw: { language: 'json' } },
    };
  }

  const item = {
    name: status + ' | QB' +
      String(number).padStart(2, '0') + ' ' + label,
    request,
  };

  if (lines.length) {
    item.event = [{
      listen: 'test',
      script: {
        type: 'text/javascript',
        exec: ['(() => {', ...lines, '})();'],
      },
    }];
  }

  items.push(item);
}

const copy = value => JSON.parse(JSON.stringify(value));
const base = '/question-sets/{{qbSetId}}/questions';
const one = base + '/{{qbQuestionId}}';

const mc = {
  text: 'Which city is the capital of the Philippines?',
  type: 'multiple_choice',
  time_limit_sec: 20,
  position: 77,
  choices: ['Manila', 'Cebu', 'Davao', 'Baguio'].map((text, index) => ({
    text,
    position: 99,
    is_correct: index === 0,
  })),
};

const tf = {
  text: 'Books can contain chapters.',
  type: 'true_false',
  time_limit_sec: 10,
  position: 99,
  choices: [
    { text: 'True', is_correct: true },
    { text: 'False', is_correct: false },
  ],
};

const validChoices = [
  'const b = pm.response.json();',
  "pm.test('Four choices and exactly one correct', () => pm.expect(b.choices.length === 4 && b.choices.filter(c => c.is_correct).length === 1).to.eql(true));",
];

add(1, 201, 'Create question-bank set', 'POST', '/question-sets', {
  title: 'Question bank {{runId}}',
  subject: 'Literature',
  grade_level: 'College',
}, [
  "pm.collectionVariables.set('qbSetId', pm.response.json().id);",
]);

add(2, 201, 'Create multiple-choice question', 'POST', base, mc, [
  ...validChoices,
  "pm.collectionVariables.set('qbQuestionId', b.question_id);",
]);

add(3, 201, 'Create true-false question', 'POST', base, tf, [
  'const b = pm.response.json();',
  "pm.test('Two choices and one correct', () => pm.expect(b.choices.length === 2 && b.choices.filter(c => c.is_correct).length === 1).to.eql(true));",
  "pm.collectionVariables.set('qbTrueFalseId', b.question_id);",
]);

add(4, 200, 'Question page two', 'GET', base + '?page=2&limit=1', undefined, [
  'const b = pm.response.json();',
  "pm.test('Second question and correct metadata', () => pm.expect(b.meta.page === 2 && b.meta.limit === 1 && b.meta.total === 2 && b.meta.pages === 2 && b.data.length === 1 && b.data[0].question_id === Number(pm.collectionVariables.get('qbTrueFalseId'))).to.eql(true));",
]);

add(5, 200, 'Search question text', 'GET', base + '?q=CAPITAL', undefined, [
  'const b = pm.response.json();',
  "pm.test('Search finds one question', () => pm.expect(b.meta.total === 1 && b.data[0].question_id === Number(pm.collectionVariables.get('qbQuestionId'))).to.eql(true));",
]);

add(6, 200, 'Filter question type', 'GET', base + '?type=true_false', undefined, [
  'const b = pm.response.json();',
  "pm.test('Only true-false question returned', () => pm.expect(b.meta.total === 1 && b.data[0].type === 'true_false').to.eql(true));",
]);

add(7, 200, 'Sort question positions descending', 'GET', base + '?sort=position&order=desc', undefined, [
  "pm.test('Positions sorted descending', () => pm.expect(pm.response.json().data.map(q => q.position)).to.eql([2, 1]));",
]);

add(8, 200, 'Empty question search', 'GET', base + '?q=no-match-{{runId}}', undefined, [
  'const b = pm.response.json();',
  "pm.test('Empty envelope', () => pm.expect(b.data.length === 0 && b.meta.total === 0 && b.meta.pages === 0).to.eql(true));",
]);

add(9, 400, 'Invalid question sort | VALIDATION_FAILED', 'GET', base + '?sort=password_hash');

const twoCorrect = copy(mc);
twoCorrect.choices[1].is_correct = true;

add(10, 400, 'Two correct choices | VALIDATION_FAILED', 'POST', base, twoCorrect);

const noneCorrect = copy(mc);
noneCorrect.choices[0].is_correct = false;

add(11, 400, 'No correct choice | VALIDATION_FAILED', 'POST', base, noneCorrect);

const three = copy(mc);
three.choices.pop();

add(12, 400, 'Wrong choice count | VALIDATION_FAILED', 'POST', base, three);

add(13, 200, 'Server assigns choice positions', 'PATCH', one, {
  choices: mc.choices,
}, [
  "pm.test('Client positions ignored', () => pm.expect(pm.response.json().choices.map(c => c.position)).to.eql([0, 1, 2, 3]));",
]);

const missingText = copy(mc);
delete missingText.text;

add(14, 400, 'Missing question text | VALIDATION_FAILED', 'POST', base, missingText);

add(15, 400, 'Invalid time limit | VALIDATION_FAILED', 'POST', base, {
  ...mc,
  time_limit_sec: 4,
});

add(16, 200, 'Server assigns question position', 'GET', one, undefined, [
  "pm.test('Server position is one despite client sending 77', () => pm.expect(pm.response.json().position).to.eql(1));",
]);

add(17, 200, 'Read question with choices', 'GET', one, undefined, validChoices);

add(18, 200, 'Edit question fields', 'PATCH', one, {
  text: 'Updated capital question',
  time_limit_sec: 30,
}, [
  'const b = pm.response.json();',
  "pm.test('Question fields updated', () => pm.expect(b.text === 'Updated capital question' && b.time_limit_sec === 30 && b.choices.length === 4).to.eql(true));",
]);

add(19, 400, 'Invalid edit is atomic | VALIDATION_FAILED', 'PATCH', one, {
  text: 'SHOULD NOT SAVE',
  choices: twoCorrect.choices,
});

add(20, 200, 'Verify rejected edit changed nothing', 'GET', one, undefined, [
  'const b = pm.response.json();',
  "pm.test('Previous question and choices preserved', () => pm.expect(b.text === 'Updated capital question' && b.time_limit_sec === 30 && b.choices.filter(c => c.is_correct).length === 1).to.eql(true));",
]);

add(21, 200, 'Replace question choices', 'PATCH', one, {
  text: 'Final question text',
  choices: mc.choices.map((choice, index) => ({
    ...choice,
    is_correct: index === 2,
  })),
}, validChoices);

add(22, 403, 'Another host cannot create | FORBIDDEN', 'POST', base, mc, [], 'otherHostToken');

add(23, 403, 'Another host cannot edit | FORBIDDEN', 'PATCH', one, {
  text: 'Hijack',
}, [], 'otherHostToken');

add(24, 403, 'Player cannot add questions | FORBIDDEN', 'POST', base, mc, [], 'playerToken');

add(25, 401, 'Create without token | AUTH_REQUIRED', 'POST', base, mc, [], false);

add(26, 404, 'Missing question | QUESTION_NOT_FOUND', 'GET', base + '/2147483647');

add(27, 200, 'Include questions in question set', 'GET', '/question-sets/{{qbSetId}}?include=questions', undefined, [
  'const b = pm.response.json();',
  "pm.test('Set includes both questions and their choices', () => pm.expect(b.questions.length === 2 && b.questions.every(q => Array.isArray(q.choices))).to.eql(true));",
]);

add(28, 204, 'Delete unused question', 'DELETE', base + '/{{qbTrueFalseId}}');

add(29, 201, 'Create session using the set', 'POST', '/sessions', {
  question_set_id: '{{qbSetId}}',
}, [
  "pm.collectionVariables.set('qbSessionCode', pm.response.json().code);",
]);

add(30, 409, 'Used question cannot be edited | QUESTION_SET_IN_USE', 'PATCH', one, {
  text: 'Frozen edit',
});

add(31, 409, 'Used set cannot gain questions | QUESTION_SET_IN_USE', 'POST', base, mc);

add(32, 409, 'Used question cannot be deleted | QUESTION_SET_IN_USE', 'DELETE', one);

add(33, 200, 'Used question remains readable', 'GET', one, undefined, [
  "pm.test('Final text preserved', () => pm.expect(pm.response.json().text).to.eql('Final question text'));",
]);

add(34, 200, 'Close test session', 'PATCH', '/sessions/{{qbSessionCode}}', {
  status: 'ended',
});

const group = {
  name,
  auth: bearer('hostToken'),
  item: items,
};

const index = collection.item.findIndex(item => item.name === name);

if (index >= 0) {
  collection.item[index] = group;
} else {
  const later = collection.item.findIndex(item =>
    /^\d+/.test(item.name) &&
    parseInt(item.name, 10) > 6
  );

  if (later >= 0) {
    collection.item.splice(later, 0, group);
  } else {
    collection.item.push(group);
  }
}

collection.info.name = 'Book Duel API - M2 Questions and Covers';

fs.writeFileSync(
  file,
  JSON.stringify(collection, null, 2) + '\n'
);

console.log(
  'Updated question-bank folder: ' + items.length + ' requests.'
);