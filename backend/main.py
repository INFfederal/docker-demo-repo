import os
import socket
import time
from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from psycopg.rows import dict_row
from pydantic import BaseModel

# Comes from the environment, so the same image runs anywhere (never hard-code secrets).
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://demo:demo@db:5432/demo")
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")


def get_conn():
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


def init_db(retries: int = 15, delay: float = 2.0):
    """Create the table. Retries because the database may still be starting."""
    for attempt in range(1, retries + 1):
        try:
            with get_conn() as conn:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS tasks (
                        id SERIAL PRIMARY KEY,
                        title TEXT NOT NULL,
                        done BOOLEAN NOT NULL DEFAULT FALSE,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
                    )
                    """
                )
            print("Database ready", flush=True)
            return
        except psycopg.OperationalError as exc:
            print(f"Waiting for database ({attempt}/{retries}): {exc}", flush=True)
            time.sleep(delay)
    raise RuntimeError("Could not connect to the database")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(title="Docker Demo API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TaskIn(BaseModel):
    title: str


@app.get("/api/health")
def health():
    """Shows which container answered, and whether the database is reachable."""
    try:
        with get_conn() as conn:
            conn.execute("SELECT 1")
        db = "connected"
    except psycopg.Error:
        db = "unreachable"
    return {"status": "ok", "container": socket.gethostname(), "database": db}


@app.get("/api/tasks")
def list_tasks():
    with get_conn() as conn:
        return conn.execute("SELECT * FROM tasks ORDER BY id DESC").fetchall()


@app.post("/api/tasks", status_code=201)
def create_task(task: TaskIn):
    title = task.title.strip()
    if not title:
        raise HTTPException(status_code=422, detail="Title cannot be empty")
    with get_conn() as conn:
        return conn.execute(
            "INSERT INTO tasks (title) VALUES (%s) RETURNING *", (title,)
        ).fetchone()


@app.patch("/api/tasks/{task_id}")
def toggle_task(task_id: int):
    with get_conn() as conn:
        row = conn.execute(
            "UPDATE tasks SET done = NOT done WHERE id = %s RETURNING *", (task_id,)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Task not found")
    return row


@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    with get_conn() as conn:
        conn.execute("DELETE FROM tasks WHERE id = %s", (task_id,))
