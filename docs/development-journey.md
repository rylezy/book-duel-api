# Development journey: Book Duel API

Student: Zirek Ryle D. Gernale  
Section: BSCS 3-1  
Group: Group1  
Repository: https://github.com/rylezy/book-duel-api

Entries follow milestone order, with later updates below earlier work.
Week numbers refer to the module milestones.

Historical test results describe the project at that checkpoint.
They are retained even when later work resolved the failures.

## M1 — Accounts, passwords, and tokens

Module week: 12  
Recorded work date: 2026-11-25  
Branch: feature/auth  
Status: Completed  
Time spent: Not recorded.

### Goal

Replace temporary X-Demo-User authentication with registered accounts,
hashed passwords, JWT login, and role-based permissions.

### What I built

1. Integrated the Weeks 12–18 kit with the existing project.
2. Combined the user model and user repository functionality.
3. Installed the required authentication, upload, security,
   documentation, and testing packages.
4. Moved sequelize-cli into regular dependencies for deployment.
5. Configured JWT settings, bcrypt rounds, and CORS origins.
6. Updated .env.example and .gitignore while excluding .env from Git.
7. Added a migration aligning the users table with authentication.
8. Added demonstration accounts with working password hashes and roles.
9. Added registration, login, and current-account endpoints.
10. Added administrator account listing and role changes.
11. Updated protected routes to use token authentication.
12. Consolidated the Postman collection and added authentication tests.

### Endpoints

All paths are relative to /api/v1.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /auth/register | Register a PLAYER account. |
| POST | /auth/login | Verify credentials and issue a JWT. |
| GET | /auth/me | Return the authenticated account. |
| GET | /users | Allow administrators to list accounts. |
| PATCH | /users/{userId}/role | Allow administrators to change another account's role. |

### Problems and resolutions

#### Database did not exist

The checker reported that database book_duel did not exist.

In pgAdmin, book_duel was initially a schema inside the postgres database.
I created the separate book_duel database and used migrations to create
the project tables.

#### Existing user-table rules differed

The earlier table required a username and used different role conventions.
I added a compatibility migration rather than rewriting the original
migration history.

#### Multiple Postman collections

The checker found three collection exports.
I consolidated the requests into one collection and updated protected
requests to use Bearer tokens.

### Decisions and tradeoffs

- Registration always creates PLAYER accounts.
  An administrator must promote hosts and other administrators.
- JWTs identify callers, so clients must send tokens and handle expiration.
- Explicit public account fields prevent password hashes from being returned.
- Wrong passwords and unknown school IDs receive the same login error.
- Compatibility changes use additional migrations, preserving project history.

### Actual verification

At this checkpoint:

- Automatic checker: 39 passed, 11 failed.
- Sections A–I passed.
- Remaining failures concerned unfinished work in J–O.
- Postman collection: 62 requests, 215 tests, 0 failures.

Authentication checks verified PLAYER registration, bcrypt storage,
safe account responses, duplicate-account handling, login, current-account
retrieval, and rejection of missing or modified tokens.

The collection also checked permissions, self-role-change protection,
and changed permissions taking effect with an existing token.

### Evidence

- Recorded terminal and Postman results.
- Authentication collection commit: 0e90959.
- Additional implementation commit hashes and PR URLs were not recorded
  in this journal.

### Design changes

The users table and endpoint contract gained authentication and
administrator role support. These changes were later reflected in the
portfolio documents and diagrams.

### What I learned

Authentication identifies the caller. Authorization determines what that
caller may do. Missing or invalid authentication receives 401;
insufficient permission receives 403.

## M2 — Question bank, lists, and covers

Module week: 13  
Recorded work dates: 2026-11-26 through 2026-11-30  
Branch: feature/question-bank  
Status: Completed  
Time spent: Not recorded.

### Goal

Complete host-owned question authoring, list queries, question choices,
and cover uploads while preserving ownership and historical game content.

### What I built

1. Added shared pagination and supported sorting validation.
2. Added question-set search and combined subject and grade-level filters.
3. Used findAndCountAll for paginated list queries.
4. Restricted question-set lists to the authenticated host.
5. Returned list responses using data and meta.
6. Added stable identifier tie-breakers to sorting.
7. Added administrator user-list search, role filtering, and pagination.
8. Added player-list search, elimination filtering, sorting, and pagination.
9. Added Question and Choice models for the existing tables.
10. Connected question sets, questions, and choices through associations.
11. Added question create, list, read, update, and delete endpoints.
12. Added GET /question-sets/{id}?include=questions.
13. Validated question types, choice counts, and exactly one correct choice.
14. Assigned question and choice positions on the server.
15. Saved question and choice changes transactionally.
16. Blocked changes to sets already referenced by sessions.
17. Added PNG and JPEG cover uploads with a 1 MiB limit.
18. Generated cover filenames on the server and removed replaced files.

