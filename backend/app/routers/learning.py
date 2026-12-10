import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LearningModule, QuizQuestion, User, UserLearningProgress
from ..schemas import QuizSubmissionRequest
from ..services.security_utils import get_current_user, get_optional_user

router = APIRouter(prefix="/api/learning", tags=["Learning Center"])


def _recalculate_awareness_score(db: Session, user: User) -> int:
    total_modules = db.query(LearningModule).count()
    passed_count = (
        db.query(UserLearningProgress)
        .filter(UserLearningProgress.user_id == user.id, UserLearningProgress.passed == True)
        .count()
    )
    if total_modules == 0:
        return user.awareness_score
    # Base score 35 + up to 65 points from completed learning modules
    new_score = min(100, 35 + round((passed_count / total_modules) * 65))
    user.awareness_score = new_score
    db.commit()
    return new_score


@router.get("/modules")
def list_learning_modules(
    category: Optional[str] = Query(default=None),
    level: Optional[str] = Query(default=None),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    q = db.query(LearningModule)
    if category and category != "all":
        q = q.filter(LearningModule.category == category)
    if level and level != "all":
        q = q.filter(LearningModule.level == level)
    modules = q.order_by(LearningModule.order_index.asc(), LearningModule.id.asc()).all()

    progress_map = {}
    if user:
        rows = (
            db.query(UserLearningProgress)
            .filter(UserLearningProgress.user_id == user.id)
            .all()
        )
        progress_map = {r.module_id: r for r in rows}

    items = []
    for m in modules:
        prog = progress_map.get(m.id)
        try:
            takeaways = json.loads(m.key_takeaways_json)
        except Exception:
            takeaways = []
        items.append(
            {
                "id": m.id,
                "slug": m.slug,
                "title": m.title,
                "category": m.category,
                "level": m.level,
                "duration_minutes": m.duration_minutes,
                "summary": m.summary,
                "badge_name": m.badge_name,
                "badge_icon": m.badge_icon,
                "question_count": len(m.questions),
                "key_takeaways": takeaways,
                "progress": (
                    {
                        "lesson_completed": prog.lesson_completed,
                        "quiz_score": prog.quiz_score,
                        "quiz_total": prog.quiz_total,
                        "passed": prog.passed,
                        "badge_earned": prog.badge_earned,
                    }
                    if prog
                    else {
                        "lesson_completed": False,
                        "quiz_score": 0,
                        "quiz_total": len(m.questions),
                        "passed": False,
                        "badge_earned": False,
                    }
                ),
            }
        )

    categories = [
        "Phishing awareness",
        "Digital arrest scams",
        "Malicious applications",
        "UPI fraud",
        "OTP scams",
        "Social engineering",
        "Password security",
        "Identity theft",
        "Safe browsing",
        "Mobile security",
    ]
    return {
        "categories": categories,
        "awareness_score": user.awareness_score if user else None,
        "items": items,
    }


@router.get("/modules/{module_id}")
def get_module_detail(
    module_id: int,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    m = db.query(LearningModule).filter(LearningModule.id == module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Learning module not found.")

    try:
        takeaways = json.loads(m.key_takeaways_json)
    except Exception:
        takeaways = []

    questions = []
    for q in m.questions:
        try:
            options = json.loads(q.options_json)
        except Exception:
            options = []
        questions.append(
            {
                "id": q.id,
                "question": q.question,
                "options": options,
            }
        )

    prog = None
    if user:
        prog = (
            db.query(UserLearningProgress)
            .filter(UserLearningProgress.user_id == user.id, UserLearningProgress.module_id == m.id)
            .first()
        )

    return {
        "id": m.id,
        "slug": m.slug,
        "title": m.title,
        "category": m.category,
        "level": m.level,
        "duration_minutes": m.duration_minutes,
        "summary": m.summary,
        "content_markdown": m.content_markdown,
        "real_world_example": m.real_world_example,
        "key_takeaways": takeaways,
        "badge_name": m.badge_name,
        "badge_icon": m.badge_icon,
        "questions": questions,
        "progress": (
            {
                "lesson_completed": prog.lesson_completed,
                "quiz_score": prog.quiz_score,
                "quiz_total": prog.quiz_total,
                "passed": prog.passed,
                "badge_earned": prog.badge_earned,
            }
            if prog
            else None
        ),
    }


@router.post("/quiz/submit")
def submit_quiz(
    payload: QuizSubmissionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    m = db.query(LearningModule).filter(LearningModule.id == payload.module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Learning module not found.")
    questions = db.query(QuizQuestion).filter(QuizQuestion.module_id == m.id).order_by(QuizQuestion.id.asc()).all()
    if not questions:
        raise HTTPException(status_code=400, detail="This module has no quiz questions configured yet.")
    if len(payload.answers) != len(questions):
        raise HTTPException(
            status_code=400,
            detail=f"Expected {len(questions)} answers, received {len(payload.answers)}.",
        )

    correct_count = 0
    feedback = []
    for idx, q in enumerate(questions):
        chosen = payload.answers[idx]
        is_correct = chosen == q.correct_index
        if is_correct:
            correct_count += 1
        feedback.append(
            {
                "question_id": q.id,
                "chosen_index": chosen,
                "correct_index": q.correct_index,
                "is_correct": is_correct,
                "explanation": q.explanation,
            }
        )

    total = len(questions)
    passed = (correct_count / total) >= 0.5

    prog = (
        db.query(UserLearningProgress)
        .filter(UserLearningProgress.user_id == user.id, UserLearningProgress.module_id == m.id)
        .first()
    )
    if not prog:
        prog = UserLearningProgress(user_id=user.id, module_id=m.id)
        db.add(prog)

    prog.lesson_completed = True
    prog.quiz_score = max(prog.quiz_score or 0, correct_count)
    prog.quiz_total = total
    prog.passed = bool(prog.passed or passed)
    prog.badge_earned = bool(prog.badge_earned or passed)
    if passed and not prog.completed_at:
        prog.completed_at = datetime.now(timezone.utc)

    db.commit()
    new_score = _recalculate_awareness_score(db, user)

    return {
        "module_id": m.id,
        "score": correct_count,
        "total": total,
        "passed": passed,
        "badge_earned": prog.badge_earned,
        "badge_name": m.badge_name,
        "awareness_score": new_score,
        "feedback": feedback,
    }
