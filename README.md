# FrontRow – Event Ticket Booking System

A full-stack ticket booking app built test-first for the Incubyte Software Craftsperson TDD kata. People can sign up, browse and search upcoming events, book tickets, and cancel bookings before an event starts. Admins can add, edit and delete events and add seats.

<!-- After deploying, add your live links here: Live app: https://... and API: https://.../api/health -->

## Screenshots

| Events | Booking |
| --- | --- |
| ![Events page](docs/screenshots/events.png) | ![Booking dialog](docs/screenshots/booking.png) |
| **My bookings** | **Admin** |
| ![My bookings](docs/screenshots/my-bookings.png) | ![Admin page](docs/screenshots/admin.png) |

## Tech stack

| Part | Technology |
| --- | --- |
| Backend | Node.js, TypeScript, Express 5, Mongoose, Zod, JWT, bcrypt |
| Database | MongoDB (MongoDB Atlas in production) |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS 4, React Router |
| Tests | Vitest, Supertest, mongodb-memory-server |
| CI and hosting | GitHub Actions, Render (API), Vercel (frontend) |

## Project structure

```
backend/
  src/
    config/        environment and database connection
    models/        Mongoose schemas: User, Event, Booking
    validators/    Zod schemas for every request body and query
    services/      business rules (auth, events, bookings, admin seeding)
    controllers/   thin HTTP handlers: validate, call a service, respond
    routes/        URL to controller mapping and auth guards
    middleware/    JWT authentication, admin guard, error handler
  tests/           API and service tests against an in-memory MongoDB
frontend/
  src/
    lib/           API client, booking rules, search query builder, formatting
    auth/          session handling (login state, token storage)
    components/    ticket card, booking dialog, event form, shared UI
    pages/         login/register, events, my bookings, admin
.github/workflows/ci.yml   runs both test suites and the frontend build on every push
```

## Running it locally

You need Node.js 20 or newer and either a local MongoDB or a free MongoDB Atlas connection string.

**Backend**

```bash
cd backend
npm install
cp .env.example .env    # then fill in MONGO_URI and JWT_SECRET
npm run dev             # http://localhost:5000
```

**Frontend** (in a second terminal)

```bash
cd frontend
npm install
cp .env.example .env    # VITE_API_URL=http://localhost:5000
npm run dev             # http://localhost:5173
```

### Environment variables

| Backend variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign login tokens |
| `JWT_EXPIRES_IN` | Token lifetime, default `1d` |
| `CLIENT_URL` | Frontend URL(s) allowed by CORS, comma-separated |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | If set, this admin account is created on startup |

| Frontend variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Base URL of the backend API |

**Getting an admin account:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before starting the API. If that user doesn't exist it is created as an admin; if it exists as a regular user it is upgraded. New sign-ups are always regular users, and the API ignores any `role` sent by a client.

## Tests

```bash
cd backend && npm test             # 87 API and service tests
cd backend && npm run test:coverage
cd frontend && npm test            # 19 tests for booking rules and search
```

Backend tests start a throwaway in-memory MongoDB, so no database setup is needed. GitHub Actions runs everything on every push. See the full [test report](docs/test-report.md).

## API

All `/api/events` and `/api/bookings` routes need an `Authorization: Bearer <token>` header.

| Method | Path | Who | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | Create an account, returns user and token |
| POST | `/api/auth/login` | anyone | Log in, returns user and token |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | Filter by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| POST | `/api/events` | admin | Add an event |
| PUT | `/api/events/:id` | admin | Update any event fields |
| DELETE | `/api/events/:id` | admin | Delete an event and cancel its bookings |
| POST | `/api/events/:id/book` | user | Book tickets: `{ "tickets": 2 }` |
| POST | `/api/events/:id/add-seats` | admin | Add seats: `{ "seats": 50 }` |
| GET | `/api/bookings/me` | user | My bookings, newest first, with event details |
| POST | `/api/bookings/:id/cancel` | owner | Cancel my booking before the event starts |

Errors always come back as `{ "message": "..." }` with a matching status code (400, 401, 403, 404 or 409).

## How the business rules are enforced

- **Unique event code:** codes are stored in upper case and checked before every create and update, backed by a unique database index. A clash returns 409 with the code in the message.
- **Ticket count:** Zod rejects anything that isn't a whole number of at least 1. Requests for more seats than remain are rejected with how many are left. Seats never change on a rejected request.
- **No overselling:** seats are taken with a single conditional update (`seatsAvailable >= tickets` and the event hasn't started), so two people racing for the last seats can't both succeed. A test fires parallel bookings to prove it.
- **No past events:** booking is refused once an event's start time has passed.
- **Booking record:** each booking stores the user, event, ticket count, total price (price at booking time × tickets, rounded to paise), booking time and status.
- **Cancellation:** only the owner can cancel, only before the event starts, and only once. The status change only applies to a confirmed booking, so a double click can't return the seats twice.

## Deployment

The app deploys for free: MongoDB Atlas for the database, Render for the API (root directory `backend`, build `npm ci --include=dev --ignore-scripts && npm run build`, start `npm start`, health check `/api/health`) and Vercel for the frontend (root directory `frontend`, `VITE_API_URL` set to the API URL). Set the backend environment variables listed above, with `CLIENT_URL` set to the Vercel URL. Render's free plan sleeps when idle, so the first request after a pause takes about a minute.

## Development process

The history is arranged as red/green pairs. Each `test(...)` commit adds failing tests and the `feat(...)` commit after it makes them pass; the suites were run at every commit to confirm this, and GitHub Actions runs them on each push. The backend pairs come first, then the frontend's booking and search logic, then the UI.

The code was written with AI assistance and then arranged into this commit order, so the commit timestamps are close together. See "My AI Usage" below and the full chat in `prompts/`.

## My AI Usage

**Tools used:** Claude (claude.ai). The full, unedited chat is linked in [`prompts/README.md`](prompts/README.md). Every commit has a `Co-authored-by` trailer for Claude.

**How I used it:**

- Claude wrote essentially all of the code in this repository from the assessment brief: the Express API, the Mongoose models, the Zod validation, the tests, the React frontend and this documentation.
- It chose the architecture (thin controllers, business rules in services, an atomic seat update to stop overselling) and the order of the red/green commits.
- It ran both test suites at every commit to confirm the red and green results, and ran the finished app end to end with a real MongoDB while checking the screens.
- It also wrote the step-by-step guide I used for the free deployment on MongoDB Atlas, Render and Vercel.

**My reflection:** Using Claude turned this assessment from a build task into a review task. I gave it the brief and my constraints (a complete full-stack app, built test-first, deployable for free without using the terminal), and it produced the whole API, the React app, the tests and the CI setup in one session. That made a project of this size possible in the time available, and it ran both test suites at every commit, which gave a verified red/green record.

The cost is that I did not write this code line by line, so any understanding I have of it comes from reading it afterwards rather than from building it. The commit history was also arranged after the code existed, which is why the timestamps are close together. I have said that plainly in this README instead of presenting it as an organic TDD journey. The limit of AI help here is that passing tests show the code does what the tests say, not that I understand why it works.

If I did this again, I would write the tests for each feature myself first, use Claude for the implementation, and read every generated file before committing it.