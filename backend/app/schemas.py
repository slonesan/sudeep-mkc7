from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserPreferences(BaseModel):
    theme_preference: str = Field(default="dark", pattern="^(dark|light|system)$")
    notify_alerts: bool = True
    notify_scan_summary: bool = True
    chatbot_persona: str = Field(default="friendly", pattern="^(friendly|concise|technical)$")
    chatbot_context_aware: bool = True
    save_chat_history: bool = True
    mask_history_urls: bool = True


class UserOut(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    role: str
    is_active: bool
    auth_provider: str
    avatar_hue: int
    awareness_score: int
    theme_preference: str
    notify_alerts: bool
    notify_scan_summary: bool
    chatbot_persona: str
    chatbot_context_aware: bool
    save_chat_history: bool
    mask_history_urls: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    new_password: str = Field(min_length=8, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    avatar_hue: Optional[int] = Field(default=None, ge=0, le=360)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class PhishingScanRequest(BaseModel):
    url: str = Field(min_length=3, max_length=2048)


class DigitalArrestScanRequest(BaseModel):
    message_text: str = Field(min_length=8, max_length=12000)
    source_channel: str = Field(default="WhatsApp / SMS", max_length=60)
    extracted_from_ocr: bool = False


class AIChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    page_context: str = Field(default="landing", max_length=64)
    session_key: Optional[str] = Field(default=None, max_length=64)
    emergency_mode: bool = False


class QuizSubmissionRequest(BaseModel):
    module_id: int
    answers: List[int]


class AdminUserUpdateRequest(BaseModel):
    role: Optional[str] = Field(default=None, pattern="^(user|admin)$")
    is_active: Optional[bool] = None


class AdminModuleCreateRequest(BaseModel):
    slug: str = Field(min_length=3, max_length=80)
    title: str = Field(min_length=4, max_length=180)
    category: str = Field(min_length=2, max_length=80)
    level: str = Field(pattern="^(Beginner|Intermediate|Advanced)$")
    duration_minutes: int = Field(ge=1, le=120, default=8)
    summary: str = Field(min_length=10, max_length=600)
    content_markdown: str = Field(min_length=20)
    real_world_example: str = Field(min_length=10)
    key_takeaways: List[str] = Field(default_factory=list)
    badge_name: str = Field(min_length=2, max_length=80)
    badge_icon: str = Field(default="ShieldCheck", max_length=40)


class AdminQuizQuestionCreateRequest(BaseModel):
    module_id: int
    question: str = Field(min_length=5, max_length=500)
    options: List[str] = Field(min_length=2, max_length=6)
    correct_index: int = Field(ge=0)
    explanation: str = Field(min_length=5, max_length=800)


class AdminAlertCreateRequest(BaseModel):
    title: str = Field(min_length=5, max_length=220)
    category: str = Field(min_length=2, max_length=60)
    severity: str = Field(pattern="^(Critical|High|Moderate|Advisory)$")
    source_name: str = Field(min_length=2, max_length=120)
    source_url: str = Field(min_length=8, max_length=300)
    published_date: str = Field(min_length=4, max_length=30)
    summary: str = Field(min_length=10, max_length=2000)
    recommendations: List[str] = Field(default_factory=list)


class ScanRecordOut(BaseModel):
    id: int
    scan_uid: str
    category: str
    target_display: str
    target_masked: str
    risk_score: int
    classification: str
    summary: str
    details: Dict[str, Any]
    is_sample: bool
    created_at: datetime
