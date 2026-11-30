// UNIT tests for the ranking rule of Hub Contract rule 7. rankPlayers is a pure
// function: no database, no fakes needed.
'use strict';

jest.mock('../../src/repositories/results.repository', () => ({
  findFinishedGamePlayers: jest.fn(),
}));

const {
  rankPlayers,
} = require('../../src/services/results.service');

const player = (nickname, score, completed = true) => ({
  nickname,
  score,
  completed,
});

test('Book Duel score ties share a rank and skip the next position', () => {
  const result = rankPlayers([
    player('ReaderOne', 200),
    player('ReaderTwo', 100),
    player('ReaderThree', 100),
    player('ReaderFour', 0),
  ]);

  const ranks = Object.fromEntries(
    result.map(p => [p.nickname, p.rank])
  );

  expect(ranks).toEqual({
    ReaderOne: 1,
    ReaderTwo: 2,
    ReaderThree: 2,
    ReaderFour: 4,
  });
});

test('an incomplete high scorer does not take a completed player rank', () => {
  const result = rankPlayers([
    player('EarlyExit', 200, false),
    player('Finisher', 100),
  ]);

  expect(
    result.find(p => p.nickname === 'EarlyExit').rank
  ).toBeNull();

  expect(
    result.find(p => p.nickname === 'Finisher').rank
  ).toBe(1);
});

test('completed players with zero points can share first place', () => {
  const result = rankPlayers([
    player('ReaderA', 0),
    player('ReaderB', 0),
  ]);

  expect(result.map(p => p.rank)).toEqual([1, 1]);
});

test('a game with no players has no ranked rows', () => {
  expect(rankPlayers([])).toEqual([]);
});