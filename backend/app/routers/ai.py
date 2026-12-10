import json
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import ChatMessage, User
from ..schemas import AIChatRequest
from ..services.ai_assistant import handle_ai_chat
from ..services.security_utils import (
    get_client_ip,
    get_optional_user,
    rate_limiter,
    sanitize_text,
)

router = APIRouter(prefix="/api/ai", tags=["CyberShield AI Assistant"])
settings = get_settings()


@router.get("/status")
def ai_status():
    return {
        "assistant_name": "CyberShield AI",
        "tagline": "Your Personal Guide to a Safer Digital World.",
        "provider": settings.llm_provider,
        "external_llm_enabled": settings.llm_provider != "local_fallback",
    }


@router.post("/chat")
async def chat_with_assistant(
    payload: AIChatRequest,
    request: Request,
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    rate_key = f"ai:u:{user.id}" if user else f"ai:ip:{get_client_ip(request)}"
    rate_limiter.check(rate_key, limit=25, window_seconds=60)

    session_key = (
        payload.session_key.strip()
        if payload.session_key and payload.session_key.strip()
        else (f"user-{user.id}" if user else f"guest-{secrets.token_hex(6)}")
    )

    result = await handle_ai_chat(
        db=db,
        user=user,
        session_key=session_key,
        message=sanitize_text(payload.message, 4000),
        page_context=sanitize_text(payload.page_context, 64),
        emergency_mode=payload.emergency_mode,
    )
    return {
        "session_key": session_key,
        **result,
    }


@router.get("/history")
def get_chat_history(
    session_key: Optional[str] = Query(default=None),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    effective_key = session_key or (f"user-{user.id}" if user else None)
    if not effective_key:
        return {"items": []}

    q = db.query(ChatMessage).filter(ChatMessage.session_key == effective_key)
    if user:
        q = q.filter(ChatMessage.user_id == user.id)
    else:
        q = q.filter(ChatMessage.user_id.is_(None))

    rows = q.order_by(ChatMessage.created_at.asc()).limit(60).all()
    items = []
    for row in rows:
        meta = {}
        if row.metadata_json:
            try:
                meta = json.loads(row.metadata_json)
            except Exception:
                meta = {}
        items.append(
            {
                "id": row.id,
                "role": row.role,
                "content": row.content,
                "page_context": row.page_context,
                "created_at": row.created_at,
                **meta,
            }
        )
    return {"items": items}


@router.delete("/history")
def clear_chat_history(
    session_key: Optional[str] = Query(default=None),
    user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    effective_key = session_key or (f"user-{user.id}" if user else None)
    if not effective_key:
        return {"message": "Conversation cleared."}

    q = db.query(ChatMessage).filter(ChatMessage.session_key == effective_key)
    if user:
        q = q.filter(ChatMessage.user_id == user.id)
    else:
        q = q.filter(ChatMessage.user_id.is_(None))
    q.delete()
    db.commit()
    return {"message": "Conversation history cleared."}
