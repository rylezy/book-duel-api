'use strict';

const env = require('./env');

const settings = {
  username: env.db.user,
  password: env.db.password,
  database: env.db.name,
  host: env.db.host,
  port: env.db.port,

  dialect: 'postgres',
  logging: false,
  seederStorage: 'sequelize',

  pool: {
    max: 10,
    min: 0,
    idle: 10000,
  },

  dialectOptions: {
    ssl: env.db.ssl
      ? { rejectUnauthorized: true }
      : false,
  },
};

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};