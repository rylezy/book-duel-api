# Test Report: Proving My API Works

## 1. Build information

| Item | Value |
|---|---|
| Student | Zirek Ryle D. Gernale |
| Section | BSCS 3-1 |
| Group and game | Group1 — Book Duel |
| GitHub username | rylezy |
| Repository | https://github.com/rylezy/book-duel-api |
| Release tested | v1.0.0 |
| Commit tested | 65f1919 |
| Full commit | 65f1919250ce04ce3bf909bbdcb5ec5bff5df21e |
| Live API | https://book-duel-rylezy.onrender.com/api/v1 |
| Development verification dates | 2026-11-25 through 2026-12-01 |
| Report evidence collection | 2026-12-01 |
| Operating system | Windows 10, build 26300.9974 |
| Node.js | 24.18.0 |
| Local PostgreSQL server | 18.6 |
| Postman | 12.39.1 |
| Newman | 6.2.3 |
| Jest | 30.5.2 |
| Supertest | 7.3.2 |
| Swagger integration package | swagger-ui-express 5.0.1 |
| curl | 8.22.0 |
| Browser | Brave; exact version was not recorded |

The checked-out main branch and release tag v1.0.0 both resolved to
commit 65f1919250ce04ce3bf909bbdcb5ec5bff5df21e.

The PostgreSQL version was read from the local server using
`SHOW server_version`. It does not establish the Render database version.

Report preparation continued on `feature/test-report`. Local Newman
tooling added during report preparation is distinguished from the API
release being evaluated.

## 2. Test plan

### 2.1 Scope

Testing covers registration, login, permissions, question-set and question
authoring, choices, covers, sessions, joining and rejoining, timed answers,
scores, HP, leaderboards, and Hub results. Verification includes successful
operations and rejected requests, migrations and seed repeatability,
CORS, documentation, and the deployed service.

Load testing, the SE2 browser frontend, and long-term hosting durability
are outside this functional-testing scope.

### 2.2 Tools and environments

| Tool | Version or service | Environment | Purpose |
|---|---|---|---|
| Postman manual requests | 12.39.1 | Local API and development database | Send requests individually and inspect responses. |
| Postman Runner and Newman | Postman 12.39.1; Newman 6.2.3 | Local API after database reset | Execute the saved collection and its assertions. |
| Jest unit tests | 30.5.2 | Mocked dependencies and pure functions | Check service rules, ranking, and scoring boundaries. |
| Supertest HTTP tests | 7.3.2 | Express application and book_duel_test | Check middleware, routes, validation, and persistence together. |
| Jest coverage | 30.5.2 | Test environment | Measure statements, branches, functions, and lines. |
| Swagger UI | swagger-ui-express 5.0.1 | Local API | Exercise public and protected operations through the documentation. |
| Browser and curl | Brave; curl 8.22.0 | Local and deployed API | Inspect authentication, CORS headers, malformed JSON, and live responses. |
| GitHub Actions and Render | Hosted services | GitHub runner and deployed API | Verify clean-run checks and deployed behavior. |

A local automatic-check result is not treated as GitHub Actions evidence.
Runner results are automated evidence, while the manual table records
requests sent individually.

### 2.3 Test accounts

These accounts were confirmed in the local seeded database.

| School ID | Role |
|---|---|
| 2099-0001 | HOST |
| 2099-0002 | HOST |
| 2099-1001 | PLAYER |
| 2099-1002 | PLAYER |
| 2099-1003 | PLAYER |
| 2099-1004 | PLAYER |
| 2099-1005 | PLAYER |
| 2099-9000 | ADMIN |

Additional manual accounts included school IDs 2026-9301 and 2026-9302.
The supplemental collection generated fresh accounts for player and
role-promotion checks.

Local accounts were created by seeders or registration. Live accounts
were created through administrator setup, registration, and promotion.
The live Render results confirmed these player accounts:

| School ID | Role | Nickname |
|---|---|---|
| 6775-0474 | PLAYER | RenderReaderOne |
| 6775-0475 | PLAYER | RenderReaderTwo |

Both players were marked completed and shared rank 1 with 100 points in session 733133.

Passwords, JWTs, and Hub keys are excluded from report evidence.

## 3. Manual tests with Postman

The following table records manually executed checks. IDs from the first
manual workflow are specific to that run. Later checks used fresh IDs
saved automatically in environment variables.

