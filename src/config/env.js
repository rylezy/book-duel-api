'use strict';

require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const databaseUrl = (process.env.DATABASE_URL || '').trim();

const required = [
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
];

if (!databaseUrl) {
  required.push(
    'DB_HOST',
    'DB_PORT',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD'
  );
}

const missing = required.filter(key => !process.env[key]);

if (missing.length) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
    'Copy .env.example to .env and fill in your own values.'
  );
}

const db = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  name: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true',
};

if (databaseUrl) {
  try {
    const url = new URL(databaseUrl);

    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname ||
      url.pathname.length <= 1
    ) {
      throw new Error('Invalid PostgreSQL URL');
    }

    db.host = url.hostname.replace(/^\[|\]$/g, '');
    db.port = Number(url.port || 5432);
    db.name = decodeURIComponent(url.pathname.slice(1));
    db.user = decodeURIComponent(url.username);
    db.password = decodeURIComponent(url.password);
  } catch {
    throw new Error(
      'DATABASE_URL must be a valid PostgreSQL connection URL.'
    );
  }
}

// Tests use their own database.
if (nodeEnv === 'test' && !db.name.endsWith('_test')) {
  db.name += '_test';
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  bcryptRounds: 10,

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },

  corsOrigins: process.env.CORS_ORIGINS
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),

  db,
};