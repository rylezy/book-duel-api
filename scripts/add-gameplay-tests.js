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

const bearer = token => ({
  type: 'bearer',
  bearer: [{
    key: 'token',
    value: '{{' + token + '}}',
    type: 'string',
  }],
});

function request(name, method, url, body, tests = [], token) {
  const req = {
    method,
    url: '{{baseUrl}}' + url,
  };

  if (token === false) {
    req.auth = { type: 'noauth' };
  } else if (token) {
    req.auth = bearer(token);
  }

  if (body !== undefined) {
    req.header = [{
      key: 'Content-Type',
      value: 'application/json',
    }];

    req.body = {
      mode: 'raw',
      raw: JSON.stringify(body),
      options: { raw: { language: 'json' } },
    };
  }

  return {
    name,
    request: req,
    ...(tests.length ? {
      event: [{
        listen: 'test',
        script: {
          type: 'text/javascript',
          exec: ['(() => {', ...tests, '})();'],
        },
      }],
    } : {}),
  };
}

const question = {
  text: 'A book can have chapters.',
  type: 'true_false',
  time_limit_sec: 60,
  choices: [
    { text: 'True', is_correct: true },
    { text: 'False', is_correct: false },
  ],
};

// Existing session tests now need a question and a player.
const sessions = collection.item.find(
  folder => folder.name === '04 Sessions'
);

const setupName = '201 | GS00 Add a question for session tests';

const setup = request(
  setupName,
  'POST',
  '/question-sets/{{sessionSetId}}/questions',
  question
);

const oldSetup = sessions.item.findIndex(
  item => item.name === setupName
);

if (oldSetup >= 0) {
  sessions.item[oldSetup] = setup;
} else {
  sessions.item.splice(1, 0, setup);
}

const joinName = '201 | GS01 Seat one player for session tests';

const joinSetup = request(
  joinName,
  'POST',
  '/sessions/{{sessionCode}}/players',
  { nickname: 'StartCheck' },
  [],
  'playerToken'
);

const oldJoin = sessions.item.findIndex(
  item => item.name === joinName
);

if (oldJoin >= 0) {
  sessions.item[oldJoin] = joinSetup;
} else {
  const afterCreate = sessions.item.findIndex(
    item => item.name.startsWith('201 | S02 ')
  );

  sessions.item.splice(afterCreate + 1, 0, joinSetup);
}

// Preserve the existing empty-session isolation test.
const emptyName =
  '201 | GS02 Create an empty session for isolation checks';

const emptySetup = request(
  emptyName,
  'POST',
  '/sessions',
  { question_set_id: '{{sessionSetId}}' },
  [
    "pm.collectionVariables.set('isolationCode', pm.response.json().code);",
  ]
);

const oldEmpty = sessions.item.findIndex(
  item => item.name === emptyName
);

if (oldEmpty >= 0) {
  sessions.item[oldEmpty] = emptySetup;
} else {
  sessions.item.push(emptySetup);
}

const players = collection.item.find(
  folder => folder.name === '05 Players'
);

const isolated = players.item.find(
  item => item.name.includes(' | PL10 ')
);

if (isolated) {
  isolated.request.url =
    '{{baseUrl}}/sessions/{{isolationCode}}/players';
}

const items = [];
let number = 0;

const add = (
  status,
  name,
  method,
  url,
  body,
  tests = [],
  token
) => items.push(
  request(
    status + ' | GP' +
      String(++number).padStart(2, '0') + ' ' + name,
    method,
    url,
    body,
    tests,
    token
  )
);

const save = (key, expression) =>
  "pm.collectionVariables.set('" +
  key + "', " + expression + ');';

const game = '/sessions/{{gpCode}}';

add(201, 'Create gameplay set', 'POST', '/question-sets', {
  title: 'Gameplay {{runId}}',
}, [
  save('gpSet', 'pm.response.json().id'),
  save('gpSince', 'new Date().toISOString()'),
]);

for (let i = 1; i <= 2; i++) {
  add(
    201,
    'Create question ' + i,
    'POST',
    '/question-sets/{{gpSet}}/questions',
    {
      ...question,
      text:
        'Book Duel question ' + i +
        ': books can have chapters.',
    },
    [
      save('gpQ' + i, 'pm.response.json().question_id'),
      save('gpC' + i, 'pm.response.json().choices[0].choice_id'),
    ]
  );
}

add(201, 'Create gameplay session', 'POST', '/sessions', {
  question_set_id: '{{gpSet}}',
}, [
  save('gpCode', 'pm.response.json().code'),
]);

add(409, 'Starting needs a player | NOT_ENOUGH_PLAYERS',
  'PATCH', game, { status: 'playing' });

add(409, 'Question before start | SESSION_NOT_PLAYING',
  'GET', game + '/question', undefined, [], 'playerToken');

for (const [token, nickname] of [
  ['playerToken', 'ReaderOne'],
  ['secondPlayerToken', 'ReaderTwo'],
]) {
  add(201, 'Join ' + nickname,
    'POST', game + '/players', { nickname }, [], token);
}

const body = i => ({
  question_id: '{{gpQ' + i + '}}',
  choice_id: '{{gpC' + i + '}}',
});

