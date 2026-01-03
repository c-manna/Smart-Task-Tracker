from sqlalchemy.orm import Session
from sqlalchemy import select
from . import models

ALLOWED_STATUSES = {"Todo", "In-Progress", "Done"}

def list_projects(db: Session):
    return db.execute(select(models.Project).order_by(models.Project.id.asc())).scalars().all()

def create_project(db: Session, name: str):
    proj = models.Project(name=name)
    db.add(proj)
    db.commit()
    db.refresh(proj)
    return proj

def get_project(db: Session, project_id: int):
    return db.get(models.Project, project_id)

def list_tasks_for_project(db: Session, project_id: int, status: str | None):
    stmt = select(models.Task).where(models.Task.project_id == project_id).order_by(models.Task.id.asc())
    if status:
        stmt = stmt.where(models.Task.status == status)
    return db.execute(stmt).scalars().all()

def create_task(db: Session, project_id: int, title: str, priority: int, status: str):
    task = models.Task(project_id=project_id, title=title, priority=priority, status=status)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task

def get_task(db: Session, task_id: int):
    return db.get(models.Task, task_id)

def patch_task(db: Session, task: models.Task, *, title=None, priority=None, status=None):
    if title is not None:
        task.title = title
    if priority is not None:
        task.priority = priority
    if status is not None:
        task.status = status
    db.add(task)
    db.commit()
    db.refresh(task)
    return task
