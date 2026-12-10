import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: Array<string | undefined | null | false>) {
  return twMerge(clsx(inputs));
}

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export function CyberLogo({
  size = 36,
  withText = true,
  className,
}: {
  size?: number;
  withText?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div
        className="relative flex items-center justify-center rounded-[14px] p-1.5 bg-gradient-to-br from-[#35D9FF]/25 via-[#9B8CFF]/20 to-[#20D9A0]/20 border border-white/25 shadow-[0_8px_20px_rgba(53,217,255,0.22)]"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 36 36" fill="none" className="w-full h-full">
          <defs>
            <linearGradient id="csShieldGrad" x1="4" y1="3" x2="32" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#35D9FF" />
              <stop offset="55%" stopColor="#9B8CFF" />
              <stop offset="100%" stopColor="#20D9A0" />
            </linearGradient>
          </defs>
          <path
            d="M18 3.2L6.2 8.1v8.7c0 7.7 5.1 14.5 11.8 16.5 6.7-2 11.8-8.8 11.8-16.5V8.1L18 3.2z"
            fill="url(#csShieldGrad)"
            fillOpacity="0.22"
            stroke="url(#csShieldGrad)"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M13.3 18.2l3.1 3.2 6.6-6.9"
            stroke="#35D9FF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {withText && (
        <div className="flex flex-col leading-none">
          <span className="text-[16px] font-bold tracking-tight text-slate-900 dark:text-white">
            Cyber<span className="text-[#35D9FF]">Shield</span>
          </span>
          <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400 mt-0.5">
            AI Defense
          </span>
        </div>
      )}
    </div>
  );
}

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  deep?: boolean;
  specular?: boolean;
  hoverLift?: boolean;
}

export function GlassCard({
  children,
  className,
  deep = false,
  specular = true,
  hoverLift = false,
  onPointerMove,
  ...props
}: GlassCardProps) {
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (specular) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
    }
    onPointerMove?.(e);
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      className={cn(
        deep ? "liquid-glass-deep" : "liquid-glass",
        specular && "glass-specular",
        "rounded-[24px] transition-all duration-300 ease-out",
        hoverLift && "hover:-translate-y-1 hover:border-white/30",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function GlassButton({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: GlassButtonProps) {
  const sizeClasses = {
    sm: "px-3.5 py-2 text-xs rounded-[14px]",
    md: "px-5 py-2.5 text-sm rounded-[18px]",
    lg: "px-7 py-3.5 text-base rounded-[20px]",
  }[size];

  const variantClasses = {
    primary:
      "bg-gradient-to-r from-[#35D9FF] via-[#66BFFF] to-[#9B8CFF] text-[#050A17] font-semibold shadow-[0_12px_30px_-8px_rgba(53,217,255,0.55),inset_0_1px_0_rgba(255,255,255,0.65)] hover:brightness-105",
    secondary:
      "liquid-glass text-slate-900 dark:text-white font-medium hover:bg-white/20 dark:hover:bg-white/12",
    ghost:
      "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/8 font-medium",
    danger:
      "bg-gradient-to-r from-[#FF5263] to-[#FF7B6B] text-white font-semibold shadow-[0_12px_28px_-8px_rgba(255,82,99,0.55),inset_0_1px_0_rgba(255,255,255,0.45)] hover:brightness-105",
  }[variant];

  return (
    <motion.button
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.975 }}
      transition={{ type: "spring", stiffness: 450, damping: 28 }}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer select-none",
        sizeClasses,
        variantClasses,
        className
      )}
      {...(props as any)}
    >
      {children}
    </motion.button>
  );
}

export function RiskBadge({
  classification,
  size = "md",
}: {
  classification: string;
  size?: "sm" | "md";
}) {
  const norm = classification.toLowerCase();
  const styles =
    norm === "dangerous" || norm === "critical" || norm === "high"
      ? "bg-[#FF5263]/15 text-[#FF5263] border-[#FF5263]/35"
      : norm === "suspicious" || norm === "moderate"
      ? "bg-[#FFB84D]/15 text-[#D98200] dark:text-[#FFB84D] border-[#FFB84D]/35"
      : "bg-[#20D9A0]/15 text-[#0F9D70] dark:text-[#20D9A0] border-[#20D9A0]/35";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide",
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        styles
      )}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full",
          norm === "dangerous" || norm === "critical" || norm === "high"
            ? "bg-[#FF5263]"
            : norm === "suspicious" || norm === "moderate"
            ? "bg-[#FFB84D]"
            : "bg-[#20D9A0]"
        )}
      />
      {classification}
    </span>
  );
}

export function RiskScoreRing({
  score,
  classification,
  size = 128,
}: {
  score: number;
  classification: string;
  size?: number;
}) {
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    classification === "Dangerous"
      ? "#FF5263"
      : classification === "Suspicious"
      ? "#FFB84D"
      : "#20D9A0";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-white/10"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: APPLE_EASE }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
          {clamped}
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Risk / 100
        </span>
      </div>
    </div>
  );
}

export function AnimatedCounter({
  value,
  suffix = "",
  prefix = "",
}: {
  value: number;
  suffix?: string;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const duration = 1100;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function MotionReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: APPLE_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
