import React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import {
  Bot,
  FileSearch,
  GlobeLock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { APPLE_EASE } from "../ui/LiquidGlass";

export function HeroCyberIllustration() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const smoothX = useSpring(mouseX, { stiffness: 140, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 140, damping: 24 });

  const rotateY = useTransform(smoothX, [-260, 260], [-6, 6]);
  const rotateX = useTransform(smoothY, [-240, 240], [5, -5]);

  const cardShiftX = useTransform(smoothX, [-260, 260], [-10, 10]);
  const cardShiftY = useTransform(smoothY, [-240, 240], [-8, 8]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left - rect.width / 2);
    mouseY.set(e.clientY - rect.top - rect.height / 2);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full sm:h-[520px] flex flex-col sm:flex-row items-center justify-center gap-5 select-none"
      style={{ perspective: 1100 }}
    >
      {/* Subtle Ambient Aura Behind Shield */}
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-gradient-to-tr from-[#35D9FF]/22 via-[#9B8CFF]/18 to-[#20D9A0]/16 blur-3xl pointer-events-none" />

      <motion.div
        style={{ rotateX, rotateY }}
        className="relative w-full max-w-[540px] sm:h-full flex items-center justify-center py-2 sm:py-0"
      >
        {/* Central Orbital Glass Radar */}
        <motion.div
          initial={{ scale: 0.88, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: APPLE_EASE }}
          className="relative w-[240px] h-[240px] sm:w-[320px] sm:h-[320px] rounded-full liquid-glass flex items-center justify-center"
        >
          {/* Animated Rotating SVG Telemetry Rings */}
          <motion.svg
            viewBox="0 0 320 320"
            className="absolute inset-0 w-full h-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
          >
            <defs>
              <linearGradient id="heroRingA" x1="0" y1="0" x2="320" y2="320" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#35D9FF" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#9B8CFF" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#20D9A0" stopOpacity="0.7" />
              </linearGradient>
            </defs>
            <circle
              cx="160"
              cy="160"
              r="146"
              fill="none"
              stroke="url(#heroRingA)"
              strokeWidth="1.5"
              strokeDasharray="18 10 4 10"
            />
          </motion.svg>

          <motion.svg
            viewBox="0 0 320 320"
            className="absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)]"
            animate={{ rotate: -360 }}
            transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="160"
              cy="160"
              r="116"
              fill="none"
              stroke="rgba(155, 140, 255, 0.35)"
              strokeWidth="1.25"
              strokeDasharray="6 14"
            />
          </motion.svg>

          {/* Subtle Breathing Sonar Pulse */}
          <motion.div
            animate={{ scale: [0.92, 1.15, 0.92], opacity: [0.22, 0.05, 0.22] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-40 h-40 sm:w-44 sm:h-44 rounded-full border border-[#35D9FF]/45"
          />

          {/* Core Optical Shield Emblem */}
          <div className="relative z-10 w-24 h-24 sm:w-32 sm:h-32 rounded-[26px] liquid-glass-deep flex flex-col items-center justify-center gap-1 border border-[#35D9FF]/35 shadow-[0_24px_48px_rgba(53,217,255,0.22)]">
            <ShieldCheck className="w-9 h-9 sm:w-11 sm:h-11 text-[#35D9FF]" />
            <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase text-slate-800 dark:text-white">
              Protected
            </span>
            <span className="text-[9px] sm:text-[10px] font-mono text-[#20D9A0] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#20D9A0] animate-pulse" />
              AI Active
            </span>
          </div>
        </motion.div>

        {/* Desktop Floating Glass Satellite Cards (hidden < sm so zero mobile overlap) */}
        <motion.div
          style={{ x: cardShiftX, y: cardShiftY }}
          initial={{ opacity: 0, x: -30, y: -20 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: APPLE_EASE }}
          className="hidden sm:block absolute top-3 left-0 sm:left-1 w-[230px]"
        >
          <motion.div
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
            className="liquid-glass-deep rounded-[20px] p-3.5 border border-white/20"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#35D9FF]/15 text-[#35D9FF] flex items-center justify-center">
                  <GlobeLock className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Phishing Guard
                </span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF5263]/15 text-[#FF5263]">
                88 / 100
              </span>
            </div>
            <div className="text-[11px] font-mono text-slate-500 dark:text-slate-300 truncate bg-slate-900/5 dark:bg-white/5 px-2 py-1 rounded-lg">
              sbi-kyc-verify[.]xyz
            </div>
            <div className="mt-1.5 text-[10px] text-[#FF5263] font-medium">
              Lookalike Brand + Suspicious TLD
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 30, y: -15 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: APPLE_EASE }}
          className="hidden sm:block absolute top-12 right-0 sm:right-1 w-[218px]"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
            className="liquid-glass-deep rounded-[20px] p-3.5 border border-white/20"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded-xl bg-[#20D9A0]/15 text-[#20D9A0] flex items-center justify-center">
                <FileSearch className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-white">
                  APK Inspector
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                  Zero-Execution Static
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-[#FF5263]/15 text-[#FF5263]">
                ACCESSIBILITY
              </span>
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-[#FFB84D]/15 text-[#FFB84D]">
                READ_SMS
              </span>
            </div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: -24, y: 20 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.42, ease: APPLE_EASE }}
          className="hidden sm:block absolute bottom-7 left-0 sm:left-2 w-[240px]"
        >
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 5.8, repeat: Infinity, ease: "easeInOut" }}
            className="liquid-glass-deep rounded-[20px] p-3.5 border border-[#9B8CFF]/30"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-xl bg-[#9B8CFF]/15 text-[#9B8CFF] flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Digital Arrest NLP
                </span>
              </div>
              <span className="text-[10px] font-semibold text-[#20D9A0]">1930 Ready</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              Flagged:{" "}
              <span className="bg-[#FF5263]/20 text-[#FF5263] px-1 rounded">
                "Stay on Skype • CBI Warrant"
              </span>
            </p>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 24, y: 24 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.7, delay: 0.55, ease: APPLE_EASE }}
          className="hidden sm:block absolute bottom-2 right-0 sm:right-2 w-[224px]"
        >
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
            className="liquid-glass-deep rounded-[20px] p-3 border border-[#35D9FF]/30"
          >
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#35D9FF] to-[#9B8CFF] text-[#080D1B] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                  CyberShield AI <Sparkles className="w-3 h-3 text-[#35D9FF]" />
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-300 truncate">
                  "Never pay to verify innocence."
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Mobile Clean 2x2 Glass Card Grid (< sm) */}
      <div className="grid grid-cols-2 gap-2.5 w-full sm:hidden">
        <div className="liquid-glass-deep rounded-[18px] p-3 space-y-1">
          <div className="flex items-center justify-between">
            <GlobeLock className="w-4 h-4 text-[#35D9FF]" />
            <span className="text-[10px] font-bold text-[#FF5263]">88/100</span>
          </div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white">Phishing Guard</div>
          <div className="text-[10px] font-mono text-slate-400 truncate">sbi-kyc[.]xyz</div>
        </div>
        <div className="liquid-glass-deep rounded-[18px] p-3 space-y-1">
          <div className="flex items-center justify-between">
            <ShieldAlert className="w-4 h-4 text-[#9B8CFF]" />
            <span className="text-[10px] font-bold text-[#20D9A0]">1930 SOS</span>
          </div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white">Digital Arrest</div>
          <div className="text-[10px] text-slate-400 truncate">CBI Impersonation</div>
        </div>
        <div className="liquid-glass-deep rounded-[18px] p-3 space-y-1">
          <div className="flex items-center justify-between">
            <FileSearch className="w-4 h-4 text-[#20D9A0]" />
            <span className="text-[10px] font-bold text-[#FFB84D]">Static</span>
          </div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white">APK Scanner</div>
          <div className="text-[10px] text-slate-400 truncate">SMS + Accessibility</div>
        </div>
        <div className="liquid-glass-deep rounded-[18px] p-3 space-y-1">
          <div className="flex items-center justify-between">
            <Bot className="w-4 h-4 text-[#35D9FF]" />
            <Sparkles className="w-3.5 h-3.5 text-[#9B8CFF]" />
          </div>
          <div className="text-xs font-semibold text-slate-900 dark:text-white">CyberShield AI</div>
          <div className="text-[10px] text-slate-400 truncate">24/7 Cyber Guide</div>
        </div>
      </div>
    </div>
  );
}
