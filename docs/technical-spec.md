# Technical specification: Book Duel API

Version: 1.0.0  
Developer: Zirek Ryle D. Gernale  
GitHub: rylezy  
Section: BSCS 3-1  
Group: Group1

## 1. Purpose and scope

Book Duel is a multiplayer quiz game. Hosts prepare question sets and
control game sessions. Registered players join through a six-digit code,
answer timed questions, earn points, and maintain their health points.

The Library Game Hub reads the API's health, game information, and
finished-game results through Hub Contract v1.3.

The SE1 deliverable covers the backend:

- Account registration, authentication, and role-based authorization.
- PostgreSQL migrations, relationships, constraints, and demonstration seeds.
- Question-set, question, and choice management.
- Cover-image uploads.
- Session creation, joining, and rejoining.
- Timed rounds, answer submission, scoring, damage, and elimination.
- Leaderboards and Hub-compatible finished-game results.
- Automated tests, API documentation, and Render deployment.

The SE2 work will provide the player, host, and administrator frontend.
Postman and Swagger UI currently provide interfaces for exercising the API.

### Game limits and scoring

| Rule | Implemented behavior |
|---|---|
| Players per session | One to ten. |
| Questions per set | Up to fifty. |
| Multiple-choice questions | Four choices with exactly one correct choice. |
| True-false questions | Two choices labelled True and False, with exactly one correct choice. |
| Question time limit | Five to sixty seconds; default twenty seconds. |
| Initial HP | Five. |
| Initial score | Zero. |
| Correct answer | 100 points and zero damage. |
| Wrong answer | Zero points and one damage. |
| Missing answer | Up to two damage when the round is resolved. |
| Elimination | The player's HP reaches zero. |
| Duplicate answers | Rejected; one answer per player per round. |

### Related documents

- [Data dictionary](data-dictionary.md)
- [API reference](api-reference.md)
- [User guide](user-guide.md)
- [SE2 handoff](se2-handoff.md)
- [Development journey](development-journey.md)
- [Diagram index](diagrams/README.md)

### Use-case diagram

![Book Duel use-case diagram](diagrams/use-case.png)

## 2. Architecture

The backend uses Node.js, Express, Sequelize, and PostgreSQL.

A request enters Express middleware, passes through routing,
authentication, authorization, and validation, then reaches a controller.
The controller delegates application rules to a service. Repositories
perform database operations through Sequelize models or parameterized SQL.

Responses return through the HTTP layer. Errors reach the shared error
handler and use the standard error envelope.

### Application layers

| Layer | Folder | Responsibility | Boundary |
|---|---|---|---|
| Routes | src/routes | Connect URLs and HTTP methods to middleware and controllers. | Delegate game rules to services. |
| Validators | src/validators | Validate and normalize parameters, query values, and request bodies. | Do not grant ownership or calculate scores. |
| Controllers | src/controllers | Read validated input, call services, select HTTP status codes, and serialize responses. | Delegate database queries and business rules. |
| Services | src/services | Enforce ownership, gameplay state, scoring, completion, and transaction boundaries. | Treat client-supplied identity, score, HP, and correctness as untrusted. |
| Repositories | src/repositories | Perform queries, persistence, locking, and transaction-aware database operations. | Do not send HTTP responses. |
| Models | src/models | Map JavaScript objects and associations to database tables. | Migrations define the database structure and constraints. |

Supporting areas:

- src/security handles password hashing and JWT operations.
- src/middlewares handles authentication, uploads, validation, and errors.
- src/errors translates application and database errors.
- src/docs/openapi.yaml defines the API documentation.
- db/migrations versions database structure.
- db/seeders supplies repeatable local demonstration data.
- scripts contains checks, documentation generators, and administrator setup.
- tests contains unit and HTTP integration tests.

### Authentication boundaries

Authentication depends on the endpoint:

- Health and game information are public.
- Registration and login are public.
- The current-account endpoint requires a JWT.
- Application routes apply current-user processing and route-specific
  permission checks.
- Session lookup, player lists, and leaderboards are publicly readable.
- Hub results require X-Hub-Key separately from JWT authentication.
- Swagger UI and OpenAPI JSON are public.

### Architecture diagram

![Book Duel architecture](diagrams/architecture.png)

### Model class diagram

![Book Duel model class diagram](diagrams/class.png)

## 3. Data

The application has eight business tables.

