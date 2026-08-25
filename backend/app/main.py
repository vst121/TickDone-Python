from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.config import settings
from app.database import get_db, engine, Base
from app import models, schemas, crud

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Modern REST API for Todo Application built with FastAPI, SQLAlchemy 2.0 & Alembic",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.PROJECT_NAME}

@app.get("/api/todos", response_model=list[schemas.TodoResponse], tags=["Todos"])
def read_todos(
    status: str | None = Query(default=None, description="Filter todos: 'active', 'completed', 'overdue'"),
    search: str | None = Query(default=None, description="Search term for title or description"),
    db: Session = Depends(get_db)
):
    return crud.get_todos(db, status=status, search=search)

@app.post("/api/todos", response_model=schemas.TodoResponse, status_code=status.HTTP_201_CREATED, tags=["Todos"])
def create_todo(
    todo_in: schemas.TodoCreate,
    db: Session = Depends(get_db)
):
    return crud.create_todo(db, todo_in)

@app.get("/api/todos/{todo_id}", response_model=schemas.TodoResponse, tags=["Todos"])
def read_todo(
    todo_id: int,
    db: Session = Depends(get_db)
):
    db_todo = crud.get_todo_by_id(db, todo_id)
    if not db_todo:
        raise HTTPException(status_code=404, detail=f"Todo with ID {todo_id} not found")
    return db_todo

@app.patch("/api/todos/{todo_id}", response_model=schemas.TodoResponse, tags=["Todos"])
def update_todo(
    todo_id: int,
    todo_in: schemas.TodoUpdate,
    db: Session = Depends(get_db)
):
    db_todo = crud.get_todo_by_id(db, todo_id)
    if not db_todo:
        raise HTTPException(status_code=404, detail=f"Todo with ID {todo_id} not found")
    return crud.update_todo(db, db_todo, todo_in)

@app.delete("/api/todos/{todo_id}", status_code=status.HTTP_204_NO_CONTENT, tags=["Todos"])
def delete_todo(
    todo_id: int,
    db: Session = Depends(get_db)
):
    db_todo = crud.get_todo_by_id(db, todo_id)
    if not db_todo:
        raise HTTPException(status_code=404, detail=f"Todo with ID {todo_id} not found")
    crud.delete_todo(db, db_todo)
    return None
