'use strict';

const express = require('express');
const path = require('node:path');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');

const env = require('./config/env');
const routes = require('./routes');
const notFound = require('./middlewares/not-found');
const errorHandler = require('./middlewares/error-handler');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin',
    },
  })
);

app.use(
  cors({
    origin(origin, done) {
      const allowed =
        !origin || env.corsOrigins.includes(origin);

      done(null, allowed);
    },
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json());

app.use(
  '/uploads',
  express.static(path.join(__dirname, '..', 'uploads'))
);

app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;