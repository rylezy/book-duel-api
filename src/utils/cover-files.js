'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

const COVER_DIRECTORY = path.join(
  __dirname,
  '..',
  '..',
  'uploads',
  'covers'
);

async function removeCover(url) {
  const match =
    /^\/uploads\/covers\/(set-\d+-[a-f0-9-]{36}\.(?:png|jpg))$/.exec(
      url || ''
    );

  if (!match) return;

  try {
    await fs.unlink(path.join(COVER_DIRECTORY, match[1]));
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(
        'Could not remove an unused cover:',
        error.message
      );
    }
  }
}

module.exports = {
  COVER_DIRECTORY,
  removeCover,
};