add(409, 'Answer before start | SESSION_NOT_PLAYING',
  'POST', game + '/answers', body(1), [], 'playerToken');

add(200, 'Start gameplay',
  'PATCH', game, { status: 'playing' });

add(200, 'Read current question',
  'GET', game + '/question', undefined, [
    'const b = pm.response.json();',
    "pm.test('Current question and round', () => pm.expect(b.question_id === Number(pm.collectionVariables.get('gpQ1')) && b.round_no === 1).to.eql(true));",
    "pm.test('Correctness is hidden', () => pm.expect(b.choices.every(c => !Object.prototype.hasOwnProperty.call(c, 'is_correct'))).to.eql(true));",
  ], 'playerToken');

add(403, 'Outsider cannot read | FORBIDDEN',
  'GET', game + '/question', undefined, [], 'otherHostToken');

add(409, 'Cannot skip | NOT_NEXT_QUESTION',
  'PATCH', game, { current_position: 3 });

add(409, 'Wait for answers | ROUND_OPEN',
  'PATCH', game, { current_position: 2 });

add(403, 'Only host advances | FORBIDDEN',
  'PATCH', game, { current_position: 2 }, [], 'playerToken');

add(403, 'Outsider cannot answer | FORBIDDEN',
  'POST', game + '/answers', body(1), [], 'otherHostToken');

add(400, 'Choice must belong to question | CHOICE_NOT_IN_QUESTION',
  'POST', game + '/answers', {
    question_id: '{{gpQ1}}',
    choice_id: '{{gpC2}}',
  }, [], 'playerToken');

add(409, 'Answer current question only | NOT_CURRENT_QUESTION',
  'POST', game + '/answers', body(2), [], 'playerToken');

add(400, 'Client score rejected | VALIDATION_FAILED',
  'POST', game + '/answers', {
    ...body(1),
    score: 99999,
  }, [], 'playerToken');

add(401, 'Answer needs token | AUTH_REQUIRED',
  'POST', game + '/answers', body(1), [], false);

const scored = [
  "pm.test('Server awarded 100 points', () => pm.expect(pm.response.json().score_earned).to.eql(100));",
];

add(201, 'First player answers question one',
  'POST', game + '/answers', body(1), scored, 'playerToken');

add(409, 'Duplicate answer | ANSWER_ALREADY_SUBMITTED',
  'POST', game + '/answers', body(1), [], 'playerToken');

add(201, 'Second player answers question one',
  'POST', game + '/answers', body(1), scored, 'secondPlayerToken');

add(200, 'Advance to question two',
  'PATCH', game, { current_position: 2 });

add(200, 'Read second question',
  'GET', game + '/question', undefined, [
    "pm.test('Second round', () => pm.expect(pm.response.json().round_no).to.eql(2));",
  ], 'secondPlayerToken');

add(409, 'Old question rejected | NOT_CURRENT_QUESTION',
  'POST', game + '/answers', body(1), [], 'playerToken');

add(201, 'First player answers question two',
  'POST', game + '/answers', body(2), scored, 'playerToken');

add(201, 'Second player answers question two',
  'POST', game + '/answers', body(2), scored, 'secondPlayerToken');

add(409, 'No question after last | NO_MORE_QUESTIONS',
  'PATCH', game, { current_position: 3 });

add(200, 'Finish after all questions',
  'PATCH', game, { status: 'ended' }, [
    "pm.test('Natural ending', () => pm.expect(pm.response.json().end_reason).to.eql('questions_ran_out'));",
  ]);

add(200, 'Tied leaderboard',
  'GET', game + '/leaderboard?limit=10', undefined, [
    'const b = pm.response.json();',
    "pm.test('Two players share first place', () => pm.expect(b.meta.total === 2 && b.data.every(p => p.score === 200 && p.rank === 1 && p.is_winner)).to.eql(true));",
  ]);

add(400, 'Invalid leaderboard limit | VALIDATION_FAILED',
  'GET', game + '/leaderboard?limit=51');

add(409, 'Ended games reject answers | SESSION_NOT_PLAYING',
  'POST', game + '/answers', body(2), [], 'playerToken');

add(200, 'Finished game appears in Hub results',
  'GET', '/results?since={{gpSince}}', undefined, [
    "const g = pm.response.json().results.find(g => g.session_code === pm.collectionVariables.get('gpCode'));",
    "pm.test('Both players completed the new game', () => pm.expect(Boolean(g) && g.players.length === 2 && g.players.every(p => p.completed && p.score === 200 && p.rank === 1)).to.eql(true));",
  ], false);

items[items.length - 1].request.header = [{
  key: 'X-Hub-Key',
  value: '{{hubKey}}',
}];

const name = '08 Play a whole game';

const folder = {
  name,
  auth: bearer('hostToken'),
  item: items,
};

const at = collection.item.findIndex(
  folder => folder.name === name
);

if (at >= 0) {
  collection.item[at] = folder;
} else {
  collection.item.push(folder);
}

collection.info.name = 'Book Duel API - M3 Gameplay';

fs.writeFileSync(
  file,
  JSON.stringify(collection, null, 2) + '\n'
);

const total = collection.item.reduce(
  (count, folder) => count + folder.item.length,
  0
);

console.log(total + ' requests saved.');