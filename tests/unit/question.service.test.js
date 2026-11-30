'use strict';

jest.mock('../../src/repositories/question.repository', () => ({
  withTransaction: jest.fn(),
  create: jest.fn(),
}));

const repo = require('../../src/repositories/question.repository');
const service = require('../../src/services/question.service');

beforeEach(() => {
  jest.resetAllMocks();
});

function multipleChoice(correctIndexes, count = 4) {
  return {
    text: 'Which item is a book genre?',
    type: 'multiple_choice',
    choices: [
      'Fantasy',
      'Desk',
      'Chair',
      'Shelf',
    ]
      .slice(0, count)
      .map((text, index) => ({
        text,
        is_correct: correctIndexes.includes(index),
      })),
  };
}

test.each([
  ['two correct choices', multipleChoice([0, 1])],

  ['no correct choice', multipleChoice([])],

  ['only three choices', multipleChoice([0], 3)],

  ['invalid true-false labels', {
    text: 'Books have pages.',
    type: 'true_false',
    choices: [
      { text: 'Yes', is_correct: true },
      { text: 'No', is_correct: false },
    ],
  }],
])('%s is rejected before any write', async (_, payload) => {
  await expect(
    service.create(10, payload, { user_id: 4 })
  ).rejects.toMatchObject({
    status: 400,
    code: 'VALIDATION_FAILED',
  });

  expect(repo.withTransaction).not.toHaveBeenCalled();
  expect(repo.create).not.toHaveBeenCalled();
});