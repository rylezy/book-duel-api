// Week 16: writes docs/api-reference.md from src/docs/openapi.yaml, so the
// printed reference and Swagger UI never disagree.  npm run docs:api
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const pkg = require('../package.json');

const specPath = path.join(
  __dirname,
  '..',
  'src',
  'docs',
  'openapi.yaml'
);

const outputPath = path.join(
  __dirname,
  '..',
  'docs',
  'api-reference.md'
);

const spec = YAML.parse(fs.readFileSync(specPath, 'utf8'));
const methods = ['get', 'post', 'put', 'patch', 'delete'];

function cell(value) {
  return String(value).replace(/\|/g, '/').replace(/\r?\n/g, ' ');
}

function accessFor(operation) {
  const security = operation.security === undefined
    ? spec.security || []
    : operation.security;

  if (!security.length) return 'Public';

  return security.map((requirement) => {
    const names = Object.keys(requirement);

    if (!names.length) return 'Public';

    return names.map((name) => {
      if (name === 'bearerAuth') return 'Bearer JWT';
      if (name === 'hubKey') return 'X-Hub-Key';
      return name;
    }).join(' + ');
  }).join(' OR ');
}

const groups = new Map();
let count = 0;

for (const [url, pathItem] of Object.entries(spec.paths)) {
  for (const method of methods) {
    const operation = pathItem[method];

    if (!operation) continue;

    const tag = operation.tags?.[0] || 'Other';

    if (!groups.has(tag)) groups.set(tag, []);

    groups.get(tag).push({
      method: method.toUpperCase(),
      url,
      operation,
    });

    count += 1;
  }
}

const lines = [
  `# API reference: ${spec.info.title} ${pkg.version}`,
  '',
  'Generated from `src/docs/openapi.yaml` by `npm run docs:api`.',
  '',
  'Live API: https://book-duel-rylezy.onrender.com/api/v1',
  '',
  'Swagger UI: https://book-duel-rylezy.onrender.com/api/v1/docs/',
  '',
  'Base path: `/api/v1`.',
  '',
  'JWT authentication uses `Authorization: Bearer <token>`.',
  'Hub authentication uses the `X-Hub-Key` header.',
  'Role, ownership, and gameplay restrictions are described in Swagger UI.',
  '',
  'Errors use `{"error":{"code":"ERROR_CODE","message":"Explanation"}}`.',
  '',
];

for (const [tag, operations] of groups) {
  lines.push(
    `## ${tag}`,
    '',
    '| Method | Path | Purpose | Authentication | Responses |',
    '|---|---|---|---|---|'
  );

  for (const { method, url, operation } of operations) {
    lines.push(
      `| ${method} | \`${url}\` | ${cell(operation.summary)} | ` +
      `${cell(accessFor(operation))} | ` +
      `${Object.keys(operation.responses).join(', ')} |`
    );
  }

  lines.push('');
}

fs.writeFileSync(outputPath, lines.join('\n') + '\n');

console.log(`Wrote docs/api-reference.md: ${count} operations.`);