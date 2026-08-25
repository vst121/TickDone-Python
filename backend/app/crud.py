from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import select, desc
from app.models import Todo
from app.schemas import TodoCreate, TodoUpdate

def get_todos(db: Session, status: str | None = None, search: str | None = None) -> list[Todo]:
    query = select(Todo)

    if status == "active":
        query = query.where(Todo.is_completed == False)
    elif status == "completed":
        query = query.where(Todo.is_completed == True)
    elif status == "overdue":
        now = datetime.now(timezone.utc)
        query = query.where(Todo.is_completed == False, Todo.due_date.isnot(None), Todo.due_date < now)

    if search:
        query = query.where(Todo.title.icontains(search) | Todo.description.icontains(search))

    query = query.order_by(Todo.is_completed.asc(), Todo.due_date.asc().nulls_last(), desc(Todo.created_at))

    return list(db.scalars(query).all())

def get_todo_by_id(db: Session, todo_id: int) -> Todo | None:
    return db.get(Todo, todo_id)

def create_todo(db: Session, todo_in: TodoCreate) -> Todo:
    db_todo = Todo(
        title=todo_in.title,
        description=todo_in.description,
        due_date=todo_in.due_date,
        is_completed=False
    )
    db.add(db_todo)
    db.commit()
    db.refresh(db_todo)
    return db_todo

def update_todo(db: Session, db_todo: Todo, todo_in: TodoUpdate) -> Todo:
    update_data = todo_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_todo, key, value)
    
    db_todo.updated_at = datetime.now(timezone.utc)
    db.add(db_todo)
    db.commit()
    db.refresh(db_todo)
    return db_todo

def delete_todo(db: Session, db_todo: Todo) -> None:
    db.delete(db_todo)
    db.commit()