### Problems and resolutions

#### Port conflict

The API reported EADDRINUSE because port 3001 was already occupied.

The exact process-cleanup action was not recorded.
Subsequent successful Postman runs confirmed that API access was restored.

#### List tests failed

An intermediate Postman run showed:

- 257 assertions.
- 253 passed.
- 4 failed.
- 0 runner errors.

Failures concerned page two, search, combined filters, and descending
sorting. I corrected the list implementation and test setup before
continuing to the completed question-bank collection.

The earlier draft entry claiming 271 requests and 271 failures was
inconsistent with the recorded evidence and is not used as a test result.

#### Question setup failed

Question creation failures caused later requests to use null question IDs.

The include request also failed because getIncludedSet was not exported
from the question service. I updated the service and its exports.

#### Cover attachment was missing

The upload test returned COVER_REQUIRED.

I corrected the Postman attachment, selected one image, and used
Postman's automatically generated multipart Content-Type header.

The exported collection also needed project-relative fixture paths so
uploads worked in the automatic fresh-database run.

### Decisions and tradeoffs

- List limits are capped at fifty records.
- Sorting uses an allowlist rather than arbitrary client-selected columns.
- Ownership comes from the authenticated account.
- Question positions and choice positions are server-assigned.
- Choices are managed through question create and update requests.
- Replacing choices requires the complete array and creates new choice IDs.
- Used sets are protected from changes to preserve game history.

### Actual verification

Final question-bank collection:

- Requests: 156.
- Passed assertions: 581.
- Failed assertions: 0.
- Runner errors: 0.
- Iterations: 1.

The automatic check confirmed section I passed on a fresh database:

- 156 requests.
- 581 tests.
- 0 failures.

The model-load check returned:

- Question table: questions.
- Choice table: choices.
- QuestionSet associations included questions.
- Question associations included choices.

### Evidence

- Postman run screenshots and recorded terminal output.
- Fresh-database section I output.

Separate final counts for the earlier user-list and player-list substeps
were not recorded. Their behavior was subsequently included in the
passing consolidated collection.

### Design changes

List endpoints gained pagination metadata and supported query parameters.
Question authoring gained nested choice handling and eager loading.
Question sets gained cover_url through a migration.

### What I learned

An early failed setup request can cause many later failures.
I need to inspect the first failing request before changing downstream tests.

Multipart uploads also depend on the attached file, form-field name,
and correctly generated request headers.

## M3 — Gameplay

Module week: 13  
Recorded work date: 2026-11-30  
Branch: feature/gameplay  
Status: Completed  
Time spent: Not recorded.

### Goal

Implement a complete playable session with timed rounds, answers,
server-controlled scores and HP, progression, and final results.

### What I built

- Round and Answer models for the existing tables.
- Current-question retrieval with correctness hidden.
- Answer submission accepting only question_id and choice_id.
- Server-controlled deadline checks, scoring, and damage.
- Duplicate-answer and eliminated-player protection.
- Transactional answer, score, and HP updates.
- Session locking for gameplay writes.
- Sequential round advancement.
- Natural and host-triggered ending rules.
- A leaderboard with shared ranks.
- Hub completion calculated from rounds and submitted answers.

### Problem and resolution

Gameplay requests returned NOT_FOUND because the new endpoints were
missing from session.routes.js.

I registered the gameplay routes and restarted the API.

### Decisions and tradeoffs

The client submits a choice, while the server calculates the result.
This requires more backend logic but prevents client-awarded points.

Gameplay writes use transactions so answer records and player state
cannot be partially saved.

Host-triggered progression keeps the initial implementation within the
HTTP API. Automatic scheduling and real-time events remain future work.

### Actual verification

Final Postman run:

- Requests: 193.
- Passed assertions: 699.
- Failed assertions: 0.
- Runner errors: 0.

Fresh-database checkpoint:

- Section I passed: 193 requests, 699 tests, 0 failures.
- Section J passed: game 495052 had two completed players.
- ReaderOne and ReaderTwo shared rank 1.
- Overall checker: 40 passed, 10 failed.

The remaining failures at that checkpoint concerned automated tests,
CORS, API documentation, deployment, and portfolio work.

### Evidence

- Gameplay implementation commit: e9685ca.
- docs/evidence/m3-postman-pass.png.
- Recorded section I and J checker output.

### Design changes

The implemented session flow now includes current-question retrieval,
answers, round progression, HP effects, and final ranking.

The completion rule distinguishes submitted wrong answers from timeout
records and excludes early host-ended games.

### What I learned

A successful answer requires coordinated checks of account membership,
session state, the current round, selected choice, deadline, and prior
submission. Testing isolated endpoints is insufficient without also
playing a complete game.

