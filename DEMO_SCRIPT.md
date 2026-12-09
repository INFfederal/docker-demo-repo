# Docker webinar: demo script (about 20 min)

## Before the webinar (the day before)
- [ ] Docker Desktop installed, started, and signed in if required by your company
- [ ] Run once: `docker compose up --build`, check http://localhost:5173, then `docker compose down`
- [ ] Pre-pull images so nothing downloads live:
      `docker pull postgres:16-alpine python:3.12-slim node:20-alpine hello-world`
- [ ] Ports 5173, 8000 and 5432 are free (close any local dev servers or Postgres)
- [ ] Record a backup screen recording of the full demo
- [ ] Terminal font size large, notifications off
- [ ] Have `docker-demo/` open in your editor

---

## Step 1: First container (2 min)
```bash
docker run hello-world
docker run --rm python:3.12-slim python --version
```
Point: no Python installed on my laptop, yet it ran. `--rm` removes the container afterwards.

## Step 2: A database with one command (3 min)
```bash
docker network create demo-net
docker run -d --name db --network demo-net \
  -e POSTGRES_USER=demo -e POSTGRES_PASSWORD=demo -e POSTGRES_DB=demo \
  postgres:16-alpine
docker ps
docker exec -it db psql -U demo -d demo -c "SELECT version();"
```
Point: Postgres without installing Postgres. Containers on the same network reach each other by name (`db`).

## Step 3: Build and run the backend image (5 min)
Open `backend/Dockerfile` and walk through it line by line:
FROM, WORKDIR, COPY requirements first (layer caching), RUN pip install, COPY code, CMD.

```bash
cd backend
docker build -t demo-backend .
docker run -d --name backend --network demo-net -p 8000:8000 \
  -e DATABASE_URL=postgresql://demo:demo@db:5432/demo \
  demo-backend
docker logs backend
```
Open http://localhost:8000/docs and http://localhost:8000/api/health.
Point: `db` in the URL is the container name. `-p 8000:8000` publishes the port to my machine.

Clean up before the next step:
```bash
docker rm -f backend db
docker network rm demo-net
cd ..
```
Say: "That was a lot of commands to remember. This is why Compose exists."

## Step 4: The whole stack with Compose (5 min)
Open `docker-compose.yml` and explain the three services, `depends_on` with the health check, ports, volumes, and environment variables.

```bash
docker compose up --build
```
Open http://localhost:5173. Add 2-3 tasks. Point at the three-layer panel at the top: it shows the backend container ID and the database status.

## Step 5: Live reload with bind mounts (2 min)
1. Edit `frontend/src/App.jsx` (for example change the heading text) and save. The browser updates instantly.
2. Edit `backend/main.py` (for example add a field to the health response) and save. Uvicorn reloads. Refresh http://localhost:8000/api/health.

Point: bind mounts (`./backend:/app`) mean you keep editing in your own editor while the app runs in the container.

## Step 6: Data persistence (2 min)
```bash
docker compose down        # containers gone
docker compose up -d       # back again
```
Refresh: your tasks are still there (named volume `pgdata`).
```bash
docker compose down -v     # also deletes the volume
docker compose up -d
```
Refresh: empty. Point: volumes hold data, containers are disposable.

## Step 7: Day-to-day survival commands (1 min)
```bash
docker compose ps
docker compose logs -f backend
docker compose exec db psql -U demo -d demo -c "SELECT * FROM tasks;"
docker compose exec backend sh
```

---

## Optional bonus: smaller production image (if time allows)
```bash
docker build -f frontend/Dockerfile.prod -t demo-frontend-prod frontend
docker images | grep demo-frontend
```
Point: multi-stage build ships only static files on nginx, far smaller than the dev image with Node and node_modules.

## Likely questions
- **Docker vs VM?** Containers share the host kernel, so they start in seconds and use less memory.
- **Where is my data?** In the named volume; `docker volume ls`.
- **Do I need Docker in production?** Same images can run on servers, Kubernetes, or cloud services; this is the foundation.
- **Is Docker Desktop free?** Check your company's licensing before rolling out.

## Troubleshooting
| Problem | Fix |
|---|---|
| `port is already allocated` | Something else uses 5173/8000/5432. Stop it or change the left side of the port mapping (e.g. `"8001:8000"`). |
| Frontend shows "Can't reach the backend" | Check `docker compose ps` and `docker compose logs backend`. |
| Hot reload not working | Already handled with `usePolling` in `vite.config.js`; restart the frontend container if needed. |
| Stale or odd state | `docker compose down -v` then `docker compose up --build`. |
| Slow first start | Images are downloading; pre-pull them as in the checklist. |
