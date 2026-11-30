// Runs ONCE before all tests. Jest sets NODE_ENV=test, so src/config/env.js picks
// the test database (<DB_NAME>_test): your own data is never touched.
// The test database is rebuilt from the migrations and the seed data every run,
// so every test run starts from the same, known rows.
'use strict';

const path = require('node:path');
const { execFileSync } = require('node:child_process');

module.exports = async () => {
  process.env.NODE_ENV = 'test';

  const env = require('../../src/config/env');

  if (
    env.nodeEnv !== 'test' ||
    !env.db.name ||
    !env.db.name.endsWith('_test')
  ) {
    throw new Error(
      'Refusing database reset: tests must use a database ending in _test.'
    );
  }

  const root = path.resolve(__dirname, '..', '..');

  const cli = require.resolve(
    'sequelize-cli/lib/sequelize'
  );

  const options = {
    cwd: root,
    env: {
      ...process.env,
      NODE_ENV: 'test',
    },
    stdio: 'inherit',
    timeout: 60000,
  };

  function migrateCommand(command) {
    execFileSync(
      process.execPath,
      [cli, command, '--env', 'test'],
      options
    );
  }

  console.log(`Preparing test database: ${env.db.name}`);

  try {
    execFileSync(
      process.execPath,
      [cli, 'db:create', '--env', 'test'],
      {
        ...options,
        stdio: 'pipe',
      }
    );
  } catch (error) {
    const output = [
      error.stdout,
      error.stderr,
    ]
      .filter(Boolean)
      .map(value => value.toString())
      .join('\n');

    if (!/already exists/i.test(output)) {
      throw new Error(
        'Could not create the test database:\n' +
        (output || error.message)
      );
    }
  }

  execFileSync(
    process.execPath,
    [path.join(root, 'scripts', 'db-wipe.js')],
    options
  );

  migrateCommand('db:migrate');
  migrateCommand('db:seed:all');
};