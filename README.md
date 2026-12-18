# StudyTrack — Student Task & Study Planner

StudyTrack is a full-stack **MERN** web application that helps students plan and track their study work. A student registers, logs in, and manages personal study tasks — each with a title, description, subject, priority, due date and status. The dashboard shows summary statistics (totals, counts by status and priority, due-today and overdue tasks, and a completion progress bar), and the task list can be searched, filtered and sorted. A dark mode toggle is included. Every student only ever sees their own tasks.

This project was built as a practical software development assessment: the goal was a small, functional, well-structured application with real authentication, validation, error handling, automated API tests and clear documentation.

## Features

- **Authentication** — register and login with email + password; passwords are hashed with bcrypt before storage, sessions use signed JSON Web Tokens (JWT).
- **Task management (CRUD)** — create, view, edit and delete study tasks with title, description, subject, priority (low / medium / high), status (to do / in progress / done) and an optional due date.
- **Quick status change** — change a task's status directly from its card.
- **Search, filters & sorting** — search by title, subject or description; filter by status, priority and subject; sort by due date, priority or creation date (ascending or descending). Sorting and filtering happen on the server via query parameters.
- **Dashboard statistics** — total tasks, counts by status, counts by priority, tasks due today, overdue tasks (due date passed and not done), and a completion progress bar showing the percentage of tasks done.
- **Dark mode** — toggle in the navbar; the choice is saved in `localStorage` and applied with plain CSS variables.
- **Validation & error handling** — forms validate on the client for fast feedback, and the API validates again on the server, returning clean JSON errors with proper HTTP status codes (400, 401, 404, 409, 500).
- **Data isolation** — every task query is scoped to the logged-in user, so one student cannot read, edit or delete another student's tasks (covered by automated tests).
- **Protected routes** — the dashboard is only reachable when logged in; the login survives a page refresh via `localStorage`.

## Technologies Used

| Layer | Technology |
|---|---|
| Database | **MongoDB** with **Mongoose** (schemas, validation, queries) |
| Backend | **Node.js** + **Express.js** (REST API) |
| Frontend | **React.js** (Vite build tool, React Router, Axios) |
| Authentication | JSON Web Tokens (`jsonwebtoken`), bcrypt password hashing (`bcryptjs`) |
| Configuration | `dotenv` environment variables, CORS |
| Testing | Node's built-in test runner, Supertest, `mongodb-memory-server` (in-memory MongoDB, no local database needed for tests) |

## Application Architecture

```
Browser (React + Vite, port 5173)
   │  Axios requests to /api/*  (JWT attached automatically)
   ▼
Express API (Node.js, port 5000)
   routes → controllers → Mongoose models
   middleware: auth (JWT check), central error handler
   ▼
MongoDB (users + tasks collections)
```

- **Client** (`client/`) — React single-page app. `AuthContext` holds the logged-in user; an Axios interceptor attaches the JWT to every request; Vite proxies `/api` calls to the backend during development.
- **Server** (`server/`) — Express REST API organised as routes → controllers → models, with auth and error-handling middleware. `src/app.js` builds the app (used by tests), `src/server.js` connects to MongoDB and starts listening.
- **Database** — two collections: `users` (name, unique email, bcrypt password hash) and `tasks` (owner reference, title, description, subject, priority, status, due date, timestamps).

### Project structure

```
studytrack/
├── client/                  # React frontend (Vite)
│   ├── src/
│   │   ├── api/             # Axios instance + error helper
│   │   ├── components/      # Navbar, TaskForm, StatsCards, ProtectedRoute
│   │   ├── context/         # AuthContext (login state)
│   │   ├── pages/           # Login, Register, Dashboard
│   │   ├── App.jsx          # Route map
│   │   └── main.jsx         # Entry point
│   └── .env.example
├── server/                  # Express backend API
│   ├── src/
│   │   ├── config/          # MongoDB connection
│   │   ├── controllers/     # auth + task logic
│   │   ├── middleware/      # JWT auth, central error handler
│   │   ├── models/          # User, Task (Mongoose schemas)
│   │   ├── routes/          # /api/auth, /api/tasks
│   │   ├── utils/           # JWT helper
│   │   ├── app.js           # Express app factory
│   │   └── server.js        # Entry point
│   ├── tests/               # API tests (in-memory MongoDB)
│   └── .env.example
└── README.md
```

