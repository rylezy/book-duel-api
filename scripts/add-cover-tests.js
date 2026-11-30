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

const fixtures = path.join(
  __dirname,
  '..',
  'postman',
  'fixtures'
);

fs.mkdirSync(fixtures, { recursive: true });

const jpegBase64 =
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD12iiivPOk/9k=';

fs.writeFileSync(
  path.join(fixtures, 'cover.jpg'),
  Buffer.from(jpegBase64, 'base64')
);

fs.writeFileSync(
  path.join(fixtures, 'fake-cover.png'),
  'This is not a PNG image.'
);

const oversized = Buffer.alloc(1024 * 1024 + 1);

Buffer.from([
  137, 80, 78, 71, 13, 10, 26, 10,
]).copy(oversized);

fs.writeFileSync(
  path.join(fixtures, 'too-large.png'),
  oversized
);

const name = '07 Question-set covers';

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
    url: url.startsWith('{{')
      ? url
      : '{{baseUrl}}' + url,
  };

  if (token === false) {
    request.auth = { type: 'noauth' };
  } else if (token) {
    request.auth = bearer(token);
  }

  if (body !== undefined) {
    if (body.mode === 'formdata') {
      request.body = body;
    } else {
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
  }

  const item = {
    name: status + ' | UC' +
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

const picture = filename => ({
  mode: 'formdata',
  formdata: [{
    key: 'cover',
    type: 'file',
    src: 'postman/fixtures/' + filename,
  }],
});

const base = '/question-sets/{{uploadSetId}}';
const cover = base + '/cover';

add(1, 201, 'Create unused set for cover tests', 'POST', '/question-sets', {
  title: 'Cover tests {{runId}}',
}, [
  "pm.collectionVariables.set('uploadSetId', pm.response.json().id);",
  "pm.collectionVariables.set('uploadOrigin', String(pm.variables.get('baseUrl')).split('/api/v1')[0]);",
]);

add(2, 200, 'Upload PNG cover', 'PUT', cover, picture('cover.png'), [
  'const b = pm.response.json();',
  "pm.test('Server chooses PNG filename', () => pm.expect(typeof b.cover_url === 'string' && b.cover_url.startsWith('/uploads/covers/set-' + pm.collectionVariables.get('uploadSetId') + '-') && b.cover_url.endsWith('.png')).to.eql(true));",
  "pm.collectionVariables.set('coverUrl', b.cover_url);",
]);

add(3, 200, 'Read public PNG', 'GET', '{{uploadOrigin}}{{coverUrl}}', undefined, [
  "pm.test('PNG is served publicly', () => pm.expect(pm.response.headers.get('Content-Type').split(';')[0]).to.eql('image/png'));",
], false);

add(4, 400, 'Reject text upload | INVALID_FILE_TYPE', 'PUT', cover, picture('not-a-picture.txt'));

add(5, 413, 'Reject oversized upload | FILE_TOO_LARGE', 'PUT', cover, picture('too-large.png'));

add(6, 400, 'Reject text disguised as PNG | INVALID_FILE_TYPE', 'PUT', cover, picture('fake-cover.png'));

add(7, 400, 'Require cover file | COVER_REQUIRED', 'PUT', cover, {
  mode: 'formdata',
  formdata: [],
});

add(8, 403, 'Another host cannot upload | FORBIDDEN', 'PUT', cover, picture('cover.png'), [], 'otherHostToken');

add(9, 403, 'Player cannot upload | FORBIDDEN', 'PUT', cover, picture('cover.png'), [], 'playerToken');

add(10, 401, 'Upload requires login | AUTH_REQUIRED', 'PUT', cover, picture('cover.png'), [], false);

add(11, 400, 'Only one file is allowed | INVALID_UPLOAD', 'PUT', cover, {
  mode: 'formdata',
  formdata: [
    {
      key: 'cover',
      type: 'file',
      src: 'postman/fixtures/cover.png',
    },
    {
      key: 'cover',
      type: 'file',
      src: 'postman/fixtures/cover.jpg',
    },
  ],
});

add(12, 200, 'Rejected uploads preserve cover URL', 'GET', base, undefined, [
  "pm.test('Original URL preserved', () => pm.expect(pm.response.json().cover_url).to.eql(pm.collectionVariables.get('coverUrl')));",
]);

add(13, 200, 'Replace PNG with JPEG', 'PUT', cover, picture('cover.jpg'), [
  'const b = pm.response.json();',
  "const previous = pm.collectionVariables.get('coverUrl');",
  "pm.test('JPEG has a new server filename', () => pm.expect(b.cover_url !== previous && b.cover_url.endsWith('.jpg')).to.eql(true));",
  "pm.collectionVariables.set('oldCoverUrl', previous);",
  "pm.collectionVariables.set('coverUrl', b.cover_url);",
]);

add(14, 404, 'Old PNG is removed | NOT_FOUND', 'GET', '{{uploadOrigin}}{{oldCoverUrl}}', undefined, [], false);

add(15, 200, 'Read public JPEG', 'GET', '{{uploadOrigin}}{{coverUrl}}', undefined, [
  "pm.test('JPEG is served publicly', () => pm.expect(pm.response.headers.get('Content-Type').split(';')[0]).to.eql('image/jpeg'));",
], false);

add(16, 409, 'Used set metadata is frozen | QUESTION_SET_IN_USE', 'PATCH', '/question-sets/{{qbSetId}}', {
  title: 'Frozen change',
});

add(17, 409, 'Used set cover is frozen | QUESTION_SET_IN_USE', 'PUT', '/question-sets/{{qbSetId}}/cover', picture('cover.png'));

add(18, 204, 'Delete unused set and cover', 'DELETE', base);

add(19, 404, 'Deleted set cover is removed | NOT_FOUND', 'GET', '{{uploadOrigin}}{{coverUrl}}', undefined, [], false);

add(20, 409, 'Used set cannot be deleted | QUESTION_SET_IN_USE', 'DELETE', '/question-sets/{{qbSetId}}');

const group = {
  name,
  auth: bearer('hostToken'),
  item: items,
};

const index = collection.item.findIndex(item => item.name === name);

if (index >= 0) {
  collection.item[index] = group;
} else {
  collection.item.push(group);
}

const common = [
  "const expectedParts = pm.info.requestName.split(' | ');",
  'const expectedStatus = Number(expectedParts[0]);',
  "pm.test('HTTP ' + expectedStatus, () => pm.response.to.have.status(expectedStatus));",
  'if (expectedStatus !== 204) {',
  "  const contentType = String(pm.response.headers.get('Content-Type') || '').toLowerCase();",
  "  if (expectedStatus < 400 && contentType.startsWith('image/')) {",
  "    pm.test('Supported image response', () => pm.expect(['image/png', 'image/jpeg'].includes(contentType.split(';')[0])).to.eql(true));",
  '  } else {',
  '    const responseBody = pm.response.json();',
  '    if (expectedStatus >= 400) {',
  "      pm.test('Specific error code', () => pm.expect(responseBody.error.code).to.eql(expectedParts[2]));",
  "      pm.test('Readable error without stack trace', () => pm.expect(typeof responseBody.error.message === 'string' && responseBody.error.message.length > 0 && !Object.prototype.hasOwnProperty.call(responseBody, 'stack') && !Object.prototype.hasOwnProperty.call(responseBody.error, 'stack')).to.eql(true));",
  '    }',
  '    function containsPasswordField(value) {',
  "      return value !== null && typeof value === 'object' && Object.keys(value).some(key => key === 'password' || key === 'password_hash' || containsPasswordField(value[key]));",
  '    }',
  "    pm.test('No password fields returned', () => pm.expect(containsPasswordField(responseBody)).to.eql(false));",
  '  }',
  '}',
];

const existing = collection.event.find(
  event => event.listen === 'test'
);

if (!existing) {
  throw new Error('Collection-level test script is missing.');
}

existing.script = {
  type: 'text/javascript',
  exec: common,
};

collection.info.name = 'Book Duel API - M2 Questions and Covers';

fs.writeFileSync(
  file,
  JSON.stringify(collection, null, 2) + '\n'
);

const total = collection.item.reduce(
  (sum, folder) => sum + folder.item.length,
  0
);

console.log(
  'Cover tests added. Collection contains ' + total + ' requests.'
);