# Book Duel API

Backend API for Book Duel, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Zirek Ryle D. Gernale (GitHub: rylezy), BSCS 3-1
- Group and game concept: Group 1

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git,   on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/rylezy/book-duel-api.git
cd %USERPROFILE%\Documents
cd book-duel-api
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |

##  Endpoints (Hub Contract v1.3).

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |

## What "completed" means in my game

A player completed the game if the game had at least one non-voided round and the player submitted a choice in every non-voided round. A player who was eliminated early, or who skipped a round, is not completed. A game with no rounds played has no completed players.

## Tables

1. users
2. question_sets
3. questions
4. choices
5. sessions
6. session_players
7. rounds
8. answers

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm run check | Runs the same automatic check that GitHub runs after every push |

## Endpoints (Week 11)

Log in through POST /api/v1/auth/login, then send the returned token as Authorization: Bearer <token> on protected requests.


| X-Demo-User | Role | Use |
|---|---|---|
| 2099-0001 | host | Owner of the seeded set |
| 2099-0002 | host | Second host, for owner-rule tests |
| 2099-1001 to 2099-1004 | player | Seated in the seeded ended game |
| 2099-1005 | player | Seated nowhere, for joining |

| Method | Path | Who may call | Success | Errors |
|---|---|---|---|---|
| GET | /question-sets | host | 200 | 401, 403 |
| POST | /question-sets | host | 201 | 400, 401, 403 |
| GET | /question-sets/{id} | host, owner only | 200 | 400, 401, 403, 404 |
| PATCH | /question-sets/{id} | host, owner only | 200 | 400, 401, 403, 404 |
| DELETE | /question-sets/{id} | host, owner only | 204 | 400, 401, 403, 404, 409 QUESTION_SET_IN_USE |
| POST | /sessions | host, owner of the set | 201 | 400, 401, 403, 404 |
| GET | /sessions/{code} | anyone with the code | 200 | 400, 404 |
| PATCH | /sessions/{code} | host of the game | 200 | 400, 401, 403, 404, 409 |
| POST | /sessions/{code}/players | any known account | 201 new seat, 200 rejoin | 400, 401, 404, 409 |
| GET | /sessions/{code}/players | anyone with the code | 200 | 400, 404 |

### Rules

- **Question sets:** the owner is always the caller; a client-sent `host_id` is ignored. A missing set is 404, another host's set is 403.
- **Sessions:** the server makes the six-digit code. Status moves `waiting` to `playing` to `ended`. Ending a game sets `ended_at` and `end_reason` (`host_ended`), and the game then appears in `/results`.
- **Joining, in this order:** known account (401), valid nickname (400), game exists (404), rejoin (200, same seat and score), one game at a time (409 ALREADY_IN_GAME), game not ended (409 SESSION_ENDED), game still waiting (409 SESSION_NOT_JOINABLE), room left (409 SESSION_FULL, maximum 10), nickname free (409 NICKNAME_TAKEN, enforced by the database).

### Differences from the lecture slides

- Statuses are `waiting`, `playing`, `ended` (slides: LOBBY, RUNNING, CLOSED).
- Roles are PLAYER, HOST, and ADMIN. Registration always creates a PLAYER account; an administrator can change account roles.
- The code field is `join_code` and the set key is `question_set_id`.
- Nickname is 2 to 20 characters, question set title is 3 to 80.
- Maximum 10 players per game, a constant in `player.service.js`.

### Errors

Every error uses one shape:

    { "error": { "code": "SESSION_FULL", "message": "This game is full." } }

Validation errors also include a `details` list.

## Tests

The Postman collection is in `/postman`. Run `npm run db:reset`, then run the collection.

## Tests
| School ID | Role |
|---|---|
| `2099-9000` | ADMIN |
| `2099-0001` | HOST |
| `2099-0002` | HOST |
| `2099-1001` through `2099-1005` | PLAYER |


## Book Duel gameplay rules

- A game supports 1–10 players.
- The host can start after at least one question and one player exist.
- Players start with 5 HP.
- Questions run in their stored position order.
- The server stores each round's started_at and deadline_at.
- A correct answer before the deadline earns 100 points.
- A wrong answer earns 0 points and removes 1 HP.
- A missing answer earns 0 points and removes up to 2 HP when
  the expired round closes. HP cannot fall below zero.