## Setup and Installation

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer (includes npm)
- A MongoDB database — either:
  - **Local MongoDB** installed on your machine, or
  - **MongoDB Atlas** (free cloud cluster) — create one at [mongodb.com/atlas](https://www.mongodb.com/atlas) and copy its connection string.

### 1. Install dependencies

From the project root:

```bash
npm run install-all
```

This installs the server and client dependencies. (Equivalent to running `npm install` inside both `server/` and `client/`.)

### 2. Configure environment variables

Copy the example file and fill in your own values:

```bash
cp server/.env.example server/.env
```

`server/.env`:

| Variable | Meaning | Example |
|---|---|---|
| `PORT` | Port the API listens on | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/studytrack` (local) or `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/studytrack` (Atlas) |
| `JWT_SECRET` | Secret used to sign login tokens — use a long random string | `change-me-to-a-long-random-secret` |
| `JWT_EXPIRES_IN` | How long a login token stays valid | `7d` |
| `CLIENT_URL` | Frontend origin allowed by CORS | `http://localhost:5173` |

The client needs no configuration for local development (Vite proxies `/api` to port 5000). `client/.env.example` documents the optional `VITE_API_URL` variable for other setups.

> Never commit a real `.env` file. It is listed in `.gitignore`.

## How to Run the Application

Open **two terminals** from the project root.

**Terminal 1 — backend API:**

```bash
npm run server
# StudyTrack API running on http://localhost:5000
```

**Terminal 2 — frontend:**

```bash
npm run client
# Vite dev server at http://localhost:5173
```

Then open **http://localhost:5173**, register an account, and start adding study tasks.

Quick check that the API is up: open http://localhost:5000/api/health — it should return `{"status":"ok","service":"StudyTrack API"}`.

### Other commands

```bash
npm test     # run the backend API tests (in-memory MongoDB, no setup needed)
npm run build  # production build of the React client into client/dist/
```

## API Endpoints

Base URL: `http://localhost:5000/api`. Protected endpoints need the header `Authorization: Bearer <token>`, where the token comes from register/login.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Register `{ name, email, password }` → user + token (201) |
| POST | `/api/auth/login` | No | Login `{ email, password }` → user + token |
| GET | `/api/auth/me` | Yes | Current logged-in user |
| GET | `/api/tasks` | Yes | List my tasks. Filters: `?status=todo\|in-progress\|done`, `?priority=low\|medium\|high`, `?subject=Maths` (exact, case-insensitive), `?search=text`. Sorting: `?sort=dueDate\|priority\|createdAt&order=asc\|desc` (default `createdAt` desc; tasks with no due date sort last). Invalid filter/sort/order values return 400 |
| GET | `/api/tasks/stats` | Yes | `{ total, byStatus, byPriority, overdue, dueToday, completionPercentage }` — dueToday = due on today's date and not done; completionPercentage = done/total × 100, rounded (0 when no tasks) |
| GET | `/api/tasks/:id` | Yes | Get one of my tasks |
| POST | `/api/tasks` | Yes | Create a task (201) |
| PUT | `/api/tasks/:id` | Yes | Update a task |
| DELETE | `/api/tasks/:id` | Yes | Delete a task |

Example — create a task:

```bash
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-token>" \
  -d '{"title":"Revise algebra","subject":"Maths","priority":"high","dueDate":"2026-12-20"}'
```

Errors are returned as JSON, for example `{ "message": "Title is required" }` with status 400, or `{ "message": "Not authorised, no token provided" }` with status 401.

## Testing

Backend API tests live in `server/tests/` and run against an in-memory MongoDB (`mongodb-memory-server`), so no local database is required:

```bash
npm test
```

The suite covers: health check, registration (including validation, short passwords and duplicate-email 409), login success/failure, token protection on `/api/auth/me`, full task CRUD, task input validation, per-user data isolation (another user gets 404), status/priority/search/subject filters, sorting by due date/priority/creation date (including 400s for invalid sort/order), and dashboard statistics including overdue, due-today and completion-percentage counting. 17 tests in total.

## Screenshots

Real screenshots of the running app with demo study tasks (taken 16 Dec 2026).

**Login page** — returning users log in with email and password (JWT auth).

![Login page](screenshots/login.png)

**Register page** — new students create an account.

![Register page](screenshots/register.png)

**Dashboard** — stats cards (total, to do, in progress, done, high priority, due today, overdue), completion progress bar, search, status/priority/subject filters, sort dropdown, and the task list with quick status change, edit and delete.

![Dashboard with stats and task list](screenshots/dashboard.png)

**Dashboard in dark mode** — same dashboard after switching the navbar theme toggle (choice saved in `localStorage`).

![Dashboard in dark mode](screenshots/dashboard-dark.png)

**Create task form** — title, description, subject, due date, priority and status, with validation.

![Create task form](screenshots/create-task.png)

## AI Development Experience — Code0

I used the **CodeZero AI IDE** extension by Frigga Labs (`frigga.code0`) in VS Code while working on this project on 18 December 2026. I opened the `studytrack-mern` repository in VS Code, signed in to CodeZero with my account, and connected OpenRouter.

One problem I faced at the start: my first question failed with the error **"Failed to authenticate: OAuth session expired and could not be refreshed"** because the AI Provider was set to Claude and that login had expired ([screenshot](code0-evidence/codezero-q1-oauth-error.png)). I opened CodeZero Settings, saw OpenRouter was already connected, switched the AI Provider to **OpenRouter (free)**, and after that everything worked ([screenshot](code0-evidence/codezero-settings-openrouter.png)).

I also ran the app locally on my laptop (`http://localhost:5173`), registered with my name, and added 3 study tasks to check the dashboard myself ([dashboard](code0-evidence/likith-local-run-dashboard.png), [tasks](code0-evidence/likith-local-run-tasks.png)).

Below are the 5 activities where I used Code0, how it helped, what I independently verified myself, and the final outcome.

### Activity 1 — Understanding the login flow

- **What I asked Code0:** "Explain how login works in this project, from the React login page to the JWT token."
- **How it helped:** Code0 traced the full flow across files: `Login.jsx` calls `login(email, password)` from `AuthContext`, which sends a POST request to `/auth/login` through the Axios instance. On the server, `authRoutes.js` passes it to `authController.js`, which checks the password with bcrypt and returns a JWT created by `generateToken.js`. The client saves the user object (with the token) in `localStorage` under `studytrack-user`, and the Axios interceptor adds the `Authorization: Bearer <token>` header to every later request. The server auth middleware verifies the token on protected routes.
- **What I independently verified:** I registered and logged in on my own laptop and confirmed the login stays after a page refresh, which matches the `localStorage` explanation. I also checked the file names Code0 mentioned against the repository, and they matched.
- **Final outcome:** I can now explain the complete login flow of my project, from the React form to the JWT check on the server. ([screenshot](code0-evidence/codezero-q1-login.png))

### Activity 2 — Understanding backend task sorting

- **What I asked Code0:** "How does task sorting work in the backend? Which sort fields are allowed?"
- **How it helped:** Code0 found the sorting code in `taskController.js` and explained that only three sort fields are allowed — `dueDate`, `priority` and `createdAt` — and any other value returns a 400 error. It also explained that priority sorting uses importance rank (low < medium < high), tasks with no due date always go last, and the sorting is done in JavaScript memory, not in MongoDB.
- **What I independently verified:** I opened `taskController.js` myself and checked the `SORT_FIELDS` list and the 400 validation. The backend tests also cover sorting, and they pass.
- **Final outcome:** I understood how my sort dropdown options connect to the backend query parameters. ([screenshots](code0-evidence/codezero-q2-sorting-1.png), [part 2](code0-evidence/codezero-q2-sorting-2.png))

### Activity 3 — Understanding the stats calculations

- **What I asked Code0:** "How are dueToday and completionPercentage calculated in the stats API?"
- **How it helped:** Code0 explained that `dueToday` counts tasks whose due date falls between the start of today and the start of tomorrow, and only if the task is not done. `completionPercentage` is `round(done / total × 100)`, and it stays 0 when there are no tasks, so there is no divide-by-zero error.
- **What I independently verified:** On my laptop dashboard, after adding 3 tasks and completing none, the progress bar showed "0 of 3 done (0%)", and my task due that day was highlighted as overdue. That matched Code0's explanation.
- **Final outcome:** I can explain how every number on my dashboard stats cards is calculated. ([screenshots](code0-evidence/codezero-q3-stats-1.png), [part 2](code0-evidence/codezero-q3-stats-2.png))

### Activity 4 — Understanding dark mode

- **What I asked Code0:** "How does dark mode work in this app? Where is the theme saved?"
- **How it helped:** Code0 found that the theme is saved in `localStorage` with the key `studytrack-theme`. The Navbar toggle button changes the theme state, a `useEffect` sets the `data-theme` attribute on the page and saves the choice, and `index.css` uses CSS variables that change values in dark mode.
- **What I independently verified:** I clicked the Dark button in my locally running app and confirmed the theme changes and stays after refresh, because of the saved `localStorage` value.
- **Final outcome:** I understood how a small frontend feature like dark mode is implemented with React state, `localStorage` and CSS variables. ([screenshots](code0-evidence/codezero-q4-darkmode-1.png), [part 2](code0-evidence/codezero-q4-darkmode-2.png))

### Activity 5 — Understanding the backend tests

- **What I asked Code0:** "What do the backend tests cover, and how many tests are there?"
- **How it helped:** Code0 reported **17 tests** in total — 7 in `auth.test.js` and 10 in `tasks.test.js` — and listed what they cover: register/login, duplicate email, invalid input, task CRUD, user data isolation, filters, sorting, subject filter and stats. It also explained the tests use `mongodb-memory-server` and `supertest`, so no real database is needed to run them. One honest observation: while exploring, one of Code0's `find` commands failed with exit code 255, but it recovered by listing the files another way and still gave the correct answer.
- **What I independently verified:** The test suite was run and all **17 tests pass**. The coverage list Code0 gave matches the test files in the repository.
- **Final outcome:** I understood what my backend tests protect and why the in-memory database makes them easy to run anywhere. ([screenshots](code0-evidence/codezero-q5-tests-1.png), [part 2](code0-evidence/codezero-q5-tests-2.png))

## Known Limitations

- Login tokens are stored in `localStorage` for simplicity; a production app would prefer httpOnly cookies with refresh-token rotation.
- No email verification or password-reset flow.
- Task list returns all of a user's tasks at once (no pagination) — fine at student scale, would add pagination for large lists.
- The production client build is not served by the Express server; in deployment the client and API would be hosted separately (set `VITE_API_URL` and `CLIENT_URL` accordingly).

### Code0 Evidence Screenshots

| Activity | Screenshot |
|---|---|
| OAuth error on first question | ![OAuth error](code0-evidence/codezero-q1-oauth-error.png) |
| Settings — OpenRouter connected | ![Settings](code0-evidence/codezero-settings-openrouter.png) |
| Activity 1 — Login flow | ![Q1](code0-evidence/codezero-q1-login.png) |
| Activity 2 — Sorting | ![Q2](code0-evidence/codezero-q2-sorting-1.png) |
| Activity 3 — Stats | ![Q3](code0-evidence/codezero-q3-stats-1.png) |
| Activity 4 — Dark mode | ![Q4](code0-evidence/codezero-q4-darkmode-1.png) |
| Activity 5 — Tests | ![Q5](code0-evidence/codezero-q5-tests-1.png) |
| App running locally | ![Local run](code0-evidence/likith-local-run-tasks.png) |
