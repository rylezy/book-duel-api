# User guide: Book Duel API

Live base URL:
https://book-duel-rylezy.onrender.com/api/v1

Swagger UI:
https://book-duel-rylezy.onrender.com/api/v1/docs/

All endpoint paths below are relative to the base URL.

Use Content-Type: application/json for JSON requests.
Cover uploads use multipart/form-data instead.

## Players

### 1. Register an account

Send POST /auth/register with school_id, full_name, email, and password.

Example:

```json
{
  "school_id": "2026-1234",
  "full_name": "Book Duel Reader",
  "email": "reader@bookduel.test",
  "password": "ReaderPass2026!"
}
```

Successful registration returns 201 and a user object with role PLAYER.

The school ID uses four digits, a dash, and four digits.
Passwords need at least eight characters, including a letter and a number.
Passwords must fit within the supported 72-byte bcrypt limit.

Common errors:

- VALIDATION_FAILED: correct the submitted fields.
- SCHOOL_ID_TAKEN: use the account already registered with that school ID.
- EMAIL_TAKEN: use another email address or the existing account.

### 2. Log in

Send POST /auth/login with school_id and password.

A successful 200 response contains token, token_type, expires_in, and user.

For protected requests, send:

```text
Authorization: Bearer your-token
```

In Swagger UI, click Authorize and paste only the token into bearerAuth.

Use GET /auth/me to confirm the authenticated account.

Common errors:

- INVALID_CREDENTIALS: check the school ID and password.
- AUTH_REQUIRED: send a login token.
- INVALID_TOKEN: log in again and replace the token.

Do not use X-Demo-User as a substitute for authentication.

### 3. Join a waiting game

Obtain the six-digit code from the host.

Send POST /sessions/{code}/players with your token and nickname:

```json
{
  "nickname": "ReaderOne"
}
```

A new seat returns 201 with five HP and zero score.
Joining again with the same account returns the existing seat with 200
and rejoined set to true. Its stored nickname, HP, and score remain attached
to that seat.

The server identifies your account from the token.

Common errors:

- SESSION_NOT_FOUND: check the code.
- NICKNAME_TAKEN: choose another nickname for that session.
- SESSION_FULL: the session already has ten players.
- SESSION_NOT_JOINABLE: gameplay has already started.
- SESSION_ENDED: new players cannot join an ended session.
- ALREADY_IN_GAME: finish the other active game first.

GET /sessions/{code} reads the session status.
GET /sessions/{code}/players lists its players.

### 4. Read the current question

After the host starts the game, send:

```text
GET /sessions/{code}/question
```

Include your token.

The response includes round_no, question_id, question text, choices,
started_at, and deadline_at. Choice correctness is hidden.

Common errors:

- SESSION_NOT_PLAYING: wait for the host or check whether the game ended.
- FORBIDDEN: join the session before reading its question.
- NO_OPEN_ROUND: there is no current round to answer.

### 5. Submit an answer

Before deadline_at, send POST /sessions/{code}/answers:

```json
{
  "question_id": 1,
  "choice_id": 1
}
```

Use the actual IDs returned by the API.

Send only these two fields. The server calculates points, damage,
total score, and remaining HP.

- Correct answer: 100 points and zero damage.
- Wrong answer: zero points and one damage.
- Missing answer: up to two damage when the round is resolved.
- Zero HP: the player becomes eliminated.

Common errors:

- ANSWER_ALREADY_SUBMITTED: the round already has your answer.
- NOT_CURRENT_QUESTION: retrieve the current question again.
- CHOICE_NOT_IN_QUESTION: use a choice from the current question.
- ANSWER_TOO_LATE: the answer deadline has passed.
- PLAYER_ELIMINATED: you can no longer answer.
- VALIDATION_FAILED: remove extra fields or correct the IDs.

Do not automatically resubmit an answer repeatedly after an uncertain
network response. Refresh the session state and handle a duplicate-answer
response without treating it as another scoring opportunity.

