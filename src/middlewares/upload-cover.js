'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const multer = require('multer');

const {
  AppError,
  badRequest,
} = require('../errors/app-error');

const {
  COVER_DIRECTORY,
  removeCover,
} = require('../utils/cover-files');

fs.mkdirSync(COVER_DIRECTORY, { recursive: true });

const TYPES = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
};

const PNG_SIGNATURE = Buffer.from([
  137, 80, 78, 71, 13, 10, 26, 10,
]);

const storage = multer.diskStorage({
  destination: COVER_DIRECTORY,

  filename(req, file, callback) {
    const filename =
      `set-${req.params.id}-${crypto.randomUUID()}` +
      TYPES[file.mimetype];

    callback(null, filename);
  },
});

const receive = multer({
  storage,

  limits: {
    fileSize: 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },

  fileFilter(req, file, callback) {
    if (TYPES[file.mimetype]) {
      return callback(null, true);
    }

    return callback(
      badRequest(
        'INVALID_FILE_TYPE',
        'cover must be a PNG or JPEG picture.'
      )
    );
  },
}).single('cover');

function uploadCover(req, res, next) {
  receive(req, res, error => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(
            413,
            'FILE_TOO_LARGE',
            'cover must be at most 1 MB.'
          )
        );
      }

      return next(
        badRequest(
          'INVALID_UPLOAD',
          'Send one file in the form field cover.'
        )
      );
    }

    if (error) return next(error);

    if (!req.file) {
      return next(
        badRequest(
          'COVER_REQUIRED',
          'Send a picture in the form field cover.'
        )
      );
    }

    const url = '/uploads/covers/' + req.file.filename;

    fs.promises.readFile(req.file.path)
      .then(async bytes => {
        const png = bytes
          .subarray(0, 8)
          .equals(PNG_SIGNATURE);

        const jpeg =
          bytes.length >= 3 &&
          bytes[0] === 255 &&
          bytes[1] === 216 &&
          bytes[2] === 255;

        const valid = req.file.mimetype === 'image/png'
          ? png
          : jpeg;

        if (!valid) {
          await removeCover(url);

          return next(
            badRequest(
              'INVALID_FILE_TYPE',
              'The file content must be PNG or JPEG.'
            )
          );
        }

        return next();
      })
      .catch(async readError => {
        await removeCover(url);
        next(readError);
      });
  });
}

module.exports = uploadCover;