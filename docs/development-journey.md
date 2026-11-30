# Development journey: Book Duel API

Student: Zirek Ryle D. Gernale  
Section: BSCS 3-1  
Group: Group 1

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens

- Dates worked: 2026-11-25
- Time spent: [enter actual hours]
- Branch: feature/auth

- Goal:
Replace the temporary X-Demo-User authentication with real accounts,
hashed passwords, JWT login, and role-based permissions.

- What I built: 
1. Installed the Weeks 12–18 kit and combined the user model and user repository.
2. Installed the required packages and moved sequelize-cli into regular dependencies.
3. Configured JWT settings, bcrypt rounds, and CORS origins in env.js.
4. Updated .env.example and .gitignore while keeping .env outside Git.
5. Created the separate book_duel database and verified that migrations and seeders worked.
6. Added a migration to align the existing users table with the authentication model.
7. Added a new seeder with working demo password hashes, uppercase roles, and an ADMIN account.
8. Added registration, login, and role-change validators.
9. Built authentication services, controllers, and routes.
10. Added ADMIN-only account listing and role changes.
11. Updated existing HOST guards to use uppercase roles.
12. Combined the Postman exports into one collection and replaced normal X-Demo-User requests with Bearer tokens.

- Endpoints completed

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register a PLAYER account |
| POST | /auth/login | Verify credentials and issue a JWT |
| GET | /auth/me | Return the authenticated account |
| GET | /users | Allow ADMIN accounts to list users |
| PATCH | /users/:id/role | Allow ADMIN accounts to change another user's role |

- Evidence

- Pull request: [paste the actual authentication PR link]
- Collection commit: 0e90959
- Authentication implementation commit: [paste actual hash]
- Database or demo-account commit: [paste actual hash]

- Problems I hit and how I solved them

**Missing database**

The checker reported that database "book_duel" did not exist. In pgAdmin,
book_duel was a schema inside the postgres database. I created a separate
book_duel database and let the migrations create the project tables.

**User-table differences**

The original table required a username and accepted only lowercase host
and player roles. These rules differed from the kit's account model.
I added a new migration instead of rewriting the original migration.
The new role constraint also accepts the original lowercase seed values.

**Multiple Postman collections**

Check I found three collection JSON files. I kept one updated collection,
added token-saving login requests, and converted the existing protected
requests to Bearer authentication.

- Decisions I made and why

- I used JWT Bearer tokens to identify callers. Clients must now send
  the token and handle its expiration.
- I made registration always assign PLAYER. Only an administrator can
  promote an account.
- I used an explicit list of public user fields to prevent password
  hashes from appearing in responses. New public fields must be added
  to that list deliberately.
- I kept the original migrations and seeder and added new files for
  compatibility changes.
- I used the same login error for a wrong password and an unknown account.

- Actual validation results

The local npm run check result was:

- 39 checks passed.
- 11 checks failed.
- Checks A–I passed.
- Remaining failures were under J–O, covering unfinished milestones.

The collection result reported by the checker was:

- 62 requests.
- 215 tests.
- 0 failed tests.

The successful checks confirmed registration as PLAYER, bcrypt storage,
safe account responses, duplicate-account handling, token login,
protected account details, and rejection of missing or changed tokens.

The collection also tested account permissions, self-role-change
protection, and role changes taking effect with an existing token.

- Changes to my design set

The users table was adjusted for the authentication model and ADMIN role.
The endpoint contract gained authentication and account-management routes.

The data dictionary, endpoint documentation, and diagrams must reflect
these changes when the portfolio is updated.

- What I would explain to a classmate

Authentication identifies the caller, while authorization determines
what the caller may do. A missing or invalid login receives 401.
A logged-in account without the required permission receives 403.

## M2 · The question bank

- Dates worked: 2026-11-26
- Time spent: [enter actual hours]
- Branch: feature/question-bank
- Status: In progress

- Goal

Add pagination, search, filtering, and controlled sorting to the
question-set list while preserving ownership restrictions.

- What I built

1. Updated the shared query validators for page, limit, sort, and order.
2. Added question-set search and filter validation.
3. Changed the repository to use findAndCountAll.
4. Added case-insensitive search across question-set text fields.
5. Added subject and grade-level filters.
6. Restricted every list query to the logged-in host.
7. Updated the service, controller, and route to accept validated options.
8. Changed list responses to a data and meta envelope.
9. Added a unique-ID tie-breaker to keep sorted pages stable.

- Evidence

- List implementation commit: [paste actual commit hash]
- Pull request: Pending while this milestone is in progress.
- Manual evidence: [identify saved Postman responses or screenshots]

