import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  AlertOctagon,
  ArrowUpRight,
  Bot,
  PhoneCall,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { apiRequest, getOrCreateAISessionKey } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { APPLE_EASE, cn, GlassButton, GlassCard, RiskBadge } from "../../components/ui/LiquidGlass";

const WELCOME_MSG =
  "Hi! I’m CyberShield AI, your personal cybersecurity guide. I can help you detect suspicious links, identify digital arrest scams, analyze APK files, and understand online threats.\n\nWhat would you like help with today?";

const QUICK_PROMPTS = [
  "Check a suspicious link",
  "Analyze a scam message",
  "Check an Android application",
  "Learn about digital arrest scams",
  "Improve my online safety",
];

export function AssistantWorkspacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const sessionKey = useMemo(() => getOrCreateAISessionKey(), []);
  const [messages, setMessages] = useState<any[]>([
    {
      id: "welcome",
      role: "assistant",
      content: WELCOME_MSG,
      provider: "CyberShield AI",
    },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [aiProvider, setAiProvider] = useState("CyberShield AI");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    apiRequest<{ provider: string; external_llm_enabled: boolean }>("/api/ai/status")
      .then((s) =>
        setAiProvider(
          s.external_llm_enabled
            ? `External LLM (${s.provider})`
            : "Local CyberShield AI Fallback Mode"
        )
      )
      .catch(() => {});

    apiRequest<{ items: any[] }>(
      `/api/ai/history?session_key=${encodeURIComponent(sessionKey)}`
    )
      .then((res) => {
        if (res.items?.length) {
          setMessages([
            { id: "welcome", role: "assistant", content: WELCOME_MSG, provider: "CyberShield AI" },
            ...res.items,
          ]);
        }
      })
      .catch(() => {});
  }, [sessionKey, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const sendPrompt = async (text: string, emergency = false) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", content: trimmed },
    ]);
    setInput("");
    setSending(true);
    try {
      const res = await apiRequest("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: trimmed,
          page_context: "assistant",
          session_key: sessionKey,
          emergency_mode: emergency,
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          provider: res.provider,
          emergency_mode: res.emergency_mode,
          actions: res.actions || [],
          risk_assessment: res.risk_assessment || null,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content: err?.message || "Unable to reach CyberShield AI.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    await apiRequest(`/api/ai/history?session_key=${encodeURIComponent(sessionKey)}`, {
      method: "DELETE",
    }).catch(() => {});
    setMessages([{ id: "welcome", role: "assistant", content: WELCOME_MSG, provider: "CyberShield AI" }]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-5 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#35D9FF]">
            {aiProvider}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            CyberShield AI Workspace
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your Personal Guide to a Safer Digital World — paste URLs, scam texts, or ask security questions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <GlassButton
            size="sm"
            variant="danger"
            onClick={() => sendPrompt("I am experiencing an active scam right now!", true)}
          >
            <AlertOctagon className="w-3.5 h-3.5" /> Emergency 1930 SOS
          </GlassButton>
          <GlassButton size="sm" variant="secondary" onClick={clearHistory}>
            <Trash2 className="w-3.5 h-3.5" /> Clear Chat
          </GlassButton>
        </div>
      </div>

      <GlassCard deep className="h-[calc(100vh-250px)] min-h-[480px] flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.map((m) => (
            <div
              key={m.id}
              className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-[22px] px-4 py-3.5 text-sm leading-relaxed space-y-2 whitespace-pre-line",
                  m.role === "user"
                    ? "bg-gradient-to-br from-[#35D9FF] to-[#7D8EFF] text-[#050A17] font-medium rounded-br-[6px]"
                    : m.emergency_mode
                    ? "bg-[#FF5263]/10 border border-[#FF5263]/35 text-slate-800 dark:text-slate-100 rounded-bl-[6px]"
                    : "bg-slate-900/5 dark:bg-white/8 border border-slate-900/8 dark:border-white/12 text-slate-700 dark:text-slate-200 rounded-bl-[6px]"
                )}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold opacity-75">
                  {m.role === "assistant" && <Bot className="w-3.5 h-3.5 text-[#35D9FF]" />}
                  <span>{m.role === "user" ? "You" : m.provider || "CyberShield AI"}</span>
                </div>
                <div>{m.content}</div>

                {m.risk_assessment && (
                  <div className="p-3 rounded-xl bg-white/60 dark:bg-[#080D1B]/65 border border-white/15 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">
                        Automated Assessment: {m.risk_assessment.risk_score}/100
                      </span>
                      <RiskBadge classification={m.risk_assessment.classification} size="sm" />
                    </div>
                    <div className="text-[11px] opacity-80">{m.risk_assessment.note}</div>
                  </div>
                )}

                {m.actions?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {m.actions.map((act: any) => (
                      <button
                        key={act.id}
                        onClick={() => navigate(act.route)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#35D9FF]/15 text-[#0284c7] dark:text-[#35D9FF] border border-[#35D9FF]/30 hover:bg-[#35D9FF]/25 cursor-pointer"
                      >
                        {act.label} <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="px-5 py-2.5 border-t border-slate-900/10 dark:border-white/10 flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              onClick={() => sendPrompt(q)}
              className="px-3 py-1 rounded-full text-xs font-medium liquid-glass hover:border-[#35D9FF]/45 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 inline mr-1 text-[#35D9FF]" />
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="p-4 border-t border-slate-900/10 dark:border-white/10 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste a suspicious link, message, or ask CyberShield AI..."
            className="flex-1 px-4 py-3 rounded-[18px] bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
          />
          <GlassButton type="submit" disabled={sending || !input.trim()}>
            <Send className="w-4 h-4" /> Send
          </GlassButton>
        </form>
      </GlassCard>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
        <span className="inline-flex items-center gap-1.5">
          <PhoneCall className="w-3.5 h-3.5 text-[#FF5263]" /> Emergency India Helpline: 1930
        </span>
        <span>https://cybercrime.gov.in/</span>
      </div>
    </motion.div>
  );
}
