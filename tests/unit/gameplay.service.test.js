'use strict';

jest.mock('../../src/repositories/gameplay.repository', () => ({
  transaction: jest.fn(),
  session: jest.fn(),
  players: jest.fn(),
  addAnswer: jest.fn(),
  incrementScore: jest.fn(),
}));

const repo = require('../../src/repositories/gameplay.repository');
const service = require('../../src/services/gameplay.service');

const user = { user_id: 21 };

const answer = {
  question_id: 8,
  choice_id: 31,
};

beforeEach(() => {
  jest.resetAllMocks();

  repo.transaction.mockImplementation(
    work => work({})
  );
});

test('an unseated account cannot answer or cause a write', async () => {
  repo.session.mockResolvedValue({
    session_id: 5,
    status: 'playing',
  });

  repo.players.mockResolvedValue([]);

  await expect(
    service.answer('345678', answer, user)
  ).rejects.toMatchObject({
    status: 403,
    code: 'FORBIDDEN',
  });

  expect(repo.addAnswer).not.toHaveBeenCalled();
  expect(repo.incrementScore).not.toHaveBeenCalled();
});

test('a waiting game rejects answers before checking seats', async () => {
  repo.session.mockResolvedValue({
    session_id: 5,
    status: 'waiting',
  });

  await expect(
    service.answer('345678', answer, user)
  ).rejects.toMatchObject({
    status: 409,
    code: 'SESSION_NOT_PLAYING',
  });

  expect(repo.players).not.toHaveBeenCalled();
  expect(repo.addAnswer).not.toHaveBeenCalled();
  expect(repo.incrementScore).not.toHaveBeenCalled();
});