### 6. View the leaderboard

Send:

```text
GET /sessions/{code}/leaderboard?page=1&limit=10
```

This endpoint is public.

The response contains data and pagination metadata.
Players are ordered by score. Equal scores share a competition rank.

The leaderboard reports current scores. Hub completion is a separate rule.

### When a player completes a game

A player counts as completed in Hub results only when:

1. The session ends naturally with questions_ran_out or
   last_player_standing.
2. At least one non-voided round exists.
3. The player submitted a choice for every non-voided round.

A submitted wrong answer still counts as participation.
A timeout without a choice does not.
An early host_ended game does not count as completed.

## Hosts

### 1. Obtain HOST access

Register through POST /auth/register, then ask an administrator to promote
the account through PATCH /users/{userId}/role.

Registration cannot grant HOST or ADMIN access by itself.

Log in through POST /auth/login and confirm the role with GET /auth/me.
Use the host's token for authoring and session-control requests.

FORBIDDEN indicates missing role permission or ownership.

### 2. Create a question set

Send POST /question-sets:

```json
{
  "title": "Philippine Literature",
  "description": "A short literature quiz.",
  "subject": "Literature",
  "grade_level": "College"
}
```

The response returns the set identifier as id.

Use these endpoints to manage your sets:

| Task | Endpoint |
|---|---|
| List owned sets | GET /question-sets |
| Read one set | GET /question-sets/{id} |
| Include questions and choices | GET /question-sets/{id}?include=questions |
| Edit unused set metadata | PATCH /question-sets/{id} |
| Delete an unused set | DELETE /question-sets/{id} |

List queries support page, limit, q, subject, grade_level, sort, and order.
Use the permitted sorting values shown in Swagger UI.

Common errors:

- VALIDATION_FAILED: check title length or query values.
- QUESTION_SET_NOT_FOUND: check the ID.
- FORBIDDEN: the set belongs to another host.
- QUESTION_SET_IN_USE: prepare a different set for changes.

### 3. Add questions and choices

Send POST /question-sets/{id}/questions.

Example:

```json
{
  "text": "Jose Rizal wrote Noli Me Tangere.",
  "type": "true_false",
  "time_limit_sec": 20,
  "choices": [
    {"text": "True", "is_correct": true},
    {"text": "False", "is_correct": false}
  ]
}
```

Multiple-choice questions require four choices.
True-false questions require two choices labelled True and False.
Exactly one choice must be correct.

Time limits range from five to sixty seconds.
The server assigns question positions and choice positions.

| Task | Endpoint |
|---|---|
| List questions | GET /question-sets/{id}/questions |
| Read question and choices | GET /question-sets/{id}/questions/{questionId} |
| Edit question or replace choices | PATCH /question-sets/{id}/questions/{questionId} |
| Delete unused question | DELETE /question-sets/{id}/questions/{questionId} |

When replacing choices, submit the complete choice list.
Provide a matching choice list when changing question type.

Common errors include VALIDATION_FAILED, QUESTION_NOT_FOUND,
QUESTION_SET_FULL, FORBIDDEN, and QUESTION_SET_IN_USE.

Complete the content before creating a session.
Once a session references the set, its content is protected from changes.

### 4. Upload an optional cover

Send PUT /question-sets/{id}/cover with the host token.

In Postman:

1. Select Body → form-data.
2. Add a field named cover.
3. Change its type to File.
4. Select exactly one PNG or JPEG image, no larger than 1 MiB.
5. Let Postman generate the multipart Content-Type header.

The response includes cover_url.
Open that path on the API's origin to view the public image.

Common errors:

- COVER_REQUIRED: attach a file in the cover field.
- INVALID_FILE_TYPE: select a valid PNG or JPEG.
- INVALID_UPLOAD: correct the upload structure.
- FILE_TOO_LARGE: select an image no larger than 1 MiB.
- QUESTION_SET_IN_USE: the set is already used.

### 5. Create a session

Send POST /sessions:

```json
{
  "question_set_id": 1
}
```

Use your actual question-set ID.

The server returns a six-digit code and status waiting.
Share the code with players.

Use GET /sessions/{code}/players to check attendance.
At least one player and one question are required to start.

### 6. Start and advance gameplay

Start with PATCH /sessions/{code}:

```json
{
  "status": "playing"
}
```

The first round opens immediately.

For a game containing another question, advance with:

```json
{
  "current_position": 2
}
```

current_position means the next round number, not a question ID.
Continue sequentially; do not skip rounds.

Advancing resolves the current round after all active players answer or
its deadline expires. Missing answers are processed during resolution.

Common errors:

- NO_QUESTIONS: add questions before creating and starting the game.
- NOT_ENOUGH_PLAYERS: wait for a player to join.
- ROUND_OPEN: wait for answers or the deadline.
- NOT_NEXT_QUESTION: request only the next round.
- NO_MORE_QUESTIONS: the current question is the last one.
- FORBIDDEN: only the owning host controls the session.

### 7. Finish the game

After the final question is answered, send PATCH /sessions/{code}:

```json
{
  "status": "ended"
}
```

Resolving the final non-voided round permits a questions_ran_out ending.

Ending early records host_ended.
An incomplete round ended before its deadline can be voided.
Early host termination does not give players Hub completion credit.

Read the final leaderboard through
GET /sessions/{code}/leaderboard.

SESSION_ENDED indicates the game can no longer be changed.

## Admins

### First administrator

Render startup runs scripts/create-admin.js using ADMIN_SCHOOL_ID and
ADMIN_PASSWORD from deployment settings.

The script creates the configured administrator when absent.
An existing administrator is left unchanged.

Log in through POST /auth/login with those configured credentials.

### Find accounts and assign roles

Use GET /users with the administrator token.
The list supports pagination, search, role filtering, and sorting.

Use PATCH /users/{userId}/role:

```json
{
  "role": "HOST"
}
```

Permitted roles are PLAYER, HOST, and ADMIN.

Common errors:

- AUTH_REQUIRED or INVALID_TOKEN: log in again.
- FORBIDDEN: use an administrator account.
- USER_NOT_FOUND: check the account ID.
- CANNOT_CHANGE_OWN_ROLE: administrators cannot change their own role.
- VALIDATION_FAILED: use a permitted role.

## The Library Game Hub

GET /health and GET /game-info are public.

For finished results, send:

```text
GET /results
X-Hub-Key: the-configured-hub-key
```

A JWT does not replace the Hub key.

The response identifies the game and developer and contains finished
sessions with players, scores, completion flags, ranks, and podium entries.

For incremental retrieval:

```text
GET /results?since=2026-11-01T00:00:00.000Z
```

Only games ending strictly after the timestamp are returned.

- HUB_KEY_REQUIRED: supply the correct X-Hub-Key.
- INVALID_SINCE: supply a valid timestamp.

Keep the Hub key in trusted integration settings.
Do not embed it in publicly delivered frontend code.

## When something goes wrong

Errors use this structure:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Readable explanation"
  }
}
```

Validation errors can also include details.

| HTTP status | Meaning | Action |
|---|---|---|
| 400 | Invalid input or request format. | Correct the fields, IDs, JSON, or query parameters. |
| 401 | Authentication failed or the required credential is missing. | Log in again or supply the correct Hub key. |
| 403 | The account cannot perform the action. | Check role, ownership, or session membership. |
| 404 | A route or record was not found. | Check the URL, join code, and IDs. |
| 409 | Existing data or game state prevents the operation. | Read the error code and refresh relevant state. |
| 413 | Upload is too large. | Select a smaller image. |
| 500 | Unexpected server failure. | Record the action and time, then inspect server logs. |

The root address has no application route.
Use /api/v1/health or /api/v1/docs/ to verify the deployed API.

A sleeping Render service can take time to wake.
If a cover image disappears after deployment or restart, its local file
may have been lost on the hosting filesystem.