## M4 — Automated tests and server preparation

Module week: 14  
Recorded work date: 2026-11-30  
Branches: feature/deploy-prep and feature/tests  
Status: Completed  
Time spent: Not recorded.

### Goal

Prepare the application for deployment and verify backend behavior using
unit tests, HTTP tests, and measured coverage.

### Server preparation

- Configured CORS, Helmet, and proxy support.
- Added DATABASE_URL support and optional database SSL configuration.
- Configured production startup to run migrations and administrator setup.
- Kept demonstration seeders outside production startup.
- Replaced Render Blueprint placeholders with project-specific values.

### Production rehearsal

I rehearsed startup using:

- Separate database: book_duel_rehearsal.
- NODE_ENV: production.
- Database connection through DATABASE_URL.
- Port: 3002.

Observed results:

- Migrations ran on the empty database.
- The administrator was created.
- Health returned 200 with database up.
- Administrator login returned 200 with role ADMIN.
- A second startup ran no new migrations.
- The existing administrator remained unchanged.

Actual Render deployment had not yet occurred at this checkpoint.

### Automated tests

I added unit tests with mocked repositories and Supertest API tests for
authentication, accounts, question banks, uploads, sessions, players,
gameplay, scoring, and Hub behavior.

Global setup rebuilds the separate book_duel_test database using
migrations and demonstration seed data.

### Actual coverage checkpoint

Recorded npm run test:coverage results:

| Measurement | Result |
|---|---|
| Test suites | 12 passed. |
| Tests | 71 passed. |
| Statement coverage | 93.59%. |
| Branch coverage | 77.63%. |
| Function coverage | 96.87%. |
| Line coverage | 93.55%. |

The automatic checker confirmed:

- All section K testing checks passed.
- Both section L CORS checks passed.
- 71 tests across 12 files.
- 93.55% line coverage.
- Overall: 45 passed, 8 failed.
- Remaining failures: M, N, and O.

### Evidence

- Recorded Jest and coverage output.
- Production-rehearsal terminal and health results.
- Administrator login and repeated-startup results.

### Decisions and learning

A separate test database allows repeatable integration tests without
using the normal development database.

Mocked unit tests isolate service rules, while HTTP tests verify the
middleware, routes, validation, and database integration together.

Coverage helps identify untested code, but passing coverage alone does
not prove every business rule is correct.

## M5 — API documentation and deployment

Module week: 15  
Recorded work dates: 2026-11-30 through 2026-12-01  
Branches: feature/api-docs and feature/deploy  
Status: Completed  
Time spent: Not recorded.

### API documentation

- Published Swagger UI at /api/v1/docs/.
- Published OpenAPI JSON at /api/v1/openapi.json.
- Replaced template identities and descriptions.
- Documented 27 operations.
- Added request and response schemas.
- Documented JWT and Hub authentication separately.
- Documented cover uploads and gameplay rules.
- Added five documentation tests.

The documentation tests cover metadata, operation completeness,
internal references, authentication schemes, and public Swagger access.

### Documentation verification

- Jest: 76 tests passed across 13 suites.
- Documentation checker checkpoint: 48 passed, 5 failed.
- All section M documentation checks passed.
- Remaining failures concerned the live README entry and portfolio work.

### Live deployment

Deployed the Node.js API and PostgreSQL database using the Render Blueprint.

Live API:
https://book-duel-rylezy.onrender.com/api/v1

Swagger UI:
https://book-duel-rylezy.onrender.com/api/v1/docs/

I verified the health endpoint, administrator login, and administrator
promotion of a registered PLAYER to HOST.

### Problems and resolutions

#### Root URL returned NOT_FOUND

Opening the service root returned a structured NOT_FOUND response.

The application routes are under /api/v1. I used /api/v1/health and
/api/v1/docs/ to verify the deployment.

#### Live collection stopped before sending requests

The first live collection run stopped before completing its first request.

I populated the required variables in the selected Postman environment:

- liveBaseUrl.
- liveAdminSchoolId.
- liveAdminPassword.
- liveHubKey.

The next run completed successfully.

### Actual live verification — 2026-12-01

The separate Render smoke collection created a demonstration host,
two players, a question set, one question, and a session.

Both players answered and completed the game naturally.
The leaderboard showed shared first place.
Hub results included the completed game.
Requests without the Hub key were rejected.

| Measurement | Result |
|---|---|
| Requests | 22. |
| Passed assertions | 68. |
| Failed assertions | 0. |
| Runner errors | 0. |
| Duration | 7.673 seconds. |
| Average response time | 252 ms. |

The timing describes one functional run, not a load-test benchmark.

### Evidence

- Live Postman run screenshot.
- Recorded health and administrator-login results.
- Deployment instructions and public links in README.md.