- Problem I hit

The API could not start because port 3001 was already in use.
Node reported EADDRINUSE.

- How I solved it

[Record the action you actually took to resolve the port conflict,
then note that you resumed testing in Postman.]

- Decisions I made and why

- I limited each page to 50 records to keep responses manageable.
  Larger lists require additional requests.
- I allowed sorting only by question_set_id, title, or created_at.
  Adding another sortable column requires updating the validator.
- I kept host_id controlled by the authenticated account so search
  and filter options cannot expose another host's question sets.
- I returned the total matching count separately from the current page.

- Manual Postman results

Testing was performed in Postman. Complete the Actual result column
using the responses you observed.

| Test | Expected result | Actual result |
|---|---|---|
| page=1&limit=1 | 200; at most one set with page metadata | [record actual result] |
| q=Literature | 200; matching sets belonging to the host | [record actual result] |
| subject=Literature&grade_level=College | 200; sets matching both filters | [record actual result] |
| sort=title&order=desc | 200; titles in descending order | [record actual result] |
| q=does_not_exist | 200; empty data, total 0, pages 0 | [record actual result] |
| sort=password_hash | 400 VALIDATION_FAILED | [record actual result] |
| page=0 | 400 VALIDATION_FAILED | [record actual result] |
| limit=51 | 400 VALIDATION_FAILED | [record actual result] |

Latest npm run check result after these changes:
[paste the actual summary and identify any unexpected failures]

- Changes to my design set

GET /question-sets now accepts page, limit, q, subject, grade_level,
sort, and order.

Its list response now contains data and meta. No new database tables
were added in this step. The API documentation must reflect this contract.

- What I would explain to a classmate

With page=2 and limit=10, the API skips the first ten matching records.
The data array contains the requested page, while meta.total counts
all matching records belonging to that host.

- Question-set list tests

- Added saved Postman tests for page one, page two, search,
  combined filters, descending sorting, and empty results.
- Added rejection tests for an invalid sort column, page zero,
  and a limit above 50.
- Updated the test question set with searchable text and filter fields.
- Postman Runner: 271 requests, 271 passed assertions, 271 failures.
- npm run check: 39 passed, 11 failed.
- Evidence: ___.

- Administrator user list

- Added pagination to GET /api/v1/users.
- Added search by school ID, full name, and email.
- Added role filtering and allowed sorting fields.
- Changed the response to { data, meta }.
- Kept administrator permission checks before validation.
- Updated the collection with 14 user-list requests.
- Fixed collection ordering so setup runs before list tests.
- Postman Runner: ___ requests, ___ passed assertions, ___ failures.
- npm run check: ___ passed, ___ failed.

- Session player list

- Added pagination to GET /api/v1/sessions/:code/players.
- Added nickname search and elimination filtering.
- Added allowed sorting fields with a stable player-ID tie-breaker.
- Changed the response to { data, meta }.
- Limited each list to players from the requested session.
- Updated Postman P07 and added player-list tests.
- Postman Runner: ___ requests, ___ passed assertions, ___ failures.
- npm run check: ___ passed, ___ failed.

- Question and choice models

- Added models for the existing questions and choices tables.
- Connected question sets to questions, and questions to choices.
- Model-load check result: ___.

- Questions and choices

- Added question create, list, read, edit, and delete endpoints.
- Added pagination, text search, type filtering, and allowed sorting.
- Added GET /question-sets/:id?include=questions.
- Required exactly one correct choice.
- Required four choices for multiple choice and two for true/false.
- Saved question and choice changes in one transaction.
- Blocked changes after a session references the question set.
- Checked ownership before reading or changing another host's questions.
- Added 34 Postman requests.

Design decision:
Choices are managed through the question create/edit endpoints.
Changing choices requires the complete array and generates new choice IDs.
This keeps each saved question valid.

Actual results:
- Postman Runner: ___ requests, ___ passed assertions, ___ failures.
- npm run check: ___ passed, ___ failed.

### November 30, 2026 — Week 13, M2: Question Bank

I completed the question-bank updates, including server-assigned
question and choice positions, eager loading, and cover uploads.

Cover uploads accept one PNG or JPEG up to 1 MB. The server
generates filenames, stores the cover URL, and removes replaced
covers. Question sets already used by a session reject changes.

During testing, question creation failed and later requests used
null question IDs. The include request also failed because my
question service did not export getIncludedSet. I updated the
service to assign positions and export the required function.

The upload test initially returned COVER_REQUIRED. I corrected
the Postman file attachment, selected one PNG, and enabled
Postman's automatic multipart Content-Type header.

