import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import {
  AlertOctagon,
  ArrowUpRight,
  Bot,
  Maximize2,
  Minimize2,
  PhoneCall,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest, getOrCreateAISessionKey } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { APPLE_EASE, cn, RiskBadge } from "../ui/LiquidGlass";

interface ChatAction {
  id: string;
  label: string;
  route: string;
}

interface RiskAssessmentPreview {
  type: string;
  target?: string;
  risk_score: number;
  classification: string;
  note: string;
}

interface ChatItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  provider?: string;
  is_fallback?: boolean;
  emergency_mode?: boolean;
  actions?: ChatAction[];
  risk_assessment?: RiskAssessmentPreview | null;
}

const WELCOME_MESSAGE = `Hi! I’m CyberShield AI, your personal cybersecurity guide. I can help you detect suspicious links, identify digital arrest scams, analyze APK files, and understand online threats.

What would you like help with today?`;

const QUICK_ACTIONS = [
  "Check a suspicious link",
  "Analyze a scam message",
  "Check an Android application",
  "Learn about digital arrest scams",
  "Improve my online safety",
];

function formatTime(dateInput?: string): string {
  const d = dateInput ? new Date(dateInput) : new Date();
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderFormattedText(content: string) {
  return content.split("\n").map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;

    // Bold **segment** + inline `code`
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    const rendered = parts.map((part, idx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 rounded-md text-[12px] font-mono bg-slate-900/10 dark:bg-white/10 text-[#0284c7] dark:text-[#35D9FF]"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

    if (trimmed.startsWith("### ")) {
      return (
        <h4 key={i} className="text-sm font-bold text-[#FF5263] mt-1 mb-1">
          {trimmed.replace("### ", "")}
        </h4>
      );
    }

    return (
      <p key={i} className="text-[13.5px] leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export function CyberShieldAIWidget() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: "welcome",
      role: "assistant",
      content: WELCOME_MESSAGE,
      timestamp: formatTime(),
      provider: "CyberShield AI",
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sessionKey = useMemo(() => getOrCreateAISessionKey(), []);

  const pageContext = useMemo(() => {
    const p = location.pathname;
    if (p.includes("/phishing")) return "phishing";
    if (p.includes("/digital-arrest")) return "digital_arrest";
    if (p.includes("/apk")) return "apk";
    if (p.includes("/learning")) return "learning";
    if (p.includes("/history")) return "history";
    if (p.includes("/alerts")) return "alerts";
    if (p.includes("/settings")) return "settings";
    if (p.includes("/admin")) return "admin";
    if (p.includes("/dashboard")) return "overview";
    return "landing";
  }, [location.pathname]);

  // Listen for custom global event to open AI widget with optional prefill prompt
  useEffect(() => {
    const onOpenAI = (ev: Event) => {
      const detail = (ev as CustomEvent<{ prompt?: string; emergency?: boolean }>).detail;
      setIsOpen(true);
      setIsMinimized(false);
      if (detail?.emergency) {
        setEmergencyMode(true);
      }
      if (detail?.prompt) {
        sendPrompt(detail.prompt, Boolean(detail?.emergency));
      }
    };
    window.addEventListener("cybershield:open-ai", onOpenAI);
    return () => window.removeEventListener("cybershield:open-ai", onOpenAI);
  });

  // Load persisted history on mount / user change
  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const res = await apiRequest<{ items: any[] }>(
          `/api/ai/history?session_key=${encodeURIComponent(sessionKey)}`
        );
        if (!active || !res.items?.length) return;
        const mapped: ChatItem[] = res.items.map((item) => ({
          id: String(item.id),
          role: item.role,
          content: item.content,
          timestamp: formatTime(item.created_at),
          provider: item.provider,
          is_fallback: item.is_fallback,
          emergency_mode: item.emergency_mode,
          actions: item.actions || [],
          risk_assessment: item.risk_assessment || null,
        }));
        setMessages([
          {
            id: "welcome",
            role: "assistant",
            content: WELCOME_MESSAGE,
            timestamp: formatTime(),
            provider: "CyberShield AI",
          },
          ...mapped,
        ]);
      } catch {
        // ignore silent history load errors
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [sessionKey, user?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, isOpen]);

  const sendPrompt = async (promptText: string, forceEmergency = false) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: formatTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await apiRequest<{
        reply: string;
        provider: string;
        is_fallback: boolean;
        emergency_mode: boolean;
        actions: ChatAction[];
        risk_assessment: RiskAssessmentPreview | null;
      }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          page_context: pageContext,
          session_key: sessionKey,
          emergency_mode: forceEmergency || emergencyMode,
        }),
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          timestamp: formatTime(),
          provider: res.provider,
          is_fallback: res.is_fallback,
          emergency_mode: res.emergency_mode,
          actions: res.actions || [],
          risk_assessment: res.risk_assessment || null,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            err?.message ||
            "CyberShield AI is temporarily unreachable. If you are facing an active scam right now, hang up and dial India Cybercrime Helpline **1930** or visit **https://cybercrime.gov.in/**.",
          timestamp: formatTime(),
          is_fallback: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    try {
      await apiRequest(`/api/ai/history?session_key=${encodeURIComponent(sessionKey)}`, {
        method: "DELETE",
      });
    } catch {
      // ignore
    }
    setEmergencyMode(false);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: WELCOME_MESSAGE,
        timestamp: formatTime(),
        provider: "CyberShield AI",
      },
    ]);
  };

  const handleActionClick = (action: ChatAction) => {
    navigate(action.route);
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Floating AI Assistant Launcher Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0.8, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 12 }}
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            onClick={() => {
              setIsOpen(true);
              setIsMinimized(false);
            }}
            aria-label="Open CyberShield AI Assistant"
            className="fixed bottom-5 right-5 z-[75] group flex items-center gap-3 rounded-full p-2 pr-5 liquid-glass-deep border border-[#35D9FF]/35 shadow-[0_18px_45px_rgba(53,217,255,0.28)] cursor-pointer"
          >
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-[#35D9FF] via-[#7A9EFF] to-[#9B8CFF] flex items-center justify-center text-[#080D1B] shadow-inner">
              <Bot className="w-5 h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#20D9A0] ring-2 ring-[#080D1B] animate-pulse" />
            </div>
            <div className="text-left">
              <div className="text-xs font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-1">
                CyberShield AI <Sparkles className="w-3 h-3 text-[#35D9FF]" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-300">
                Personal Cyber Guide
              </div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Liquid Glass Floating Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            className={cn(
              "fixed z-[80] flex flex-col liquid-glass-deep overflow-hidden",
              // Mobile fullscreen vs desktop floating panel
              isMinimized
                ? "bottom-5 right-5 w-[330px] h-[64px] rounded-[22px]"
                : isExpanded
                ? "inset-3 md:inset-auto md:bottom-5 md:right-5 md:w-[580px] md:h-[min(84vh,760px)] rounded-[26px]"
                : "inset-2 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[410px] sm:h-[600px] rounded-[26px]"
            )}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-2 bg-gradient-to-r from-[#35D9FF]/12 via-[#9B8CFF]/10 to-transparent shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <motion.div
                  animate={{ rotate: [0, 4, -4, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                  className="w-9 h-9 rounded-[14px] bg-gradient-to-br from-[#35D9FF] to-[#9B8CFF] flex items-center justify-center text-[#080D1B] shrink-0 shadow-md"
                >
                  <Bot className="w-5 h-5" />
                </motion.div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      CyberShield AI
                    </h3>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#20D9A0]/20 text-[#0F9D70] dark:text-[#20D9A0]">
                      {pageContext.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-300 truncate">
                    Your Personal Guide to a Safer Digital World
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    const next = !emergencyMode;
                    setEmergencyMode(next);
                    if (next) {
                      sendPrompt("I need emergency scam help right now!", true);
                    }
                  }}
                  title="Emergency Support Mode (1930)"
                  className={cn(
                    "p-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer",
                    emergencyMode
                      ? "bg-[#FF5263] text-white"
                      : "text-[#FF5263] hover:bg-[#FF5263]/15"
                  )}
                >
                  <AlertOctagon className="w-4 h-4" />
                  <span className="hidden sm:inline text-[11px]">SOS</span>
                </button>
                <button
                  onClick={handleClear}
                  title="Clear conversation"
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  title={isMinimized ? "Restore chat" : "Minimize chat"}
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Minimize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setIsMinimized(false);
                    setIsExpanded(!isExpanded);
                  }}
                  title={isExpanded ? "Compact view" : "Expand view"}
                  className="hidden sm:inline-flex p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  title="Close"
                  className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Emergency banner if active */}
                {emergencyMode && (
                  <div className="px-4 py-2 bg-[#FF5263]/15 border-b border-[#FF5263]/30 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[#FF5263] font-semibold">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>Active Scam SOS: Helpline 1930 | cybercrime.gov.in</span>
                    </div>
                    <a
                      href="https://cybercrime.gov.in/"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline font-semibold text-[#FF5263]"
                    >
                      Report <PhoneCall className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Messages Container */}
                <div
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5"
                >
                  {messages.map((msg) => (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.24, ease: APPLE_EASE }}
                      className={cn(
                        "flex flex-col",
                        msg.role === "user" ? "items-end" : "items-start"
                      )}
                    >
                      <div
                        className={cn(
                          "max-w-[88%] rounded-[20px] px-4 py-3 space-y-1.5",
                          msg.role === "user"
                            ? "bg-gradient-to-br from-[#35D9FF] to-[#7D8EFF] text-[#050A17] font-medium rounded-br-[6px]"
                            : msg.emergency_mode
                            ? "bg-[#FF5263]/10 border border-[#FF5263]/35 text-slate-800 dark:text-slate-100 rounded-bl-[6px]"
                            : "bg-slate-900/5 dark:bg-white/8 border border-slate-900/8 dark:border-white/12 text-slate-700 dark:text-slate-200 rounded-bl-[6px]"
                        )}
                      >
                        <div className="space-y-1">{renderFormattedText(msg.content)}</div>

                        {/* Heuristic preview card inside chat */}
                        {msg.risk_assessment && (
                          <div className="mt-2 p-2.5 rounded-2xl bg-white/60 dark:bg-[#080D1B]/60 border border-slate-900/10 dark:border-white/10 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                Automated Assessment
                              </span>
                              <RiskBadge
                                classification={msg.risk_assessment.classification}
                                size="sm"
                              />
                            </div>
                            <div className="text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                              Risk Score: {msg.risk_assessment.risk_score}/100
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {msg.risk_assessment.note}
                            </p>
                          </div>
                        )}

                        {/* Approved Navigation Action Chips */}
                        {msg.actions && msg.actions.length > 0 && (
                          <div className="pt-1.5 flex flex-wrap gap-1.5">
                            {msg.actions.map((act) => (
                              <button
                                key={act.id}
                                onClick={() => handleActionClick(act)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-[#35D9FF]/15 text-[#0284c7] dark:text-[#35D9FF] border border-[#35D9FF]/30 hover:bg-[#35D9FF]/25 transition-colors cursor-pointer"
                              >
                                {act.label}
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-1 px-1 flex items-center gap-2 text-[10px] text-slate-400">
                        <span>{msg.timestamp}</span>
                        {msg.provider && msg.role === "assistant" && (
                          <span className="opacity-80">• {msg.provider}</span>
                        )}
                      </div>
                    </motion.div>
                  ))}

                  {/* Quick Suggestions directly after welcome */}
                  {messages.length <= 1 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {QUICK_ACTIONS.map((qa) => (
                        <button
                          key={qa}
                          onClick={() => sendPrompt(qa)}
                          className="px-3 py-1.5 rounded-full text-xs font-medium bg-slate-900/5 dark:bg-white/8 hover:bg-[#35D9FF]/18 border border-slate-900/10 dark:border-white/15 text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
                        >
                          {qa}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Typing Indicator */}
                  {sending && (
                    <div className="flex items-start">
                      <div className="rounded-[18px] rounded-bl-[6px] px-4 py-3 bg-slate-900/5 dark:bg-white/8 border border-white/12 flex items-center gap-1.5">
                        {[0, 1, 2].map((dot) => (
                          <motion.span
                            key={dot}
                            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                            transition={{
                              duration: 0.75,
                              repeat: Infinity,
                              delay: dot * 0.14,
                            }}
                            className="w-2 h-2 rounded-full bg-[#35D9FF]"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendPrompt(input);
                  }}
                  className="p-3 border-t border-slate-900/10 dark:border-white/10 bg-white/40 dark:bg-[#080D1B]/45 flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Paste a suspicious link, scam text, or ask anything..."
                    className="flex-1 bg-white/75 dark:bg-white/8 border border-slate-900/10 dark:border-white/15 rounded-[16px] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || sending}
                    className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-[#35D9FF] to-[#9B8CFF] text-[#080D1B] flex items-center justify-center shadow-md disabled:opacity-45 cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
