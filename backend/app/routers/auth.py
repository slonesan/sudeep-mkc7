import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import PasswordResetToken, User
from ..schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserOut,
    UserPreferences,
)
from ..services.security_utils import (
    create_access_token,
    get_client_ip,
    get_current_user,
    hash_password,
    hash_token,
    rate_limiter,
    sanitize_text,
    validate_password_strength,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
settings = get_settings()


@router.get("/google/status")
def google_oauth_status():
    return {
        "enabled": settings.google_auth_enabled,
        "message": (
            "Google OAuth configured."
            if settings.google_auth_enabled
            else "Google authentication is disabled because GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are not configured."
        ),
    }


@router.post("/register")
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"auth:reg:{get_client_ip(request)}", limit=10, window_seconds=60)
    email = payload.email.strip().lower()
    pwd_err = validate_password_strength(payload.password)
    if pwd_err:
        raise HTTPException(status_code=400, detail=pwd_err)

    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=sanitize_text(payload.full_name, 120),
        email=email,
        password_hash=hash_password(payload.password),
        role="user",
        awareness_score=35,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.role)
    response.set_cookie(
        key="cs_access_token",
        value=token,
        httponly=True,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"auth:login:{get_client_ip(request)}", limit=15, window_seconds=60)
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated by an administrator.",
        )

    token = create_access_token(user.id, user.role)
    response.set_cookie(
        key="cs_access_token",
        value=token,
        httponly=True,
        samesite="lax",
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie("cs_access_token")
    return {"message": "Signed out cleanly."}


@router.post("/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"auth:forgot:{get_client_ip(request)}", limit=6, window_seconds=60)
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()

    demo_token = None
    if user:
        raw_token = secrets.token_urlsafe(24)
        token_row = PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
        db.add(token_row)
        db.commit()
        if settings.APP_ENV == "development":
            demo_token = raw_token

    resp = {
        "message": "If an account matches that email, password reset instructions have been issued.",
    }
    if demo_token:
        resp["dev_reset_token"] = demo_token
        resp["dev_notice"] = (
            "Development mode notice: SMTP is not configured locally, so the reset token is shown here for local testing."
        )
    return resp


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    pwd_err = validate_password_strength(payload.new_password)
    if pwd_err:
        raise HTTPException(status_code=400, detail=pwd_err)

    t_hash = hash_token(payload.token.strip())
    record = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == t_hash, PasswordResetToken.used == False)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or already used reset token.")
    exp = record.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now:
        raise HTTPException(status_code=400, detail="Reset token has expired.")

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    user.password_hash = hash_password(payload.new_password)
    record.used = True
    db.commit()
    return {"message": "Password reset successfully. You can now log in."}


@router.get("/me", response_model=UserOut)
def get_me(user: User = Depends(get_current_user)):
    return user


@router.put("/profile", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.full_name = sanitize_text(payload.full_name, 120)
    if payload.avatar_hue is not None:
        user.avatar_hue = payload.avatar_hue
    db.commit()
    db.refresh(user)
    return user


@router.put("/password")
def change_password(
    payload: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    pwd_err = validate_password_strength(payload.new_password)
    if pwd_err:
        raise HTTPException(status_code=400, detail=pwd_err)
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"message": "Password updated securely."}


@router.put("/preferences", response_model=UserOut)
def update_preferences(
    payload: UserPreferences,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user.theme_preference = payload.theme_preference
    user.notify_alerts = payload.notify_alerts
    user.notify_scan_summary = payload.notify_scan_summary
    user.chatbot_persona = payload.chatbot_persona
    user.chatbot_context_aware = payload.chatbot_context_aware
    user.save_chat_history = payload.save_chat_history
    user.mask_history_urls = payload.mask_history_urls
    db.commit()
    db.refresh(user)
    return user


@router.delete("/account")
def delete_account(
    response: Response,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if user.email in ("admin@cybershield.ai",):
        raise HTTPException(
            status_code=400,
            detail="Primary demo administrator account cannot be deleted from self-service.",
        )
    db.delete(user)
    db.commit()
    response.delete_cookie("cs_access_token")
    return {"message": "Account and associated scan history permanently deleted."}
