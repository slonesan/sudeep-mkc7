import json
from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LearningModule, QuizQuestion, ScanRecord, SecurityAlert, User
from ..schemas import (
    AdminAlertCreateRequest,
    AdminModuleCreateRequest,
    AdminQuizQuestionCreateRequest,
    AdminUserUpdateRequest,
    UserOut,
)
from ..services.security_utils import require_admin, sanitize_text

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard"])


@router.get("/overview")
def admin_overview(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).all()
    scans = db.query(ScanRecord).all()
    modules_count = db.query(LearningModule).count()
    alerts_count = db.query(SecurityAlert).filter(SecurityAlert.is_active == True).count()

    cat_counts = defaultdict(int)
    sev_counts = defaultdict(int)
    for s in scans:
        cat_counts[s.category] += 1
        sev_counts[s.classification] += 1

    category_breakdown = [
        {"category": "Phishing URLs", "count": cat_counts["phishing"]},
        {"category": "Digital Arrest", "count": cat_counts["digital_arrest"]},
        {"category": "APK Scanner", "count": cat_counts["apk"]},
    ]
    classification_breakdown = [
        {"name": "Safe", "value": sev_counts["Safe"], "color": "#20D9A0"},
        {"name": "Suspicious", "value": sev_counts["Suspicious"], "color": "#FFB84D"},
        {"name": "Dangerous", "value": sev_counts["Dangerous"], "color": "#FF5263"},
    ]

    return {
        "metrics": {
            "total_users": len(users),
            "active_users": sum(1 for u in users if u.is_active),
            "total_scans": len(scans),
            "dangerous_detected": sev_counts["Dangerous"],
            "learning_modules": modules_count,
            "active_alerts": alerts_count,
        },
        "category_breakdown": category_breakdown,
        "classification_breakdown": classification_breakdown,
    }


@router.get("/users")
def admin_list_users(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    items = []
    for u in users:
        scan_count = db.query(ScanRecord).filter(ScanRecord.user_id == u.id).count()
        data = UserOut.model_validate(u).model_dump()
        data["scan_count"] = scan_count
        items.append(data)
    return {"items": items}


@router.patch("/users/{user_id}")
def admin_update_user(
    user_id: int,
    payload: AdminUserUpdateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id and payload.is_active is False:
        raise HTTPException(status_code=400, detail="You cannot deactivate your own admin session.")
    if payload.role is not None:
        target.role = payload.role
    if payload.is_active is not None:
        target.is_active = payload.is_active
    db.commit()
    db.refresh(target)
    return UserOut.model_validate(target)


@router.post("/modules")
def admin_create_module(
    payload: AdminModuleCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if db.query(LearningModule).filter(LearningModule.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Module slug already exists.")
    max_order = db.query(LearningModule).count() + 1
    m = LearningModule(
        slug=sanitize_text(payload.slug, 80).lower(),
        title=sanitize_text(payload.title, 180),
        category=sanitize_text(payload.category, 80),
        level=payload.level,
        duration_minutes=payload.duration_minutes,
        summary=sanitize_text(payload.summary, 600),
        content_markdown=sanitize_text(payload.content_markdown, 15000),
        real_world_example=sanitize_text(payload.real_world_example, 2000),
        key_takeaways_json=json.dumps(payload.key_takeaways),
        badge_name=sanitize_text(payload.badge_name, 80),
        badge_icon=sanitize_text(payload.badge_icon, 40),
        order_index=max_order,
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return {"id": m.id, "title": m.title, "slug": m.slug}


@router.delete("/modules/{module_id}")
def admin_delete_module(
    module_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    m = db.query(LearningModule).filter(LearningModule.id == module_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Module not found.")
    db.delete(m)
    db.commit()
    return {"message": "Learning module deleted."}


@router.get("/quizzes")
def admin_list_quizzes(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    questions = db.query(QuizQuestion).order_by(QuizQuestion.id.desc()).all()
    items = []
    for q in questions:
        items.append(
            {
                "id": q.id,
                "module_id": q.module_id,
                "module_title": q.module.title if q.module else "Unknown",
                "question": q.question,
                "options": json.loads(q.options_json),
                "correct_index": q.correct_index,
                "explanation": q.explanation,
            }
        )
    return {"items": items}


@router.post("/quizzes")
def admin_create_quiz_question(
    payload: AdminQuizQuestionCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    mod = db.query(LearningModule).filter(LearningModule.id == payload.module_id).first()
    if not mod:
        raise HTTPException(status_code=404, detail="Target learning module not found.")
    if payload.correct_index >= len(payload.options):
        raise HTTPException(status_code=400, detail="correct_index is out of bounds for options.")

    q = QuizQuestion(
        module_id=payload.module_id,
        question=sanitize_text(payload.question, 500),
        options_json=json.dumps([sanitize_text(o, 200) for o in payload.options]),
        correct_index=payload.correct_index,
        explanation=sanitize_text(payload.explanation, 800),
    )
    db.add(q)
    db.commit()
    db.refresh(q)
    return {"id": q.id, "module_id": q.module_id, "question": q.question}


@router.delete("/quizzes/{question_id}")
def admin_delete_quiz_question(
    question_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(QuizQuestion).filter(QuizQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Quiz question not found.")
    db.delete(q)
    db.commit()
    return {"message": "Quiz question deleted."}


@router.post("/alerts")
def admin_create_alert(
    payload: AdminAlertCreateRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    al = SecurityAlert(
        title=sanitize_text(payload.title, 220),
        category=sanitize_text(payload.category, 60),
        severity=payload.severity,
        source_name=sanitize_text(payload.source_name, 120),
        source_url=sanitize_text(payload.source_url, 300),
        published_date=sanitize_text(payload.published_date, 30),
        summary=sanitize_text(payload.summary, 2000),
        recommendations_json=json.dumps(payload.recommendations),
    )
    db.add(al)
    db.commit()
    db.refresh(al)
    return {"id": al.id, "title": al.title}


@router.delete("/alerts/{alert_id}")
def admin_delete_alert(
    alert_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    al = db.query(SecurityAlert).filter(SecurityAlert.id == alert_id).first()
    if not al:
        raise HTTPException(status_code=404, detail="Alert not found.")
    db.delete(al)
    db.commit()
    return {"message": "Security alert removed."}