The supplemental workflow included setup and repeated checks; its
44 requests are not presented as 44 additional unique features.

| ID | Request | As whom | Input or condition | Expected | Actual | Result |
|---|---|---|---|---|---|---|
| TC-01 | POST /auth/register | No token | New account requesting ADMIN. | 201; role PLAYER; no password fields. | 201; user_id 15; role PLAYER; no password fields. | Pass |
| TC-02 | POST /auth/register | No token | Repeat school ID 2026-9301. | 409 SCHOOL_ID_TAKEN. | 409 SCHOOL_ID_TAKEN with readable message. | Pass |
| TC-03 | POST /auth/login | No token | Valid seeded host credentials. | 200; HOST and token. | 200; HOST; user_id 1. | Pass |
| TC-04 | POST /question-sets | HOST | Valid set details. | 201; owned set. | 201; set id 2; host_id 1. | Pass |
| TC-05 | POST /question-sets/2/questions | Owning HOST | True-false question with two choices. | 201; question and choices created. | Question 3; choices 7 and 8; position 1. | Pass |
| TC-06 | POST /sessions | HOST | question_set_id 2. | 201; six-digit code; waiting. | 201; code 436563; waiting. | Pass |
| TC-07 | POST /auth/login | No token | Player 2026-9302 credentials. | 200; PLAYER and token. | 200; PLAYER; user_id 9. | Pass |
| TC-08 | POST /sessions/436563/players | PLAYER | First join as ManualReader. | 201; new seat; rejoined false. | Player 5; HP 5; score 0; rejoined false. | Pass |
| TC-09 | POST /sessions/436563/players | Same PLAYER | Repeat join. | 200; same seat and state. | Player 5; HP 5; score 0; rejoined true. | Pass |
| TC-10 | GET /auth/me | PLAYER | Valid token. | 200; account 2026-9302. | Expected account and PLAYER role returned. | Pass |
| TC-11 | GET /auth/me | No token | Omit authentication. | 401 AUTH_REQUIRED. | 401 AUTH_REQUIRED. | Pass |
| TC-12 | POST /auth/login | No token | Wrong password for existing account. | 401 INVALID_CREDENTIALS. | Expected status and error. | Pass |
| TC-13 | POST /auth/login | No token | Unknown school ID. | Same error as wrong password. | Same INVALID_CREDENTIALS response. | Pass |
| TC-14 | GET /question-sets?page=1&limit=1 | HOST | One item per page. | 200; at most one item; metadata. | Expected page and metadata. | Pass |
| TC-15 | GET /question-sets?page=0 | HOST | Invalid page. | 400 VALIDATION_FAILED. | Expected status and error. | Pass |
| TC-16 | GET /question-sets/2?include=questions | Owning HOST | Include nested records. | 200; question and choices. | Created question and both choices included. | Pass |
| TC-17 | GET /sessions/{code}/question | Seated PLAYER | Game still waiting. | 409 SESSION_NOT_PLAYING. | Expected status and error. | Pass |
| TC-18 | POST /sessions/{code}/answers | Seated PLAYER | Answer before start. | 409 SESSION_NOT_PLAYING. | Expected status and error. | Pass |
| TC-19 | PATCH /sessions/{code} | Owning HOST | Set status to playing. | 200; playing. | Expected playing state. | Pass |
| TC-20 | GET /sessions/{code}/question | Seated PLAYER | Read current round. | 200; correctness hidden. | Current question returned without is_correct. | Pass |
| TC-21 | POST /sessions/{code}/answers | No token | Otherwise valid answer. | 401 AUTH_REQUIRED. | Expected status and error. | Pass |
| TC-22 | POST /sessions/{code}/answers | Seated PLAYER | Correct answer before deadline. | 201; 100 points; HP unchanged. | Score 100; HP 5. | Pass |
| TC-23 | POST /sessions/{code}/answers | Same PLAYER | Repeat answer. | 409 ANSWER_ALREADY_SUBMITTED. | Expected status and error. | Pass |
| TC-24 | PATCH /sessions/{code} | Owning HOST | Advance beyond only question. | 409 NO_MORE_QUESTIONS. | Expected status and error. | Pass |
| TC-25 | PATCH /sessions/{code} | Owning HOST | End after final submitted answer. | 200; questions_ran_out. | Natural ending returned. | Pass |
| TC-26 | GET /sessions/{code}/leaderboard | Public | Read finished game. | 200; player score 100 and rank 1. | Expected score, rank, and winner flag. | Pass |
| TC-27 | GET /results | No Hub key | Omit X-Hub-Key. | 401 HUB_KEY_REQUIRED. | Expected status and error. | Pass |
| TC-28 | GET /results | Valid Hub key | Find completed manual game. | 200; completed player and rank. | Expected completed result. | Pass |
| TC-29 | GET /users?page=1&limit=10 | ADMIN | Read paginated accounts. | 200; list and metadata. | Expected paginated response. | Pass |
| TC-30 | GET /users | PLAYER | Attempt administrator operation. | 403 FORBIDDEN. | Expected status and error. | Pass |
| TC-31 | PATCH /users/{id}/role | PLAYER | Attempt promotion. | 403 FORBIDDEN. | Expected status and error. | Pass |
| TC-32 | PATCH /users/{id}/role | ADMIN | Promote fresh account to HOST. | 200; target role HOST. | Expected account and role. | Pass |
| TC-33 | GET /question-sets | HOST | Combined text, subject, and grade filters. | 200; matching owned set. | Expected matching set. | Pass |
| TC-34 | GET /question-sets | HOST | Descending question_set_id sort. | 200; descending IDs. | Expected sorted records. | Pass |
| TC-35 | PUT /question-sets/{id}/cover | Owning HOST | One valid image under cover field. | 200; cover_url. | Expected saved cover URL. | Pass |
| TC-36 | PUT /question-sets/{id}/cover | Owning HOST | No attached file. | 400 COVER_REQUIRED. | Expected status and error. | Pass |
| TC-37 | GET /question-sets/{id} | Owning HOST | Read uploaded cover metadata. | 200; matching ID and cover_url. | Expected set and cover URL. | Pass |
| TC-38 | PATCH /question-sets/{id} | Owning HOST | Update unused set title. | 200; revised title. | Expected revised title. | Pass |
| TC-39 | GET /question-sets/{id} | Another HOST | Read another host's set. | 403 FORBIDDEN. | Expected status and error. | Pass |
| TC-40 | POST /question-sets/{id}/questions | Owning HOST | Four-choice question; one correct choice. | 201; nested choices. | Four choices and one correct answer. | Pass |
| TC-41 | GET /question-sets/{id}/questions/{qid} | Owning HOST | Read nested question. | 200; question and choices. | Expected question and four choices. | Pass |
| TC-42 | PATCH /question-sets/{id}/questions/{qid} | Owning HOST | Edit unused question text. | 200; new text; choices retained. | Expected text and retained choices. | Pass |
| TC-43 | DELETE /question-sets/{id}/questions/{qid} | Owning HOST | Delete unused question. | 204; empty response. | Expected status and empty body. | Pass |
| TC-44 | DELETE /question-sets/{id} | Owning HOST | Delete unused set. | 204; empty response. | Expected status and empty body. | Pass |
| TC-45 | GET /question-sets/{id} | Owning HOST | Read deleted set. | 404 QUESTION_SET_NOT_FOUND. | Expected status and error. | Pass |
| TC-46 | GET /sessions/{code}/players | Public | List fresh game's player. | 200; one expected seat. | Expected player record. | Pass |
| TC-47 | PATCH /sessions/{code} | Owning HOST | Advance to question 2 after answer 1. | 200; game remains playing. | Expected playing state and second round. | Pass |
| TC-48 | POST /sessions/{code}/answers | Seated PLAYER | Correct answer to question 2. | 201; total score 200; HP 5. | Expected score and HP. | Pass |
| TC-49 | GET /sessions/{code}/leaderboard | Public | Finished two-question game. | 200; score 200; rank 1; winner. | Expected leaderboard. | Pass |
| TC-50 | GET /results | Valid Hub key | Find two-question game. | 200; player completed with score 200. | Expected completed player and rank 1. | Pass |

