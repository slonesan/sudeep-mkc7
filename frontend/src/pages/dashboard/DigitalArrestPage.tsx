import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertOctagon,
  CheckCircle2,
  Download,
  ExternalLink,
  ImagePlus,
  PhoneCall,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { apiRequest, downloadFileBlob } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import {
  APPLE_EASE,
  GlassButton,
  GlassCard,
  RiskBadge,
  RiskScoreRing,
} from "../../components/ui/LiquidGlass";

const SAMPLE_SCAM_MESSAGES = [
  {
    label: "Fake CBI Digital Arrest",
    channel: "WhatsApp",
    text: "URGENT NOTICE FROM MUMBAI CBI CYBER CELL: Your Aadhaar is linked to a seized FedEx parcel containing illegal MDMA drugs. A non-bailable arrest warrant has been issued. You are placed under Digital Arrest. Join Skype video call immediately, keep camera on, do not tell family or disconnect, and transfer Rs 85,000 for RBI clearance verification within 30 minutes.",
  },
  {
    label: "Fake TRAI + Police Notice",
    channel: "SMS",
    text: "TRAI Final Warning: Your mobile number will be disconnected in 2 hours due to money laundering FIR. Press 9 to speak to Enforcement Directorate Officer or verify via AnyDesk session immediately.",
  },
  {
    label: "Normal Bank Alert",
    channel: "SMS",
    text: "Your savings account ending 4421 was credited with Rs 1,250 via IMPS on 10-Dec. If you did not authorize, contact official bank branch.",
  },
];

function renderHighlightedText(
  text: string,
  spans: Array<{ start: number; end: number; category: string; severity: string }>
) {
  if (!spans || spans.length === 0) return <span>{text}</span>;
  const sorted = [...spans].sort((a, b) => a.start - b.start);
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  sorted.forEach((sp, idx) => {
    if (sp.start < cursor) return;
    if (sp.start > cursor) {
      parts.push(<span key={`t-${idx}`}>{text.slice(cursor, sp.start)}</span>);
    }
    parts.push(
      <mark
        key={`m-${idx}`}
        title={sp.category}
        className="px-1.5 py-0.5 rounded-md bg-[#FF5263]/22 text-[#FF5263] font-semibold border border-[#FF5263]/35"
      >
        {text.slice(sp.start, sp.end)}
      </mark>
    );
    cursor = sp.end;
  });

  if (cursor < text.length) {
    parts.push(<span key="tail">{text.slice(cursor)}</span>);
  }
  return <>{parts}</>;
}

