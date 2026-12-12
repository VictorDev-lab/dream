# DEAM Full-Stack App

A lightweight full-stack task application built with Node.js, Express, HTML, CSS, and vanilla JavaScript.

## Run locally

```powershell
npm install
npm start
```

Open http://localhost:3000.

For automatic server restarts during development:

```powershell
npm run dev
```

## API

- `GET /api/status` — application status
- `GET /api/items` — list tasks
- `POST /api/items` — create a task
- `PATCH /api/items/:id` — update a task
- `DELETE /api/items/:id` — delete a task

## Database

Tasks are stored persistently in `back/data/deam.sqlite` using SQLite. The database and tables are created automatically on first startup, and starter tasks are added only when the table is empty.

The database file is generated locally and excluded from Git. This setup is ideal for local development and simple hosted deployments that provide persistent disk storage.

For managed production hosting, PostgreSQL is the next step. Keep the database connection and schema setup behind `back/database.js`, then replace the SQLite queries with parameterized PostgreSQL queries.