The table summarizes confirmed manual checks rather than every setup
request. Additional list options and session-read behavior were exercised
by the automated tests described below.

### Manual evidence

![S3.1 — Successful registration](evidence/s3-1-created.png)

![S3.2 — Duplicate registration rejected](evidence/s3-2-rejected.png)

![S3.3a — First join](evidence/s3-3-rejoin-first.png)

![S3.3b — Rejoin preserves the seat](evidence/s3-3-rejoin-second.png)

An earlier authoring run failed because no cover file was attached.
Its subsequent read returned a null cover URL. After attaching one image,
the replacement workflow passed. This was a request-setup issue and is
not reported as an API implementation defect.

## 4. Postman Runner and Newman

### 4.1 Collection inventory

| Folder | Requests |
|---|---:|
| 01 Log in - run this folder first | 5 |
| 02 Accounts and permissions | 36 |
| 03 Question sets | 18 |
| 04 Sessions | 13 |
| 05 Players | 33 |
| 06 Questions and choices | 34 |
| 07 Question-set covers | 20 |
| 08 Play a whole game | 34 |
| Total | 193 |

### 4.2 Execution results

| Measure | Result |
|---|---|
| Collection | book-duel.postman_collection.json |
| Postman Runner assertions | 699 passed; 0 failed |
| Newman requests | 193 executed; 0 failed |
| Newman assertions | 699 executed; 0 failed |
| Newman test scripts | 298 executed; 0 failed |
| Newman pre-request scripts | 195 executed; 0 failed |
| Newman iterations | 1 |
| Recorded Newman duration | 19.2 seconds |
| Recorded average response time | 15 ms |