| Table | Purpose |
|---|---|
| users | Persistent accounts, login identifiers, password hashes, and roles. |
| question_sets | Host-owned quiz collections and optional cover paths. |
| questions | Ordered prompts, question types, and time limits. |
| choices | Answer choices and their correctness flags. |
| sessions | Host-controlled games, join codes, and lifecycle information. |
| session_players | Account seats, session nicknames, HP, scores, and winner state. |
| rounds | Questions issued during a session and their deadlines. |
| answers | Submitted choices or timeout results, points, and damage. |

Exact SQL types, defaults, nullable fields, and constraints are documented
in [data-dictionary.md](data-dictionary.md).

### Entity relationship diagram

![Book Duel entity relationship diagram](diagrams/erd.png)

### Relationships

- A user can own multiple question sets and host multiple sessions.
- A question set contains questions.
- A question contains choices.
- A session uses one question set and contains player seats and rounds.
- A player seat belongs to one user and one session.
- A round references one question.
- An answer links one player seat to one round and optionally one choice.

Player seats separate persistent user identity from session-specific
nickname, HP, score, and winner state.

### Database-enforced rules

Primary keys identify records. Foreign keys enforce valid relationships.

Important combined uniqueness constraints include:

| Constraint | Columns | Rule |
|---|---|---|
| uq_one_seat | session_id, user_id | One seat per account per session. |
| uq_player_nickname | session_id, nickname | No duplicate nickname within a session. |
| uq_question_position | question_set_id, position | No duplicate question position within a set. |
| uq_choice_position | question_id, position | No duplicate choice position within a question. |
| uq_round_no | session_id, round_no | No duplicate round number within a session. |
| uq_round_question | session_id, question_id | A question is issued at most once per session. |
| uq_one_answer | round_id, session_player_id | A player has at most one answer record per round. |

Additional uniqueness constraints protect school IDs, email addresses,
and session join codes.

CHECK constraints enforce permitted statuses, question types, time limits,
position ranges, nonnegative scores, HP ranges, and consistent state.

Examples of state consistency:

- An eliminated player has zero HP.
- An eliminated player cannot be marked as a winner.
- An ended session has an end reason and ending timestamp.
- A closed round has a closing timestamp.
- A voided round must be closed.
- A correct answer has a selected choice and zero damage.
- An incorrect answer cannot earn points.
- choice_id and answered_at are either both NULL or both present.

Foreign-key deletion rules protect referenced game history or remove
dependent records, according to the migration definitions.

### API rules and transactions

The service layer enforces rules involving the caller and multiple records:

- Only the owning host manages a question set or session.
- Question sets already referenced by a session cannot be changed.
- Choice counts and correctness must match the question type.
- New seats require a waiting session with available capacity.
- An account already playing elsewhere cannot join another active game.
- Answers must target the current question before its deadline.
- The selected choice must belong to the current question.
- Player identity, score, damage, and positions are server-controlled.

Question and choice changes use transactions.

Gameplay writes use transactions and session locking. Answer creation,
score changes, and HP changes are committed together. A failed database
write rolls back the transaction.

### Constraint-to-error mapping

Named database conflicts are translated through
src/errors/constraint-map.js.

| Constraint | API error code |
|---|---|
| uq_user_school_id | SCHOOL_ID_TAKEN |
| uq_user_email | EMAIL_TAKEN |
| uq_session_join_code | JOIN_CODE_TAKEN |
| uq_player_nickname | NICKNAME_TAKEN |
| uq_question_position | QUESTION_POSITION_TAKEN |
| sessions_question_set_id_fkey | QUESTION_SET_IN_USE |

Services also raise descriptive application errors before attempting
invalid operations.

Unmapped database constraint violations use the generic CONFLICT response.

### Completion and ranking

Hub completion is calculated from stored rounds and answers.

A player counts as completed when:

1. The session ended naturally with questions_ran_out or
   last_player_standing.
2. The session contains at least one non-voided round.
3. The player submitted a choice for every non-voided round.

An incorrect submitted answer still counts as participation.
A timeout record without a choice does not.

A host_ended session does not give players completed status.

The session leaderboard ranks players by score. Hub results separately
rank completed players using competition ranking.

Equal scores share a rank; for example, 1, 1, 3.
Incomplete players receive a null rank in Hub results.
The podium includes completed players ranked first through third,
including ties.

## 4. Security

