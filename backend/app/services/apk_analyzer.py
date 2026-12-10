import hashlib
import os
import struct
import tempfile
import zipfile
from typing import Any, Dict, List, Optional, Tuple

import httpx

from ..config import get_settings

PERMISSION_CATALOG: Dict[str, Dict[str, Any]] = {
    "READ_SMS": {
        "category": "SMS",
        "risk": 18,
        "severity": "danger",
        "description": "Can read incoming SMS messages, including banking and login OTP codes.",
    },
    "RECEIVE_SMS": {
        "category": "SMS",
        "risk": 18,
        "severity": "danger",
        "description": "Can intercept incoming SMS alerts silently in real time.",
    },
    "SEND_SMS": {
        "category": "SMS",
        "risk": 20,
        "severity": "danger",
        "description": "Can send SMS messages silently, risking premium-SMS fraud or worm propagation.",
    },
    "READ_CONTACTS": {
        "category": "Contacts",
        "risk": 12,
        "severity": "warning",
        "description": "Accesses the full address book; abused by loan-app and extortion malware.",
    },
    "WRITE_CONTACTS": {
        "category": "Contacts",
        "risk": 10,
        "severity": "warning",
        "description": "Can modify or insert entries into the device contacts list.",
    },
    "CAMERA": {
        "category": "Camera",
        "risk": 10,
        "severity": "warning",
        "description": "Allows taking photos or video; risky when paired with background execution.",
    },
    "RECORD_AUDIO": {
        "category": "Microphone",
        "risk": 14,
        "severity": "warning",
        "description": "Can record microphone audio; surveillance risk if abused in the background.",
    },
    "ACCESS_FINE_LOCATION": {
        "category": "Location",
        "risk": 10,
        "severity": "warning",
        "description": "Tracks precise GPS location continuously when granted.",
    },
    "ACCESS_BACKGROUND_LOCATION": {
        "category": "Location",
        "risk": 14,
        "severity": "danger",
        "description": "Tracks user location even when the app is closed.",
    },
    "BIND_ACCESSIBILITY_SERVICE": {
        "category": "Accessibility Services",
        "risk": 28,
        "severity": "danger",
        "description": "Highest-risk Android permission: can read screen contents and perform automated taps across banking apps.",
    },
    "SYSTEM_ALERT_WINDOW": {
        "category": "Overlay Permissions",
        "risk": 22,
        "severity": "danger",
        "description": "Can draw invisible or fake screens on top of other apps to steal credentials (overlay attack).",
    },
    "REQUEST_INSTALL_PACKAGES": {
        "category": "Install Unknown Apps",
        "risk": 22,
        "severity": "danger",
        "description": "Allows downloading and prompting installation of secondary hidden APKs (dropper behavior).",
    },
    "RECEIVE_BOOT_COMPLETED": {
        "category": "Background Execution",
        "risk": 8,
        "severity": "info",
        "description": "Automatically starts services when the phone boots.",
    },
    "FOREGROUND_SERVICE": {
        "category": "Background Execution",
        "risk": 6,
        "severity": "info",
        "description": "Permits persistent background execution.",
    },
    "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS": {
        "category": "Background Execution",
        "risk": 10,
        "severity": "warning",
        "description": "Attempts to bypass Android battery limits to remain persistently active.",
    },
    "READ_CALL_LOG": {
        "category": "Phone & Call Logs",
        "risk": 14,
        "severity": "warning",
        "description": "Reads call history; commonly abused alongside contacts for harassment scams.",
    },
    "INTERNET": {
        "category": "Network",
        "risk": 2,
        "severity": "info",
        "description": "Standard internet communication access.",
    },
}