The collection was verified against a freshly rebuilt local database.
Login requests establish account tokens before dependent operations.
The gameplay folder creates and completes a game, then verifies that
the Hub results contain its completed players.

Per-folder assertion totals were not separately transcribed. The table
above gives exact request counts; assertion totals are reported for the
whole run. Because the final Newman run had no failures, it had no failed
assertions in any folder.

### 4.3 Example assertion

The collection uses a shared status-code assertion:

```javascript
const expectedParts = pm.info.requestName.split(' | ');
const expectedStatus = Number(expectedParts[0]);

pm.test('HTTP ' + expectedStatus, () => {
  pm.response.to.have.status(expectedStatus);
});
```

Each request name starts with its expected HTTP status. This assertion
compares the actual status with that expectation. Separate assertions
check error codes, response privacy, and endpoint-specific behavior.
A matching status alone is therefore not the complete success criterion.

### 4.4 Issues encountered

An initial Newman run could not connect because the local API was not
running. Another run reached the API but failed the final Hub request
because the provided Hub key did not match the server configuration.

The local runner helper subsequently read the configured key and
performed a successful Hub preflight. The final run passed all
699 assertions. Secret values were excluded from screenshots and
committed collection files.

### Evidence

![S4.1 — Postman Runner](evidence/s4-1-runner.png)

![S4.2 — Newman](evidence/s4-2-newman.png)

The older M2 screenshot records a different historical collection run.
It is not used as proof of the final 699-assertion result.

## 5. Jest unit tests

The five unit-test files contain 22 tests after expanding parameterized
cases. These tests cover authentication, ranking, gameplay rejection,
scoring boundaries, and question validation.

| File | Test cases | Count |
|---|---|---:|
| auth.service.test.js | Unknown account, wrong password, valid login, registration | 4 |
| example.results.service.test.js | Tied ranks, incomplete high scorer, zero-score tie, empty game | 4 |
| gameplay.service.test.js | Unseated account, waiting game | 2 |
| points-for.test.js | Timing, incorrect answer, negative time, invalid limit | 8 |
| question.service.test.js | Four invalid question configurations | 4 |
| Total | | 22 |

### 5.1 Authentication service

The user repository, password helpers, token issuer, and JWT expiry
configuration are mocked.

| Function | Input or condition | Expected behavior |
|---|---|---|
| login | Unknown school ID; repository returns null. | Reject with 401 INVALID_CREDENTIALS; do not issue a token. |
| login | Existing account; password comparison fails. | Return the same status, code, and message as an unknown account. |
| login | Existing account; password comparison succeeds. | Return mocked token, Bearer type, one-hour expiry, and safe account fields. |
| register | Valid registration requesting ADMIN. | Hash the password, store role PLAYER, and omit password_hash from the returned account. |

The invalid-login cases also check which hash is passed to the password
comparison helper. The valid-login test verifies that the token issuer
receives the account.

### 5.2 Results ranking

The results repository is mocked to prevent database access while the
pure `rankPlayers` function is tested.

| Input | Expected result |
|---|---|
| Scores 200, 100, 100, 0; all completed. | Ranks 1, 2, 2, 4. |
| Incomplete player scores 200; completed player scores 100. | Incomplete player has null rank; completed player ranks first. |
| Two completed players both score zero. | Both receive rank 1. |
| Empty player list. | Empty ranked list. |