| Concern | Implementation |
|---|---|
| Password storage | bcryptjs hashes passwords before storage. Login explicitly retrieves the hash for comparison. Normal account responses exclude passwords and hashes. |
| Password validation | Registration requires at least eight characters, a letter, and a number, within the supported bcrypt byte limit. |
| Registration roles | Public registration creates PLAYER accounts even when the request asks for ADMIN. |
| Login | An unknown school ID and an incorrect password receive the same INVALID_CREDENTIALS response. |
| JWT authentication | Successful login returns a signed JWT. Protected requests send Authorization: Bearer followed by the token. |
| Current permissions | The account is read from the database so role changes affect subsequent requests. |
| Role authorization | PLAYER, HOST, and ADMIN have route-specific permissions. Role changes require administrator access. |
| Ownership | Services verify that the caller owns the requested question set or session. |
| Input validation | express-validator checks request values. Controllers use matched, validated data. |
| Gameplay trust boundary | The server determines player identity, points, damage, deadlines, positions, and game endings. |
| Browser access | CORS permits configured origins. Authentication and authorization remain enforced independently. |
| HTTP headers | Helmet supplies security headers. |
| Hub integration | Results require the separate X-Hub-Key credential. |
| Upload validation | One PNG or JPEG cover up to 1 MiB; signatures are checked and filenames are server-generated. |
| Secrets | Local secrets remain in an ignored .env file. Deployment secrets are entered through Render settings. |
| Errors | Clients receive the standard error envelope without internal stack traces. Unexpected errors are logged server-side. |

### First administrator

Production startup runs scripts/create-admin.js.

The script reads ADMIN_SCHOOL_ID and ADMIN_PASSWORD from deployment
settings, creates the configured administrator when absent, and leaves
an existing administrator unchanged.

### Error response format

Errors use:

    {"error":{"code":"ERROR_CODE","message":"Readable explanation"}}

Validation errors can additionally contain field details.

Common statuses are:

- 400: invalid request input.
- 401: missing or invalid authentication.
- 403: insufficient role, ownership, or membership.
- 404: missing route or resource.
- 409: conflict with existing data or gameplay state.
- 413: oversized upload.
- 500: unexpected server failure.

## 5. Quality

Verification uses Jest unit tests, Supertest HTTP tests, Postman collection
runs, migration checks, and the automatic project checker.

### Verified results

| Verification | Recorded result |
|---|---|
| Automatic project checker | 55 passed, 0 failed; all sections A–O passed. |
| Jest | 76 tests passed across 13 files. |
| Source line coverage | 94.71%, measured by the automatic checker with 76 tests. |
| Main local Postman collection | 193 requests, 699 tests, 0 failures. |
| Live Render smoke collection | 22 requests, 68 tests, 0 failures, 0 errors. |
| Live smoke duration | 7.673 seconds. |
| Live smoke average response time | 252 ms for that run. |
| OpenAPI documentation | 27 documented operations. |
| Live health | API responded with database up. |
| Data dictionary | All eight application tables covered. |
| Portfolio | Five documents and six required diagram images detected. |

The live smoke duration and average response time describe one functional
test run. They are not load-test benchmarks or capacity guarantees.

The completed portfolio passed the automatic checker, including
documentation, deployment, database coverage, and diagram checks.
Manual review remains necessary for document accuracy and rubric items
that are not fully assessed by the checker.

### Verification coverage

The recorded checks cover:

- Migrations on an empty database.
- Migration rollback and rerun.
- Seed loading and repeatability.
- Authentication and role restrictions.
- Question-set ownership and content validation.
- Cover upload handling.
- Session creation, joining, and gameplay.
- Server-calculated scores and player state.
- Natural game completion and tied results.
- Hub authentication and timestamp filtering.
- Allowed and refused browser origins.
- OpenAPI JSON and Swagger UI.
- Live deployment identity and database connectivity.

### Commands

Run Jest:

    npm test

Run coverage:

    npm run test:coverage

Run the complete automatic checker:

    npm run check

The complete checker rebuilds the configured development database.
The Jest setup prepares the separate book_duel_test database.

Generate the API reference:

    npm run docs:api

Generate the data dictionary:

    npm run docs:dictionary

The API reference is generated from the OpenAPI specification.
The dictionary is generated from the actual database schema.

Development notes are in [development-journey.md](development-journey.md).
Screenshots are stored in the evidence directory.

