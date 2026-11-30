'use strict';

function pointsFor(question, isCorrect, elapsedMs) {
  const limitMs = Number(question.time_limit_sec) * 1000;

  if (
    !Number.isFinite(limitMs) ||
    limitMs <= 0 ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0 ||
    elapsedMs >= limitMs ||
    isCorrect !== true
  ) {
    return 0;
  }

  return 100;
}

module.exports = { pointsFor };