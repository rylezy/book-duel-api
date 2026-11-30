# API reference: Book Duel API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`.

Live API: https://book-duel-rylezy.onrender.com/api/v1

Swagger UI: https://book-duel-rylezy.onrender.com/api/v1/docs/

Base path: `/api/v1`.

JWT authentication uses `Authorization: Bearer <token>`.
Hub authentication uses the `X-Hub-Key` header.
Role, ownership, and gameplay restrictions are described in Swagger UI.

Errors use `{"error":{"code":"ERROR_CODE","message":"Explanation"}}`.

## Hub Contract

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| GET | `/health` | Check API and database availability | Public | 200, 503 |
| GET | `/game-info` | Read Book Duel information | Public | 200 |
| GET | `/results` | Read finished games and their results | X-Hub-Key | 200, 400, 401 |

## Authentication

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| POST | `/auth/register` | Register a PLAYER account | Public | 201, 400, 409 |
| POST | `/auth/login` | Log in and receive a JWT | Public | 200, 400, 401 |
| GET | `/auth/me` | Read the account belonging to the token | Bearer JWT | 200, 401 |

## Users

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| GET | `/users` | List user accounts as an administrator | Bearer JWT | 200, 400, 401, 403 |
| PATCH | `/users/{userId}/role` | Change an account role as an administrator | Bearer JWT | 200, 400, 401, 403, 404, 409 |

## Question Sets

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| GET | `/question-sets` | List the current host's question sets | Bearer JWT | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set | Bearer JWT | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read a question set owned by the current host | Bearer JWT | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Edit an unused question set | Bearer JWT | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}` | Delete an unused question set | Bearer JWT | 204, 400, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload or replace a question-set cover | Bearer JWT | 200, 400, 401, 403, 404, 409, 413 |

## Questions

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| GET | `/question-sets/{id}/questions` | List questions in a host-owned question set | Bearer JWT | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Create a question with its choices | Bearer JWT | 201, 400, 401, 403, 404, 409 |
| GET | `/question-sets/{id}/questions/{questionId}` | Read a question and its choices as its host | Bearer JWT | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Edit an unused question or replace its choices | Bearer JWT | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question from an unused set | Bearer JWT | 204, 400, 401, 403, 404, 409 |

## Sessions

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| POST | `/sessions` | Create a waiting game session | Bearer JWT | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a session using its join code | Public | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Start, advance, or end a session as its host | Bearer JWT | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List the players in a session | Public | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join a waiting session or retrieve an existing seat | Bearer JWT | 200, 201, 400, 401, 404, 409 |

## Gameplay

| Method | Path | Purpose | Authentication | Responses |
|---|---|---|---|---|
| GET | `/sessions/{code}/question` | Read the current gameplay question | Bearer JWT | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit one answer to the current question | Bearer JWT | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Read the session leaderboard | Public | 200, 400, 404 |