These tests distinguish completion eligibility from score ordering.

### 5.3 Gameplay rejection

The gameplay repository's transaction, session lookup, player lookup,
answer insertion, and score update functions are mocked.

| Function | Condition | Expected result |
|---|---|---|
| answer | Playing session, but account has no seat. | 403 FORBIDDEN; no answer insertion or score increment. |
| answer | Session is waiting. | 409 SESSION_NOT_PLAYING; no player lookup or writes. |

The transaction mock invokes the callback with a dummy transaction.
These tests verify early rejection and absence of writes; they do not
claim to test real database locking or rollback.

### 5.4 Scoring boundaries

`pointsFor` is a pure function, so it needs no repository mock.

For a question with a 20-second limit:

| Correct? | Elapsed time or condition | Expected points |
|---|---|---:|
| Yes | 0 ms | 100 |
| Yes | 10,000 ms | 100 |
| Yes | 19,999 ms | 100 |
| Yes | Exactly 20,000 ms | 0 |
| Yes | 20,001 ms | 0 |
| No | 1,000 ms | 0 |
| Yes | -1 ms | 0 |
| Yes | Invalid zero-second time limit | 0 |

The 0 ms, exact-limit, and limit-plus-one cases explicitly test the
scoring boundary. Exactly reaching the cutoff does not earn points.

### 5.5 Question validation

The question repository's transaction wrapper and create function are
mocked. Each case calls `question.service.create`.

| Invalid input | Expected result |
|---|---|
| Multiple-choice question with two correct choices. | 400 VALIDATION_FAILED. |
| Multiple-choice question with no correct choice. | 400 VALIDATION_FAILED. |
| Multiple-choice question with only three choices. | 400 VALIDATION_FAILED. |
| True-false question using Yes/No labels. | 400 VALIDATION_FAILED. |

Every case verifies that neither the transaction wrapper nor the create
function was called. Invalid content is rejected before persistence.

### 5.6 Why use mocks?
Example from `tests/unit/auth.service.test.js`:

```javascript
jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
  create: jest.fn(),
}));

expect(repo.create).toHaveBeenCalledWith({
  school_id: account.school_id,
  full_name: account.full_name,
  email: account.email,
  password_hash: 'new-test-hash',
  role: 'PLAYER',
});
```

The mocked repository prevents database access. This assertion checks that registration passes the hashed password and PLAYER role to the repository, even when the caller requests ADMIN access.

`jest.mock` replaces imported dependencies with controlled test doubles.
The tests specify repository results and password outcomes, then check
service decisions and calls. This keeps the unit tests independent of
database availability and avoids using real password hashing or token
generation when those operations are outside the rule being tested.

Actual HTTP and persistence behavior is checked separately with
Supertest.

## 6. Supertest HTTP tests

The eight HTTP-test files contain 54 tests. A single test can send
multiple requests, so this is a Jest test count, not an HTTP-request count.

| Test file | Tests | Successful behavior | Rejected or boundary behavior |
|---|---:|---|---|
| auth.api.test.js | 8 | Registration returns 201 PLAYER without password fields; authenticated /auth/me returns 200. | Duplicate ID 409; weak password 400; wrong and unknown login 401 with identical bodies; missing or changed token 401; malformed JSON 400. |
| docs.api.test.js | 5 | Public OpenAPI document and Swagger UI; 27 operations; resolvable references; separate JWT and Hub security definitions. | Checks that template branding and unresolved references are absent and operation IDs are unique. |
| example.hub.api.test.js | 5 | Health 200 with database up; keyed results 200 with at least three podium entries; allowed CORS origin receives permission. | Unknown route 404; results without key 401; unlisted CORS origin receives no permission header. |
| gameplay.api.test.js | 8 | Hidden correctness; correct scoring; two-player completion and tied ranks; question advancement; wrong-answer HP reduction; timeout resolution. | Wrong question 409; unrelated choice 400; duplicate answer 409; skipped or premature advancement 409; late answer 409; unauthorized or unseated requests 401/403; client score input 400. |
| players.api.test.js | 5 | First join 201; rejoin 200 preserves seat; paging, nickname search, sorting, and elimination filtering. | Duplicate nickname 409; missing token 401; invalid nickname 400; new player after start 409. |
| question-bank.api.test.js | 10 | Filtered set search; included questions; paginated question list; nested read, edit, delete; cover replacement and file cleanup. | Short title 400; missing set 404; invalid choices 400 without storage; ownership/role failures 403; in-use set edit 409; invalid uploads 400/413. |
| sessions.api.test.js | 5 | Public session read; successful start after joining; owner can end a session. | No players 409; repeat start 409; other host ending 403; repeat ending 409; invalid set ID 400; missing set 404; empty set start 409. |
| users.api.test.js | 8 | Administrator search/filter/paging; role change to HOST. | Player listing 403; no token 401; unsafe sort 400; changing own role 409; missing user 404; unknown role 400. |
| Total | 54 | | |