def _parse_axml_strings_and_manifest(data: bytes) -> Dict[str, Any]:
    """
    Lightweight pure-Python binary AndroidManifest.xml (AXML) parser fallback.
    Extracts string pool entries, permissions, package hints, and version metadata safely without execution.
    """
    strings: List[str] = []
    if len(data) < 8:
        return {"strings": strings, "permissions": [], "package_name": None}

    # Check AXML header magic (0x00080003)
    magic = struct.unpack_from("<I", data, 0)[0]
    if magic != 0x00080003:
        # Handle plain XML manifest fallback if someone tests with plain text manifest inside zip
        try:
            text = data.decode("utf-8", errors="ignore")
            perms = sorted(
                {
                    p
                    for p in _extract_permission_tokens(text.splitlines())
                }
            )
            pkg = None
            import re

            m = re.search(r'package\s*=\s*"([^"]+)"', text)
            if m:
                pkg = m.group(1)
            return {"strings": text.splitlines()[:200], "permissions": perms, "package_name": pkg}
        except Exception:
            return {"strings": [], "permissions": [], "package_name": None}

    # String pool chunk starts at offset 8
    if len(data) >= 36:
        chunk_type, header_size, chunk_size = struct.unpack_from("<HHI", data, 8)
        if chunk_type == 0x0001 and chunk_size <= len(data):
            string_count, style_count, flags, strings_start, _styles_start = struct.unpack_from(
                "<IIIII", data, 16
            )
            is_utf8 = bool(flags & (1 << 8))
            offsets_base = 8 + header_size
            pool_base = 8 + strings_start
            for i in range(min(string_count, 2000)):
                off_pos = offsets_base + i * 4
                if off_pos + 4 > len(data):
                    break
                str_rel = struct.unpack_from("<I", data, off_pos)[0]
                pos = pool_base + str_rel
                if pos + 2 > len(data):
                    continue
                if is_utf8:
                    # utf8 length header (1 or 2 bytes each for utf16 len and utf8 len)
                    b0 = data[pos]
                    pos += 2 if (b0 & 0x80) else 1
                    if pos >= len(data):
                        continue
                    b1 = data[pos]
                    if b1 & 0x80 and pos + 1 < len(data):
                        byte_len = ((b1 & 0x7F) << 8) | data[pos + 1]
                        pos += 2
                    else:
                        byte_len = b1
                        pos += 1
                    raw = data[pos : pos + byte_len]
                    strings.append(raw.decode("utf-8", errors="ignore"))
                else:
                    char_len = struct.unpack_from("<H", data, pos)[0]
                    pos += 2
                    raw = data[pos : pos + char_len * 2]
                    strings.append(raw.decode("utf-16-le", errors="ignore"))

    perms = sorted(set(_extract_permission_tokens(strings)))
    pkg_guess = next(
        (
            s
            for s in strings
            if "." in s
            and not s.startswith("android.")
            and not s.startswith("http")
            and " " not in s
            and len(s) >= 5
            and all(c.isalnum() or c in "._" for c in s)
        ),
        None,
    )
    return {"strings": strings, "permissions": perms, "package_name": pkg_guess}


def _extract_permission_tokens(candidates: List[str]) -> List[str]:
    found: List[str] = []
    for item in candidates:
        if "android.permission." in item:
            # Handle embedded quotes or tags
            for part in item.split('"'):
                if "android.permission." in part:
                    found.append(part.strip())
        elif item in PERMISSION_CATALOG:
            found.append(f"android.permission.{item}")
    return found


def _detect_permission_combos(short_perms: set) -> List[Dict[str, Any]]:
    combos: List[Dict[str, Any]] = []
    if "BIND_ACCESSIBILITY_SERVICE" in short_perms and "SYSTEM_ALERT_WINDOW" in short_perms:
        combos.append(
            {
                "name": "Banking / Credential Overlay Combo",
                "severity": "danger",
                "points": 18,
                "permissions": ["BIND_ACCESSIBILITY_SERVICE", "SYSTEM_ALERT_WINDOW"],
                "detail": "Combining Accessibility Service with Screen Overlay allows fake login screens and automated banking taps—frequently seen in Android banking trojans.",
            }
        )
    if ({"READ_SMS", "RECEIVE_SMS"} & short_perms) and "INTERNET" in short_perms:
        combos.append(
            {
                "name": "OTP Interception & Exfiltration Risk",
                "severity": "danger",
                "points": 16,
                "permissions": sorted(list({"READ_SMS", "RECEIVE_SMS", "INTERNET"} & short_perms)),
                "detail": "SMS reading combined with Internet access enables silent forwarding of banking OTPs to remote servers.",
            }
        )
    if "REQUEST_INSTALL_PACKAGES" in short_perms and (
        "BIND_ACCESSIBILITY_SERVICE" in short_perms or "RECEIVE_BOOT_COMPLETED" in short_perms
    ):
        combos.append(
            {
                "name": "Silent Dropper / Persistence Combo",
                "severity": "danger",
                "points": 14,
                "permissions": sorted(
                    list(
                        {
                            "REQUEST_INSTALL_PACKAGES",
                            "BIND_ACCESSIBILITY_SERVICE",
                            "RECEIVE_BOOT_COMPLETED",
                        }
                        & short_perms
                    )
                ),
                "detail": "App can persist on boot and install additional untrusted packages without clear user oversight.",
            }
        )
    if "READ_CONTACTS" in short_perms and ("CAMERA" in short_perms or "RECORD_AUDIO" in short_perms):
        combos.append(
            {
                "name": "Spyware / Harassment Telemetry Pattern",
                "severity": "warning",
                "points": 10,
                "permissions": sorted(list({"READ_CONTACTS", "CAMERA", "RECORD_AUDIO"} & short_perms)),
                "detail": "Access to contacts alongside camera or microphone is common in predatory loan apps and spyware.",
            }
        )
    return combos


