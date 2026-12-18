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

> **TODO (Likith):** This section must be filled in by you after you actually use the **Code0 VS Code extension** while working on this project. Do not write anything here that you did not really do. For each of 3–5 activities, copy the block below and fill it in honestly.

The assessment required using the Code0 VS Code extension during development. Below are the activities where I used it, how it helped, what I independently verified myself, and the final outcome.

### Activity 1 — [short title, e.g. "Understanding the task routes"]

- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Activity 2 — [short title]

- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Activity 3 — [short title]

- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Activity 4 — [short title] *(optional)*

- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

### Activity 5 — [short title] *(optional)*

- **What I asked Code0:**
- **How it helped:**
- **What I independently verified:**
- **Final outcome:**

## Known Limitations

- Login tokens are stored in `localStorage` for simplicity; a production app would prefer httpOnly cookies with refresh-token rotation.
- No email verification or password-reset flow.
- Task list returns all of a user's tasks at once (no pagination) — fine at student scale, would add pagination for large lists.
- The production client build is not served by the Express server; in deployment the client and API would be hosted separately (set `VITE_API_URL` and `CLIENT_URL` accordingly).