### Decisions and learning

Live testing uses its own environment values because local seed accounts
are not automatically installed in production.

The Hub key and administrator credentials remain private.
The browser frontend must not contain the Hub key.

## M6 — SE1 portfolio and release preparation

Module week: 16  
Recorded work date: 2026-12-01  
Portfolio branch: feature/portfolio  
Status: Completed; v1.0.0 release published.
Time spent: Not recorded.

### Goal

Document the implemented system, provide supporting diagrams, and prepare
the verified backend for its SE1 release.

### Documents completed

- docs/technical-spec.md.
- docs/data-dictionary.md.
- docs/api-reference.md.
- docs/user-guide.md.
- docs/se2-handoff.md.

I generated the API reference from OpenAPI and the dictionary from the
actual database.

I corrected the API-reference generator to recognize inherited
authentication requirements.

The technical specification records the architecture, security,
database rules, verification results, deployment, and design tradeoffs.

The user guide describes tasks by role.
The SE2 handoff maps planned screens to existing endpoints and records
known limitations and prioritized frontend work.

### Diagrams completed

Exported six PNG diagrams with editable PlantUML sources:

- Use case.
- Class.
- Sequence.
- Activity.
- Entity relationship.
- Architecture.

The first use-case export was too wide to read comfortably.
I grouped its actions and changed the layout.

I also corrected the activity diagram's failed-start path so retrying
does not incorrectly terminate the activity.

### Repository documentation

- Added portfolio links to README.md.
- Added the diagram index.
- Prepared the changelog.
- Updated the technical specification with verified results.
- Recorded known hosting and authentication limitations.

### Actual automatic-check result

| Verification | Result |
|---|---|
| Complete checker | 55 passed, 0 failed. |
| Jest | 76 passing tests across 13 files. |
| Source line coverage | 94.71%. |
| Main Postman collection | 193 requests, 699 tests, 0 failures. |
| OpenAPI | 27 operations. |
| Live health | Database up. |
| Live identity | Developer rylezy. |
| Data dictionary | Eight application tables covered. |
| Portfolio documents | All five detected. |
| Diagram images | All six detected. |

### Demonstration identity review

After the full automatic-check checkpoint, I reviewed the remaining kit
demonstration nicknames.

I changed:

- Rina to PageKnight.
- Dale to NovelScout.
- Pao to VerseMage.
- Lia to QuietReader.

I updated both player records and their answer references in the seeder.
School IDs, scores, HP, ties, and completion behavior were preserved.

A follow-up Git search found no remaining old nickname references in
the searched project files. I also confirmed that the checks still passed.

These old names remain in this historical entry to explain the change.

### Release preparation

The package version was confirmed as 1.0.0.
After fetching remote tags, no v1.0.0 tag was listed.

The working-tree review also identified deletion of the disabled
docs.api.test.js.later template. The active documentation tests had
already been included in the passing suite.

The changelog and template cleanup are being prepared for the release.
Tag creation and GitHub release publication have not yet been confirmed
in this journal.

### What I learned

The automatic checker verifies important requirements, but manual review
still matters for readable diagrams, accurate documents, and project-specific
demonstration content.

Documentation must describe the implemented system and distinguish actual
verification results from planned work.

### Release confirmation

- Published release: v1.0.0.
- Release commit: 65f1919.
- Release link: https://github.com/rylezy/book-duel-api/releases/tag/v1.0.0
- Main-branch GitHub Actions run #42 succeeded with 26 checks covering A–G.
- The separate local checker recorded 55 passed checks covering A–O.

## M7 — Test report

- Date worked: 2026-12-01.
- Branch: feature/test-report.
- Status: In progress; final review and PDF export remain.
- Status: Report finalized and merged through PR #12; v1.0.1 release preparation is in progress.
- Report PR: https://github.com/rylezy/book-duel-api/pull/12
- Report commits: 675c664 and a544b10.

### Work completed

Updated the report with a Jest mock and assertion, main-branch
GitHub Actions evidence, live Render results, confirmed live player
accounts, and a conclusion describing readiness and remaining risks.

### Problem and resolution

The original CI evidence showed the release-tag run. I captured
main-branch run #42 for commit 65f1919 and updated the report.
Its 26 checks cover A–G; the 55-check local result is recorded
separately and is not presented as GitHub Actions evidence.

### Decision and reason

I retained existing valid test evidence and collected the missing
live results response. This avoided repeating completed tests while
making the deployment evidence clearer.

### AI assistance

I used ChatGPT to review the rubric, identify documentation gaps,
and help draft revisions. I reviewed the suggested changes against
my code and recorded evidence.

### Remaining work
Publish v1.0.1 after the release branch passes its check and is
merged, verify the deployed version, and submit the final deliverables.