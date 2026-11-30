// Week 15: the API documentation.
//   GET /api/v1/openapi.json   the OpenAPI 3 document (for tools, the Hub, SE2)
//   GET /api/v1/docs           Swagger UI: read it and try every endpoint in the browser
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Router } = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

const router = Router();

const documentPath = path.join(
  __dirname,
  '..',
  'docs',
  'openapi.yaml'
);

const document = YAML.parse(
  fs.readFileSync(documentPath, 'utf8')
);

router.get('/openapi.json', (req, res) => {
  res.json(document);
});

router.use(
  '/docs',
  swaggerUi.serve,
  swaggerUi.setup(document, {
    customSiteTitle: 'Book Duel API Documentation',
    swaggerOptions: {
      persistAuthorization: false,
      validatorUrl: null,
    },
  })
);

module.exports = router;