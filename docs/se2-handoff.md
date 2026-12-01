# SE2 handoff: building the Book Duel frontend

Backend version: 1.0.0  
Developer: Zirek Ryle D. Gernale  
Repository: https://github.com/rylezy/book-duel-api

## Connection

| Item | Value |
|---|---|
| Production base URL | https://book-duel-rylezy.onrender.com/api/v1 |
| Local base URL | http://localhost:3001/api/v1 |
| Production Swagger UI | https://book-duel-rylezy.onrender.com/api/v1/docs/ |
| OpenAPI JSON | https://book-duel-rylezy.onrender.com/api/v1/openapi.json |
| Contract | Hub Contract v1.3 and src/docs/openapi.yaml. |
| Request format | application/json, except multipart cover uploads. |
| Authentication | Authorization: Bearer followed by the login token. |
| Hub authentication | X-Hub-Key on GET /results. |
| Local browser origin | http://localhost:5173 is the verified allowed origin. |
| Production browser origin | Add the deployed frontend's exact origin to CORS_ORIGINS. |
| First request | A sleeping free Render service can take about one minute to wake. |

CORS_ORIGINS is a comma-separated list of allowed origins.
Use origins without an application path.

For example, the local frontend origin is http://localhost:5173,
not http://localhost:5173/login.

Save changed Render settings and deploy them before testing browser access.
CORS controls browser access; every protected API action still requires
its normal token, role, and ownership checks.

Related documents:

- [Technical specification](technical-spec.md)
- [API reference](api-reference.md)
- [Data dictionary](data-dictionary.md)
- [User guide](user-guide.md)

## Authentication and session handling

1. Submit school_id and password to POST /auth/login.
2. Read token, expires_in, and user from the response.
3. Send the token on protected requests.
4. Read GET /auth/me to refresh account identity and role.
5. On an expired or invalid token, clear frontend authentication state
   and return the user to login.

The current deployment uses a one-hour token duration.

Keep the token in application memory for the initial frontend design.
A page reload will require login unless a separate persistence design
is implemented.

The backend has no refresh-token or logout-revocation endpoint.
A frontend logout clears its local authentication state.

New registration always creates a PLAYER.
An administrator must promote the intended host.

Do not derive authorization only from hidden buttons or a cached role.
The backend decides access for every protected action.
An ADMIN account is used for administrator actions; use a HOST account
for host authoring and gameplay control.

## Screens and the endpoints they use

All paths in this table are relative to /api/v1.

| Screen or feature | Endpoints | Access and behavior |
|---|---|---|
| Service loading screen | GET /health | Public; show database availability and cold-start progress. |
| Game introduction | GET /game-info | Public game metadata. |
| Registration | POST /auth/register | Public; successful accounts are PLAYER. |
| Login | POST /auth/login | Public; save the returned JWT in application state. |
| Current account | GET /auth/me | Requires a JWT. |
| Administrator account list | GET /users | Requires ADMIN; support search, role filters, and pagination. |
| Administrator role editor | PATCH /users/{userId}/role | Requires ADMIN; prevent attempts to change the current administrator's own role. |
| Host question-set list | GET /question-sets | Requires HOST; only owned sets are returned. |
| Create question set | POST /question-sets | Requires HOST. |
| Question-set detail | GET /question-sets/{id}?include=questions | Owning HOST; includes authoring choices. |
| Edit question-set metadata | PATCH /question-sets/{id} | Owning HOST; unused sets only. |
| Delete question set | DELETE /question-sets/{id} | Owning HOST; unused sets only. |
| Cover uploader | PUT /question-sets/{id}/cover | Owning HOST; one PNG or JPEG in form field cover. |
| Question list | GET /question-sets/{id}/questions | Owning HOST; supports pagination, search, type filters, and sorting. |
| Question editor | POST /question-sets/{id}/questions; GET, PATCH, DELETE /question-sets/{id}/questions/{questionId} | Owning HOST; validate choice counts and exactly one correct choice. |
| Create game | POST /sessions | HOST chooses an owned question set. |
| Enter game code | GET /sessions/{code} | Public session lookup. |
| Join game | POST /sessions/{code}/players | Logged-in account supplies nickname. |
| Lobby | GET /sessions/{code}; GET /sessions/{code}/players | Public reads; show waiting players and the join code. |
| Host controls | PATCH /sessions/{code} | Owning HOST starts, advances, or ends the session. |
| Player question screen | GET /sessions/{code}/question | Requires session membership or the owning host. |
| Answer submission | POST /sessions/{code}/answers | Seated player submits question_id and choice_id. |
| Live and final leaderboard | GET /sessions/{code}/leaderboard | Public; render server-provided ranks. |
| Hub integration | GET /results; GET /results?since=timestamp | Trusted integration supplies X-Hub-Key. |

