import os
import pytest
from fastapi.testclient import TestClient

# Force SQLite test DB file (simple)
os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["CORS_ORIGINS"] = "http://localhost:3000"

from app.main import app  # noqa: E402

client = TestClient(app)

def test_happy_path_create_project_and_task_and_list():
    # create project
    r = client.post("/api/projects", json={"name": "Demo"})
    assert r.status_code == 201, r.text
    project = r.json()
    assert project["name"] == "Demo"

    # create task
    r = client.post(f"/api/projects/{project['id']}/tasks", json={"title": "Ship MVP", "priority": 1, "status": "Todo"})
    assert r.status_code == 201, r.text
    task = r.json()
    assert task["title"] == "Ship MVP"
    assert task["priority"] == 1
    assert task["status"] == "Todo"

    # list tasks
    r = client.get(f"/api/projects/{project['id']}/tasks")
    assert r.status_code == 200, r.text
    tasks = r.json()
    assert len(tasks) == 1
    assert tasks[0]["id"] == task["id"]

def test_error_path_patch_missing_task_returns_404():
    r = client.patch("/api/tasks/999999", json={"status": "Done"})
    assert r.status_code == 404
    assert r.json()["detail"] == "Task not found"