async def _check_virustotal_hash(sha256_hash: str, api_key: str) -> Optional[Dict[str, Any]]:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(
                f"https://www.virustotal.com/api/v3/files/{sha256_hash}",
                headers={"x-apikey": api_key},
            )
            if resp.status_code == 200:
                stats = resp.json()["data"]["attributes"]["last_analysis_stats"]
                return {
                    "provider": "VirusTotal",
                    "found": True,
                    "malicious": stats.get("malicious", 0),
                    "suspicious": stats.get("suspicious", 0),
                }
            if resp.status_code == 404:
                return {"provider": "VirusTotal", "found": False, "malicious": 0, "suspicious": 0}
    except Exception:
        return None
    return None


async def analyze_apk_bytes(filename: str, content: bytes) -> Dict[str, Any]:
    """
    Analyze an uploaded Android APK statically in an isolated temporary workspace.
    Never executes APK bytecode or native binaries.
    """
    settings = get_settings()
    if not filename.lower().endswith(".apk"):
        raise ValueError("Only .apk Android package files are accepted.")
    if len(content) < 22 or not content.startswith(b"PK\x03\x04"):
        raise ValueError("Invalid APK archive signature (expected ZIP/APK PK header).")
    if len(content) > settings.MAX_APK_SIZE_BYTES:
        raise ValueError("APK file exceeds the 50 MB size limit.")

    sha256_hash = hashlib.sha256(content).hexdigest()
    md5_hash = hashlib.md5(content).hexdigest()

    app_name = os.path.splitext(os.path.basename(filename))[0]
    package_name = "Unknown"
    version_name = "Unknown"
    version_code = "Unknown"
    min_sdk = "Unknown"
    target_sdk = "Unknown"
    requested_permissions: List[str] = []
    signatures: List[str] = []
    dex_count = 0
    native_libs: List[str] = []
    analysis_engine = "CyberShield Static Binary APK Analyzer"

    with tempfile.TemporaryDirectory(prefix="cs_apk_isolated_") as tmpdir:
        safe_path = os.path.join(tmpdir, "sample.apk")
        with open(safe_path, "wb") as f:
            f.write(content)

        # Validate ZIP structure & collect signature/DEX metadata
        try:
            with zipfile.ZipFile(safe_path, "r") as zf:
                namelist = zf.namelist()
                if "AndroidManifest.xml" not in namelist:
                    raise ValueError("Uploaded APK is missing AndroidManifest.xml.")

                dex_count = sum(1 for n in namelist if n.endswith(".dex"))
                native_libs = sorted({n for n in namelist if n.startswith("lib/") and n.endswith(".so")})[:12]
                cert_files = [
                    n for n in namelist if n.startswith("META-INF/") and n.upper().endswith((".RSA", ".DSA", ".EC"))
                ]
                for cf in cert_files:
                    cert_bytes = zf.read(cf)
                    cert_sha = hashlib.sha256(cert_bytes).hexdigest()[:24].upper()
                    signatures.append(f"{cf} (SHA256:{cert_sha}…)")

                manifest_bytes = zf.read("AndroidManifest.xml")
        except zipfile.BadZipFile:
            raise ValueError("Corrupted or invalid APK archive structure.")

        # Prefer Androguard when usable on the APK, with seamless fallback to AXML parser
        androguard_ok = False
        try:
            from androguard.core.bytecodes.apk import APK  # type: ignore

            apk = APK(safe_path)
            app_name = apk.get_app_name() or app_name
            package_name = apk.get_package() or package_name
            version_name = str(apk.get_androidversion_name() or version_name)
            version_code = str(apk.get_androidversion_code() or version_code)
            min_sdk = str(apk.get_min_sdk_version() or min_sdk)
            target_sdk = str(apk.get_target_sdk_version() or target_sdk)
            requested_permissions = sorted(set(apk.get_permissions() or []))
            try:
                certs = apk.get_certificates_der_v2() or apk.get_certificates()
                if certs:
                    signatures = [
                        f"APK Signing Cert #{idx + 1} (SHA256:{hashlib.sha256(bytes(c)).hexdigest()[:24].upper()}…)"
                        for idx, c in enumerate(certs[:3])
                    ]
            except Exception:
                pass
            analysis_engine = "Androguard Static Analysis Framework"
            androguard_ok = True
        except Exception:
            androguard_ok = False

        if not androguard_ok or not requested_permissions:
            parsed_axml = _parse_axml_strings_and_manifest(manifest_bytes)
            if not requested_permissions:
                requested_permissions = parsed_axml["permissions"]
            if package_name == "Unknown" and parsed_axml["package_name"]:
                package_name = parsed_axml["package_name"]

    # Permission risk scoring
    short_perms = set()
    suspicious_permissions: List[Dict[str, Any]] = []
    score = 0

    for full_perm in requested_permissions:
        short_name = full_perm.split(".")[-1].strip()
        short_perms.add(short_name)
        meta = PERMISSION_CATALOG.get(short_name)
        if meta:
            score += meta["risk"]
            if meta["severity"] in ("danger", "warning"):
                suspicious_permissions.append(
                    {
                        "permission": full_perm,
                        "short_name": short_name,
                        "category": meta["category"],
                        "severity": meta["severity"],
                        "description": meta["description"],
                    }
                )

    combos = _detect_permission_combos(short_perms)
    for combo in combos:
        score += combo["points"]

    security_warnings: List[str] = []
    if not signatures:
        score += 18
        security_warnings.append(
            "No v1/v2 signing certificate block was found; unsigned or tampered packages cannot run safely on standard Android."
        )
    if dex_count > 3:
        score += 6
        security_warnings.append(
            f"Contains {dex_count} DEX bytecode files—large multi-dex apps should be reviewed if unexpected for a simple utility."
        )
    if "debug" in filename.lower() or "mod" in filename.lower() or "crack" in filename.lower():
        score += 16
        security_warnings.append(
            "Filename suggests a modified, debug, or cracked build—modded APKs frequently bundle hidden spyware or adware."
        )

    for combo in combos:
        security_warnings.append(f"{combo['name']}: {combo['detail']}")

    # Optional VirusTotal file hash check
    vt_result = None
    if settings.VIRUSTOTAL_API_KEY:
        vt_result = await _check_virustotal_hash(sha256_hash, settings.VIRUSTOTAL_API_KEY)
        if vt_result and vt_result.get("malicious", 0) > 0:
            score = max(score + 35, 85)
            security_warnings.insert(
                0,
                f"VirusTotal flagged this SHA-256 hash across {vt_result['malicious']} security engines.",
            )

    risk_score = max(0, min(100, score))

    if risk_score >= 60:
        classification = "Dangerous"
        recommendations = [
            "Do NOT install this APK on any device containing banking, UPI, or personal accounts.",
            "If already installed, disable Accessibility access immediately, disconnect network, and uninstall the app.",
            "Install apps exclusively from Google Play Store with Google Play Protect enabled.",
        ]
    elif risk_score >= 25:
        classification = "Suspicious"
        recommendations = [
            "Review why this app requires sensitive permissions like SMS, Contacts, Overlay, or Accessibility.",
            "Verify the publisher signature against the official developer release before sideloading.",
            "Decline non-essential permissions if you test the app.",
        ]
    else:
        classification = "Safe"
        recommendations = [
            "Static permission footprint is low, though you should always prefer verified app stores over unknown APK links.",
            "Keep Google Play Protect active to monitor runtime behavior.",
        ]

    return {
        "filename": os.path.basename(filename),
        "file_size_bytes": len(content),
        "sha256": sha256_hash,
        "md5": md5_hash,
        "analysis_engine": analysis_engine,
        "app_name": app_name,
        "package_name": package_name,
        "version_name": version_name,
        "version_code": version_code,
        "min_sdk": min_sdk,
        "target_sdk": target_sdk,
        "dex_count": dex_count,
        "native_libraries": native_libs,
        "signatures": signatures if signatures else ["No META-INF/v2 signature detected"],
        "requested_permissions": requested_permissions,
        "suspicious_permissions": suspicious_permissions,
        "permission_combinations": combos,
        "security_warnings": security_warnings,
        "threat_intelligence": vt_result
        or {
            "provider": "Local Static Manifest & Permission Analyzer",
            "note": "Configure VIRUSTOTAL_API_KEY in backend .env to enable cloud hash reputation lookup.",
        },
        "risk_score": risk_score,
        "classification": classification,
        "recommendations": recommendations,
        "disclaimer": (
            "Suspicious permissions and static heuristics are risk indicators, not definitive proof of malware. CyberShield inspected this package statically in an isolated temporary directory without executing it."
        ),
    }
