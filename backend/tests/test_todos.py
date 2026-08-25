import pytest
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db

SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"

engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

client = TestClient(app)

def test_health_check():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_create_todo():
    payload = {
        "title": "Buy grocery items",
        "description": "Milk, eggs, bread",
        "due_date": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat()
    }
    response = client.post("/api/todos", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["title"] == payload["title"]
    assert data["description"] == payload["description"]
    assert data["is_completed"] is False
    assert data["is_overdue"] is False
    assert "id" in data

def test_overdue_detection():
    past_due = (datetime.now(timezone.utc) - timedelta(hours=5)).isoformat()
    payload = {
        "title": "Past due assignment",
        "due_date": past_due
    }
    response = client.post("/api/todos", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["is_overdue"] is True

def test_toggle_todo_status():
    create_res = client.post("/api/todos", json={"title": "Test toggle"})
    todo_id = create_res.json()["id"]

    patch_res = client.patch(f"/api/todos/{todo_id}", json={"is_completed": True})
    assert patch_res.status_code == 200
    assert patch_res.json()["is_completed"] is True

def test_filtering():
    client.post("/api/todos", json={"title": "Active item 1"})
    res2 = client.post("/api/todos", json={"title": "Completed item 2"})
    todo2_id = res2.json()["id"]
    client.patch(f"/api/todos/{todo2_id}", json={"is_completed": True})

    all_res = client.get("/api/todos")
    assert len(all_res.json()) == 2

    active_res = client.get("/api/todos?status=active")
    assert len(active_res.json()) == 1
    assert active_res.json()[0]["title"] == "Active item 1"

    completed_res = client.get("/api/todos?status=completed")
    assert len(completed_res.json()) == 1
    assert completed_res.json()[0]["title"] == "Completed item 2"

def test_delete_todo():
    create_res = client.post("/api/todos", json={"title": "Item to delete"})
    todo_id = create_res.json()["id"]

    del_res = client.delete(f"/api/todos/{todo_id}")
    assert del_res.status_code == 204

    get_res = client.get(f"/api/todos/{todo_id}")
    assert get_res.status_code == 404
