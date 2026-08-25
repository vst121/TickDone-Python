from datetime import datetime, timezone
from pydantic import BaseModel, Field, computed_field

class TodoBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255, description="Title of the todo item")
    description: str | None = Field(default=None, description="Optional detailed description")
    due_date: datetime | None = Field(default=None, description="Optional due date/deadline in ISO 8601 format")

class TodoCreate(TodoBase):
    pass

class TodoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    is_completed: bool | None = None
    due_date: datetime | None = None

class TodoResponse(TodoBase):
    id: int
    is_completed: bool
    created_at: datetime
    updated_at: datetime

    @computed_field
    def is_overdue(self) -> bool:
        if not self.due_date or self.is_completed:
            return False
        due = self.due_date
        if due.tzinfo is None:
            due = due.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        return due < now

    class Config:
        from_attributes = True
