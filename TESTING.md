# Testing Guide — Quizzz

This project uses an isolated automated testing stack across backend, frontend, and end-to-end workflows.

## Stack

- **Backend Unit & API Integration:** Vitest + Supertest + `mongodb-memory-server`
- **Frontend Unit & Component Tests:** Vitest + `@testing-library/react` + `jsdom`
- **End-to-End Browser Tests:** Playwright (`@playwright/test`)

---

## 1. Installing Testing Dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install

# Install Chromium for Playwright E2E (one-time)
npx playwright install chromium
```

---

## 2. Running Tests

### Backend Integration & Security Tests
```bash
cd backend
npm test
```
Runs all suites in `backend/tests/`:
- `auth.test.js` — Registration, duplicate email, login, JWT protection, cross-user resource isolation
- `quizSecurity.test.js` — Answer/explanation stripping, private quiz `403`, invalid IDs, crypto share codes, `shareCodeLimiter`
- `aiValidation.test.js` — Prompt input sanitization, AI output validation, API `400` rejections
- `attemptLifecycle.test.js` — Start, answer, duplicate guard, late-submission rejection, pre-completion result blocking, and concurrent `Promise.all` submission idempotency
- `leaderboard.test.js` — Global & quiz leaderboards, tied XP ranking, pagination, empty state

### Frontend Unit & Component Tests
```bash
cd frontend
npm test
```
Runs all suites in `frontend/tests/unit/`:
- `api.test.js` — Verifies HTTP `4xx`/`5xx` responses do **not** trigger `DEMO_MODE`, while network failures do
- `QuizCard.test.jsx` — Option selection, timer countdown/timeout (`-1`), explanation rendering
- `authForms.test.jsx` — Login & registration form validation

### End-to-End Browser Tests
```bash
cd frontend
npm run build
npm run test:e2e
```
Runs Playwright specs in `frontend/tests/e2e/` against a local Next.js production server (`http://localhost:3000`).

---

## 3. Isolated Test Database Safety

- When running `npm test` in `backend/`, `NODE_ENV` is set to `'test'`.
- `backend/src/server.js` skips `dotenv.config()`, `connectDB()`, and `app.listen()` in `'test'` mode.
- `backend/tests/setup.js` starts an ephemeral **`mongodb-memory-server`** instance, sets test-only `JWT_SECRET` and placeholder API keys, clears all collections after every test (`afterEach`), and drops/stops the in-memory database in `afterAll`.
- **Tests never connect to MongoDB Atlas or read production `.env` credentials.**
