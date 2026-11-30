'use strict';

module.exports = {
  testEnvironment: 'node',

  globalSetup: '<rootDir>/tests/setup/global-setup.js',

  testMatch: [
    '<rootDir>/tests/**/*.test.js',
  ],

  collectCoverageFrom: [
    'src/**/*.js',
    '!src/server.js',
  ],

  coverageDirectory: 'coverage',

  coverageThreshold: {
    global: {
      lines: 60,
    },
  },

  testTimeout: 15000,

  clearMocks: true,
};