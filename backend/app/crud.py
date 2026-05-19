"""CRUD helpers — thin layer over SQLAlchemy sessions."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app import models, schemas


def list_courses(db: Session) -> list[tuple[models.Course, int]]:
    """
    Return all courses with comment counts in one grouped query.
    Each tuple is (Course ORM instance, comment_count).
    """
    stmt = (
        select(models.Course, func.count(models.Comment.id))
        .outerjoin(models.Comment, models.Comment.course_id == models.Course.id)
        .group_by(models.Course.id)
        .order_by(models.Course.id)
    )
    return list(db.execute(stmt).all())


def get_course(db: Session, course_id: int) -> models.Course | None:
    """Load one course with all comments."""
    stmt = (
        select(models.Course)
        .where(models.Course.id == course_id)
        .options(selectinload(models.Course.comments))
    )
    return db.execute(stmt).scalar_one_or_none()


def create_comment(
    db: Session,
    course_id: int,
    data: schemas.CommentCreate,
) -> models.Comment | None:
    """
    Insert a comment if the course exists.
    Returns None when the course id is invalid.
    """
    course = db.get(models.Course, course_id)
    if course is None:
        return None
    comment = models.Comment(
        course_id=course_id,
        author_name=data.author_name.strip(),
        content=data.content.strip(),
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment
