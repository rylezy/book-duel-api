# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-11-30.
Descriptions explain the implemented Book Duel database.

## Reading this document

- PK means primary key.
- FK means foreign key.
- Null indicates whether the database permits an empty value.
- Auto number means PostgreSQL generates the identifier.
- Repeated UNIQUE constraint names identify a combined constraint,
  not separate uniqueness for each column.
- ON DELETE CASCADE removes dependent records.
- ON DELETE RESTRICT prevents deleting a referenced record.

Database constraints and API validation have different responsibilities.
For example, password_hash permits NULL in the database for compatibility,
but public registration requires a password and stores its bcrypt hash.

### `answers`

Stores one player's answer or timeout result for a round.
Links session_players to rounds and records server-calculated points
and damage.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Unique identifier of an answer record. |
| `round_id` | integer | no | | FK REFERENCES rounds(round_id) ON DELETE CASCADE; UNIQUE (uq_one_answer) | Round in which the answer was recorded. |
| `session_player_id` | integer | no | | FK REFERENCES session_players(session_player_id) ON DELETE CASCADE; UNIQUE (uq_one_answer) | Player seat that submitted the answer or received a timeout result. |
| `choice_id` | integer | yes | | FK REFERENCES choices(choice_id) ON DELETE RESTRICT; CHECK (ck_answer_pair); CHECK (ck_correct_choice) | Selected choice; NULL when no answer was submitted. |
| `is_correct` | boolean | no | `false` | CHECK (ck_correct_choice); CHECK (ck_correct_safe); CHECK (ck_score_correct) | Whether the selected choice was correct, determined by the server. |
| `damage_taken` | smallint | no | `0` | CHECK (ck_damage); CHECK (ck_correct_safe) | HP deducted for this result; permitted values are 0, 1, or 2. |
| `score_earned` | integer | no | `0` | CHECK (ck_score_earned); CHECK (ck_score_correct) | Nonnegative points awarded for this answer; incorrect answers earn zero. |
| `answered_at` | timestamp with time zone | yes | | CHECK (ck_answer_pair) | Submission time; NULL when no choice was submitted. |

Rules:

- uq_one_answer applies to (round_id, session_player_id).
  A player has at most one answer record per round.
- choice_id and answered_at must either both be NULL or both have values.
- A correct answer must have a selected choice and zero damage.
- Only correct answers can earn points.
- The API validates that the selected choice belongs to the current question.

### `choices`

Stores the available answer choices for each question.
Correctness is available through host authoring endpoints and hidden
from the player-facing current-question response.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | PK | Unique identifier of an answer choice. |
| `question_id` | integer | no | | FK REFERENCES questions(question_id) ON DELETE CASCADE; UNIQUE (uq_choice_position) | Question to which the choice belongs. |
| `text` | character varying(120) | no | | CHECK (ck_choice_text) | Nonempty answer-choice text, up to 120 characters. |
| `position` | smallint | no | | CHECK (ck_choice_pos); UNIQUE (uq_choice_position) | Display position from 0 to 3, assigned by the server. |
| `is_correct` | boolean | no | `false` | | Indicates whether this is the correct choice. |

Rules:

- uq_choice_position applies to (question_id, position).
- The API requires four choices for multiple-choice questions.
- The API requires two choices labelled True and False for true-false questions.
- The API requires exactly one correct choice per question.
- The server assigns choice positions from the submitted array order.

### `question_sets`

Stores host-owned collections of questions and their optional cover images.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | PK | Unique identifier of a question set; returned as id by question-set endpoints. |
| `host_id` | integer | no | | FK REFERENCES users(user_id) ON DELETE CASCADE | Account that owns the question set. |
| `title` | character varying(80) | no | | CHECK (ck_set_title) | Question-set title, containing 3 to 80 characters. |
| `description` | character varying(255) | yes | | | Optional explanation of the question set, up to 255 characters. |
| `subject` | character varying(60) | yes | | | Optional subject label used for searching and filtering. |
| `grade_level` | character varying(30) | yes | | | Optional intended grade or education level. |
| `created_at` | timestamp with time zone | no | `now()` | | Time the question set was created. |
| `cover_url` | character varying(255) | yes | | | Public path of the uploaded cover image; NULL when no cover exists. |

