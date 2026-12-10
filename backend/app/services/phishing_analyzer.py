import math
import re
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx

from ..config import get_settings

URL_SHORTENERS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "is.gd",
    "rb.gy",
    "cutt.ly",
    "shorturl.at",
    "rebrand.ly",
    "ow.ly",
    "goo.gl",
    "buff.ly",
    "tiny.cc",
    "s.id",
    "clck.ru",
}

SUSPICIOUS_TLDS = {
    "xyz",
    "top",
    "click",
    "tk",
    "ml",
    "ga",
    "cf",
    "gq",
    "zip",
    "mov",
    "buzz",
    "cam",
    "loan",
    "support",
    "work",
    "icu",
    "rest",
    "cfd",
    "sbs",
    "monster",
}

TRUSTED_BRANDS = {
    "sbi": ["onlinesbi.sbi", "sbi.co.in", "onlinesbi.com"],
    "hdfc": ["hdfcbank.com"],
    "icici": ["icicibank.com"],
    "axis": ["axisbank.com"],
    "kotak": ["kotak.com"],
    "paytm": ["paytm.com"],
    "phonepe": ["phonepe.com"],
    "googlepay": ["pay.google.com"],
    "gpay": ["pay.google.com"],
    "paypal": ["paypal.com"],
    "amazon": ["amazon.in", "amazon.com"],
    "flipkart": ["flipkart.com"],
    "apple": ["apple.com", "icloud.com"],
    "microsoft": ["microsoft.com", "live.com", "office.com"],
    "google": ["google.com", "accounts.google.com"],
    "whatsapp": ["whatsapp.com", "web.whatsapp.com"],
    "instagram": ["instagram.com"],
    "irctc": ["irctc.co.in"],
    "uidai": ["uidai.gov.in", "myaadhaar.uidai.gov.in"],
    "aadhaar": ["uidai.gov.in"],
    "incometax": ["incometax.gov.in"],
    "epfo": ["epfindia.gov.in"],
    "cybercrime": ["cybercrime.gov.in"],
    "npci": ["npci.org.in"],
    "rbi": ["rbi.org.in"],
    "fedex": ["fedex.com"],
    "dhl": ["dhl.com"],
    "bluedart": ["bluedart.com"],
    "netflix": ["netflix.com"],
}

PHISHING_KEYWORDS = [
    "login",
    "signin",
    "verify",
    "verification",
    "kyc",
    "update",
    "suspended",
    "blocked",
    "unlock",
    "reward",
    "prize",
    "claim",
    "refund",
    "cashback",
    "urgent",
    "security-alert",
    "wallet",
    "otp",
    "pan-update",
    "aadhaar",
    "warrant",
    "penalty",
    "apk",
    "secure-auth",
]

HOMOGLYPH_MAP = str.maketrans({
    "0": "o",
    "1": "l",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "@": "a",
    "$": "s",
})


def _shannon_entropy(text: str) -> float:
    if not text:
        return 0.0
    freq = {ch: text.count(ch) for ch in set(text)}
    length = len(text)
    return -sum((count / length) * math.log2(count / length) for count in freq.values())


def _levenshtein(a: str, b: str) -> int:
    if len(a) < len(b):
        return _levenshtein(b, a)
    if not b:
        return len(a)
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a):
        curr = [i + 1]
        for j, cb in enumerate(b):
            ins = prev[j + 1] + 1
            dele = curr[j] + 1
            sub = prev[j] + (ca != cb)
            curr.append(min(ins, dele, sub))
        prev = curr
    return prev[-1]


def _normalize_lookalike(token: str) -> str:
    lowered = token.lower().replace("rn", "m").replace("vv", "w")
    return lowered.translate(HOMOGLYPH_MAP)


def _is_ip_host(host: str) -> bool:
    if re.fullmatch(r"(?:\d{1,3}\.){3}\d{1,3}", host):
        return True
    if re.fullmatch(r"0x[0-9a-fA-F]+", host) or re.fullmatch(r"\d{8,12}", host):
        return True
    if host.startswith("[") and host.endswith("]"):
        return True
    return False


