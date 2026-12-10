from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from ..database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), default="user", nullable=False)  # "user" | "admin"
    is_active = Column(Boolean, default=True, nullable=False)
    auth_provider = Column(String(30), default="local", nullable=False)
    avatar_hue = Column(Integer, default=195, nullable=False)

    # Preferences & privacy settings
    theme_preference = Column(String(20), default="dark", nullable=False)
    notify_alerts = Column(Boolean, default=True, nullable=False)
    notify_scan_summary = Column(Boolean, default=True, nullable=False)
    chatbot_persona = Column(String(30), default="friendly", nullable=False)
    chatbot_context_aware = Column(Boolean, default=True, nullable=False)
    save_chat_history = Column(Boolean, default=True, nullable=False)
    mask_history_urls = Column(Boolean, default=True, nullable=False)

    awareness_score = Column(Integer, default=42, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    scans = relationship("ScanRecord", back_populates="user", cascade="all, delete-orphan")
    progress_items = relationship(
        "UserLearningProgress", back_populates="user", cascade="all, delete-orphan"
    )
    chat_messages = relationship(
        "ChatMessage", back_populates="user", cascade="all, delete-orphan"
    )
    reset_tokens = relationship(
        "PasswordResetToken", back_populates="user", cascade="all, delete-orphan"
    )


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token_hash = Column(String(128), unique=True, index=True, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    used = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", back_populates="reset_tokens")


class ScanRecord(Base):
    __tablename__ = "scan_records"

    id = Column(Integer, primary_key=True, index=True)
    scan_uid = Column(String(32), unique=True, index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    category = Column(String(32), nullable=False, index=True)  # phishing | digital_arrest | apk
    target_display = Column(String(280), nullable=False)
    target_masked = Column(String(280), nullable=False)
    target_hash = Column(String(64), nullable=True)
    risk_score = Column(Integer, nullable=False)
    classification = Column(String(32), nullable=False)  # Safe | Suspicious | Dangerous
    summary = Column(Text, nullable=False)
    details_json = Column(Text, nullable=False)
    is_sample = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False, index=True)

    user = relationship("User", back_populates="scans")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    session_key = Column(String(64), nullable=False, index=True)
    role = Column(String(20), nullable=False)  # user | assistant
    content = Column(Text, nullable=False)
    page_context = Column(String(64), nullable=True)
    metadata_json = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    user = relationship("User", back_populates="chat_messages")


class LearningModule(Base):
    __tablename__ = "learning_modules"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    title = Column(String(180), nullable=False)
    category = Column(String(80), nullable=False, index=True)
    level = Column(String(30), nullable=False)  # Beginner | Intermediate | Advanced
    duration_minutes = Column(Integer, default=8, nullable=False)
    summary = Column(Text, nullable=False)
    content_markdown = Column(Text, nullable=False)
    real_world_example = Column(Text, nullable=False)
    key_takeaways_json = Column(Text, nullable=False)
    badge_name = Column(String(80), nullable=False)
    badge_icon = Column(String(40), default="ShieldCheck", nullable=False)
    order_index = Column(Integer, default=1, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    questions = relationship(
        "QuizQuestion", back_populates="module", cascade="all, delete-orphan"
    )
    progress_items = relationship(
        "UserLearningProgress", back_populates="module", cascade="all, delete-orphan"
    )


class QuizQuestion(Base):
    __tablename__ = "quiz_questions"

    id = Column(Integer, primary_key=True, index=True)
    module_id = Column(Integer, ForeignKey("learning_modules.id", ondelete="CASCADE"), nullable=False)
    question = Column(Text, nullable=False)
    options_json = Column(Text, nullable=False)
    correct_index = Column(Integer, nullable=False)
    explanation = Column(Text, nullable=False)

    module = relationship("LearningModule", back_populates="questions")


class UserLearningProgress(Base):
    __tablename__ = "user_learning_progress"
    __table_args__ = (UniqueConstraint("user_id", "module_id", name="uq_user_module"),)

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    module_id = Column(Integer, ForeignKey("learning_modules.id", ondelete="CASCADE"), nullable=False)
    lesson_completed = Column(Boolean, default=False, nullable=False)
    quiz_score = Column(Integer, default=0, nullable=False)
    quiz_total = Column(Integer, default=0, nullable=False)
    passed = Column(Boolean, default=False, nullable=False)
    badge_earned = Column(Boolean, default=False, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user = relationship("User", back_populates="progress_items")
    module = relationship("LearningModule", back_populates="progress_items")


class SecurityAlert(Base):
    __tablename__ = "security_alerts"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(220), nullable=False)
    category = Column(String(60), nullable=False, index=True)
    severity = Column(String(30), nullable=False)  # Critical | High | Moderate | Advisory
    source_name = Column(String(120), nullable=False)
    source_url = Column(String(300), nullable=False)
    published_date = Column(String(30), nullable=False)
    summary = Column(Text, nullable=False)
    recommendations_json = Column(Text, nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
