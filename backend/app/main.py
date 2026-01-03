# import os
# from typing import List, Optional
# from fastapi import FastAPI, HTTPException, Query
# from fastapi.middleware.cors import CORSMiddleware
# from . import schemas

# app = FastAPI(title="Smart Task Tracker API (Scaffold)", version="0.0.1")

# CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000")
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[o.strip() for o in CORS_ORIGINS.split(",")],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# @app.get("/healthz")
# def healthz():
#     return {"ok": True}

# # --- Stubs for candidate to implement ---
# @app.get("/api/projects", response_model=List[schemas.ProjectRead])
# def list_projects():
#     raise HTTPException(status_code=501, detail="Not Implemented")

# @app.post("/api/projects", response_model=schemas.ProjectRead)
# def create_project(body: schemas.ProjectCreate):
#     raise HTTPException(status_code=501, detail="Not Implemented")

# @app.get("/api/projects/{project_id}/tasks", response_model=List[schemas.TaskRead])
# def list_tasks(project_id: int, status: Optional[schemas.Status] = Query(None)):
#     raise HTTPException(status_code=501, detail="Not Implemented")

# @app.post("/api/projects/{project_id}/tasks", response_model=schemas.TaskRead)
# def create_task(project_id: int, body: schemas.TaskCreate):
#     raise HTTPException(status_code=501, detail="Not Implemented")

# @app.patch("/api/tasks/{task_id}", response_model=schemas.TaskRead)
# def update_task(task_id: int, body: schemas.TaskUpdate):
#     raise HTTPException(status_code=501, detail="Not Implemented")

# @app.post("/api/ai/intake", response_model=schemas.AIIntakeResponse)
# def ai_intake(body: schemas.AIIntakeRequest):
#     raise HTTPException(status_code=501, detail="Not Implemented")

import os
from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .db import Base, engine, get_db
from . import models, schemas, crud
from .ai import suggest_title, suggest_priority

app = FastAPI(title="Smart Task Tracker API")

# CORS for Next.js dev; adjust allowed origins if needed
origins_env = os.getenv("CORS_ORIGINS", "http://localhost:3000")
origins = [o.strip() for o in origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)

@app.get("/healthz")
def healthz():
    return {"ok": True}

# 1) Projects
@app.get("/api/projects", response_model=list[schemas.ProjectOut])
def get_projects(db: Session = Depends(get_db)):
    return crud.list_projects(db)

@app.post("/api/projects", response_model=schemas.ProjectOut, status_code=201)
def post_project(payload: schemas.ProjectCreate, db: Session = Depends(get_db)):
    try:
        return crud.create_project(db, payload.name.strip())
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Project name already exists")

# 2) Tasks under project
@app.get("/api/projects/{project_id}/tasks", response_model=list[schemas.TaskOut])
def get_project_tasks(
    project_id: int,
    status: str | None = Query(default=None, description="Todo / In-Progress / Done"),
    db: Session = Depends(get_db),
):
    proj = crud.get_project(db, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    if status is not None and status not in crud.ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status filter")

    return crud.list_tasks_for_project(db, project_id, status)

@app.post("/api/projects/{project_id}/tasks", response_model=schemas.TaskOut, status_code=201)
def post_project_task(project_id: int, payload: schemas.TaskCreate, db: Session = Depends(get_db)):
    proj = crud.get_project(db, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")

    if payload.status not in crud.ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid task status")

    return crud.create_task(
        db,
        project_id=project_id,
        title=payload.title.strip(),
        priority=payload.priority,
        status=payload.status,
    )

# 3) Patch task
@app.patch("/api/tasks/{task_id}", response_model=schemas.TaskOut)
def patch_task(task_id: int, payload: schemas.TaskPatch, db: Session = Depends(get_db)):
    task = crud.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if payload.status is not None and payload.status not in crud.ALLOWED_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid task status")

    return crud.patch_task(
        db,
        task,
        title=payload.title.strip() if payload.title is not None else None,
        priority=payload.priority,
        status=payload.status,
    )

# 4) Fake AI intake
@app.post("/api/ai/intake", response_model=schemas.AIIntakeOut)
def ai_intake(payload: schemas.AIIntakeIn):
    title = suggest_title(payload.text)
    priority = suggest_priority(payload.text)
    return {"title": title, "priority": priority}
