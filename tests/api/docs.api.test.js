'use strict';

const request = require('supertest');
const app = require('../../src/app');
const { sequelize } = require('../../src/models');

const HTTP_METHODS = [
  'get',
  'post',
  'put',
  'patch',
  'delete',
  'options',
  'head',
  'trace',
];

let document;

beforeAll(async () => {
  const response = await request(app)
    .get('/api/v1/openapi.json')
    .expect(200);

  document = response.body;
});

afterAll(async () => {
  await sequelize.close();
});

describe('API documentation', () => {
  test('publishes the Book Duel OpenAPI document without login', () => {
    expect(document.openapi).toMatch(/^3\./);
    expect(document.info.title).toBe('Book Duel API');
    expect(document.info.version).toBe('1.0.0');

    expect(document.servers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: '/api/v1' }),
      ]),
    );

    const text = JSON.stringify(document);

    expect(text).not.toMatch(/CHANGE_ME/i);
    expect(text).not.toMatch(/aklat.?arena/i);
  });

  test('documents 27 operations with summaries and responses', () => {
    const operations = [];

    for (const pathItem of Object.values(document.paths)) {
      for (const method of HTTP_METHODS) {
        if (pathItem[method]) {
          operations.push(pathItem[method]);
        }
      }
    }

    expect(operations).toHaveLength(27);

    const operationIds = [];

    for (const operation of operations) {
      expect(typeof operation.summary).toBe('string');
      expect(operation.summary.trim().length).toBeGreaterThan(0);

      expect(operation.responses).toBeDefined();
      expect(
        Object.keys(operation.responses).length,
      ).toBeGreaterThan(0);

      expect(typeof operation.operationId).toBe('string');
      expect(operation.operationId.trim().length).toBeGreaterThan(0);

      operationIds.push(operation.operationId);
    }

    expect(new Set(operationIds).size).toBe(operations.length);
  });

  test('every internal documentation reference resolves', () => {
    let referenceCount = 0;

    function visit(value) {
      if (!value || typeof value !== 'object') {
        return;
      }

      if (typeof value.$ref === 'string') {
        referenceCount += 1;

        expect(value.$ref).toMatch(/^#\//);

        const segments = value.$ref
          .slice(2)
          .split('/')
          .map((segment) =>
            segment.replace(/~1/g, '/').replace(/~0/g, '~'),
          );

        let target = document;

        for (const segment of segments) {
          target = target?.[segment];
        }

        expect(target).toBeDefined();
      }

      for (const child of Object.values(value)) {
        visit(child);
      }
    }

    visit(document);

    expect(referenceCount).toBeGreaterThan(0);
  });

  test('documents JWT and Hub authentication separately', () => {
    const schemes = document.components.securitySchemes;

    expect(schemes.bearerAuth).toMatchObject({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
    });

    expect(schemes.hubKey).toMatchObject({
      type: 'apiKey',
      in: 'header',
      name: 'X-Hub-Key',
    });

    expect(document.security).toEqual([
      { bearerAuth: [] },
    ]);

    expect(document.paths['/auth/login'].post.security).toEqual([]);
    expect(document.paths['/auth/register'].post.security).toEqual([]);

    expect(document.paths['/results'].get.security).toEqual([
      { hubKey: [] },
    ]);
  });

  test('serves Swagger UI without login', async () => {
    const response = await request(app)
      .get('/api/v1/docs/')
      .expect(200)
      .expect('Content-Type', /html/);

    expect(response.text).toContain('swagger-ui');
    expect(response.text).toContain('Book Duel API Documentation');
  });
});