- Answers arriving at or after the deadline are rejected.
- Players with zero HP are eliminated and cannot answer again.
- Answer requests contain only question_id and choice_id.
- One answer is allowed per player per round.
- The current-question response never includes is_correct.
- Answer insertion, score increment and HP changes use one transaction.
- Gameplay transactions lock the session to serialize concurrent writes.

### Host controls

PATCH /sessions/:code accepts one of:

- {"status":"playing"} to start the first round.
- {"current_position":2} to advance to round two.
- {"status":"ended"} to close the game.

current_position is the one-based round number, not a question ID.
The host cannot skip rounds. Advancement requires all remaining
players to answer or the round deadline to pass.

When advancing, a game with multiple players ends if at most one
player remains alive. Otherwise, the next question opens.

After the last question, the host closes the game. A completed
last round produces the questions_ran_out ending.

Ending before the remaining answers or deadline voids the unfinished
round and records host_ended. A host-aborted game has no winners.

### Results and rankings

Leaderboards sort by score. Equal scores share a rank, using
competition ranking: 1, 2, 2, 4.

For a natural ending, surviving players with the highest score
are winners. Tied surviving leaders can share the win.

A player is completed in Hub results when:
1. The game ended through questions_ran_out or last_player_standing.
2. At least one nonvoid round exists.
3. The player submitted an answer in every nonvoid round issued
   during that game.

Wrong submitted answers count toward completion. Timeout records
do not. A host-aborted game does not mark players as completed.


## Running the tests

- Run `npm test` for unit and API tests.
- Run `npm run test:coverage` for tests with coverage.

Jest uses NODE_ENV=test. Global setup creates and rebuilds
the separate database ending in _test, applies migrations,
and loads the test seed data.

Unit tests mock repositories to check service rules without
database queries. API tests use Supertest and the test
database to check authentication, permissions, validation,
question banks, uploads, sessions, players and gameplay.

The suite includes deadline boundaries, duplicate answers,
shared ranks and completed Hub results.

The minimum required line coverage is 60%.
The HTML coverage report is at coverage/lcov-report/index.html.

## Live API

Live API: https://book-duel-rylezy.onrender.com/api/v1

- Health: https://book-duel-rylezy.onrender.com/api/v1/health
- Swagger UI: https://book-duel-rylezy.onrender.com/api/v1/docs/
- OpenAPI JSON: https://book-duel-rylezy.onrender.com/api/v1/openapi.json

[![Automatic check](https://github.com/rylezy/book-duel-api/actions/workflows/check.yml/badge.svg)](https://github.com/rylezy/book-duel-api/actions/workflows/check.yml)

## Deploying to Render

The repository includes `render.yaml` for deploying the Node.js API
and its PostgreSQL database through a Render Blueprint.

1. Merge the intended changes into `main`.
2. In Render, select New → Blueprint and connect this repository.
3. Select branch `main` and Blueprint path `render.yaml`.
4. Enter HUB_API_KEY, CORS_ORIGINS, ADMIN_SCHOOL_ID, and ADMIN_PASSWORD.
5. Deploy the Blueprint and inspect the service logs.
6. Open the live health endpoint and confirm that database is "up".

Render supplies the database connection through DATABASE_URL.
The configured startup command is:

    npm run start:render

This runs migrations, creates the first administrator when absent,
and starts the API. An existing administrator remains unchanged.
Production startup does not load demonstration seed data.

Use the administrator credentials entered in Render to log in.
New registrations receive PLAYER access; an administrator promotes
the intended host account.

### Live deployment verification

The separate Render smoke collection performs 22 requests covering
administrator login, registration, host promotion, question creation,
session creation, two-player gameplay, leaderboard results, and Hub
authentication.

Verified result: 68 tests passed, 0 failed, 0 errors.

Run the collection with these private environment variables:

- liveAdminSchoolId
- liveAdminPassword
- liveHubKey

Each run creates fresh demonstration accounts and one completed game.

## SE1 portfolio

- [Technical specification](docs/technical-spec.md)
- [Data dictionary](docs/data-dictionary.md)
- [API reference](docs/api-reference.md)
- [User guide](docs/user-guide.md)
- [SE2 frontend handoff](docs/se2-handoff.md)
- [Diagrams and editable sources](docs/diagrams/README.md)
- [Development journey](docs/development-journey.md)
- [Changelog](CHANGELOG.md)