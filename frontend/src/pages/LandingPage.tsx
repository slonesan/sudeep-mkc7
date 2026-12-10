import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileCheck2,
  FileSearch,
  GlobeLock,
  Lock,
  PhoneCall,
  Quote,
  Radar,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { apiRequest } from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { LandingNavbar } from "../components/landing/LandingNavbar";
import { HeroCyberIllustration } from "../components/landing/HeroCyberIllustration";
import {
  AnimatedCounter,
  APPLE_EASE,
  cn,
  CyberLogo,
  GlassButton,
  GlassCard,
  MotionReveal,
  RiskBadge,
} from "../components/ui/LiquidGlass";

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

const MODULE_PREVIEWS = [
  {
    id: "phishing",
    title: "Phishing URL Detection",
    subtitle: "Module 01 • Lexical & Domain Intelligence",
    icon: GlobeLock,
    accent: "#35D9FF",
    route: "/dashboard/phishing",
    description:
      "Analyze suspicious websites safely without ever opening them. Inspects HTTPS posture, IP-hosted URLs, Punycode/Unicode homographs, URL shorteners, lookalike typosquatting, and optional threat feeds.",
    bullets: [
      "Zero auto-visit safety: never opens submitted links",
      "Typosquatting & IDN homograph character analysis",
      "0–100 risk score with Safe / Suspicious / Dangerous verdict",
    ],
    sampleTitle: "Simulated Inspection Preview",
    sampleTarget: "http://sbi-kyc-update.support/verify?otp=required",
    sampleBadge: "Dangerous • 86/100",
    sampleSignals: [
      "Unofficial domain referencing 'SBI'",
      "High-abuse .support TLD + unencrypted HTTP",
      "Credential / KYC urgency keywords in path",
    ],
  },
  {
    id: "digital_arrest",
    title: "Digital Arrest Scam Detector",
    subtitle: "Module 02 • NLP Impersonation & Coercion Guard",
    icon: ShieldAlert,
    accent: "#9B8CFF",
    route: "/dashboard/digital-arrest",
    description:
      "Paste suspicious WhatsApp chats, SMS alerts, emails, or upload screenshots (OCR) to uncover fake Police, CBI, ED, or TRAI digital arrest intimidation and urgent money/UPI demands.",
    bullets: [
      "Highlights exact manipulative & impersonation phrases",
      "OCR screenshot text extraction support",
      "Instant India 1930 & cybercrime.gov.in emergency playbook",
    ],
    sampleTitle: "Flagged Coercion Snippet",
    sampleTarget:
      "“Mumbai CBI Cyber Cell: Your Aadhaar parcel has drugs. Stay on Skype video, keep secret, transfer ₹45,000 for verification.”",
    sampleBadge: "Dangerous • 94/100",
    sampleSignals: [
      "Fake Police / CBI Impersonation",
      "Digital Arrest & Secrecy Directives",
      "Urgent Financial Verification Demand",
    ],
  },
  {
    id: "apk",
    title: "Malicious APK Scanner",
    subtitle: "Module 03 • Isolated Static Android Analysis",
    icon: FileSearch,
    accent: "#20D9A0",
    route: "/dashboard/apk",
    description:
      "Inspect suspicious .apk installers sent over WhatsApp or Telegram without ever executing them. Extracts package metadata, signing certificates, and risky permission combinations.",
    bullets: [
      "Audits SMS, Contacts, Accessibility, Overlay & Install permissions",
      "Detects dangerous trojan permission combinations",
      "Honest guidance: suspicious permissions are indicators, not proof",
    ],
    sampleTitle: "Static Manifest Footprint",
    sampleTarget: "RTO_Challan_Notice_v2.apk • com.notice.challan.helper",
    sampleBadge: "Dangerous • 78/100",
    sampleSignals: [
      "BIND_ACCESSIBILITY_SERVICE + SYSTEM_ALERT_WINDOW",
      "READ_SMS + INTERNET (OTP exfiltration risk)",
      "REQUEST_INSTALL_PACKAGES (dropper capability)",
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Submit Suspect Artifact",
    desc: "Paste a link, scam conversation, upload a screenshot, or drop an unverified .apk package into CyberShield.",
    icon: Terminal,
  },
  {
    step: "02",
    title: "Isolated Static Inspection",
    desc: "Links are never auto-visited and APKs are never executed. Parsers extract structure, phrases, and manifest permissions safely.",
    icon: Radar,
  },
  {
    step: "03",
    title: "AI Contextual Reasoning",
    desc: "CyberShield combines deterministic rules with CyberShield AI to explain red flags in clear, beginner-friendly language.",
    icon: Bot,
  },
  {
    step: "04",
    title: "Actionable Defense & PDF",
    desc: "Get immediate safety steps, emergency India 1930 reporting links, and downloadable PDF evidence reports.",
    icon: FileCheck2,
  },
];

const AI_PREVIEW_PROMPTS = [
  {
    label: "Check a suspicious link",
    user: "How can I check whether a link is fake?",
    ai: "Use our Phishing Scanner—it inspects domain lookalikes, HTTPS, shorteners, and risk scores without ever opening the webpage. Want me to open it for you?",
    action: "Open Phishing Scanner",
    route: "/dashboard/phishing",
  },
  {
    label: "Digital arrest call help",
    user: "Someone claiming to be CBI is keeping me on a Skype video call!",
    ai: "Hang up immediately. Indian Police, CBI, and Courts NEVER conduct 'digital arrests' or demand verification transfers over video calls. Do not pay or share OTPs—call 1930 and report at cybercrime.gov.in.",
    action: "Open Digital Arrest Detector",
    route: "/dashboard/digital-arrest",
  },
  {
    label: "APK permission check",
    user: "A WhatsApp contact sent me Wedding_Card.apk. Is it safe?",
    ai: "Do NOT install it! Invitations and traffic challans are never .apk files. Upload it to our APK Scanner so we can statically inspect SMS, Overlay, and Accessibility permissions safely.",
    action: "Open APK Scanner",
    route: "/dashboard/apk",
  },
];

const DEMO_TESTIMONIALS = [
  {
    name: "Rohan Kulkarni",
    role: "Engineering Student • Pune",
    story:
      "My parents received a WhatsApp video threat claiming a seized FedEx parcel. Running the text through CyberShield highlighted the fake CBI script and 1930 helpline immediately, stopping panic before any transfer.",
    module: "Digital Arrest Detector",
  },
  {
    name: "Ananya Deshmukh",
    role: "Small Business Owner • Bengaluru",
    story:
      "A customer sent a compressed .apk file disguised as an invoice. CyberShield's static scanner flagged READ_SMS and Accessibility permissions without touching my phone.",
    module: "Malicious APK Scanner",
  },
  {
    name: "Vikram Menon",
    role: "Software Trainee • Kochi",
    story:
      "The Learning Center quizzes and CyberShield AI explanations turned confusing security jargon into practical habits I actually shared with my entire family.",
    module: "Learning Center & AI",
  },
];

const FAQ_ITEMS = [
  {
    q: "Does CyberShield automatically open suspicious URLs I scan?",
    a: "Never. Our Phishing Scanner performs non-executing lexical, structural, homograph, and optional threat-intelligence lookups without rendering or visiting the target webpage in a browser.",
  },
  {
    q: "Can CyberShield execute malicious Android APK files during analysis?",
    a: "No. Uploaded .apk packages are strictly validated by file signature and size, inspected statically inside an isolated temporary directory using Androguard and binary AXML parsers, and never executed.",
  },
  {
    q: "What should I do if I am facing a Digital Arrest scam right now?",
    a: "Stop talking and disconnect the call immediately. Do not transfer money, share OTPs, or install remote-access tools like AnyDesk. Preserve screenshots, contact your bank if financial data was shared, call India's helpline 1930, and file a report at https://cybercrime.gov.in/.",
  },
  {
    q: "If CyberShield scores a link or APK as 'Safe', is it guaranteed 100% harmless?",
    a: "No heuristic or static analyzer can guarantee complete safety on its own. Low scores mean no known structural indicators or risky permission patterns were matched—always verify trusted publishers and official domains manually.",
  },
  {
    q: "How does CyberShield AI handle privacy and external LLM APIs?",
    a: "API keys are kept strictly on the backend in environment variables and never exposed to frontend code. When external LLM APIs are not configured, CyberShield runs its transparent Local AI Fallback Engine with full scam triage and navigation help.",
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeModuleId, setActiveModuleId] = useState("phishing");
  const [activeAiIdx, setActiveAiIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [alertCategory, setAlertCategory] = useState("all");
  const [selectedAlert, setSelectedAlert] = useState<AlertItem | null>(null);
  const [heroUrl, setHeroUrl] = useState("");
  const [heroScanning, setHeroScanning] = useState(false);
  const [heroVerdict, setHeroVerdict] = useState<any | null>(null);
  const [heroError, setHeroError] = useState<string | null>(null);

  const runHeroQuickCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = heroUrl.trim();
    if (!target) return;
    setHeroScanning(true);
    setHeroError(null);
    try {
      const res = await apiRequest("/api/public/url-preview", {
        method: "POST",
        body: JSON.stringify({ url: target }),
      });
      setHeroVerdict(res);
    } catch (err: any) {
      setHeroError(err?.message || "Enter a valid URL to preview.");
    } finally {
      setHeroScanning(false);
    }
  };

  useEffect(() => {
    apiRequest<{ items: AlertItem[] }>("/api/alerts")
      .then((res) => setAlerts(res.items || []))
      .catch(() => {});
  }, []);

  const activeModule =
    MODULE_PREVIEWS.find((m) => m.id === activeModuleId) || MODULE_PREVIEWS[0];
  const activeAiPreview = AI_PREVIEW_PROMPTS[activeAiIdx];

  const filteredAlerts =
    alertCategory === "all"
      ? alerts
      : alerts.filter((a) => a.category === alertCategory);

  const handleStartScanning = () => {
    if (user) {
      navigate("/dashboard/phishing");
    } else {
      navigate("/auth?mode=login&redirect=/dashboard/phishing");
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Subtle Ambient Atmospheric Blobs (GPU composited, soft, restrained) */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-36 -left-32 w-[540px] h-[540px] rounded-full bg-[#35D9FF]/14 dark:bg-[#35D9FF]/12 blur-[120px]" />
        <div className="absolute top-[22%] -right-36 w-[520px] h-[520px] rounded-full bg-[#9B8CFF]/14 dark:bg-[#9B8CFF]/12 blur-[130px]" />
        <div className="absolute bottom-[-120px] left-[28%] w-[560px] h-[420px] rounded-full bg-[#20D9A0]/10 dark:bg-[#20D9A0]/10 blur-[130px]" />
        <div className="absolute inset-0 spatial-grid opacity-60" />
      </div>

      <LandingNavbar />

      {/* 1. HERO SECTION */}
      <section
        id="home"
        className="relative pt-28 sm:pt-36 pb-16 sm:pb-24 px-4 sm:px-6 max-w-7xl mx-auto"
      >
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: APPLE_EASE }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full liquid-glass text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <span className="w-2 h-2 rounded-full bg-[#20D9A0] animate-pulse" />
              AI-Powered Cyber Security &amp; Scam Defense Suite
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: APPLE_EASE }}
              className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white"
            >
              Stay Alert.{" "}
              <span className="text-optical-gradient">Stay Protected.</span>{" "}
              Stay CyberSmart.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: APPLE_EASE }}
              className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl"
            >
              Your intelligent cybersecurity companion. Detect phishing, identify
              digital arrest scams, analyze suspicious applications, and stay
              protected in the digital world.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24, ease: APPLE_EASE }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <GlassButton size="lg" onClick={handleStartScanning}>
                Start Scanning <ArrowRight className="w-4 h-4" />
              </GlassButton>
              <GlassButton
                variant="secondary"
                size="lg"
                onClick={() =>
                  document
                    .getElementById("features")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Explore Features
              </GlassButton>
              <button
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("cybershield:open-ai", {
                      detail: {
                        prompt: "I need emergency scam help right now!",
                        emergency: true,
                      },
                    })
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-[#FF5263] bg-[#FF5263]/10 border border-[#FF5263]/25 hover:bg-[#FF5263]/18 transition-colors cursor-pointer"
              >
                <PhoneCall className="w-3.5 h-3.5" /> Emergency 1930 SOS
              </button>
            </motion.div>

            {/* Quick Capabilities Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.36 }}
              className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#20D9A0]" /> Static URL &amp; APK Safety
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#35D9FF]" /> Digital Arrest NLP Defense
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#9B8CFF]" /> PDF Evidence Reports
              </span>
            </motion.div>

            {/* Instant Live Hero Static URL Preview Bar */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.42, ease: APPLE_EASE }}
              className="pt-2"
            >
              <GlassCard className="p-2.5 sm:p-3 max-w-xl">
                <form onSubmit={runHeroQuickCheck} className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <GlobeLock className="w-4 h-4 text-[#35D9FF] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={heroUrl}
                      onChange={(e) => setHeroUrl(e.target.value)}
                      placeholder="Try instant static URL check (e.g. sbi-kyc-alert.xyz)"
                      className="w-full pl-9 pr-3 py-2 rounded-[14px] bg-white/70 dark:bg-white/6 border border-slate-900/10 dark:border-white/12 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/40"
                    />
                  </div>
                  <GlassButton type="submit" size="sm" disabled={heroScanning}>
                    {heroScanning ? "Checking..." : "Quick Check"}
                  </GlassButton>
                </form>

                {heroError && (
                  <p className="text-[11px] text-[#FF5263] px-2 pt-2">{heroError}</p>
                )}

                {heroVerdict && (
                  <div className="mt-2.5 p-3 rounded-[16px] bg-slate-900/5 dark:bg-[#080D1B]/65 border border-slate-900/8 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                        Risk Score: {heroVerdict.risk_score}/100
                      </span>
                      <RiskBadge classification={heroVerdict.classification} size="sm" />
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
                      {heroVerdict.explanation}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-400">
                        Static check only • Never auto-opens URL
                      </span>
                      <button
                        type="button"
                        onClick={handleStartScanning}
                        className="text-[11px] font-semibold text-[#35D9FF] hover:underline cursor-pointer"
                      >
                        Full Report &amp; PDF →
                      </button>
                    </div>
                  </div>
                )}
              </GlassCard>
            </motion.div>
          </div>

          <div className="lg:col-span-6">
            <HeroCyberIllustration />
          </div>
        </div>
      </section>

      {/* 2. THREE MAIN THREAT PROTECTION MODULES */}
      <section id="features" className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <MotionReveal className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35D9FF]">
            Core Defense Engines
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Three Intelligent Threat Protection Modules
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Select a module below to inspect how CyberShield analyzes links,
            impersonation scripts, and Android APK packages safely.
          </p>
        </MotionReveal>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Selector Cards */}
          <div className="lg:col-span-5 flex flex-col gap-3.5">
            {MODULE_PREVIEWS.map((mod) => {
              const Icon = mod.icon;
              const selected = mod.id === activeModuleId;
              return (
                <button
                  key={mod.id}
                  onClick={() => setActiveModuleId(mod.id)}
                  className={cn(
                    "text-left rounded-[24px] p-5 transition-all duration-300 cursor-pointer relative overflow-hidden",
                    selected
                      ? "liquid-glass-deep border-[#35D9FF]/45 shadow-xl"
                      : "liquid-glass hover:border-white/25 opacity-85 hover:opacity-100"
                  )}
                >
                  {selected && (
                    <motion.div
                      layoutId="activeModuleBar"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                      className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full"
                      style={{ backgroundColor: mod.accent }}
                    />
                  )}
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${mod.accent}22`,
                        color: mod.accent,
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {mod.subtitle}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                        {mod.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Interactive Detail Panel */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeModule.id}
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.28, ease: APPLE_EASE }}
                className="h-full"
              >
                <GlassCard deep className="p-6 sm:p-8 h-full flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-12 h-12 rounded-[18px] flex items-center justify-center"
                          style={{
                            backgroundColor: `${activeModule.accent}22`,
                            color: activeModule.accent,
                          }}
                        >
                          <activeModule.icon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {activeModule.subtitle}
                          </div>
                          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                            {activeModule.title}
                          </h3>
                        </div>
                      </div>
                      <RiskBadge classification="Dangerous" />
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeModule.description}
                    </p>

                    <div className="space-y-2">
                      {activeModule.bullets.map((b) => (
                        <div key={b} className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
                          <CheckCircle2 className="w-4 h-4 text-[#20D9A0] shrink-0" />
                          <span>{b}</span>
                        </div>
                      ))}
                    </div>

                    {/* Interactive Sample Output Card */}
                    <div className="rounded-[20px] p-4 bg-slate-900/5 dark:bg-[#080D1B]/65 border border-slate-900/10 dark:border-white/12 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {activeModule.sampleTitle}
                        </span>
                        <span className="font-bold text-[#FF5263]">
                          {activeModule.sampleBadge}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-800 dark:text-slate-200 bg-white/60 dark:bg-white/5 rounded-xl px-3 py-2 break-all">
                        {activeModule.sampleTarget}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {activeModule.sampleSignals.map((sig) => (
                          <span
                            key={sig}
                            className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#FF5263]/12 text-[#FF5263] border border-[#FF5263]/25"
                          >
                            {sig}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-900/10 dark:border-white/10">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Ready to test with a real link, text, or APK?
                    </span>
                    <GlassButton
                      onClick={() =>
                        navigate(
                          user
                            ? activeModule.route
                            : `/auth?mode=login&redirect=${encodeURIComponent(
                                activeModule.route
                              )}`
                        )
                      }
                    >
                      Launch {activeModule.title.split(" ")[0]} Scanner{" "}
                      <ArrowRight className="w-4 h-4" />
                    </GlassButton>
                  </div>
                </GlassCard>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 3. HOW CYBERSHIELD WORKS */}
      <section id="how-it-works" className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <MotionReveal className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#9B8CFF]">
            Defense Pipeline
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            How CyberShield Works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Four transparent security stages designed to neutralize scams before a
            single click or transfer happens.
          </p>
        </MotionReveal>

        <div className="relative grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionReveal key={item.step} delay={idx * 0.08}>
                <GlassCard hoverLift className="p-6 h-full flex flex-col justify-between gap-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-[16px] bg-gradient-to-br from-[#35D9FF]/20 to-[#9B8CFF]/20 border border-[#35D9FF]/30 flex items-center justify-center text-[#35D9FF]">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500">
                        STEP {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </GlassCard>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* 4. AI-POWERED PROTECTION INTRODUCTION (CYBERSHIELD AI) */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <GlassCard deep className="p-6 sm:p-10 lg:p-12 overflow-hidden">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#35D9FF]/15 text-[#0284c7] dark:text-[#35D9FF] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" /> Meet Your AI Assistant
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                CyberShield AI — Your Personal Guide to a Safer Digital World
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                No technical jargon. Paste suspicious texts or URLs straight into
                the assistant, learn why an alert was raised, navigate seamlessly to
                any scanner, or activate Emergency 1930 Guidance immediately.
              </p>

              <div className="space-y-2 pt-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Preview Interactive Scenarios:
                </div>
                <div className="flex flex-wrap gap-2">
                  {AI_PREVIEW_PROMPTS.map((p, idx) => (
                    <button
                      key={p.label}
                      onClick={() => setActiveAiIdx(idx)}
                      className={cn(
                        "px-3.5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer",
                        activeAiIdx === idx
                          ? "bg-gradient-to-r from-[#35D9FF] to-[#9B8CFF] text-[#080D1B] shadow-md"
                          : "liquid-glass text-slate-700 dark:text-slate-200 hover:bg-white/15"
                      )}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2">
                <GlassButton
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent("cybershield:open-ai", {
                        detail: { prompt: activeAiPreview.user },
                      })
                    )
                  }
                >
                  <Bot className="w-4 h-4" /> Ask CyberShield AI Live
                </GlassButton>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-[24px] p-5 sm:p-6 bg-slate-900/5 dark:bg-[#080D1B]/75 border border-slate-900/10 dark:border-white/15 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#35D9FF] to-[#9B8CFF] flex items-center justify-center text-[#080D1B]">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        CyberShield AI Preview
                      </div>
                      <div className="text-[11px] text-[#20D9A0]">
                        Context-Aware • Prompt-Injection Protected
                      </div>
                    </div>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAiIdx}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-3"
                  >
                    <div className="flex justify-end">
                      <div className="max-w-[85%] rounded-[18px] rounded-br-[6px] px-4 py-2.5 bg-gradient-to-r from-[#35D9FF] to-[#7D8EFF] text-[#050A17] text-sm font-medium">
                        {activeAiPreview.user}
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div className="max-w-[90%] rounded-[18px] rounded-bl-[6px] px-4 py-3 liquid-glass space-y-2.5">
                        <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                          {activeAiPreview.ai}
                        </p>
                        <button
                          onClick={() =>
                            navigate(
                              user
                                ? activeAiPreview.route
                                : `/auth?mode=login&redirect=${encodeURIComponent(
                                    activeAiPreview.route
                                  )}`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#35D9FF]/15 text-[#0284c7] dark:text-[#35D9FF] border border-[#35D9FF]/30 hover:bg-[#35D9FF]/25 transition-colors cursor-pointer"
                        >
                          {activeAiPreview.action} <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </GlassCard>
      </section>

      {/* 5. CYBERSECURITY AWARENESS STATISTICS */}
      <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto">
        <MotionReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#20D9A0]">
              Threat Landscape Context
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              Cybersecurity Awareness Benchmarks
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Illustrative awareness metrics &amp; CyberShield protection coverage
          </span>
        </MotionReveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              value: 10,
              suffix: " Modules",
              label: "Interactive Learning Topics",
              sub: "Phishing, Digital Arrest, UPI, OTP & APK Security",
              color: "#35D9FF",
            },
            {
              value: 1930,
              suffix: "",
              label: "National Helpline Integration",
              sub: "Immediate India cybercrime SOS & reporting guidance",
              color: "#FF5263",
            },
            {
              value: 17,
              suffix: "+",
              label: "Android Permission Vectors",
              sub: "Accessibility, Overlay, SMS, Location & Dropper checks",
              color: "#20D9A0",
            },
            {
              value: 100,
              suffix: "%",
              label: "Static Non-Executing Inspection",
              sub: "Never visits submitted links or runs uploaded APKs",
              color: "#9B8CFF",
            },
          ].map((stat, i) => (
            <MotionReveal key={stat.label} delay={i * 0.06}>
              <GlassCard hoverLift className="p-6 h-full space-y-2">
                <div
                  className="text-3xl sm:text-4xl font-extrabold tracking-tight"
                  style={{ color: stat.color }}
                >
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {stat.label}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {stat.sub}
                </p>
              </GlassCard>
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 6. LATEST CYBER THREAT ALERTS */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#FFB84D]">
              Verified Advisory Feed
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Latest Cyber Threat Alerts
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {["all", "Digital Arrest", "Android Malware", "Phishing", "UPI Fraud"].map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setAlertCategory(cat)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer",
                    alertCategory === cat
                      ? "bg-[#35D9FF] text-[#080D1B]"
                      : "liquid-glass text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  {cat === "all" ? "All Alerts" : cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAlerts.slice(0, 6).map((alert, idx) => (
            <MotionReveal key={alert.id} delay={idx * 0.05}>
              <GlassCard
                hoverLift
                onClick={() => setSelectedAlert(alert)}
                className="p-6 h-full flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {alert.category}
                    </span>
                    <RiskBadge classification={alert.severity} size="sm" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {alert.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {alert.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate font-medium">{alert.source_name}</span>
                  <span className="shrink-0 font-mono">{alert.published_date}</span>
                </div>
              </GlassCard>
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 7. WHY CHOOSE CYBERSHIELD */}
      <section id="why-cybershield" className="py-16 sm:py-24 px-4 sm:px-6 max-w-7xl mx-auto">
        <MotionReveal className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35D9FF]">
            Security-First Architecture
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Why Choose CyberShield
          </h2>
        </MotionReveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Lock,
              title: "Never Opens Submitted URLs",
              desc: "Submitted links are evaluated lexically and structurally—your browser or server never silently executes malicious scripts.",
            },
            {
              icon: Smartphone,
              title: "Isolated Zero-Execution APK Checks",
              desc: "Android packages are parsed statically in ephemeral temp directories, never launched on an emulator or host OS.",
            },
            {
              icon: Activity,
              title: "Honest Heuristic Transparency",
              desc: "We never overclaim 100% safety from heuristics alone—every verdict clearly explains observed indicators and limitations.",
            },
            {
              icon: ShieldAlert,
              title: "Built for India's Threat Reality",
              desc: "Dedicated Digital Arrest NLP defense, UPI/QR awareness, and one-tap India 1930 & cybercrime.gov.in emergency workflows.",
            },
            {
              icon: Zap,
              title: "Fluid Liquid Glass UX",
              desc: "Crafted with responsive dark & light frosted glass surfaces, intuitive dashboards, and downloadable PDF scan reports.",
            },
            {
              icon: Shield,
              title: "Role-Based Privacy Controls",
              desc: "Bcrypt password hashing, user-isolated scan history, URL masking options, and role-protected admin governance.",
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionReveal key={item.title} delay={idx * 0.05}>
                <GlassCard hoverLift className="p-6 h-full space-y-3">
                  <div className="w-11 h-11 rounded-[16px] bg-[#35D9FF]/12 text-[#35D9FF] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.desc}
                  </p>
                </GlassCard>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* 8. TESTIMONIALS (CLEARLY IDENTIFIED DEMO CONTENT) */}
      <section className="py-16 px-4 sm:px-6 max-w-7xl mx-auto">
        <MotionReveal className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#9B8CFF]">
              Real-World Scenarios
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
              How Users Stay Protected
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFB84D]/15 border border-[#FFB84D]/35 text-[#D98200] dark:text-[#FFB84D] text-xs font-semibold">
            Demo Content • Illustrative Scenarios
          </span>
        </MotionReveal>

        <div className="grid md:grid-cols-3 gap-5">
          {DEMO_TESTIMONIALS.map((t, idx) => (
            <MotionReveal key={t.name} delay={idx * 0.08}>
              <GlassCard className="p-6 h-full flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Quote className="w-6 h-6 text-[#35D9FF]/60" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-slate-500 dark:text-slate-300">
                      Demo Story
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    “{t.story}”
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-900/10 dark:border-white/10">
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.role} • {t.module}
                  </div>
                </div>
              </GlassCard>
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 9. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 max-w-4xl mx-auto">
        <MotionReveal className="text-center mb-10 space-y-2">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35D9FF]">
            Clarity &amp; Safety
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
        </MotionReveal>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <GlassCard key={item.q} className="overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                    {item.q}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="shrink-0 text-slate-400"
                  >
                    <ChevronDown className="w-5 h-5" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: APPLE_EASE }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-900/5 dark:border-white/8 pt-3">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 10. FOOTER WITH OFFICIAL REPORTING RESOURCES */}
      <footer className="mt-10 border-t border-slate-900/10 dark:border-white/10 bg-white/40 dark:bg-[#060A16]/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
          {/* Official Emergency Strip */}
          <GlassCard className="p-6 border-[#FF5263]/30 bg-[#FF5263]/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-[16px] bg-[#FF5263]/15 text-[#FF5263] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Official Cybercrime Reporting Resources (India)
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                  Targeted by a scam or financial fraud? Call National Cybercrime
                  Helpline <strong className="text-[#FF5263]">1930</strong>{" "}
                  immediately and file a report online.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] text-xs font-semibold bg-[#FF5263] text-white hover:brightness-110 transition-all"
              >
                cybercrime.gov.in <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://sancharsaathi.gov.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] text-xs font-semibold liquid-glass text-slate-800 dark:text-white"
              >
                Sanchar Saathi <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://www.cert-in.org.in/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[14px] text-xs font-semibold liquid-glass text-slate-800 dark:text-white"
              >
                CERT-In <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </GlassCard>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
            <div className="space-y-3 lg:col-span-2">
              <CyberLogo size={36} />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                “Think Before You Click. Stay Ahead of Cyber Threats.”
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                CyberShield combines static URL inspection, NLP digital arrest scam
                detection, isolated Android APK auditing, interactive learning, and
                CyberShield AI into one unified platform.
              </p>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Scanners &amp; Tools
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li>
                  <button
                    onClick={() => navigate("/dashboard/phishing")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Phishing URL Scanner
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/dashboard/digital-arrest")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Digital Arrest Detector
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/dashboard/apk")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Malicious APK Analyzer
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/dashboard/learning")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Learning Center &amp; Quizzes
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                Platform &amp; Access
              </div>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                <li>
                  <button
                    onClick={() => navigate("/auth?mode=login")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Sign In
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/auth?mode=register")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Create Account
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/dashboard")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    User Dashboard
                  </button>
                </li>
                <li>
                  <button
                    onClick={() => navigate("/dashboard/admin")}
                    className="hover:text-[#35D9FF] cursor-pointer"
                  >
                    Admin Governance
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-900/10 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              © {new Date().getFullYear()} CyberShield Platform. Educational &amp;
              Defensive Cybersecurity Suite.
            </span>
            <span>Helpline 1930 • https://cybercrime.gov.in/</span>
          </div>
        </div>
      </footer>

      {/* Alert Detail Modal */}
      <AnimatePresence>
        {selectedAlert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedAlert(null)}
            className="fixed inset-0 z-[85] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={{ duration: 0.24, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-xl w-full liquid-glass-deep rounded-[26px] p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <RiskBadge classification={selectedAlert.severity} />
                <span className="text-xs font-mono text-slate-400">
                  {selectedAlert.published_date}
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {selectedAlert.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {selectedAlert.summary}
              </p>
              {selectedAlert.recommendations?.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Recommended Precautions
                  </div>
                  {selectedAlert.recommendations.map((r) => (
                    <div key={r} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <ShieldCheck className="w-4 h-4 text-[#20D9A0] shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="pt-3 flex items-center justify-between gap-3 border-t border-slate-900/10 dark:border-white/10">
                <a
                  href={selectedAlert.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35D9FF] hover:underline"
                >
                  Source: {selectedAlert.source_name} <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <GlassButton size="sm" onClick={() => setSelectedAlert(null)}>
                  Close
                </GlassButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
