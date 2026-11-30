'use strict';

const { pointsFor } = require('../../src/utils/points-for');

const question = { time_limit_sec: 20 };

test.each([0, 10000, 19999])(
  'correct at %i ms earns 100',
  elapsed => {
    expect(pointsFor(question, true, elapsed)).toBe(100);
  }
);

test.each([20000, 20001])(
  'at or beyond cutoff: %i ms earns zero',
  elapsed => {
    expect(pointsFor(question, true, elapsed)).toBe(0);
  }
);

test('wrong answers earn zero', () => {
  expect(pointsFor(question, false, 1000)).toBe(0);
});

test('negative elapsed time earns zero', () => {
  expect(pointsFor(question, true, -1)).toBe(0);
});

test('invalid time limit earns zero', () => {
  expect(
    pointsFor({ time_limit_sec: 0 }, true, 0)
  ).toBe(0);
});