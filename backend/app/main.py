"""
CS Master Courses — FastAPI entrypoint.

Provides JSON REST API under `/api` for the vanilla JS frontend.
CORS is enabled so you can also open `index.html` directly against
`http://localhost:8000` during local development.
"""

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from app import crud, schemas
from app.database import get_db

app = FastAPI(
    title="CS Master Courses API",
    description="دوره‌های کارشناسی ارشد مهندسی کامپیوتر / علوم کامپیوتر — API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    """Simple health check for orchestration and manual testing."""
    return {"status": "ok"}


@app.get("/api/courses", response_model=list[schemas.CourseListItem])
def read_courses(db: Session = Depends(get_db)) -> list[schemas.CourseListItem]:
    """List all courses with basic fields and comment counts."""
    rows = crud.list_courses(db)
    return [
        schemas.CourseListItem(
            id=course.id,
            title=course.title,
            professor=course.professor,
            units=course.units,
            description=course.description,
            comment_count=count,
        )
        for course, count in rows
    ]


@app.get("/api/courses/{course_id}", response_model=schemas.CourseDetail)
def read_course(course_id: int, db: Session = Depends(get_db)) -> schemas.CourseDetail:
    """Return a single course including all stored comments."""
    course = crud.get_course(db, course_id)
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return schemas.CourseDetail(
        id=course.id,
        title=course.title,
        professor=course.professor,
        units=course.units,
        description=course.description,
        comment_count=len(course.comments),
        comments=[schemas.CommentRead.model_validate(c) for c in course.comments],
    )


@app.post(
    "/api/courses/{course_id}/comments",
    response_model=schemas.CommentRead,
    status_code=status.HTTP_201_CREATED,
)
def add_comment(
    course_id: int,
    payload: schemas.CommentCreate,
    db: Session = Depends(get_db),
) -> schemas.CommentRead:
    """Append a new comment (name + text) to the given course."""
    comment = crud.create_comment(db, course_id, payload)
    if comment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
    return schemas.CommentRead.model_validate(comment)
