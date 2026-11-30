// Week 14: the first ADMIN account on a server that has no seed data.
// On Render it runs on every start (see "start:render" in package.json) and does
// nothing once the account exists. It reads two settings you type in the Render
// dashboard, never in a file:  ADMIN_SCHOOL_ID  and  ADMIN_PASSWORD.
'use strict';

const { User, sequelize } = require('../src/models');
const env = require('../src/config/env');
const password = require('../src/security/password');

async function main() {
  const schoolId = (
    process.env.ADMIN_SCHOOL_ID || ''
  ).trim();

  const plain = process.env.ADMIN_PASSWORD;

  if (!schoolId && !plain && env.nodeEnv !== 'production') {
    console.log(
      'create-admin: no bootstrap credentials set; skipped.'
    );
    return;
  }

  if (!schoolId || !plain) {
    throw new Error(
      'Set both ADMIN_SCHOOL_ID and ADMIN_PASSWORD.'
    );
  }

  if (!/^\d{4}-\d{4}$/.test(schoolId)) {
    throw new Error(
      'ADMIN_SCHOOL_ID must follow the 0000-0000 format.'
    );
  }

  if (
    plain.length < 12 ||
    Buffer.byteLength(plain, 'utf8') > 72 ||
    !/[A-Za-z]/.test(plain) ||
    !/[0-9]/.test(plain)
  ) {
    throw new Error(
      'ADMIN_PASSWORD must have at least 12 characters, ' +
      'a letter and a number, and be at most 72 UTF-8 bytes.'
    );
  }

  const [user, created] = await User.findOrCreate({
    where: {
      school_id: schoolId,
    },
    defaults: {
      full_name: 'Book Duel Administrator',
      email: `${schoolId}@admin.bookduel.invalid`,
      role: 'ADMIN',
      password_hash: await password.hash(plain),
    },
  });

  if (user.role !== 'ADMIN') {
    throw new Error(
      'ADMIN_SCHOOL_ID belongs to a non-admin account. ' +
      'Choose an unused ID.'
    );
  }

  console.log(
    created
      ? 'create-admin: administrator created.'
      : 'create-admin: administrator already exists; unchanged.'
  );
}

main()
  .catch(error => {
    console.error('create-admin failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());