The gameplay tests inspect persisted player scores and timeout answer
records, rather than checking response status alone. Cover tests also
request old image URLs to verify removal after replacement and deletion.

### 6.1 Test database isolation

The application uses `book_duel_test` when `NODE_ENV=test`. The
configuration appends `_test` if the selected database name does not
already end with that suffix.

The recorded test setup prepared this database, ran migrations, and
loaded seed data before the suites. Using a separate database prevents
test-created accounts, games, and uploads from being treated as
development or production records.

HTTP test files close Sequelize after their work.

### 6.2 Final Jest result

```text
Test Suites: 13 passed, 13 total
Tests:       76 passed, 76 total
Snapshots:   0 total
Time:        19.325 s
```

The total is 22 unit tests plus 54 HTTP tests.

The complete captured command output is retained in:

`docs/evidence/m4-jest-coverage.txt`

![S6 — Jest suites and test totals](evidence/s6-jest-pass.png)

## 7. Coverage analysis

### 7.1 Overall coverage

| Statements | Branches | Functions | Lines |
|---:|---:|---:|---:|
| 94.78% | 77.63% | 97.32% | 94.71% |

Line coverage exceeded the required 60%.

Coverage measures execution during the Jest run. It is not a guarantee
that every possible input, concurrency condition, or deployment failure
has been tested.

![S7 — Overall coverage](evidence/s7-coverage.png)

### 7.2 Two lowest-covered source files

The files below are ranked by line coverage.

| File | Line coverage | Uncovered lines |
|---|---:|---|
| src/config/env.js | 56% | 27, 43–60 |
| src/controllers/game-info.controller.js | 66.66% | 4 |

In `env.js`, the uncovered code includes the error for missing required
configuration and the DATABASE_URL parsing and validation paths. The
recorded test environment used separate DB_* settings. Additional tests
could load the module in isolated processes with missing settings,
a valid PostgreSQL URL, and invalid URLs.

In `game-info.controller.js`, Jest loaded the controller but did not
execute `res.status(200).json(gameInfo)`. Inspection of the route confirmed
that GET /game-info is connected to this controller. A Supertest request
could assert HTTP 200 and the expected game metadata.

The automatic checker and live curl request separately exercised
/game-info, but those executions do not contribute to Jest coverage.
These gaps identify additional testing opportunities; they do not
by themselves establish defects.

## 8. Swagger verification

Swagger UI was opened at:

http://localhost:3001/api/v1/docs/

The served OpenAPI document was available at:

http://localhost:3001/api/v1/openapi.json

| Check | Expected | Observed result |
|---|---|---|
| Execute GET /health without login. | 200; database up. | Passed. |
| Execute GET /auth/me with authorization cleared. | 401 authentication error. | Passed. |
| Execute POST /auth/login with valid host credentials. | 200; token and HOST account. | Passed. |
| Authorize with the returned JWT and repeat GET /auth/me. | 200; account belonging to the token. | Passed. |

The public/protected behavior matched the documented distinction between
public operations and JWT-protected account access. Hub results use
X-Hub-Key separately from bearer authentication.

The Jest documentation tests also verified 27 operations with summaries,
responses, unique operation IDs, and resolvable internal references.
These checks do not claim that every documented response schema was
exhaustively compared with every runtime response.

### Evidence

![S8.1 — Public Swagger request](evidence/s8-swagger-public.png)

![S8.2 — Protected request without authorization](evidence/s8-swagger-protected-401.png)

![S8.3 — Protected request after authorization](evidence/s8-swagger-authorized-200.png)

Tokens and passwords are excluded from the screenshots used in the report.

## 9. Browser and curl checks

### 9.1 Results