export function DigitalArrestPage() {
  const [messageText, setMessageText] = useState("");
  const [channel, setChannel] = useState("WhatsApp");
  const [extractedFromOcr, setExtractedFromOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const { pushToast } = useToast();

  const handleAnalyze = async (e?: React.FormEvent, overrideText?: string, overrideChannel?: string) => {
    e?.preventDefault();
    const text = (overrideText ?? messageText).trim();
    if (text.length < 8) {
      pushToast("Enter or paste at least 8 characters of message text", "error");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await apiRequest("/api/scans/digital-arrest", {
        method: "POST",
        body: JSON.stringify({
          message_text: text,
          source_channel: overrideChannel ?? channel,
          extracted_from_ocr: extractedFromOcr,
        }),
      });
      setResult(res);
      pushToast(`Scam analysis complete (${res.classification})`, "success");
    } catch (err: any) {
      pushToast("Analysis failed", "error", err?.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("Please upload a PNG/JPG screenshot image", "error");
      return;
    }

    setOcrProgress("Initializing local OCR engine...");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker("eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text") {
            setOcrProgress(`Extracting screenshot text (${Math.round(m.progress * 100)}%)...`);
          }
        },
      });
      const {
        data: { text },
      } = await worker.recognize(file);
      await worker.terminate();

      if (text.trim()) {
        setMessageText(text.trim());
        setExtractedFromOcr(true);
        pushToast("Screenshot text extracted", "success", "Review the extracted text and click Analyze.");
      } else {
        pushToast("No legible text found in image", "info", "Please paste the message manually.");
      }
    } catch {
      pushToast(
        "OCR model unavailable offline",
        "info",
        "Please paste the suspicious text directly into the box."
      );
    } finally {
      setOcrProgress(null);
      e.target.value = "";
    }
  };

  const handleDownloadPdf = async () => {
    if (!result?.scan_uid) return;
    try {
      await downloadFileBlob(
        `/api/scans/${result.scan_uid}/pdf`,
        `${result.scan_uid}_Digital_Arrest_Report.pdf`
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
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#9B8CFF]">
          Module 02 • Digital Arrest &amp; Impersonation Defense
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          Digital Arrest Scam Detector
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Detect fake Police/CBI/ED impersonation, video-call arrest threats, secrecy
          tactics, and urgent UPI/OTP payment demands.
        </p>
      </div>

      {/* Input Card */}
      <GlassCard deep className="p-5 sm:p-7 space-y-4">
        <form onSubmit={(e) => handleAnalyze(e)} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["WhatsApp", "SMS", "Email", "Call Transcript"].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setChannel(ch)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    channel === ch
                      ? "bg-[#9B8CFF] text-white"
                      : "liquid-glass text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[14px] liquid-glass text-xs font-semibold text-slate-800 dark:text-white hover:border-[#35D9FF]/45 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-[#35D9FF]" />
              <span>{ocrProgress ? ocrProgress : "Upload Screenshot (OCR)"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleScreenshotUpload}
                className="hidden"
              />
            </label>
          </div>

          <textarea
            rows={5}
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              setExtractedFromOcr(false);
            }}
            placeholder="Paste suspicious WhatsApp chat, SMS, email, or call transcript here..."
            className="w-full rounded-[20px] p-4 bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#9B8CFF]/50 leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Try sample:</span>
              {SAMPLE_SCAM_MESSAGES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setChannel(s.channel);
                    setMessageText(s.text);
                    setExtractedFromOcr(false);
                    handleAnalyze(undefined, s.text, s.channel);
                  }}
                  className="px-3 py-1 rounded-full text-xs font-medium liquid-glass hover:border-[#9B8CFF]/45 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <GlassButton type="submit" disabled={analyzing}>
              <Sparkles className="w-4 h-4" />
              {analyzing ? "Analyzing Text..." : "Analyze Message"}
            </GlassButton>
          </div>
        </form>
      </GlassCard>

      {/* Results View */}
      {!analyzing && result && details && (
        <div className="space-y-5">
          <GlassCard deep className="p-6 sm:p-7">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <RiskScoreRing score={details.risk_score} classification={details.classification} />

              <div className="flex-1 space-y-3 text-center md:text-left">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                  <RiskBadge classification={details.classification} />
                  <span className="text-xs font-mono text-slate-400">
                    Scan ID: {result.scan_uid}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {details.ai_context_analysis?.provider}
                  </span>
                </div>

                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {details.summary}
                </p>

                <GlassButton size="sm" variant="secondary" onClick={handleDownloadPdf}>
                  <Download className="w-3.5 h-3.5" /> Download PDF Evidence Report
                </GlassButton>
              </div>
            </div>
          </GlassCard>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Highlighted Phrases + Red Flags */}
            <div className="lg:col-span-7 space-y-5">
              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Highlighted Suspicious Phrases
                </h2>
                <div className="p-4 rounded-[18px] bg-slate-900/5 dark:bg-[#080D1B]/70 border border-slate-900/10 dark:border-white/10 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                  {renderHighlightedText(
                    details.analyzed_text,
                    details.highlighted_phrases
                  )}
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#FF5263]" />
                  Detected Red Flags ({details.red_flags?.length || 0})
                </h2>
                {details.red_flags?.length ? (
                  <div className="space-y-3">
                    {details.red_flags.map((flag: any) => (
                      <div
                        key={flag.category}
                        className="p-3.5 rounded-[18px] bg-slate-900/5 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {flag.category}
                          </span>
                          <span className="text-[11px] font-bold text-[#FF5263]">
                            +{flag.points} risk
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {flag.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-[18px] bg-[#20D9A0]/10 text-xs text-slate-700 dark:text-slate-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#20D9A0]" />
                    No common digital arrest or coercive financial keywords detected.
                  </div>
                )}
              </GlassCard>
            </div>

            {/* Emergency Assistance Panel */}
            <div className="lg:col-span-5 space-y-5">
              <GlassCard className="p-6 space-y-4 border-[#FF5263]/35 bg-[#FF5263]/5">
                <div className="flex items-center gap-2.5 text-[#FF5263]">
                  <AlertOctagon className="w-5 h-5" />
                  <h2 className="text-base font-bold">Emergency Scam Safety &amp; Reporting</h2>
                </div>

                <ul className="space-y-2">
                  {details.emergency_assistance?.golden_rules?.map((rule: string) => (
                    <li
                      key={rule}
                      className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#FF5263] shrink-0 mt-0.5" />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>

                <div className="p-4 rounded-[18px] bg-white/75 dark:bg-[#080D1B]/75 border border-[#FF5263]/30 space-y-2">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 text-[#FF5263]" />
                    India Cybercrime Helpline: <span className="text-[#FF5263] text-sm">1930</span>
                  </div>
                  <a
                    href="https://cybercrime.gov.in/"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:underline"
                  >
                    National Cyber Crime Reporting Portal (cybercrime.gov.in){" "}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Recommended Next Steps
                </h2>
                <ul className="space-y-2">
                  {details.recommended_steps?.map((step: string) => (
                    <li
                      key={step}
                      className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D9A0] shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
