import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GlobeLock,
  Info,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { apiRequest, downloadFileBlob } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import {
  APPLE_EASE,
  cn,
  GlassButton,
  GlassCard,
  RiskBadge,
  RiskScoreRing,
} from "../../components/ui/LiquidGlass";

const SAMPLE_URLS = [
  { label: "Fake SBI KYC (.xyz)", url: "http://sbi-kyc-urgent-verify.xyz/login?otp=1" },
  { label: "Shortened Lure (bit.ly)", url: "https://bit.ly/3xClaimBonus" },
  { label: "Lookalike PayPal", url: "https://paypa1-security-check.support/auth" },
  { label: "Official RBI Site", url: "https://www.rbi.org.in/" },
];

export function PhishingScannerPage() {
  const [url, setUrl] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const { pushToast } = useToast();

  const handleScan = async (e?: React.FormEvent, overrideUrl?: string) => {
    e?.preventDefault();
    const target = (overrideUrl ?? url).trim();
    if (!target) {
      pushToast("Enter a URL to inspect", "error");
      return;
    }
    setScanning(true);
    try {
      const res = await apiRequest("/api/scans/phishing", {
        method: "POST",
        body: JSON.stringify({ url: target }),
      });
      setResult(res);
      pushToast(`Phishing analysis complete (${res.classification})`, "success");
    } catch (err: any) {
      pushToast("Scan failed", "error", err?.message);
    } finally {
      setScanning(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result?.scan_uid) return;
    try {
      await downloadFileBlob(
        `/api/scans/${result.scan_uid}/pdf`,
        `${result.scan_uid}_Phishing_Report.pdf`
      );
      pushToast("PDF report downloaded", "success");
    } catch (err: any) {
      pushToast("Download failed", "error", err?.message);
    }
  };

  const details = result?.details;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#35D9FF]">
          Module 01 • Phishing Detection
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Phishing URL Scanner
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Inspect suspicious links statically for lookalike domains, HTTPS status, URL
          shorteners, IP hosts, and credential-harvesting cues without ever opening them.
        </p>
      </div>

      {/* Scanner Input Box */}
      <GlassCard deep className="p-5 sm:p-7 space-y-4">
        <form onSubmit={(e) => handleScan(e)} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <GlobeLock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste suspicious URL here (e.g., https://sbi-kyc-verify.xyz/login)"
              className="w-full pl-11 pr-4 py-3.5 rounded-[18px] bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
            />
          </div>
          <GlassButton type="submit" disabled={scanning} size="lg" className="shrink-0">
            <Search className="w-4 h-4" />
            {scanning ? "Inspecting..." : "Scan URL"}
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick test samples:
          </span>
          {SAMPLE_URLS.map((item) => (
            <button
              key={item.url}
              type="button"
              onClick={() => {
                setUrl(item.url);
                handleScan(undefined, item.url);
              }}
              className="px-3 py-1 rounded-full text-xs font-medium liquid-glass hover:border-[#35D9FF]/45 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Loading Animation */}
      {scanning && (
        <GlassCard className="p-8 text-center space-y-3">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 rounded-full border-2 border-[#35D9FF]/25 border-t-[#35D9FF] mx-auto"
          />
          <div className="text-sm font-semibold text-slate-900 dark:text-white">
            Running Lexical, Lookalike &amp; Domain Structure Checks...
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            CyberShield never visits or executes the submitted webpage.
          </p>
        </GlassCard>
      )}

      {/* Results View */}
      {!scanning && result && details && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: APPLE_EASE }}
          className="space-y-5"
        >
          <GlassCard deep className="p-6 sm:p-7">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <RiskScoreRing score={details.risk_score} classification={details.classification} />

              <div className="flex-1 min-w-0 space-y-3 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                  <RiskBadge classification={details.classification} />
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Scan ID: {result.scan_uid}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full",
                      details.https_enabled
                        ? "bg-[#20D9A0]/15 text-[#20D9A0]"
                        : "bg-[#FFB84D]/15 text-[#FFB84D]"
                    )}
                  >
                    {details.https_enabled ? (
                      <Lock className="w-3 h-3" />
                    ) : (
                      <Unlock className="w-3 h-3" />
                    )}
                    {details.https_status}
                  </span>
                </div>

                <div className="text-xs font-mono break-all bg-slate-900/5 dark:bg-white/6 px-3.5 py-2 rounded-xl text-slate-800 dark:text-slate-200">
                  {details.analyzed_url}
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {details.explanation}
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
                  <GlassButton size="sm" variant="secondary" onClick={handleDownloadPdf}>
                    <Download className="w-3.5 h-3.5" /> Download PDF Report
                  </GlassButton>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Engine: {details.threat_intelligence?.mode}
                  </span>
                </div>
              </div>
            </div>
          </GlassCard>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Warning Indicators */}
            <GlassCard className="lg:col-span-7 p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#FF5263]" />
                Detected Warning Indicators ({details.indicators?.length || 0})
              </h2>
              {details.indicators?.length ? (
                <div className="space-y-3">
                  {details.indicators.map((ind: any) => (
                    <div
                      key={ind.code}
                      className="p-3.5 rounded-[18px] bg-slate-900/5 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {ind.title}
                        </span>
                        <span
                          className={cn(
                            "text-[11px] font-bold px-2 py-0.5 rounded-full",
                            ind.severity === "danger"
                              ? "bg-[#FF5263]/15 text-[#FF5263]"
                              : ind.severity === "warning"
                              ? "bg-[#FFB84D]/15 text-[#FFB84D]"
                              : "bg-[#35D9FF]/15 text-[#35D9FF]"
                          )}
                        >
                          +{ind.points} risk
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {ind.detail}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-4 rounded-[18px] bg-[#20D9A0]/10 border border-[#20D9A0]/25 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#20D9A0] shrink-0" />
                  No suspicious lexical or lookalike patterns triggered. Always verify the exact
                  domain manually before entering passwords.
                </div>
              )}
            </GlassCard>

            {/* Domain Info & Recommended Actions */}
            <div className="lg:col-span-5 space-y-5">
              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Domain Anatomy
                </h2>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    ["Host", details.domain_info?.host],
                    ["Registered Domain", details.domain_info?.registered_domain],
                    ["TLD", details.domain_info?.tld],
                    ["Scheme", details.domain_info?.scheme],
                    ["Subdomains", String(details.domain_info?.subdomain_count ?? 0)],
                    ["URL Shortener", details.domain_info?.is_shortened ? "Yes" : "No"],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="p-2.5 rounded-xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/8 dark:border-white/10"
                    >
                      <div className="text-[10px] uppercase tracking-wider text-slate-400">
                        {k}
                      </div>
                      <div className="font-mono font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                        {v}
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#20D9A0]" />
                  Recommended Actions
                </h2>
                <ul className="space-y-2">
                  {details.recommendations?.map((rec: string) => (
                    <li
                      key={rec}
                      className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D9A0] shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
                <div className="p-3 rounded-xl bg-[#35D9FF]/10 border border-[#35D9FF]/25 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#35D9FF] shrink-0 mt-0.5" />
                  <span>{details.safety_disclaimer}</span>
                </div>
              </GlassCard>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
