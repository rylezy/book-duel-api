# Changelog

All notable changes are listed newest first.

Package version: 1.0.1.

## [1.0.1] — 2026-12-01

### Fixed
- Reject session question-set IDs above PostgreSQL's integer range.

### Added
- Completed Test Report PDF and supporting evidence.
- Newman as a development dependency.

### Documentation
- Corrected README authentication and role instructions.
- Aligned the SE2 handoff coverage figure with recorded evidence.
- Updated the development journey and clarified local versus GitHub checks.

### Validation
- 76 tests passed across 13 suites after the validator change.
- All report image references resolved.

## [1.0.0] — 2026-12-01

Final SE1 backend release.

### Weeks 15–16 — Documentation, deployment, and portfolio

- Published OpenAPI documentation for 27 API operations.
- Published Swagger UI and OpenAPI JSON endpoints.
- Added five automated documentation tests.
- Deployed the API and PostgreSQL database to Render.
- Verified live administrator login and host promotion.
- Verified a complete live game involving two players.
- Added the live API URL, documentation links, and check badge to the README.
- Completed the technical specification, data dictionary, API reference,
  user guide, and SE2 handoff.
- Added use-case, class, sequence, activity, ERD, and architecture diagrams
  with editable PlantUML sources.
- Updated API-reference generation to respect inherited OpenAPI authentication.
- Recorded development progress and verification evidence.

### Week 14 — Testing, security configuration, and deployment preparation

- Configured Jest unit tests and Supertest HTTP integration tests.
- Prepared a separate test database with migrations and seed data.
- Added tests for authentication, question management, sessions, players,
  gameplay, scoring, and Hub results.
- Configured source coverage measurement.
- Configured allowed browser origins through CORS_ORIGINS.
- Added Helmet security headers.
- Added DATABASE_URL support for deployment.
- Prepared the Render Blueprint and production startup command.
- Added initial administrator creation using deployment settings.
- Verified that repeated startup leaves an existing administrator unchanged.
- Rehearsed production startup against a separate local database.

### Week 13 — Question bank, uploads, and gameplay

- Added paginated lists with search, filtering, and supported sorting.
- Added host-owned question-set management.
- Added nested question and choice management.
- Enforced four choices for multiple-choice questions and two for true-false.
- Enforced exactly one correct choice per question.
- Assigned question and choice positions on the server.
- Protected used question sets from changes.
- Added PNG and JPEG cover uploads with signature validation and a 1 MiB limit.
- Added round and answer models.
- Added current-question retrieval with correctness hidden.
- Added authenticated answer submission and duplicate-answer protection.
- Calculated points, damage, HP, and elimination on the server.
- Added transactional gameplay updates and session locking.
- Added sequential round progression and session-ending rules.
- Added leaderboards with shared ranks for tied scores.
- Defined Hub completion using natural endings and submitted answers.
- Expanded the main Postman collection to cover the implemented behavior.

### Week 12 — Authentication and account permissions

- Integrated the Weeks 12–18 kit with the existing project.
- Combined the user model and repository functionality.
- Added bcrypt password hashing and JWT authentication.
- Added registration, login, and current-account endpoints.
- Ensured public registration always creates a PLAYER account.
- Added PLAYER, HOST, and ADMIN permission checks.
- Added administrator account listing and role changes.
- Read current account permissions from the database.
- Excluded passwords and password hashes from account responses.
- Added authentication and permission checks to the Postman collection.

### Verified results

- Automatic project checker: 55 passed, 0 failed.
- Jest: 76 passing tests across 13 files.
- Source line coverage: 94.71%.
- Main local Postman collection: 193 requests, 699 tests, 0 failed.
- Live Render smoke collection: 22 requests, 68 tests, 0 failed, 0 errors.
- OpenAPI: 27 documented operations.
- Data dictionary: all eight application tables covered.
- Portfolio: five documents and six required diagram images detected.
- Live API health: database up.

### Known limitations

- Free hosting can introduce a cold-start delay.
- Uploaded covers use ephemeral local storage.
- Free Render PostgreSQL expires thirty days after creation.
- Gameplay updates use HTTP requests rather than WebSockets.
- Round resolution requires host-triggered progression or ending.
- Refresh tokens and token-revocation logout are not implemented.
- The SE2 browser frontend remains future work.

### Weeks 10–11 — Foundation

- Established the Node.js, Express, Sequelize, and PostgreSQL project.
- Created the initial application structure and database migrations.
- Added the core account, question, session, player, round, and answer tables.
- Added demonstration seed data.
- Implemented the initial API routes and shared error handling.
- Implemented Hub health, game-information, and results integration.
- Established the local Git development history.