### Answer-submission sequence

![Book Duel answer-submission sequence](diagrams/sequence.png)

### Gameplay activity

![Book Duel gameplay activity](diagrams/activity.png)

## 6. Deployment

### Public addresses

| Resource | Address |
|---|---|
| Live API | https://book-duel-rylezy.onrender.com/api/v1 |
| Health | https://book-duel-rylezy.onrender.com/api/v1/health |
| Game information | https://book-duel-rylezy.onrender.com/api/v1/game-info |
| Swagger UI | https://book-duel-rylezy.onrender.com/api/v1/docs/ |
| OpenAPI JSON | https://book-duel-rylezy.onrender.com/api/v1/openapi.json |

The deployment uses a Render Blueprint containing a Node.js web service
and PostgreSQL database. The configuration is versioned in render.yaml.

### Build and startup

Build command:

    npm ci

Start command:

    npm run start:render

The startup sequence is:

1. Run database migrations.
2. Create the configured administrator when absent.
3. Start src/server.js.

Production startup does not load demonstration seed data.

Render supplies the listening port. DATABASE_URL supplies the database
connection.

### Environment settings

| Setting | Purpose |
|---|---|
| NODE_ENV | Selects the application environment. |
| DATABASE_URL | Supplies the deployment database connection. |
| DB_SSL | Controls the configured database TLS behavior. |
| JWT_SECRET | Signs and verifies JWTs. |
| JWT_EXPIRES_IN | Configures token duration. |
| HUB_API_KEY | Protects Hub results. |
| CORS_ORIGINS | Lists permitted browser origins. |
| ADMIN_SCHOOL_ID | Identifies the initial administrator. |
| ADMIN_PASSWORD | Supplies the initial administrator's password. |

Credentials and secret values are entered in Render and are excluded
from repository documentation.

### Deployment verification

The deployed health endpoint returned database up.
The live administrator login and host promotion succeeded.

The live smoke collection created a host, two players, a question set,
a question, and a session. Both players answered and completed the game.
The final leaderboard showed shared first place, and the Hub results
included the completed session.

### Hosting limitations

The free Render web service can sleep after fifteen minutes without
inbound traffic. Waking it can take about one minute.

Its filesystem is ephemeral. Uploaded cover files can disappear after
restart, redeployment, or spin-down while their paths remain stored in
PostgreSQL. Durable image storage is future work.

Free Render PostgreSQL expires thirty days after creation.
The expiry shown in Render must be checked before demonstrations
and submission.

Hosting reference:
https://render.com/docs/free

## 7. Decisions and their reasons

| Decision | Reason | Alternative considered | Accepted cost |
|---|---|---|---|
| PostgreSQL with migrations | Relationships, constraints, and repeatable setup support consistent game data. | Unstructured file storage. | Requires database configuration and migration management. |
| Layered Express application | Separates HTTP handling, business rules, and persistence for review and testing. | Put all application logic in route handlers. | More files and explicit delegation. |
| JWT authentication | Supports authenticated API clients without an in-memory login-session store. | Server-managed login sessions. | The current build has no refresh-token flow or token-revocation logout endpoint. |
| Database-backed role checks | Role changes affect subsequent requests. | Trust the role originally embedded in a token until expiry. | Protected requests require an account lookup. |
| Separate player seats | Keeps session-specific nickname, HP, and score separate from persistent account identity. | Store gameplay state directly on users. | Additional relationships and joins. |
| Server-calculated scores | Clients cannot award themselves points or determine damage. | Accept client-calculated scores. | Requires gameplay service logic and transaction tests. |
| Freeze question sets once used | Preserves the content referenced by existing sessions. | Permit editing shared content after use. | Hosts need another set when changing used content. |
| Transactional gameplay writes | Answer records and score and HP changes succeed together. | Perform independent writes. | Transaction and locking behavior require additional care and testing. |
| Local cover storage for SE1 | Provides a straightforward upload implementation. | Integrate external object storage immediately. | Free hosting does not preserve uploaded files reliably. |
| OpenAPI-based reference generation | Swagger and the API reference share one documentation source. | Maintain separate endpoint documentation manually. | The specification must be updated when API behavior changes. |
| HTTP-based gameplay updates | Uses the existing request-response API for the initial backend. | Introduce WebSocket events immediately. | The frontend needs controlled polling, and hosts trigger round progression. |