| ID | Check | Expected | Actual | Result |
|---|---|---|---|---|
| SEC-01 | GET /results without X-Hub-Key. | 401 HUB_KEY_REQUIRED. | Expected status and error. | Pass |
| SEC-02 | GET /results with the configured local key. | 200; results response. | Expected successful response. | Pass |
| SEC-03 | GET /health with Origin http://localhost:5173. | Matching Access-Control-Allow-Origin header. | 200 with Access-Control-Allow-Origin: http://localhost:5173. | Pass |
| SEC-04 | GET /health with Origin https://unlisted.example. | No permission header for that origin. | 200 without Access-Control-Allow-Origin. | Pass |
| SEC-05 | POST /auth/login containing only an opening JSON brace. | 400; standard error envelope. | 400 INVALID_JSON; readable message; no stack trace. | Pass |
| SEC-06 | GET /auth/me using a JWT with one changed signature character. | 401 INVALID_TOKEN. | Valid token first returned 200; changed token returned 401 INVALID_TOKEN. | Pass |

### 9.2 CORS interpretation

The allowed-origin request received the matching permission header.
The unlisted-origin request still returned HTTP 200 to curl but omitted
Access-Control-Allow-Origin.

Curl does not enforce browser CORS restrictions. The absence of the
permission header means browser JavaScript from the unlisted origin
would not be permitted to read this response. An HTTP 200 alone is not
evidence that the origin was allowed.

### 9.3 Token-test correction

An initial attempt sent a placeholder instead of a JWT. A later attempt
used a malformed authorization header. Neither was accepted as proof
that a valid token had been changed.

The corrected sequence first established HTTP 200 using the unchanged
token. After changing one signature character, the request returned
401 INVALID_TOKEN. Only the corrected sequence is used for SEC-06.

### Evidence

![S9.1 — Hub key required](evidence/s9-hub-no-key.png)

![S9.2 — Correct Hub key accepted](evidence/s9-hub-with-key.png)

![S9.3 — Allowed origin](evidence/s9-cors-allowed.png)

![S9.4 — Unlisted origin receives no CORS permission](evidence/s9-cors-unlisted.png)

![S9.5 — Malformed JSON](evidence/s9-malformed-json.png)

![S9.6 — Changed JWT rejected](evidence/s9-changed-jwt.png)

## 10. GitHub Actions and live deployment

### 10.1 GitHub Actions

Run URL:

https://github.com/rylezy/book-duel-api/actions/runs/46472097970

| Item | Recorded value |
|---|---|
| Workflow | CS 313 check |
| Run | Merge pull request #11 from rylezy/feature/release |
| Run number | 42 |
| Branch |	main |
| Commit | 65f1919 |
| Release tested | v1.0.0 |
| Status | Success |
| Total duration | 39 seconds |
| Job | Hub Contract and set-up check |
| Job duration shown | 35 seconds |
| Scorecard | Everything passed — 26 checks |

The successful CI job is separate from the local extended checker,
which reported 55 passed and zero failed. The two totals represent
different recorded executions and are not combined.

The scorecard reported that 50 of 63 commit messages began with a type.
This was a warning rather than a failed job. An additional annotation
concerned the runtime used by GitHub Actions dependencies. Neither
warning is concealed by the successful status.

The screenshot did not preserve an exact absolute workflow start time;
the run URL identifies the original run for reference.

### CI evidence
![Main-branch run summary](evidence/s10-main-summary.png)

![Main-branch scorecard](evidence/s10-main-scorecard.png)

### 10.2 Live health and identity

| Check | Recorded result |
|---|---|
| GET /health | HTTP 200 |
| Status | ok |
| Database | up |
| Service | book-duel-api |
| Version | 1.0.0 |
| Measured total request time | 0.184335 seconds |
| Health response timestamp | 2026-11-30T19:40:42.113Z |
| Same timestamp in Philippine time | 2026-12-01 03:40:42.113 +08:00 |
| Uptime shown | 9 seconds |
| GET /game-info slug | book-duel |
| Display name returned | Bookish |
| Developer | rylezy |
| Team | Group1 (3-1) |
| Player limits returned | 1 to 10 |
| Game-info version | 1.0.0 |

The game is referred to as Book Duel in the project documentation.
The live response's display-name field was `Bookish`; its slug remained
`book-duel`. Both values are recorded as returned rather than silently
relabelled.

The response-time measurement is not described as a confirmed cold
start. A short uptime alone does not establish whether this request
triggered a sleeping service to start.

![Live Render results: HTTP 200 with completed players and shared ranks](evidence/s10-live-results.png)

### 10.3 Live workflow

