# Docker demo: Python (FastAPI) + PostgreSQL + React

A small task app used for the internal Docker webinar.

```
React (Vite)  :5173  ──►  FastAPI  :8000  ──►  PostgreSQL :5432 (inside Docker only)
```

## Quick start

```bash
docker compose up --build
```

Then open:
- App: http://localhost:5173
- API docs: http://localhost:8000/docs
- Health check: http://localhost:8000/api/health

Stop everything: `docker compose down`
Stop and delete the database data too: `docker compose down -v`

## Requirements
- Docker Desktop (or Docker Engine) with Compose v2
- Nothing else. No Python, Node, or Postgres install needed.

## Project layout
```
docker-demo/
├── docker-compose.yml     # defines all 3 services
├── .env.example           # copy to .env to override defaults
├── backend/               # FastAPI + psycopg, Dockerfile
└── frontend/              # React + Vite, Dockerfile (+ Dockerfile.prod bonus)
```

## Useful commands
| Command | What it does |
|---|---|
| `docker compose up --build` | Build images and start everything |
| `docker compose up -d` | Start in the background |
| `docker compose ps` | List running services |
| `docker compose logs -f backend` | Follow backend logs |
| `docker compose exec db psql -U demo -d demo` | Open a SQL shell in the database |
| `docker compose exec backend sh` | Open a shell inside the backend container |
| `docker compose restart backend` | Restart one service |
| `docker compose down` | Stop and remove containers (data is kept) |
| `docker compose down -v` | Also delete the database volume |
| `docker images` / `docker ps -a` | List images / all containers |