Rules:

- The API requires HOST access and assigns ownership from the authenticated account.
- Only the owning host can manage the set.
- The API prevents changes to sets already referenced by a session.
- Cover uploads accept one PNG or JPEG image up to 1 MiB.
- The server checks uploaded image signatures and generates filenames.

### `questions`

Stores ordered questions belonging to a question set, including their
type and answer time limit.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Unique identifier of a question. |
| `question_set_id` | integer | no | | FK REFERENCES question_sets(question_set_id) ON DELETE CASCADE; UNIQUE (uq_question_position) | Question set containing this question. |
| `text` | text | no | | CHECK (ck_question_text) | Nonempty question prompt. |
| `type` | character varying(15) | no | | CHECK (ck_question_type) | Question format: multiple_choice or true_false. |
| `time_limit_sec` | smallint | no | `20` | CHECK (ck_question_time) | Time allowed to answer, from 5 to 60 seconds. |
| `position` | smallint | no | | CHECK (ck_question_pos); UNIQUE (uq_question_position) | Question position within its set, from 1 to 50. |

Rules:

- uq_question_position applies to (question_set_id, position).
- The API assigns an available question position.
- A set contains at most 50 questions through the API.
- Question and choice changes use transactions.
- Questions belonging to a used set cannot be edited or deleted through the API.

### `rounds`

Stores each question issued during a game session, including its
answer deadline and resolution status.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `round_id` | integer | no | auto number | PK | Unique identifier of a gameplay round. |
| `session_id` | integer | no | | FK REFERENCES sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_round_no); UNIQUE (uq_round_question) | Session in which the round occurs. |
| `question_id` | integer | no | | FK REFERENCES questions(question_id) ON DELETE RESTRICT; UNIQUE (uq_round_question) | Question issued during the round. |
| `round_no` | smallint | no | | UNIQUE (uq_round_no); CHECK (ck_round_no) | Sequential round number within the session, starting at 1. |
| `status` | character varying(6) | no | `'open'` | CHECK (ck_round_status); CHECK (ck_round_closed); CHECK (ck_round_voided) | Round state: open or closed. |
| `is_voided` | boolean | no | `false` | CHECK (ck_round_voided) | Whether the closed round was voided instead of normally resolved. |
| `started_at` | timestamp with time zone | no | `now()` | CHECK (ck_round_deadline) | Time the round opened. |
| `deadline_at` | timestamp with time zone | no | | CHECK (ck_round_deadline) | Answer deadline, which must be later than started_at. |
| `closed_at` | timestamp with time zone | yes | | CHECK (ck_round_closed) | Time the round closed; NULL while it remains open. |

Rules:

- uq_round_no applies to (session_id, round_no).
- uq_round_question applies to (session_id, question_id).
- A question cannot be issued twice in the same session.
- A closed round must have closed_at; an open round must not.
- A voided round must be closed.
- The API rejects answers at or after the deadline.
- Advancing normally waits for all active players to answer or for the deadline.

### `session_players`