The Render smoke collection passed 68 assertions with zero failures
and zero execution errors.

Its workflow exercised live health, administrator login, host
registration and promotion, host login, registration and login of two
players, question and session setup, gameplay, and finished results.

The live workflow was separate from local seeded-database testing.
Production startup ran migrations and administrator setup rather than
loading local demonstration seed data.

The administrator setup was also rehearsed against an empty local
database. The first start created the administrator. A second start
reported that the administrator already existed and left it unchanged.

### Live evidence

![S10.4 — Live smoke workflow](evidence/m5-render-pass.png)

![S10.5 — Live health and measured response time](evidence/s10-live-health.png)

![S10.6 — Live game information](evidence/s10-live-game-info.png)

## 11. Defects, summary, and conclusion

### 11.1 Verified implementation defects

| ID | Found by (tool/test ID) | Defect and cause | Resolution | Fix commit | Verification |
|---|---|---|---|---|---|
| D01 | Code review and terminal inspection; no test ID recorded. | A game with no non-voided rounds could mark players completed because zero submitted answers equalled zero rounds. | Added a requirement for at least one non-voided round before completion can be true. | b8ba1ea | Inspected the query diff. The final automatic check passed results-contract checks. |
| D02 | Code review and terminal inspection; no test ID recorded. | GET /openapi.json and GET /docs returned 404 because the documentation router was not mounted. | Registered the documentation router in the main API router and configured the Book Duel Swagger UI. | 6b514c9 | Inspected the route diff. The checker passed documentation checks and reported 27 operations; Swagger was exercised manually. |
| D03 | Code review and terminal inspection; no test ID recorded. | The initial full_name migration contained empty up() and down() functions and did not add the column. | Implemented column creation, the non-empty-name constraint, and rollback logic. | 18e1623 | Inspected the implementation diff. The final checker passed migration, undo, and migration-again checks. |

The initial commit f11dc0c only created the empty migration file.
It is not cited as the implementation fix.

The successful final checks provide broader verification, but they are
not presented as dedicated regression tests for every historical defect.

### 11.2 Results summary

| Verification activity | Recorded outcome |
|---|---|
| Manual Postman cases summarized in Section 3 | 50 passed cases |
| Main Postman collection | 193 requests |
| Final Runner assertions | 699 passed; 0 failed |
| Final Newman assertions | 699 passed; 0 failed |
| Jest unit tests | 22 passed |
| Supertest HTTP tests | 54 passed |
| Combined Jest result | 76 tests across 13 suites passed |
| Overall Jest line coverage | 94.71% |
| Swagger scenarios | Public success, protected rejection, and authorized success confirmed |
| curl checks | Six checks passed |
| Local extended automatic checker | 55 passed; 0 failed |
| Release GitHub Actions scorecard | 26 checks passed; job successful |
| Render smoke collection | 68 assertions passed; 0 failed |

These totals are not added into one grand total because they measure
different things and overlap in the behavior exercised.

### 11.3 Limitations

The exact Brave version, absolute CI start time, and per-folder Postman assertion totals were not recorded.

The live request time was measured, but a cold-start condition was not
established. The report therefore does not claim a measured cold-start
duration.

Some configuration paths and the game-info controller response were not
executed by Jest. The report also does not establish load capacity,
exhaustive concurrency safety, or durable storage for uploaded images.

The manual table is a record of selected individually sent checks.
Behavior covered only through automated tests is identified as such
rather than represented as additional manual executions.

### 11.4 Conclusion

The tested API is ready to serve as the backend for SE2 frontend integration within its documented limits. The recorded Jest run passed 76 tests with 94.71% line coverage, while the local Postman collection passed 699 assertions. The live Render smoke test also passed 68 assertions, and live results showed completed players with shared ranks. Load capacity and concurrency behavior remain unverified, and some configuration paths are not covered by Jest. The biggest hosting risks are the free database’s expiry and the loss of uploaded cover files on ephemeral storage. The first additional test I would add would verify configuration handling for valid and invalid DATABASE_URL values.

### 11.5 Authenticity statement

This report identifies the commands, test sources, screenshots, and
commit diffs used to support its results. Unrecorded details and
testing limitations are stated explicitly. Screenshots containing
credentials or tokens are excluded or redacted before submission.

Prepared by: Zirek Ryle D. Gernale

Report date: 2026-12-01

The student must review the report against the original evidence before
signing or submitting it.