async def _check_google_safe_browsing(url: str, api_key: str) -> Optional[Dict[str, Any]]:
    endpoint = f"https://safebrowsing.googleapis.com/v4/threatMatches:find?key={api_key}"
    payload = {
        "client": {"clientId": "cybershield", "clientVersion": "1.0.0"},
        "threatInfo": {
            "threatTypes": [
                "MALWARE",
                "SOCIAL_ENGINEERING",
                "UNWANTED_SOFTWARE",
                "POTENTIALLY_HARMFUL_APPLICATION",
            ],
            "platformTypes": ["ANY_PLATFORM"],
            "threatEntryTypes": ["URL"],
            "threatEntries": [{"url": url}],
        },
    }
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.post(endpoint, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                matches = data.get("matches", [])
                return {
                    "provider": "Google Safe Browsing",
                    "flagged": len(matches) > 0,
                    "matches": [m.get("threatType", "THREAT") for m in matches],
                }
    except Exception:
        return None
    return None


def _build_indicator(
    code: str, title: str, severity: str, points: int, detail: str
) -> Dict[str, Any]:
    return {
        "code": code,
        "title": title,
        "severity": severity,
        "points": points,
        "detail": detail,
    }


async def analyze_url_phishing(raw_url: str) -> Dict[str, Any]:
    """
    Analyze a submitted URL statically without ever opening, fetching, or executing the target page.
    Never claims a website is 100% safe based solely on heuristic analysis.
    """
    settings = get_settings()
    cleaned_input = raw_url.strip()
    has_explicit_scheme = "://" in cleaned_input
    normalized_url = cleaned_input if has_explicit_scheme else f"http://{cleaned_input}"

    parsed = urlparse(normalized_url)
    scheme = (parsed.scheme or "http").lower()
    netloc = (parsed.netloc or "").lower()
    host = parsed.hostname.lower() if parsed.hostname else ""
    path_and_query = f"{parsed.path or ''}?{parsed.query or ''}".lower()

    if not host:
        raise ValueError("Please provide a valid URL or domain name (for example: https://example.com).")

    score = 0
    indicators: List[Dict[str, Any]] = []

    # 1. HTTPS verification
    https_enabled = scheme == "https"
    if not https_enabled:
        score += 18
        indicators.append(
            _build_indicator(
                "NO_HTTPS",
                "Unencrypted HTTP connection" if has_explicit_scheme else "No HTTPS scheme specified",
                "warning",
                18,
                "Traffic over plain HTTP can be intercepted or tampered with; legitimate banking/login pages enforce HTTPS.",
            )
        )

    # 2. Credential confusion via '@' in authority
    if "@" in netloc or "@" in cleaned_input.split("/")[0]:
        score += 32
        indicators.append(
            _build_indicator(
                "AT_SYMBOL_TRICK",
                "Deceptive '@' credential delimiter detected",
                "danger",
                32,
                "Browsers ignore text before '@' and route to the domain after '@', a classic phishing obfuscation trick.",
            )
        )

    # 3. IP-based URL check
    is_ip = _is_ip_host(host)
    if is_ip:
        score += 36
        indicators.append(
            _build_indicator(
                "IP_HOST",
                "Raw IP address used instead of domain name",
                "danger",
                36,
                "Trusted services almost never ask users to sign in on bare IP addresses.",
            )
        )

    # 4. Punycode / IDN / Non-ASCII homograph check
    has_non_ascii = any(ord(ch) > 127 for ch in cleaned_input)
    is_punycode = "xn--" in host
    if has_non_ascii or is_punycode:
        score += 30
        indicators.append(
            _build_indicator(
                "IDN_HOMOGRAPH",
                "Internationalized / homograph characters detected",
                "danger",
                30,
                "Lookalike Unicode or Punycode (xn--) characters can imitate trusted letters (e.g., Cyrillic vs Latin).",
            )
        )

    # 5. URL shortener detection
    labels = [lbl for lbl in host.split(".") if lbl]
    registered_domain = ".".join(labels[-2:]) if len(labels) >= 2 else host
    tld = labels[-1] if len(labels) >= 2 else ""

    if registered_domain in URL_SHORTENERS or host in URL_SHORTENERS:
        score += 22
        indicators.append(
            _build_indicator(
                "URL_SHORTENER",
                f"URL shortening service ({registered_domain})",
                "warning",
                22,
                "Shortened links obscure the true destination domain until clicked. Expand carefully via a link previewer.",
            )
        )

    # 6. Suspicious TLD check
    if tld in SUSPICIOUS_TLDS:
        score += 18
        indicators.append(
            _build_indicator(
                "SUSPICIOUS_TLD",
                f"High-abuse top-level domain (.{tld})",
                "warning",
                18,
                f"The '.{tld}' TLD is frequently abused in throwaway phishing campaigns.",
            )
        )

    # 7. Excessive subdomains / hyphen abuse / long URL
    subdomain_count = max(0, len(labels) - 2) if not is_ip else 0
    if subdomain_count >= 3:
        score += 15
        indicators.append(
            _build_indicator(
                "EXCESSIVE_SUBDOMAINS",
                f"Deep subdomain nesting ({subdomain_count} subdomains)",
                "warning",
                15,
                "Attackers prepend trusted brand names as subdomains (e.g., bank.verify.malicious.xyz).",
            )
        )

    hyphen_count = host.count("-")
    if hyphen_count >= 3:
        score += 14
        indicators.append(
            _build_indicator(
                "EXCESSIVE_HYPHENS",
                f"Unusually hyphenated domain ({hyphen_count} hyphens)",
                "warning",
                14,
                "Multiple hyphens are common in spoofed verification portals (e.g., sbi-kyc-update-alert.com).",
            )
        )

    if len(cleaned_input) > 100:
        score += 10
        indicators.append(
            _build_indicator(
                "LONG_URL",
                f"Unusually long URL ({len(cleaned_input)} characters)",
                "info",
                10,
                "Long paths and encoded query tokens are often used to hide the true domain on mobile screens.",
            )
        )

    # 8. Brand impersonation / typosquatting / lookalike analysis
    matched_brand: Optional[Tuple[str, str]] = None
    if not is_ip:
        host_tokens = re.split(r"[.-]", host)
        for brand, official_domains in TRUSTED_BRANDS.items():
            is_official = any(
                host == dom or host.endswith(f".{dom}") for dom in official_domains
            )
            if is_official:
                matched_brand = (brand, "official")
                break
            # Brand mentioned inside non-official domain
            if brand in host:
                matched_brand = (brand, "brand_in_unofficial_domain")
                score += 34
                indicators.append(
                    _build_indicator(
                        "BRAND_IMPERSONATION",
                        f"Unofficial domain referencing '{brand.upper()}'",
                        "danger",
                        34,
                        f"'{host}' includes '{brand}' but is not an official domain ({', '.join(official_domains)}).",
                    )
                )
                break
            # Lookalike / character substitution check on primary label
            for tok in host_tokens[:-1]:
                if len(tok) < 3:
                    continue
                norm = _normalize_lookalike(tok)
                if norm == brand or (_levenshtein(norm, brand) == 1 and len(brand) >= 4):
                    matched_brand = (brand, "lookalike")
                    score += 36
                    indicators.append(
                        _build_indicator(
                            "LOOKALIKE_TYPOSQUAT",
                            f"Possible lookalike typosquatting of '{brand.upper()}'",
                            "danger",
                            36,
                            f"Host segment '{tok}' closely resembles '{brand}' via character substitution or typo.",
                        )
                    )
                    break
            if matched_brand:
                break

    # 9. Phishing intent keywords in domain/path
    found_keywords = [kw for kw in PHISHING_KEYWORDS if kw in host or kw in path_and_query]
    if found_keywords:
        kw_points = min(24, 6 * len(found_keywords))
        # Slightly softer if domain itself is official
        if matched_brand and matched_brand[1] == "official":
            kw_points = 0
        if kw_points > 0:
            score += kw_points
            indicators.append(
                _build_indicator(
                    "PHISHING_KEYWORDS",
                    f"High-urgency / credential keywords ({', '.join(found_keywords[:5])})",
                    "warning" if kw_points < 18 else "danger",
                    kw_points,
                    "Terms like KYC, verify, urgent, refund, or OTP in unfamiliar links strongly correlate with credential harvesting.",
                )
            )

    # 10. Suspicious encoded characters or executable/APK direct download
    if "%" in cleaned_input and cleaned_input.count("%") >= 3:
        score += 10
        indicators.append(
            _build_indicator(
                "PERCENT_ENCODING",
                "Heavy URL percent-encoding obfuscation",
                "info",
                10,
                "Multiple %XX encoded sequences can conceal redirect targets or scripts.",
            )
        )
    if parsed.path.lower().endswith((".apk", ".exe", ".scr", ".bat", ".zip")):
        score += 24
        indicators.append(
            _build_indicator(
                "DIRECT_PAYLOAD_LINK",
                "Direct executable or archive download path",
                "danger",
                24,
                "Phishing lures often direct users straight to malicious .apk or archive payloads.",
            )
        )

    # 11. Host entropy check
    domain_core = ".".join(labels[:-1]) if len(labels) >= 2 else host
    entropy = _shannon_entropy(domain_core.replace(".", ""))
    if entropy > 3.9 and len(domain_core) > 12:
        score += 12
        indicators.append(
            _build_indicator(
                "HIGH_ENTROPY_DOMAIN",
                f"Algorithmic / high-entropy domain pattern ({entropy:.2f} bits)",
                "warning",
                12,
                "Random-looking character strings are often generated automatically for disposable phishing infrastructure.",
            )
        )

    # 12. Optional Threat Intelligence API check
    threat_intel_status = {
        "mode": "Local Heuristic & Lexical Engine",
        "external_providers": [],
        "external_flagged": False,
    }
    if settings.GOOGLE_SAFE_BROWSING_API_KEY:
        gsb = await _check_google_safe_browsing(
            normalized_url, settings.GOOGLE_SAFE_BROWSING_API_KEY
        )
        if gsb:
            threat_intel_status["mode"] = "Threat Intelligence API + Heuristic Engine"
            threat_intel_status["external_providers"].append(gsb)
            if gsb["flagged"]:
                threat_intel_status["external_flagged"] = True
                score = max(score + 40, 88)
                indicators.append(
                    _build_indicator(
                        "THREAT_INTEL_MATCH",
                        f"Flagged by Google Safe Browsing ({', '.join(gsb['matches'])})",
                        "danger",
                        40,
                        "External threat intelligence matched this URL to active phishing or malware campaigns.",
                    )
                )

    risk_score = max(0, min(100, score))

    if risk_score >= 60:
        classification = "Dangerous"
        explanation = (
            "Multiple high-severity phishing indicators were detected, including deceptive domain construction or brand impersonation cues. Do not enter credentials or download files from this link."
        )
        recommendations = [
            "Do not open the URL or enter passwords, OTPs, PINs, or payment details.",
            "Navigate manually to the official website or app by typing the known address yourself.",
            "Report suspicious financial phishing links on https://cybercrime.gov.in/ or dial 1930 if details were shared.",
        ]
    elif risk_score >= 25:
        classification = "Suspicious"
        explanation = (
            "This link exhibits structural or contextual warning signals (such as missing HTTPS, URL shortening, or urgent keywords). Treat it cautiously until verified through an official source."
        )
        recommendations = [
            "Avoid signing in or authorizing payments directly through this link.",
            "Verify the sender independently via an official customer care number or website.",
            "Inspect the full destination domain before taking any action.",
        ]
    else:
        classification = "Safe"
        explanation = (
            "No major structural phishing indicators were triggered by static heuristic inspection. However, newly registered or compromised domains can still appear structurally normal."
        )
        recommendations = [
            "Confirm the domain matches the exact organization you expect before entering credentials.",
            "Enable multi-factor authentication (MFA) on critical accounts.",
            "Stay alert for unexpected login prompts, OTP requests, or urgent payment demands.",
        ]

    return {
        "analyzed_url": cleaned_input,
        "risk_score": risk_score,
        "classification": classification,
        "https_status": "Encrypted (HTTPS)" if https_enabled else "Not Encrypted (HTTP / Missing HTTPS)",
        "https_enabled": https_enabled,
        "indicators": indicators,
        "domain_info": {
            "host": host,
            "registered_domain": registered_domain,
            "tld": f".{tld}" if tld else "N/A",
            "scheme": scheme.upper(),
            "subdomain_count": subdomain_count,
            "is_ip_address": is_ip,
            "is_shortened": registered_domain in URL_SHORTENERS,
            "hostname_entropy": round(entropy, 2),
            "port": parsed.port,
            "path_length": len(parsed.path or ""),
        },
        "threat_intelligence": threat_intel_status,
        "explanation": explanation,
        "recommendations": recommendations,
        "safety_disclaimer": (
            "CyberShield never automatically visits or opens submitted URLs. Low heuristic risk is not a guarantee that a site is completely safe—always verify trusted domains manually."
        ),
    }
