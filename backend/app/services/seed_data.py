import json
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from ..models import (
    LearningModule,
    QuizQuestion,
    ScanRecord,
    SecurityAlert,
    User,
    UserLearningProgress,
)
from .security_utils import hash_password


def seed_database(db: Session) -> None:
    """Idempotently populate demo accounts, learning modules, quizzes, alerts, and starter telemetry."""

    # 1. Users (Demo standard user + Admin user)
    demo_user = db.query(User).filter(User.email == "demo@cybershield.ai").first()
    if not demo_user:
        demo_user = User(
            full_name="Aarav Sharma (Demo)",
            email="demo@cybershield.ai",
            password_hash=hash_password("CyberDemo@2026"),
            role="user",
            awareness_score=68,
            avatar_hue=194,
        )
        db.add(demo_user)
        db.flush()

    admin_user = db.query(User).filter(User.email == "admin@cybershield.ai").first()
    if not admin_user:
        admin_user = User(
            full_name="CyberShield Security Admin",
            email="admin@cybershield.ai",
            password_hash=hash_password("AdminShield@2026"),
            role="admin",
            awareness_score=95,
            avatar_hue=258,
        )
        db.add(admin_user)
        db.flush()

    # 2. Learning Modules across all 10 required categories
    if db.query(LearningModule).count() == 0:
        modules_data = [
            {
                "slug": "phishing-anatomy-101",
                "title": "Anatomy of Modern Phishing Links & Lookalike Domains",
                "category": "Phishing awareness",
                "level": "Beginner",
                "duration_minutes": 7,
                "badge_name": "Link Sentinel",
                "badge_icon": "Link2",
                "summary": "Learn to spot homograph typos, deceptive subdomains, URL shorteners, and credential harvesting traps before clicking.",
                "content_markdown": (
                    "### Why Phishing Works\n"
                    "Phishing attacks exploit urgency, fear, or excitement—such as claiming a bank account will freeze tonight or a tax refund awaits.\n\n"
                    "### Key Inspection Checks\n"
                    "1. **Read the Registered Domain Right-to-Left**: In `sbi.verify.account-update.xyz`, the real owner is `account-update.xyz`, NOT SBI.\n"
                    "2. **Watch for Lookalike Characters**: Attackers substitute `0` for `o`, `rn` for `m`, or Unicode Cyrillic letters.\n"
                    "3. **HTTPS Alone Isn't Proof**: Phishers easily obtain free SSL padlocks on malicious domains."
                ),
                "real_world_example": "SMS lure: 'Dear Customer, your HDFC NetBanking is suspended today. Complete PAN KYC at hdfc-kyc-verify[.]top immediately.'",
                "key_takeaways": [
                    "Always verify the registered domain right before the first single slash '/'.",
                    "An HTTPS padlock only means encrypted transit—not a trustworthy site.",
                    "Type official banking URLs directly or use verified bookmarks.",
                ],
                "questions": [
                    {
                        "question": "In the URL https://login.sbi.security-check.xyz/auth, which domain actually controls the webpage?",
                        "options": ["sbi.com", "login.sbi", "security-check.xyz", "auth.sbi"],
                        "correct_index": 2,
                        "explanation": "The registered domain sits immediately before the first path slash: 'security-check.xyz'. 'login.sbi' is only a subdomain prefix.",
                    },
                    {
                        "question": "Does an HTTPS padlock icon guarantee a website is legitimate?",
                        "options": [
                            "Yes, only verified banks can get HTTPS certificates",
                            "No, phishing sites also use HTTPS to look trustworthy",
                            "Yes, if the URL is longer than 30 characters",
                            "Only on mobile browsers",
                        ],
                        "correct_index": 1,
                        "explanation": "HTTPS encrypts traffic between you and the server, even if the server belongs to a scammer.",
                    },
                ],
            },
            {
                "slug": "digital-arrest-defense",
                "title": "Recognizing & Stopping Digital Arrest Scams",
                "category": "Digital arrest scams",
                "level": "Beginner",
                "duration_minutes": 9,
                "badge_name": "Impersonation Breaker",
                "badge_icon": "ShieldAlert",
                "summary": "Understand how scammers stage fake CBI, Police, ED, and TRAI video interrogations—and why 'digital arrest' does not exist in law.",
                "content_markdown": (
                    "### The Digital Arrest Playbook\n"
                    "Fraudsters begin with an automated call claiming a parcel containing illegal items or a SIM card linked to money laundering was seized in your name.\n\n"
                    "### Psychological Traps\n"
                    "- **Fake Uniformed Video Calls**: Scammers join Skype or WhatsApp video wearing police uniforms with staged backdrops.\n"
                    "- **Secrecy & Isolation**: You are told not to disconnect or tell family members due to 'national security'.\n"
                    "- **Clearance Transfer Demand**: Victims are coerced into transferring savings to 'RBI verification accounts'."
                ),
                "real_world_example": "Caller claims to be Mumbai Crime Branch DCP, sends a forged PDF 'Non-Bailable Arrest Warrant', and forces the victim onto a 4-hour Skype video call demanding ₹2.5 lakh security deposit.",
                "key_takeaways": [
                    "Indian Police, CBI, ED, and Courts NEVER conduct 'digital arrests' over video calls.",
                    "Legitimate agencies NEVER ask citizens to transfer money to prove innocence.",
                    "Hang up immediately, preserve screenshots, and dial 1930 or report at cybercrime.gov.in.",
                ],
                "questions": [
                    {
                        "question": "A caller in a police uniform on WhatsApp video claims you are under 'Digital Arrest' and must pay a verification deposit. What is true?",
                        "options": [
                            "Pay immediately so the warrant is cancelled",
                            "Stay silent on camera for 24 hours",
                            "Digital arrest does not exist in law—hang up and report on 1930 / cybercrime.gov.in",
                            "Install AnyDesk so they can verify your phone",
                        ],
                        "correct_index": 2,
                        "explanation": "Law enforcement agencies never conduct digital arrests over video calls or ask for verification money transfers.",
                    },
                    {
                        "question": "Why do digital arrest scammers insist you keep the call secret from family?",
                        "options": [
                            "To protect your credit score",
                            "To isolate you so nobody interrupts and exposes the scam",
                            "Because RBI requires silence during verification",
                            "To save mobile data",
                        ],
                        "correct_index": 1,
                        "explanation": "Isolation prevents friends or relatives from snapping you out of panic and spotting obvious red flags.",
                    },
                ],
            },
            {
                "slug": "malicious-apk-permissions",
                "title": "Malicious Android APKs & Dangerous Permission Combos",
                "category": "Malicious applications",
                "level": "Intermediate",
                "duration_minutes": 10,
                "badge_name": "APK Auditor",
                "badge_icon": "FileSearch",
                "summary": "Spot trojanized wedding-card, RTO challan, and loan APKs distributed on WhatsApp by auditing dangerous Android permissions.",
                "content_markdown": (
                    "### Sideloading Risks\n"
                    "Scammers send `.apk` files disguised as `Wedding_Invite.apk`, `RTO_E_Challan.apk`, or `Bank_Support.apk`. Once installed outside Play Store, they abuse critical Android permissions.\n\n"
                    "### Red-Flag Permissions\n"
                    "- **BIND_ACCESSIBILITY_SERVICE**: Lets an app read your screen and click buttons automatically.\n"
                    "- **SYSTEM_ALERT_WINDOW**: Draws invisible overlays on top of banking apps.\n"
                    "- **READ_SMS / RECEIVE_SMS**: Silently forwards banking OTPs to attackers."
                ),
                "real_world_example": "Victim receives 'RTO_Traffic_Challan.apk' on WhatsApp. Installing it grants SMS & Accessibility permissions, allowing attackers to steal OTPs overnight.",
                "key_takeaways": [
                    "Never install .apk files received over WhatsApp, SMS, or Telegram.",
                    "A wedding invitation or PDF invoice is NEVER an .apk file.",
                    "Audit Accessibility and SMS permissions in Android Settings regularly.",
                ],
                "questions": [
                    {
                        "question": "Someone sends 'Marriage_Invitation.apk' on WhatsApp. What should you do?",
                        "options": [
                            "Enable Install Unknown Apps and open it",
                            "Never install it—an invitation should never be an executable .apk file",
                            "Install it only on Wi-Fi",
                            "Grant Accessibility access so it opens faster",
                        ],
                        "correct_index": 1,
                        "explanation": "Disguising Android trojans as wedding cards or traffic challan APKs is a major mobile malware tactic.",
                    },
                    {
                        "question": "Which permission combination is especially characteristic of Android banking trojans?",
                        "options": [
                            "Vibration + Internet",
                            "Accessibility Service + Screen Overlay + SMS Read",
                            "Wallpaper + Bluetooth",
                            "Step Counter + NFC",
                        ],
                        "correct_index": 1,
                        "explanation": "Accessibility plus Overlay and SMS interception lets malware steal credentials and intercept OTPs silently.",
                    },
                ],
            },
            {
                "slug": "upi-qr-collect-scams",
                "title": "UPI Collect Requests, Fake Refunds & QR Code Traps",
                "category": "UPI fraud",
                "level": "Beginner",
                "duration_minutes": 6,
                "badge_name": "UPI Guardian",
                "badge_icon": "QrCode",
                "summary": "Master the single most important UPI rule: entering your PIN or scanning a QR always deducts money—never deposits it.",
                "content_markdown": (
                    "### How Marketplace & Refund Scams Trick Users\n"
                    "Fraudsters posing as buyers on OLX/Facebook Marketplace or fake customer support agents send a QR code or UPI Collect request claiming you must enter your PIN to 'receive' payment."
                ),
                "real_world_example": "Fake buyer sends a ₹15,000 'Collect Request' disguised with 'Receive Cashback' in the note field.",
                "key_takeaways": [
                    "UPI PIN is ONLY required to send money OUT of your bank account.",
                    "Ignore unknown 'Collect' requests and decline them immediately.",
                    "Report unauthorized UPI debits to your bank and 1930 within the golden hour.",
                ],
                "questions": [
                    {
                        "question": "When do you need to enter your UPI PIN?",
                        "options": [
                            "To receive a refund from a merchant",
                            "To accept money from a buyer",
                            "ONLY when sending money out or checking your own balance",
                            "To verify KYC on WhatsApp",
                        ],
                        "correct_index": 2,
                        "explanation": "Receiving money on UPI never requires scanning a QR code or entering your UPI PIN.",
                    }
                ],
            },
            {
                "slug": "otp-sim-swap-protection",
                "title": "OTP Scams, Call Forwarding & SIM Swap Defense",
                "category": "OTP scams",
                "level": "Intermediate",
                "duration_minutes": 7,
                "badge_name": "OTP Vaultkeeper",
                "badge_icon": "KeyRound",
                "summary": "Protect against social-engineered OTP theft, USSD call-forwarding codes (*401# / *21*), and unauthorized SIM replacement.",
                "content_markdown": (
                    "### Beyond Typing OTPs\n"
                    "Scammers sometimes trick victims into dialing `*401*<attacker-number>#` under the guise of courier redelivery—forwarding all voice OTP calls to the attacker."
                ),
                "real_world_example": "Fake delivery rider asks user to dial *401*98XXXXXX# to 'reschedule delivery', diverting bank verification calls.",
                "key_takeaways": [
                    "Never dial unknown *21* or *401* codes dictated over the phone.",
                    "Disable lock-screen SMS previews so OTPs cannot be read without unlocking.",
                    "Prefer app-based 2FA or hardware/passkey auth over SMS wherever supported.",
                ],
                "questions": [
                    {
                        "question": "A caller claiming to be a courier agent asks you to dial *401* followed by their mobile number. What does that actually do?",
                        "options": [
                            "Tracks your parcel GPS",
                            "Forwards your incoming calls and call-based OTPs to the caller's number",
                            "Speeds up 5G connectivity",
                            "Updates your postal PIN code",
                        ],
                        "correct_index": 1,
                        "explanation": "Codes like *401* or *21* activate conditional/unconditional call forwarding to another number.",
                    }
                ],
            },
            {
                "slug": "social-engineering-psychology",
                "title": "Social Engineering Triggers: Urgency, Authority & Fear",
                "category": "Social engineering",
                "level": "Intermediate",
                "duration_minutes": 8,
                "badge_name": "Mindset Shield",
                "badge_icon": "Brain",
                "summary": "Decode the psychological levers attackers use—artificial countdowns, authority badges, and reward lures—to bypass critical thinking.",
                "content_markdown": (
                    "### The 4 Emotional Levers\n"
                    "1. **Urgency** ('Account closes in 15 mins')\n"
                    "2. **Authority** ('Cyber Cell / CEO / Tax Officer')\n"
                    "3. **Fear** ('Arrest warrant / Electricity cut')\n"
                    "4. **Greed** ('Lottery / Free 5G recharge / Unclaimed cashback')"
                ),
                "real_world_example": "Late-night SMS warning electricity will be disconnected in 30 minutes unless you call a private mobile number.",
                "key_takeaways": [
                    "Whenever someone demands immediate action with zero time to verify, pause—it is likely manipulation.",
                    "Always switch channels: verify via an independent official number.",
                ],
                "questions": [
                    {
                        "question": "What is the best immediate countermeasure when a message creates extreme urgency to click or pay within 15 minutes?",
                        "options": [
                            "Act immediately before the deadline expires",
                            "Pause, breathe, and verify independently through an official website or app",
                            "Reply asking for more time",
                            "Forward it to friends first",
                        ],
                        "correct_index": 1,
                        "explanation": "Artificial urgency exists specifically to stop you from verifying independently.",
                    }
                ],
            },
            {
                "slug": "password-passkey-hygiene",
                "title": "Strong Passwords, Password Managers & Passkeys",
                "category": "Password security",
                "level": "Beginner",
                "duration_minutes": 6,
                "badge_name": "Cryptographic Guard",
                "badge_icon": "Lock",
                "summary": "Stop credential-stuffing breaches by replacing reused passwords with high-entropy passphrases, MFA, and phishing-resistant passkeys.",
                "content_markdown": (
                    "### Why Reuse Kills Security\n"
                    "When one small forum is breached, automated bots test those exact email/password pairs across banking, Gmail, and shopping accounts."
                ),
                "real_world_example": "Reused college portal password exposed in a leak grants attackers access to user's primary cloud drive.",
                "key_takeaways": [
                    "Use unique 14+ character passphrases or a trusted password manager.",
                    "Enable Passkeys or TOTP authenticator apps on email and financial accounts.",
                ],
                "questions": [
                    {
                        "question": "Why is reusing the same strong password across multiple websites still dangerous?",
                        "options": [
                            "Websites delete old passwords monthly",
                            "If one site suffers a data breach, attackers can reuse that password on your email and bank (credential stuffing)",
                            "Long passwords slow down browsers",
                            "It isn't dangerous if it has symbols",
                        ],
                        "correct_index": 1,
                        "explanation": "Credential stuffing automates testing leaked passwords across hundreds of high-value services.",
                    }
                ],
            },
            {
                "slug": "identity-theft-kyc-protection",
                "title": "Preventing Identity Theft & Document Misuse",
                "category": "Identity theft",
                "level": "Advanced",
                "duration_minutes": 9,
                "badge_name": "Identity Defender",
                "badge_icon": "Fingerprint",
                "summary": "Safeguard Aadhaar, PAN, and biometric data using Masked Aadhaar, biometric locks, and periodic credit report audits.",
                "content_markdown": (
                    "### Minimizing Identity Exposure\n"
                    "Use **Masked Aadhaar** (hiding the first 8 digits) for hotel/visitor KYC, enable **Aadhaar Biometric Lock** via mAadhaar/UIDAI, and monitor active SIM cards under your ID on **TAFCOP / Sanchar Saathi**."
                ),
                "real_world_example": "Scammers misuse unmasked ID photos scraped from fake job portals to open mule SIMs.",
                "key_takeaways": [
                    "Share Masked Aadhaar with purpose/date watermarks when KYC is requested.",
                    "Check active mobile numbers registered under your name at Sanchar Saathi.",
                ],
                "questions": [
                    {
                        "question": "Which practice reduces identity misuse when sharing Aadhaar with private organizations where full number isn't mandatory?",
                        "options": [
                            "Post an unmasked scan on social media",
                            "Use Masked Aadhaar and add a purpose/date watermark",
                            "Share your OTP along with the PDF",
                            "Use the same PIN as your ATM",
                        ],
                        "correct_index": 1,
                        "explanation": "Masked Aadhaar conceals the first 8 digits, and watermarking tracks unauthorized redistribution.",
                    }
                ],
            },
            {
                "slug": "safe-browsing-hygiene",
                "title": "Safe Browsing, Fake Ads & Search Engine Poisoning",
                "category": "Safe browsing",
                "level": "Beginner",
                "duration_minutes": 7,
                "badge_name": "Browser Navigator",
                "badge_icon": "Compass",
                "summary": "Avoid malvertising, fake customer-care numbers pinned in search results, and browser extension traps.",
                "content_markdown": (
                    "### Watch Out for Sponsored Fake Helplines\n"
                    "Scammers buy promoted search ads showing fake customer-care numbers for banks, airlines, and couriers."
                ),
                "real_world_example": "User searches 'airline refund helpline', dials top 'Sponsored' ad result, and reaches a scam call center.",
                "key_takeaways": [
                    "Always get customer support numbers directly from the official app or back of your bank card—never random search ads.",
                    "Keep browser auto-updates and Safe Browsing enabled; remove unused extensions.",
                ],
                "questions": [
                    {
                        "question": "Where is the safest place to find your bank's official customer care number?",
                        "options": [
                            "The first sponsored result on a search engine",
                            "A comment under a social media post",
                            "Printed on the back of your debit/credit card or inside the official banking app",
                            "An SMS from an unknown 10-digit mobile number",
                        ],
                        "correct_index": 2,
                        "explanation": "Scammers frequently abuse promoted search ads and social media replies to plant fake helpline numbers.",
                    }
                ],
            },
            {
                "slug": "mobile-endpoint-hardening",
                "title": "Mobile Security Hardening & Remote-Access Defense",
                "category": "Mobile security",
                "level": "Advanced",
                "duration_minutes": 8,
                "badge_name": "Device Fortifier",
                "badge_icon": "Smartphone",
                "summary": "Harden Android/iOS against screen-sharing RATs, rogue Wi-Fi interception, and Play Protect bypasses.",
                "content_markdown": (
                    "### Hardening Checklist\n"
                    "- Keep **Google Play Protect** enabled.\n"
                    "- Never install **AnyDesk / TeamViewer / RustDesk** for strangers.\n"
                    "- Disable auto-join on open public Wi-Fi and disable USB debugging when idle."
                ),
                "real_world_example": "Caller convinces victim to install screen-sharing tool claiming it 'completes fast KYC', then watches the victim type their banking PIN.",
                "key_takeaways": [
                    "Remote-access screen sharing with strangers gives them full eyes and control over your banking apps.",
                    "Keep OS security patches up to date and lock SIM PIN.",
                ],
                "questions": [
                    {
                        "question": "A tech support caller asks you to install AnyDesk or QuickSupport and read out the 9-digit session code. What happens if you comply?",
                        "options": [
                            "It only checks your battery health",
                            "The caller can remotely view and control your phone screen, including banking apps",
                            "It encrypts your WhatsApp chats",
                            "Nothing, codes are read-only",
                        ],
                        "correct_index": 1,
                        "explanation": "Remote-access utilities allow full remote viewing or control of your screen and sessions.",
                    }
                ],
            },
        ]

        for idx, mod in enumerate(modules_data, start=1):
            lm = LearningModule(
                slug=mod["slug"],
                title=mod["title"],
                category=mod["category"],
                level=mod["level"],
                duration_minutes=mod["duration_minutes"],
                summary=mod["summary"],
                content_markdown=mod["content_markdown"],
                real_world_example=mod["real_world_example"],
                key_takeaways_json=json.dumps(mod["key_takeaways"]),
                badge_name=mod["badge_name"],
                badge_icon=mod["badge_icon"],
                order_index=idx,
            )
            db.add(lm)
            db.flush()
            for q in mod["questions"]:
                db.add(
                    QuizQuestion(
                        module_id=lm.id,
                        question=q["question"],
                        options_json=json.dumps(q["options"]),
                        correct_index=q["correct_index"],
                        explanation=q["explanation"],
                    )
                )

    # 3. Verified / Official Cybersecurity Advisories & Alerts
    if db.query(SecurityAlert).count() == 0:
        alerts = [
            {
                "title": "Public Advisory Against 'Digital Arrest' Video-Call Impersonation Frauds",
                "category": "Digital Arrest",
                "severity": "Critical",
                "source_name": "I4C / National Cybercrime Reporting Portal",
                "source_url": "https://cybercrime.gov.in/",
                "published_date": "2026-11-28",
                "summary": "Citizens are warned against fraudsters posing as CBI, Police, Customs, or ED officers over Skype and WhatsApp video calls demanding 'clearance transfers'. Indian law has no provision for digital arrest.",
                "recommendations": [
                    "Disconnect video calls from unknown numbers claiming arrest or parcel seizure.",
                    "Never transfer funds for verification or bail.",
                    "Report immediately on helpline 1930 or https://cybercrime.gov.in/.",
                ],
            },
            {
                "title": "Surge in Malicious APK Files Disguised as Wedding Invites & E-Challans on WhatsApp",
                "category": "Android Malware",
                "severity": "High",
                "source_name": "CERT-In Security Advisory",
                "source_url": "https://www.cert-in.org.in/",
                "published_date": "2026-11-22",
                "summary": "Threat actors distribute trojanized Android packages (.apk) mimicking traffic challans and digital invitations. Once installed, they abuse Accessibility and SMS permissions to hijack banking OTPs.",
                "recommendations": [
                    "Keep 'Install Unknown Apps' disabled for messaging apps.",
                    "Inspect suspicious APKs statically before ever considering installation.",
                    "Keep Google Play Protect active.",
                ],
            },
            {
                "title": "Lookalike Banking & KYC Update Phishing Campaigns Targeting Mobile Users",
                "category": "Phishing",
                "severity": "High",
                "source_name": "Reserve Bank of India (RBI Kehta Hai)",
                "source_url": "https://www.rbi.org.in/",
                "published_date": "2026-11-15",
                "summary": "SMS and WhatsApp lures threaten immediate PAN/KYC account suspension to drive victims to lookalike URLs harvesting NetBanking passwords and OTPs.",
                "recommendations": [
                    "Only update KYC inside your bank's official app or verified branch.",
                    "Inspect the registered domain carefully before clicking any link.",
                ],
            },
            {
                "title": "UPI Collect Request & Refund QR Scams Targeting Online Marketplace Sellers",
                "category": "UPI Fraud",
                "severity": "High",
                "source_name": "NPCI Safe Payments Awareness",
                "source_url": "https://www.npci.org.in/",
                "published_date": "2026-11-09",
                "summary": "Fraudsters pose as interested buyers and send QR codes or UPI collect requests claiming sellers must enter their UPI PIN to receive payment.",
                "recommendations": [
                    "Remember: entering your UPI PIN always sends money out, never receives it.",
                    "Decline unfamiliar UPI collect prompts immediately.",
                ],
            },
            {
                "title": "Report Suspected Fraudulent Communications via Chakshu on Sanchar Saathi",
                "category": "Government Advisory",
                "severity": "Advisory",
                "source_name": "Department of Telecommunications (Sanchar Saathi)",
                "source_url": "https://sancharsaathi.gov.in/",
                "published_date": "2026-11-02",
                "summary": "Users receiving spoofed calls, TRAI disconnection threats, or phishing SMS can report numbers proactively via the Chakshu facility to help block telecom misuse.",
                "recommendations": [
                    "Report suspicious fraud calls/SMS on Sanchar Saathi Chakshu.",
                    "Audit active mobile connections registered under your ID periodically.",
                ],
            },
            {
                "title": "Android Security Bulletin: Patch Accessibility & Overlay Abuse Vectors",
                "category": "Android Malware",
                "severity": "Moderate",
                "source_name": "Google Android Security Bulletin",
                "source_url": "https://source.android.com/docs/security/bulletin",
                "published_date": "2026-10-25",
                "summary": "Monthly Android platform updates harden restricted settings for sideloaded applications requesting Accessibility Services and Notification Listener access.",
                "recommendations": [
                    "Install the latest Android monthly security patch.",
                    "Review Settings > Accessibility for unfamiliar installed services.",
                ],
            },
        ]
        for al in alerts:
            db.add(
                SecurityAlert(
                    title=al["title"],
                    category=al["category"],
                    severity=al["severity"],
                    source_name=al["source_name"],
                    source_url=al["source_url"],
                    published_date=al["published_date"],
                    summary=al["summary"],
                    recommendations_json=json.dumps(al["recommendations"]),
                )
            )

    db.flush()

    # 4. Starter clearly-labeled Sample Scans & Learning Progress for Demo User
    if demo_user and db.query(ScanRecord).filter(ScanRecord.user_id == demo_user.id).count() == 0:
        now = datetime.now(timezone.utc)
        sample_scans = [
            {
                "scan_uid": "CS-PH-DEMO01",
                "category": "phishing",
                "target_display": "https://sbi-kyc-verify-alert.xyz/login",
                "target_masked": "https://sbi-kyc-verify-alert.xyz/login",
                "risk_score": 88,
                "classification": "Dangerous",
                "summary": "High-risk phishing URL imitating SBI with suspicious .xyz TLD and KYC urgency keywords.",
                "details": {
                    "analyzed_url": "https://sbi-kyc-verify-alert.xyz/login",
                    "risk_score": 88,
                    "classification": "Dangerous",
                    "https_status": "Encrypted (HTTPS)",
                    "domain_info": {
                        "host": "sbi-kyc-verify-alert.xyz",
                        "registered_domain": "sbi-kyc-verify-alert.xyz",
                        "tld": ".xyz",
                        "is_shortened": False,
                    },
                    "indicators": [
                        {
                            "code": "BRAND_IMPERSONATION",
                            "title": "Unofficial domain referencing 'SBI'",
                            "severity": "danger",
                            "points": 34,
                            "detail": "Includes 'sbi' outside official domains (onlinesbi.sbi, sbi.co.in).",
                        },
                        {
                            "code": "SUSPICIOUS_TLD",
                            "title": "High-abuse top-level domain (.xyz)",
                            "severity": "warning",
                            "points": 18,
                            "detail": "The '.xyz' TLD is frequently abused in phishing campaigns.",
                        },
                    ],
                    "recommendations": [
                        "Do not open or enter credentials.",
                        "Use official SBI YONO app or onlinesbi.sbi.",
                    ],
                },
                "days_ago": 5,
            },
            {
                "scan_uid": "CS-DA-DEMO02",
                "category": "digital_arrest",
                "target_display": "WhatsApp msg: CBI Digital Arrest Warrant...",
                "target_masked": "WhatsApp msg: CBI Digital Arrest Warrant…",
                "risk_score": 94,
                "classification": "Dangerous",
                "summary": "High probability of Digital Arrest impersonation citing CBI warrant, video call, and secrecy demand.",
                "details": {
                    "risk_score": 94,
                    "classification": "Dangerous",
                    "red_flags": [
                        {
                            "category": "Fake Police / CBI Impersonation",
                            "severity": "critical",
                            "matched_phrases": ["CBI"],
                            "explanation": "Impersonates law enforcement over messaging.",
                        },
                        {
                            "category": "Digital Arrest & Warrant Threats",
                            "severity": "critical",
                            "matched_phrases": ["digital arrest", "arrest warrant"],
                            "explanation": "Digital arrest does not exist under law.",
                        },
                    ],
                    "recommendations": [
                        "Disconnect immediately and dial 1930.",
                        "Report at https://cybercrime.gov.in/.",
                    ],
                },
                "days_ago": 3,
            },
            {
                "scan_uid": "CS-AK-DEMO03",
                "category": "apk",
                "target_display": "RTO_Challan_Update_v2.apk",
                "target_masked": "RTO_Challan_Update_v2.apk",
                "risk_score": 76,
                "classification": "Dangerous",
                "summary": "Static analysis flagged Accessibility + SMS + Overlay permission combination.",
                "details": {
                    "app_name": "RTO Challan Notice",
                    "package_name": "com.notice.challan.helper",
                    "version_name": "2.1.4",
                    "analysis_engine": "Androguard Static Analysis Framework",
                    "suspicious_permissions": [
                        {
                            "short_name": "BIND_ACCESSIBILITY_SERVICE",
                            "category": "Accessibility Services",
                            "severity": "danger",
                            "description": "Can read screen content and perform automated taps.",
                        },
                        {
                            "short_name": "READ_SMS",
                            "category": "SMS",
                            "severity": "danger",
                            "description": "Can read incoming banking OTP SMS.",
                        },
                    ],
                    "security_warnings": [
                        "Banking / Credential Overlay Combo detected in manifest."
                    ],
                    "recommendations": [
                        "Do not install sideloaded challan APKs.",
                    ],
                },
                "days_ago": 2,
            },
            {
                "scan_uid": "CS-PH-DEMO04",
                "category": "phishing",
                "target_display": "https://www.rbi.org.in/",
                "target_masked": "https://www.rbi.org.in/",
                "risk_score": 0,
                "classification": "Safe",
                "summary": "Official domain verified with HTTPS and zero structural phishing cues.",
                "details": {
                    "analyzed_url": "https://www.rbi.org.in/",
                    "risk_score": 0,
                    "classification": "Safe",
                    "https_status": "Encrypted (HTTPS)",
                    "domain_info": {"host": "www.rbi.org.in", "tld": ".in", "is_shortened": False},
                    "indicators": [],
                    "recommendations": ["Always confirm domain spelling manually."],
                },
                "days_ago": 1,
            },
            {
                "scan_uid": "CS-PH-DEMO05",
                "category": "phishing",
                "target_display": "https://bit.ly/3xClaimBonus",
                "target_masked": "https://bit.ly/3xClaimBonus",
                "risk_score": 40,
                "classification": "Suspicious",
                "summary": "Shortened URL concealing final destination combined with promotional lure words.",
                "details": {
                    "analyzed_url": "https://bit.ly/3xClaimBonus",
                    "risk_score": 40,
                    "classification": "Suspicious",
                    "https_status": "Encrypted (HTTPS)",
                    "domain_info": {"host": "bit.ly", "tld": ".ly", "is_shortened": True},
                    "indicators": [
                        {
                            "code": "URL_SHORTENER",
                            "title": "URL shortening service (bit.ly)",
                            "severity": "warning",
                            "points": 22,
                            "detail": "Shortened links obscure destination URLs.",
                        }
                    ],
                    "recommendations": ["Do not enter credentials after expanding unknown short links."],
                },
                "days_ago": 0,
            },
        ]
        for s in sample_scans:
            db.add(
                ScanRecord(
                    scan_uid=s["scan_uid"],
                    user_id=demo_user.id,
                    category=s["category"],
                    target_display=s["target_display"],
                    target_masked=s["target_masked"],
                    risk_score=s["risk_score"],
                    classification=s["classification"],
                    summary=s["summary"],
                    details_json=json.dumps(s["details"]),
                    is_sample=True,
                    created_at=now - timedelta(days=s["days_ago"], hours=2),
                )
            )

        # Give demo user 2 starter completed badges so dashboard progress looks realistic
        first_two = (
            db.query(LearningModule).order_by(LearningModule.order_index).limit(2).all()
        )
        for lm in first_two:
            db.add(
                UserLearningProgress(
                    user_id=demo_user.id,
                    module_id=lm.id,
                    lesson_completed=True,
                    quiz_score=2,
                    quiz_total=2,
                    passed=True,
                    badge_earned=True,
                    completed_at=now - timedelta(days=2),
                )
            )

    db.commit()
