import json
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SecurityAlert

router = APIRouter(prefix="/api/alerts", tags=["Cyber Threat Alerts"])


@router.get("")
def list_security_alerts(
    category: Optional[str] = Query(default=None),
    severity: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    q = db.query(SecurityAlert).filter(SecurityAlert.is_active == True)
    if category and category != "all":
        q = q.filter(SecurityAlert.category == category)
    if severity and severity != "all":
        q = q.filter(SecurityAlert.severity == severity)
    rows = q.order_by(SecurityAlert.published_date.desc(), SecurityAlert.id.desc()).all()

    items = []
    for a in rows:
        try:
            recs = json.loads(a.recommendations_json)
        except Exception:
            recs = []
        items.append(
            {
                "id": a.id,
                "title": a.title,
                "category": a.category,
                "severity": a.severity,
                "source_name": a.source_name,
                "source_url": a.source_url,
                "published_date": a.published_date,
                "summary": a.summary,
                "recommendations": recs,
            }
        )
    return {"items": items}