Final Postman run:
- Collection: 156 requests
- Passed assertions: 581
- Failed assertions: 0
- Errors: 0
- Iterations: 1
- Evidence: docs/evidence/m2-postman-pass.png

I learned that an early failed setup request can cause many
later failures, and multipart uploads need both the attached
file and the correct automatically generated header.

Fresh-database verification:
- npm run check, section I: passed
- Requests: 156
- Tests: 581
- Failed: 0

I regenerated the collection using the project-relative upload
fixture paths. The collection now passes both Postman Runner
and the automatic fresh-database check.
## M3 · Gameplay
### November 30, 2026 — Week 13, M3: Gameplay

I implemented current-question retrieval, answer submission,
server-controlled timing and scoring, HP damage, round
advancement, and a leaderboard with shared ranks.

Answer requests accept only question_id and choice_id.
Duplicate answers are rejected. Answers, score increments,
and HP changes are saved in one transaction.

The collection plays a two-question game with two players,
finishes it, and checks that /results includes both players
as completed.

During testing, gameplay requests returned NOT_FOUND because
the new endpoints were missing from session.routes.js.
I registered the routes and restarted the API.

Postman Runner result:
- Collection: 193 requests
- Passed assertions: 699
- Failed assertions: 0
- Errors: 0
- Evidence: docs/evidence/m3-postman-pass.png

Fresh-database verification:
- Section I passed: 193 requests, 699 tests, 0 failed.
- Section J passed: game 495052 had two completed players.
- ReaderOne and ReaderTwo shared rank 1.
- Overall checker: 40 passed, 10 failed.
- Remaining failures concern automated tests, CORS,
  documentation, deployment, and portfolio requirements.

I configured CORS, Helmet, proxy support, DATABASE_URL,
optional database SSL, and production startup.

Production startup runs migrations, creates the first
administrator, and starts the API without running seeders.
Production admin credentials will come from Render's dashboard.

I rehearsed startup using:
- Separate database: book_duel_rehearsal
- NODE_ENV: production
- Connection through DATABASE_URL
- Port: 3002

Results:
- All migrations ran successfully on the empty database.
- The administrator was created.
- GET /api/v1/health returned 200 with database "up".
- Administrator login returned 200 with role ADMIN.
- A second startup ran no new migrations and preserved
  the existing administrator.

I also replaced the Render Blueprint placeholders.
Actual Render deployment is still pending.
## M4 · Automated tests and server preparation
### November 30, 2026 — Week 14, M4: Automated Tests

I added unit tests with mocked repositories and Supertest API
tests for authentication, accounts, question banks, uploads,
sessions, players, and gameplay.

The tests use book_duel_test. Global setup rebuilds this
separate database with migrations and seed data.

Actual npm run test:coverage results:
- Test suites: 12 passed
- Tests: 71 passed
- Statement coverage: 93.59%
- Branch coverage: 77.63%
- Function coverage: 96.87%
- Line coverage: 93.55%
- Evidence: docs/evidence/m4-jest-coverage.txt

These results exceed the requirements of at least 15 passing
tests and 60% line coverage.

Automatic checker verification:
- All section K testing checks passed.
- Both section L CORS checks passed.
- 71 tests across 12 files.
- Line coverage: 93.55%.
- Overall: 45 passed, 8 failed.
- Remaining failures: sections M, N and O.


## M5 · API documentation and deployment

- Published Swagger UI at `/api/v1/docs/`.
- Published OpenAPI JSON at `/api/v1/openapi.json`.
- Documented 27 operations, including authentication, users,
  question sets, questions, cover uploads, sessions, and gameplay.
- Added five documentation tests covering metadata, operation
  completeness, internal references, authentication schemes,
  and public Swagger UI access.

Actual results:
- npm test: 13 test suites passed; 76 tests passed; 0 failed.
- Automatic check before adding documentation tests:
  48 passed; 5 failed. All documentation checks passed.
- Remaining work: live deployment and portfolio documents.

### Week 15 — Live deployment verification — 2026-12-01

- Deployed Book Duel API and PostgreSQL using the Render Blueprint.
- Verified the live API and database through the health endpoint.
- Verified administrator login and promotion of a registered PLAYER to HOST.
- Ran the live Postman smoke collection with 22 requests.
- Both players answered the question and completed the game naturally.
- Verified the tied leaderboard and completed game in Hub results.
- Verified that Hub results reject requests without the Hub key.

Actual result: 68 tests passed, 0 failed, 0 errors.
Runner duration: 7.673 seconds.
Average response time: 252 ms.

Live API: https://book-duel-rylezy.onrender.com/api/v1

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
