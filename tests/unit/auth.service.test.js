'use strict';

jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
  create: jest.fn(),
}));

jest.mock('../../src/security/password', () => ({
  matches: jest.fn(),
  hash: jest.fn(),
}));

jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));

jest.mock('../../src/config/env', () => ({
  jwt: { expiresIn: '1h' },
}));

const repo = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const service = require('../../src/services/auth.service');

const account = {
  user_id: 12,
  school_id: '2026-1012',
  full_name: 'Book Duel Test Reader',
  email: 'test.reader@bookduel.test',
  role: 'PLAYER',
  password_hash: 'stored-test-hash',
};

beforeEach(() => {
  jest.resetAllMocks();
});

test.each([
  ['unknown school ID', null],
  ['wrong password', account],
])('%s receives the same login error', async (_, user) => {
  repo.findForLogin.mockResolvedValue(user);
  password.matches.mockResolvedValue(false);

  await expect(
    service.login({
      school_id: account.school_id,
      password: 'Incorrect-2026',
    })
  ).rejects.toMatchObject({
    status: 401,
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid school ID or password.',
  });

  expect(password.matches).toHaveBeenCalledWith(
    'Incorrect-2026',
    user ? user.password_hash : null
  );

  expect(token.issue).not.toHaveBeenCalled();
});

test('valid login returns a token without password fields', async () => {
  repo.findForLogin.mockResolvedValue(account);
  password.matches.mockResolvedValue(true);
  token.issue.mockReturnValue('test-token');

  const result = await service.login({
    school_id: account.school_id,
    password: 'Correct-2026',
  });

  expect(result).toMatchObject({
    token: 'test-token',
    token_type: 'Bearer',
    expires_in: '1h',
    user: {
      user_id: 12,
      role: 'PLAYER',
    },
  });

  expect(result.user).not.toHaveProperty('password');
  expect(result.user).not.toHaveProperty('password_hash');
  expect(token.issue).toHaveBeenCalledWith(account);
});

test('registration hashes the password and ignores requested ADMIN role', async () => {
  password.hash.mockResolvedValue('new-test-hash');

  repo.create.mockResolvedValue({
    ...account,
    password_hash: 'new-test-hash',
  });

  const result = await service.register({
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    password: 'Register-2026',
    role: 'ADMIN',
  });

  expect(password.hash).toHaveBeenCalledWith(
    'Register-2026'
  );

  expect(repo.create).toHaveBeenCalledWith({
    school_id: account.school_id,
    full_name: account.full_name,
    email: account.email,
    password_hash: 'new-test-hash',
    role: 'PLAYER',
  });

  expect(result.role).toBe('PLAYER');
  expect(result).not.toHaveProperty('password_hash');
});