Stores an account's seat and gameplay state within a session.
Separates persistent user accounts from session-specific nicknames,
HP, scores, and results.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_player_id` | integer | no | auto number | PK | Unique identifier of a player seat in a session. |
| `session_id` | integer | no | | FK REFERENCES sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_one_seat); UNIQUE (uq_player_nickname) | Session joined by this player. |
| `user_id` | integer | no | | FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_one_seat) | Authenticated account occupying the seat. |
| `nickname` | character varying(20) | no | | UNIQUE (uq_player_nickname); CHECK (ck_player_nickname) | Session display name containing 2 to 20 characters. |
| `hp` | smallint | no | `5` | CHECK (ck_player_hp); CHECK (ck_eliminated_hp) | Remaining health points, from 0 to 5. |
| `score` | integer | no | `0` | CHECK (ck_player_score) | Nonnegative accumulated score calculated by the server. |
| `is_eliminated` | boolean | no | `false` | CHECK (ck_eliminated_hp); CHECK (ck_winner_alive) | Whether the player's HP has reached zero. |
| `is_winner` | boolean | no | `false` | CHECK (ck_winner_alive) | Whether the player was declared a winner at natural game completion. |
| `joined_at` | timestamp with time zone | no | `now()` | | Time the account first joined this session. |

Rules:

- uq_one_seat applies to (session_id, user_id).
- uq_player_nickname applies to (session_id, nickname).
- One account cannot occupy multiple seats in the same session.
- A nickname cannot be duplicated within a session.
- is_eliminated must equal whether hp is zero.
- An eliminated player cannot be marked as a winner.
- The API permits at most ten players in a session.
- Rejoining returns the existing seat instead of creating another.

### `sessions`

Stores games created by hosts, their join codes, lifecycle states,
and ending information.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Internal unique identifier of a game session. |
| `host_id` | integer | no | | FK REFERENCES users(user_id) ON DELETE RESTRICT | Account that created and controls the session. |
| `question_set_id` | integer | no | | FK REFERENCES question_sets(question_set_id) ON DELETE RESTRICT | Question set selected for the game. |
| `join_code` | character varying(6) | no | | UNIQUE (uq_session_join_code); CHECK (ck_join_code) | Unique six-digit public join code; its first digit is nonzero. |
| `status` | character varying(10) | no | `'waiting'` | CHECK (ck_session_status); CHECK (ck_ended_reason); CHECK (ck_ended_at) | Session state: waiting, playing, or ended. |
| `end_reason` | character varying(25) | yes | | CHECK (ck_end_reason); CHECK (ck_ended_reason) | Ending reason; NULL until the session ends. |
| `created_at` | timestamp with time zone | no | `now()` | | Time the host created the session. |
| `started_at` | timestamp with time zone | yes | | | Time gameplay started; NULL before starting. |
| `ended_at` | timestamp with time zone | yes | | CHECK (ck_ended_at) | Time the session ended; NULL before ending. |

Rules:

- Allowed ending reasons are last_player_standing, questions_ran_out,
  and host_ended.
- end_reason and ended_at are present exactly when status is ended.
- The API assigns the join code and host from server-controlled values.
- Starting requires at least one question and one joined player.
- Only the owning host can start, advance, or end the session.
- An early host-ended game does not count as natural completion.
- Hub results are calculated from finished sessions and their player answers.

### `users`

Stores persistent accounts used for authentication, role-based access,
question-set ownership, and participation in sessions.

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Unique identifier of a user account. |
| `school_id` | character varying(20) | no | | UNIQUE (uq_user_school_id) | Unique school identifier used to log in. |
| `username` | character varying(40) | yes | | CHECK (ck_user_username); UNIQUE (uq_user_username) | Optional legacy username retained for compatibility; current login uses school_id. |
| `email` | character varying(255) | no | | UNIQUE (uq_user_email) | Unique email address associated with the account. |
| `password_hash` | character varying(60) | yes | | | Bcrypt password hash used for authentication; never the plaintext password. |
| `role` | character varying(20) | no | `'PLAYER'` | CHECK (ck_user_role) | Account access level: PLAYER, HOST, or ADMIN. |
| `created_at` | timestamp with time zone | no | `now()` | | Time the account was created. |
| `full_name` | character varying(100) | no | | CHECK (ck_user_full_name) | Account holder's full display name. |

Rules:

- Public registration validates school_id using the format 1234-5678.
- Public registration always creates a PLAYER, regardless of a requested role.
- An administrator promotes accounts to the required role.
- Passwords are validated and hashed before being stored.
- Password hashes are excluded from normal model queries and API responses.
- Login explicitly retrieves the hash to compare the submitted password.
- JWTs authenticate requests; account roles are checked against the database.
- The Render startup script creates the initial ADMIN when that account is absent.