import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { APPLE_EASE, cn, GlassCard, RiskBadge } from "../../components/ui/LiquidGlass";

interface AlertItem {
  id: number;
  title: string;
  category: string;
  severity: string;
  source_name: string;
  source_url: string;
  published_date: string;
  summary: string;
  recommendations: string[];
}

const HYGIENE_CHECKLIST = [
  "Enable TOTP / App-based 2FA on primary email and banking apps",
  "Never share OTPs, UPI PINs, or CVVs with any caller or link",
  "Disable 'Install Unknown Apps' for WhatsApp & Telegram on Android",
  "Ignore fake CBI / Police / ED video calls claiming 'Digital Arrest'",
  "Use Masked Aadhaar with date/purpose watermarks when sharing ID copies",
];

export function AlertsAndAwarenessPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [category, setCategory] = useState("all");
  const [checked, setChecked] = useState<Record<number, boolean>>({ 0: true, 1: true });

  useEffect(() => {
    apiRequest<{ items: AlertItem[] }>("/api/alerts")
      .then((res) => setAlerts(res.items || []))
      .catch(() => {});
  }, []);

  const filtered =
    category === "all" ? alerts : alerts.filter((a) => a.category === category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#FFB84D]">
          Official Advisories &amp; Cyber Hygiene
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Security Awareness &amp; Threat Alerts
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Verified government &amp; industry cybersecurity advisories with actionable defense checklists.
        </p>
      </div>

      {/* Cyber Hygiene Checklist */}
      <GlassCard deep className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#20D9A0]" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Personal Cyber Hygiene Checklist
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-2.5">
          {HYGIENE_CHECKLIST.map((item, idx) => (
            <button
              key={item}
              onClick={() => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }))}
              className={cn(
                "text-left p-3 rounded-[16px] border text-xs sm:text-sm flex items-start gap-2.5 transition-all cursor-pointer",
                checked[idx]
                  ? "bg-[#20D9A0]/10 border-[#20D9A0]/35 text-slate-900 dark:text-white"
                  : "bg-slate-900/4 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-300"
              )}
            >
              <CheckCircle2
                className={cn(
                  "w-4 h-4 shrink-0 mt-0.5",
                  checked[idx] ? "text-[#20D9A0]" : "text-slate-400"
                )}
              />
              <span>{item}</span>
            </button>
          ))}
        </div>
      </GlassCard>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          "all",
          "Digital Arrest",
          "Android Malware",
          "Phishing",
          "UPI Fraud",
          "Government Advisory",
        ].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer",
              category === cat
                ? "bg-[#35D9FF] text-[#080D1B]"
                : "liquid-glass text-slate-600 dark:text-slate-300"
            )}
          >
            {cat === "all" ? "All Advisories" : cat}
          </button>
        ))}
      </div>

      {/* Alerts Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((a) => (
          <GlassCard key={a.id} className="p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Bell className="w-3.5 h-3.5 text-[#FFB84D]" /> {a.category}
                </span>
                <RiskBadge classification={a.severity} size="sm" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                {a.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {a.summary}
              </p>
              {a.recommendations?.length > 0 && (
                <ul className="space-y-1 pt-1">
                  {a.recommendations.map((r) => (
                    <li
                      key={r}
                      className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D9A0] shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between text-xs">
              <a
                href={a.source_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#35D9FF] hover:underline"
              >
                {a.source_name} <ExternalLink className="w-3 h-3" />
              </a>
              <span className="font-mono text-slate-400">{a.published_date}</span>
            </div>
          </GlassCard>
        ))}
      </div>
    </motion.div>
  );
}
