# Dream Full-Stack App

A lightweight full-stack task application built with Node.js, Express, HTML, CSS, and vanilla JavaScript.

## Run locally

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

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

Tasks are stored automatically using one of two databases:

- **Local development:** SQLite at `back/data/deam.sqlite`
- **Hosted production:** PostgreSQL through the `DATABASE_URL` environment variable

The SQLite database and WAL files are generated locally and excluded from Git. Production automatically switches to PostgreSQL whenever `DATABASE_URL` is set.

For a hosted deployment, keep `DATABASE_URL` in the hosting platform's environment settings. Never place it in source code or commit a `.env` file.

## Hosting on Render

1. Create a PostgreSQL database on Neon or Render.
2. Copy the PostgreSQL connection string.
3. Push this repository to GitHub.
4. Create a Render Web Service from the repository.
5. Set `DATABASE_URL` to the PostgreSQL connection string.
6. Set `NODE_ENV` to `production`.
7. Use `npm install` as the build command and `npm start` as the start command.

The server automatically uses PostgreSQL when `DATABASE_URL` exists. Without that variable, it uses the local SQLite database.