## Response conventions

### Account responses

Registration, current-account, and role-change responses wrap the account
inside user.

Login returns token, token_type, expires_in, and user.

No response should be treated as containing a recoverable password.

### Identifier differences

The frontend must use the identifier names actually returned:

| Context | Identifier |
|---|---|
| User account | user_id |
| Question-set API response | id |
| Question-set database foreign key | question_set_id |
| Question | question_id |
| Choice | choice_id |
| Public session URL | Six-digit code |
| Player join and player-list responses | player_id |
| Leaderboard rows | session_player_id |

Keep the six-digit session code as a string.

Question and choice positions are assigned by the server.
current_position in session progression means the next round number,
not a question ID or a database question position.

### Lists

Paginated lists use:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 0,
    "pages": 0
  }
}
```

Supported page sizes range from 1 to 50.
Reset the page when changing a search or filter.
Use the sort values documented for the particular endpoint.

An empty list is a successful response, not a missing-resource error.

### Deletion

Successful question and question-set deletion returns 204 without JSON.
The frontend must not attempt to parse a response body after 204.

### Covers

Use FormData with exactly one field named cover.
Let the browser generate the multipart Content-Type boundary.

Accept PNG or JPEG up to 1 MiB.
Display a preview, but keep the server's upload validation authoritative.

cover_url is a path on the API origin, not the frontend origin.
For example, /uploads/covers/image.png resolves against:

https://book-duel-rylezy.onrender.com

It must not be appended after /api/v1.

Use a fallback image when the stored path is unavailable.

## Gameplay flow

### Host

1. Prepare a set and its questions before creating a session.
2. Create the session and display its join code.
3. Read the player list while the session is waiting.
4. Start using PATCH /sessions/{code} with status playing.
5. Read session and leaderboard updates while answers arrive.
6. Advance sequentially using current_position.
7. After the last round, end the session and display its final state.

The server can return ROUND_OPEN before all active players answer and
before the deadline. Display that state instead of repeatedly forcing
progression.

After the last question, finish the session rather than trying to advance
past the available content.

### Player

1. Look up the code and join with a nickname.
2. Wait for status playing.
3. Retrieve the current question.
4. Display choices without correctness information.
5. Submit only question_id and choice_id.
6. Display the returned score and HP.
7. Wait for the host to advance or end the game.
8. Read the final leaderboard.

Disable repeated answer clicks while a submission is in progress.
Handle ANSWER_ALREADY_SUBMITTED as an already-recorded answer.

Use deadline_at to display the timer.
The server clock decides whether an answer is late; the browser timer
is a display aid.

### Updates and round resolution

The current API uses HTTP requests rather than WebSocket events.
Implement controlled polling for the lobby, session state, question,
and leaderboard as appropriate.

Stop polling when leaving a screen or when the session ends.
Avoid polling loops that continue after authentication failure.

Deadlines do not imply a background scheduler automatically advances
the game. Host progression or ending resolves rounds and missing answers.

Do not submit fabricated timeout answers from the browser.

## Completion and final results

The session leaderboard and Hub completion have different purposes.

Hub completion requires:

- A natural session ending.
- At least one non-voided round.
- A selected choice from the player for every non-voided round.

Wrong answers can still count toward completion.
Timeout records without choices do not.

Host-ended games do not award Hub completion credit.
A winning flag alone must not be used to infer Hub completion.

Render the rank returned by the backend. Do not renumber tied players
after filtering or pagination.

## Error handling

Errors use error.code and error.message.
Validation responses can also include error.details.

| Situation | Frontend behavior |
|---|---|
| AUTH_REQUIRED or INVALID_TOKEN | Clear invalid authentication state and request login. |
| INVALID_CREDENTIALS | Show the same login failure treatment for school ID and password mistakes. |
| FORBIDDEN | Explain insufficient role, ownership, or membership and refresh relevant state. |
| VALIDATION_FAILED | Show field feedback and preserve the user's editable input. |
| SCHOOL_ID_TAKEN or EMAIL_TAKEN | Explain the account conflict. |
| NICKNAME_TAKEN | Ask for another nickname. |
| SESSION_FULL or SESSION_NOT_JOINABLE | Return to the join or session-status view. |
| ROUND_OPEN | Wait for answers or the deadline. |
| ANSWER_ALREADY_SUBMITTED | Keep the answer locked for that round. |
| ANSWER_TOO_LATE | Explain that the deadline passed. |
| PLAYER_ELIMINATED | Disable answering and retain the leaderboard view. |
| QUESTION_SET_IN_USE | Explain that used content is protected from editing. |
| FILE_TOO_LARGE or INVALID_FILE_TYPE | Ask for an accepted image. |
| INTERNAL_ERROR or a network failure | Show a retry or recovery state; avoid automatically repeating write requests. |

A failed network response does not prove that a write was never committed.
Avoid blindly repeating answer submissions or session-control operations.

## Verified backend baseline

- Main local collection: 193 requests, 699 passing tests.
- Jest after documentation work: 76 passing tests across 13 suites.
- Recorded line coverage: 94.71%, from the 76-test coverage run documented in the test report.
- OpenAPI documentation: 27 operations.
- Live Render verification: 22 requests, 68 passing tests, zero errors.

These are recorded runs, not a claim that every future build will pass.
Re-run relevant checks when changing backend behavior.

## Known limits

1. Free hosting can sleep and introduce a cold-start delay.
2. Uploaded covers use ephemeral local storage and can disappear.
3. Free Render PostgreSQL expires thirty days after creation.
4. The backend has no WebSocket event stream.
5. Round resolution depends on host-triggered progression or ending.
6. There is no refresh-token flow or token-revocation logout endpoint.
7. Used question sets cannot be edited through the API.
8. There is no implemented question-set duplication endpoint.
9. No browser frontend is included in the SE1 backend.
10. Current verification is functional testing; it does not establish
    high-concurrency capacity or a production performance guarantee.

Hosting reference:
https://render.com/docs/free

## Prioritized SE2 backlog

| Priority | Work | Acceptance condition |
|---|---|---|
| P1 | Build registration, login, and role-aware navigation. | Each role reaches its permitted screens and handles 401 and 403 correctly. |
| P1 | Build the host's set and question editor. | Hosts can prepare valid content and receive clear feedback for frozen sets. |
| P1 | Build session creation, lobby, and host controls. | A host can run a session from waiting to a natural ending. |
| P1 | Build player joining, question display, answering, and leaderboard. | Two accounts can complete a game without exposing correctness before answering. |
| P1 | Add production frontend CORS configuration. | The deployed browser origin can call the API with normal authorization checks. |
| P1 | Implement loading, cold-start, empty, error, and recovery states. | The interface remains understandable during slow startup and failed requests. |
| P2 | Add durable cover storage. | Covers remain available across API restarts and redeployments. |
| P2 | Plan durable database hosting and recovery. | The deployment survives the free database expiry period and has a recovery process. |
| P2 | Add frontend component and end-to-end tests. | Core player, host, and administrator journeys have repeatable checks. |
| P2 | Evaluate refresh tokens, revocation, and login abuse controls. | A documented authentication extension is implemented and tested before claiming support. |
| P3 | Evaluate real-time updates and scheduled round resolution. | Clients receive consistent updates without aggressive polling. |
| P3 | Add question-set duplication or versioning. | Hosts can revise content while preserving existing game history. |
| P3 | Perform concurrency and load testing. | Capacity claims are based on measured multi-client behavior. |