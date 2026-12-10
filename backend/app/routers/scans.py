import hashlib
import io
import json
import secrets
import zipfile
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, Response, UploadFile
from sqlalchemy.orm import Session

from ..config import get_settings
from ..database import get_db
from ..models import LearningModule, ScanRecord, SecurityAlert, User, UserLearningProgress
from ..schemas import DigitalArrestScanRequest, PhishingScanRequest
from ..services.apk_analyzer import analyze_apk_bytes
from ..services.digital_arrest_analyzer import analyze_digital_arrest_message
from ..services.pdf_report import generate_scan_pdf_bytes
from ..services.phishing_analyzer import analyze_url_phishing
from ..services.security_utils import (
    get_client_ip,
    get_current_user,
    mask_url_or_filename,
    rate_limiter,
    sanitize_text,
)

router = APIRouter(prefix="/api", tags=["Threat Scanners & Dashboard"])
settings = get_settings()


@router.post("/public/url-preview")
async def public_url_preview(payload: PhishingScanRequest, request: Request):
    """
    Non-persistent public static URL check for the landing-page interactive triage bar.
    Never visits or opens the submitted URL.
    """
    rate_limiter.check(f"pub:phish:{get_client_ip(request)}", limit=20, window_seconds=60)
    clean_url = sanitize_text(payload.url, 2048)
    try:
        result = await analyze_url_phishing(clean_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return {
        "analyzed_url": result["analyzed_url"],
        "risk_score": result["risk_score"],
        "classification": result["classification"],
        "https_status": result["https_status"],
        "top_indicators": [i["title"] for i in result["indicators"][:3]],
        "explanation": result["explanation"],
        "safety_disclaimer": result["safety_disclaimer"],
    }


def _serialize_scan(row: ScanRecord, mask_urls: bool = True) -> Dict[str, Any]:
    try:
        details = json.loads(row.details_json)
    except Exception:
        details = {}
    return {
        "id": row.id,
        "scan_uid": row.scan_uid,
        "category": row.category,
        "target_display": row.target_masked if mask_urls else row.target_display,
        "target_masked": row.target_masked,
        "risk_score": row.risk_score,
        "classification": row.classification,
        "summary": row.summary,
        "details": details,
        "is_sample": row.is_sample,
        "created_at": row.created_at,
    }


@router.get("/dashboard/overview")
def dashboard_overview(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    scans = (
        db.query(ScanRecord)
        .filter(ScanRecord.user_id == user.id)
        .order_by(ScanRecord.created_at.desc())
        .all()
    )

    total_scans = len(scans)
    safe_urls = sum(1 for s in scans if s.category == "phishing" and s.classification == "Safe")
    suspicious_threats = sum(1 for s in scans if s.classification == "Suspicious")
    dangerous_threats = sum(1 for s in scans if s.classification == "Dangerous")
    apk_analyzed = sum(1 for s in scans if s.category == "apk")
    sample_count = sum(1 for s in scans if s.is_sample)

    # Weekly scanning activity (last 7 days)
    today = datetime.now(timezone.utc).date()
    day_buckets: Dict[str, Dict[str, int]] = {}
    day_order: List[str] = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        label = d.strftime("%a")
        day_order.append(label)
        day_buckets[label] = {"day": label, "safe": 0, "suspicious": 0, "dangerous": 0, "total": 0}

    for s in scans:
        dt = s.created_at
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        d_date = dt.date()
        if (today - d_date).days <= 6:
            lbl = d_date.strftime("%a")
            if lbl in day_buckets:
                day_buckets[lbl]["total"] += 1
                if s.classification == "Safe":
                    day_buckets[lbl]["safe"] += 1
                elif s.classification == "Suspicious":
                    day_buckets[lbl]["suspicious"] += 1
                else:
                    day_buckets[lbl]["dangerous"] += 1

    weekly_activity = [day_buckets[lbl] for lbl in day_order]

    # Threat category distribution
    cat_counts = defaultdict(int)
    for s in scans:
        cat_counts[s.category] += 1
    category_distribution = [
        {"name": "Phishing URLs", "value": cat_counts["phishing"], "color": "#35D9FF"},
        {"name": "Digital Arrest", "value": cat_counts["digital_arrest"], "color": "#9B8CFF"},
        {"name": "APK Analysis", "value": cat_counts["apk"], "color": "#20D9A0"},
    ]

    # Learning progress & badges
    total_modules = db.query(LearningModule).count()
    progress_rows = (
        db.query(UserLearningProgress)
        .filter(UserLearningProgress.user_id == user.id)
        .all()
    )
    completed_modules = sum(1 for p in progress_rows if p.passed)
    earned_badges = []
    for p in progress_rows:
        if p.badge_earned and p.module:
            earned_badges.append(
                {
                    "module_id": p.module.id,
                    "badge_name": p.module.badge_name,
                    "badge_icon": p.module.badge_icon,
                    "category": p.module.category,
                    "earned_at": p.completed_at,
                }
            )

    # Latest alerts
    alerts = (
        db.query(SecurityAlert)
        .filter(SecurityAlert.is_active == True)
        .order_by(SecurityAlert.published_date.desc())
        .limit(4)
        .all()
    )

    # Personalized security recommendations
    recommendations = []
    if dangerous_threats > 0:
        recommendations.append(
            "You encountered high-risk threats recently—review your Scan History and keep 2FA active on banking/email accounts."
        )
    if completed_modules < 3:
        recommendations.append(
            "Complete the 'Digital Arrest' and 'UPI Fraud' Learning Center modules to raise your Cyber Awareness Score."
        )
    if apk_analyzed == 0:
        recommendations.append(
            "Before installing any .apk shared over WhatsApp or Telegram, run it through the isolated APK Static Scanner."
        )
    if not recommendations:
        recommendations.append(
            "Strong security hygiene! Keep verifying suspicious domains and exploring Advanced Learning modules."
        )

    return {
        "metrics": {
            "total_scans": total_scans,
            "safe_urls": safe_urls,
            "suspicious_threats": suspicious_threats,
            "dangerous_threats": dangerous_threats,
            "apk_files_analyzed": apk_analyzed,
            "security_awareness_score": user.awareness_score,
            "contains_sample_data": sample_count > 0,
            "sample_records_count": sample_count,
        },
        "weekly_activity": weekly_activity,
        "category_distribution": category_distribution,
        "recent_scans": [_serialize_scan(s, user.mask_history_urls) for s in scans[:6]],
        "alerts": [
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "severity": a.severity,
                "source_name": a.source_name,
                "published_date": a.published_date,
            }
            for a in alerts
        ],
        "learning_progress": {
            "completed_modules": completed_modules,
            "total_modules": total_modules,
            "percentage": round((completed_modules / total_modules) * 100) if total_modules else 0,
            "badges": earned_badges,
        },
        "recommendations": recommendations,
    }


@router.post("/scans/phishing")
async def scan_phishing_url(
    payload: PhishingScanRequest,
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"scan:phish:{user.id}", limit=30, window_seconds=60)
    clean_url = sanitize_text(payload.url, 2048)
    try:
        result = await analyze_url_phishing(clean_url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    scan_uid = f"CS-PH-{secrets.token_hex(3).upper()}"
    row = ScanRecord(
        scan_uid=scan_uid,
        user_id=user.id,
        category="phishing",
        target_display=clean_url[:280],
        target_masked=mask_url_or_filename(clean_url, "phishing"),
        target_hash=hashlib.sha256(clean_url.encode("utf-8")).hexdigest(),
        risk_score=result["risk_score"],
        classification=result["classification"],
        summary=result["explanation"],
        details_json=json.dumps(result),
        is_sample=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return _serialize_scan(row, mask_urls=False)


@router.post("/scans/digital-arrest")
async def scan_digital_arrest(
    payload: DigitalArrestScanRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"scan:da:{user.id}", limit=30, window_seconds=60)
    clean_msg = sanitize_text(payload.message_text, 12000)
    if len(clean_msg) < 8:
        raise HTTPException(status_code=400, detail="Please enter at least 8 characters to analyze.")

    result = await analyze_digital_arrest_message(
        clean_msg,
        source_channel=sanitize_text(payload.source_channel, 60),
        extracted_from_ocr=payload.extracted_from_ocr,
    )

    scan_uid = f"CS-DA-{secrets.token_hex(3).upper()}"
    preview = f"{payload.source_channel}: {clean_msg[:60]}"
    row = ScanRecord(
        scan_uid=scan_uid,
        user_id=user.id,
        category="digital_arrest",
        target_display=preview[:280],
        target_masked=mask_url_or_filename(preview, "digital_arrest"),
        target_hash=hashlib.sha256(clean_msg.encode("utf-8")).hexdigest(),
        risk_score=result["risk_score"],
        classification=result["classification"],
        summary=result["summary"],
        details_json=json.dumps(result),
        is_sample=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return _serialize_scan(row, mask_urls=False)


@router.post("/scans/apk")
async def scan_apk_upload(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rate_limiter.check(f"scan:apk:{user.id}", limit=15, window_seconds=60)
    filename = file.filename or "upload.apk"
    if not filename.lower().endswith(".apk"):
        raise HTTPException(status_code=400, detail="Only .apk files are supported.")

    content = await file.read(settings.MAX_APK_SIZE_BYTES + 1)
    if len(content) > settings.MAX_APK_SIZE_BYTES:
        raise HTTPException(status_code=413, detail="APK exceeds 50 MB maximum upload size.")

    try:
        result = await analyze_apk_bytes(filename, content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    scan_uid = f"CS-AK-{secrets.token_hex(3).upper()}"
    summary = (
        f"Static inspection of {result['package_name']} flagged "
        f"{len(result['suspicious_permissions'])} sensitive permissions "
        f"({result['classification']}, {result['risk_score']}/100)."
    )
    row = ScanRecord(
        scan_uid=scan_uid,
        user_id=user.id,
        category="apk",
        target_display=result["filename"][:280],
        target_masked=mask_url_or_filename(result["filename"], "apk"),
        target_hash=result["sha256"],
        risk_score=result["risk_score"],
        classification=result["classification"],
        summary=summary,
        details_json=json.dumps(result),
        is_sample=False,
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    return _serialize_scan(row, mask_urls=False)


@router.get("/scans/apk/sample-apk")
def download_safe_test_apk():
    """
    Generate a small, harmless, valid ZIP/APK structure in memory so evaluators
    can download a real .apk file and test the APK Static Analyzer upload flow.
    """
    buf = io.BytesIO()
    plain_manifest = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<manifest xmlns:android="http://schemas.android.com/apk/res/android"\n'
        '    package="com.cybershield.sample.challancheck"\n'
        '    android:versionCode="102"\n'
        '    android:versionName="1.0.2">\n'
        '    <uses-permission android:name="android.permission.INTERNET" />\n'
        '    <uses-permission android:name="android.permission.READ_SMS" />\n'
        '    <uses-permission android:name="android.permission.RECEIVE_SMS" />\n'
        '    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />\n'
        '    <uses-permission android:name="android.permission.BIND_ACCESSIBILITY_SERVICE" />\n'
        '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n'
        '</manifest>\n'
    ).encode("utf-8")
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("AndroidManifest.xml", plain_manifest)
        zf.writestr("classes.dex", b"dex\n035\x00" + b"\x00" * 64)
        zf.writestr("META-INF/CERT.RSA", b"CYBERSHIELD-TEST-SAMPLE-CERT-BLOCK")

    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.android.package-archive",
        headers={"Content-Disposition": 'attachment; filename="CyberShield_Test_Sample.apk"'},
    )


@router.get("/scans")
def list_scan_history(
    category: Optional[str] = Query(default=None),
    classification: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ScanRecord).filter(ScanRecord.user_id == user.id)
    if category and category != "all":
        query = query.filter(ScanRecord.category == category)
    if classification and classification != "all":
        query = query.filter(ScanRecord.classification == classification)
    if q:
        like_term = f"%{q.strip()}%"
        query = query.filter(
            (ScanRecord.target_display.ilike(like_term))
            | (ScanRecord.scan_uid.ilike(like_term))
            | (ScanRecord.summary.ilike(like_term))
        )

    rows = query.order_by(ScanRecord.created_at.desc()).limit(100).all()
    return {"items": [_serialize_scan(r, user.mask_history_urls) for r in rows]}


@router.get("/scans/{scan_uid}")
def get_scan_detail(
    scan_uid: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ScanRecord)
        .filter(ScanRecord.scan_uid == scan_uid, ScanRecord.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Scan record not found.")
    return _serialize_scan(row, mask_urls=False)


@router.delete("/scans/{scan_uid}")
def delete_scan_record(
    scan_uid: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ScanRecord)
        .filter(ScanRecord.scan_uid == scan_uid, ScanRecord.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Scan record not found.")
    db.delete(row)
    db.commit()
    return {"message": f"Deleted scan {scan_uid}."}


@router.delete("/scans")
def clear_scan_history(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(ScanRecord).filter(ScanRecord.user_id == user.id).delete()
    db.commit()
    return {"message": "All scan records removed from your account."}


@router.get("/scans/{scan_uid}/pdf")
def download_scan_pdf(
    scan_uid: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(ScanRecord)
        .filter(ScanRecord.scan_uid == scan_uid, ScanRecord.user_id == user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Scan record not found.")

    pdf_bytes = generate_scan_pdf_bytes(row, user)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{scan_uid}_CyberShield_Report.pdf"'},
    )
