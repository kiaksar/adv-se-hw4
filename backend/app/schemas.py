"""Pydantic schemas for API request/response validation (v2 syntax)."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CommentBase(BaseModel):
    author_name: str = Field(..., min_length=1, max_length=200)
    content: str = Field(..., min_length=1, max_length=4000)


class CommentCreate(CommentBase):
    """Payload for creating a new comment."""

    pass


class CommentRead(CommentBase):
    """Comment returned to the client."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    created_at: datetime


class CourseListItem(BaseModel):
    """Course summary for the home page list."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    professor: str
    units: int
    description: str
    comment_count: int = 0


class CourseDetail(CourseListItem):
    """Full course with nested comments."""

    comments: list[CommentRead] = []
