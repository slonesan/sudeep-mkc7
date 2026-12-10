import io
import json
from typing import Any, Dict

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from ..models import ScanRecord, User


def generate_scan_pdf_bytes(scan: ScanRecord, user: User) -> bytes:
    """Render a clean, professional CyberShield PDF security inspection report."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"CyberShield Report - {scan.scan_uid}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CSTitle",
        parent=styles["Heading1"],
        fontSize=19,
        textColor=colors.HexColor("#080D1B"),
        spaceAfter=4,
    )
    subtitle_style = ParagraphStyle(
        "CSSubtitle",
        parent=styles["Normal"],
        fontSize=10,
        textColor=colors.HexColor("#4B5563"),
        spaceAfter=14,
    )
    h2_style = ParagraphStyle(
        "CSH2",
        parent=styles["Heading2"],
        fontSize=12.5,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=10,
        spaceAfter=6,
    )
    body_style = ParagraphStyle(
        "CSBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=14,
        textColor=colors.HexColor("#1F2937"),
    )
    muted_style = ParagraphStyle(
        "CSMuted",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#6B7280"),
    )

    details: Dict[str, Any] = {}
    try:
        details = json.loads(scan.details_json)
    except Exception:
        details = {}

    category_label = {
        "phishing": "Phishing URL Inspection",
        "digital_arrest": "Digital Arrest & Scam NLP Analysis",
        "apk": "Android APK Static Analysis",
    }.get(scan.category, scan.category.title())

    risk_color = "#10B981"
    if scan.classification == "Dangerous":
        risk_color = "#E11D48"
    elif scan.classification == "Suspicious":
        risk_color = "#D97706"

    story = [
        Paragraph("CYBERSHIELD SECURITY INSPECTION REPORT", title_style),
        Paragraph(
            "AI-Powered Cyber Security Awareness &amp; Threat Detection Platform | Think Before You Click.",
            subtitle_style,
        ),
    ]

    meta_rows = [
        ["Scan ID", scan.scan_uid, "Category", category_label],
        ["Account Holder", user.full_name, "Timestamp (UTC)", scan.created_at.strftime("%Y-%m-%d %H:%M:%S")],
        ["Target (Masked)", scan.target_masked[:55], "Risk Score", f"{scan.risk_score} / 100"],
        [
            "Classification",
            scan.classification,
            "Record Type",
            "Sample Demo Telemetry" if scan.is_sample else "Live User Scan",
        ],
    ]

    table = Table(meta_rows, colWidths=[30 * mm, 60 * mm, 32 * mm, 52 * mm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.HexColor("#0F172A")),
                ("TEXTCOLOR", (1, 3), (1, 3), colors.HexColor(risk_color)),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTNAME", (1, 3), (1, 3), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("PADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    story.extend([table, Spacer(1, 10)])

    story.append(Paragraph("Executive Summary", h2_style))
    story.append(Paragraph(scan.summary, body_style))

    # Category-specific highlights
    if scan.category == "phishing":
        dom = details.get("domain_info", {})
        story.append(Paragraph("Domain &amp; Protocol Breakdown", h2_style))
        story.append(
            Paragraph(
                f"Host: <b>{dom.get('host', 'N/A')}</b> | HTTPS: <b>{details.get('https_status', 'Unknown')}</b> | "
                f"TLD: <b>{dom.get('tld', 'N/A')}</b> | Shortener: <b>{dom.get('is_shortened', False)}</b>",
                body_style,
            )
        )
        indicators = details.get("indicators", [])
        if indicators:
            story.append(Paragraph("Detected Warning Indicators", h2_style))
            for ind in indicators:
                story.append(
                    Paragraph(
                        f"• <b>[{ind.get('severity', 'info').upper()}] {ind.get('title')}</b>: {ind.get('detail')}",
                        body_style,
                    )
                )

    elif scan.category == "digital_arrest":
        flags = details.get("red_flags", [])
        if flags:
            story.append(Paragraph("Detected Scam &amp; Impersonation Red Flags", h2_style))
            for fl in flags:
                phrases = ", ".join(fl.get("matched_phrases", []))
                story.append(
                    Paragraph(
                        f"• <b>{fl.get('category')}</b> (Matched: <i>{phrases}</i>) — {fl.get('explanation')}",
                        body_style,
                    )
                )

    elif scan.category == "apk":
        story.append(Paragraph("APK Metadata &amp; Static Profile", h2_style))
        story.append(
            Paragraph(
                f"App Name: <b>{details.get('app_name', 'Unknown')}</b> | Package: <b>{details.get('package_name', 'Unknown')}</b> | "
                f"Version: <b>{details.get('version_name', 'Unknown')}</b> | Engine: <b>{details.get('analysis_engine', 'Static')}</b>",
                body_style,
            )
        )
        susp = details.get("suspicious_permissions", [])
        if susp:
            story.append(Paragraph("Suspicious Permissions Flagged", h2_style))
            for sp in susp[:12]:
                story.append(
                    Paragraph(
                        f"• <b>{sp.get('short_name')} ({sp.get('category')})</b>: {sp.get('description')}",
                        body_style,
                    )
                )
        warnings = details.get("security_warnings", [])
        if warnings:
            story.append(Paragraph("Security Warnings", h2_style))
            for w in warnings:
                story.append(Paragraph(f"• {w}", body_style))

    recs = details.get("recommendations") or details.get("recommended_steps") or []
    if recs:
        story.append(Paragraph("Recommended Security Actions", h2_style))
        for r in recs:
            story.append(Paragraph(f"• {r}", body_style))

    story.append(Spacer(1, 10))
    story.append(Paragraph("Official Cybercrime Reporting Resources (India)", h2_style))
    story.append(
        Paragraph(
            "National Cyber Crime Reporting Portal: <b>https://cybercrime.gov.in/</b> | Emergency Helpline: <b>1930</b>",
            body_style,
        )
    )

    disclaimer = (
        details.get("safety_disclaimer")
        or details.get("disclaimer")
        or "Heuristic and static findings provide risk guidance and do not substitute for full forensic certification."
    )
    story.extend([Spacer(1, 8), Paragraph(f"Disclaimer: {disclaimer}", muted_style)])

    doc.build(story)
    return buffer.getvalue()
