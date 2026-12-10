import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  FileSearch,
  GlobeLock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { APPLE_EASE, GlassButton, GlassCard, RiskBadge } from "../../components/ui/LiquidGlass";

interface OverviewData {
  metrics: {
    total_scans: number;
    safe_urls: number;
    suspicious_threats: number;
    dangerous_threats: number;
    apk_files_analyzed: number;
    security_awareness_score: number;
    contains_sample_data: boolean;
    sample_records_count: number;
  };
  weekly_activity: Array<{
    day: string;
    safe: number;
    suspicious: number;
    dangerous: number;
    total: number;
  }>;
  category_distribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  recent_scans: Array<{
    scan_uid: string;
    category: string;
    target_display: string;
    risk_score: number;
    classification: string;
    is_sample: boolean;
    created_at: string;
  }>;
  alerts: Array<{
    id: number;
    title: string;
    category: string;
    severity: string;
    source_name: string;
    published_date: string;
  }>;
  learning_progress: {
    completed_modules: number;
    total_modules: number;
    percentage: number;
    badges: Array<{
      module_id: number;
      badge_name: string;
      category: string;
    }>;
  };
  recommendations: string[];
}

export function OverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest<OverviewData>("/api/dashboard/overview")
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 pt-2">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 rounded-[22px] liquid-glass glass-shimmer" />
          ))}
        </div>
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 h-80 rounded-[24px] liquid-glass glass-shimmer" />
          <div className="lg:col-span-4 h-80 rounded-[24px] liquid-glass glass-shimmer" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const kpis = [
    {
      label: "Total Scans",
      value: data.metrics.total_scans,
      icon: Activity,
      color: "#35D9FF",
    },
    {
      label: "Safe URLs",
      value: data.metrics.safe_urls,
      icon: CheckCircle2,
      color: "#20D9A0",
    },
    {
      label: "Suspicious Threats",
      value: data.metrics.suspicious_threats,
      icon: AlertTriangle,
      color: "#FFB84D",
    },
    {
      label: "Dangerous Threats",
      value: data.metrics.dangerous_threats,
      icon: ShieldAlert,
      color: "#FF5263",
    },
    {
      label: "APK Files Analyzed",
      value: data.metrics.apk_files_analyzed,
      icon: FileSearch,
      color: "#9B8CFF",
    },
    {
      label: "Awareness Score",
      value: `${data.metrics.security_awareness_score}%`,
      icon: ShieldCheck,
      color: "#20D9A0",
    },
  ];

  const hasPieData = data.category_distribution.some((d) => d.value > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      {/* Header + Quick Launchers */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Security Command Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time database telemetry across your scans, learning progress, and threat alerts.
            {data.metrics.contains_sample_data && (
              <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FFB84D]/15 text-[#D98200] dark:text-[#FFB84D]">
                Includes {data.metrics.sample_records_count} clearly labeled sample demo records
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <GlassButton size="sm" onClick={() => navigate("/dashboard/phishing")}>
            <GlobeLock className="w-3.5 h-3.5" /> Scan URL
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => navigate("/dashboard/digital-arrest")}
          >
            <ShieldAlert className="w-3.5 h-3.5" /> Check Scam Text
          </GlassButton>
          <GlassButton
            size="sm"
            variant="secondary"
            onClick={() => navigate("/dashboard/apk")}
          >
            <FileSearch className="w-3.5 h-3.5" /> Scan APK
          </GlassButton>
        </div>
      </div>

      {/* 6 Glass KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <GlassCard key={kpi.label} hoverLift className="p-4 flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </span>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${kpi.color}1E`, color: kpi.color }}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {kpi.value}
              </div>
            </GlassCard>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-8 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Scanning Activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily scans grouped by risk classification over the last 7 days
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weekly_activity}>
                <defs>
                  <linearGradient id="gradSafe" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#20D9A0" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#20D9A0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradDanger" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF5263" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#FF5263" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(16, 26, 48, 0.92)",
                    borderColor: "rgba(255,255,255,0.15)",
                    borderRadius: "14px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="safe"
                  name="Safe"
                  stroke="#20D9A0"
                  fill="url(#gradSafe)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="suspicious"
                  name="Suspicious"
                  stroke="#FFB84D"
                  fill="none"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="dangerous"
                  name="Dangerous"
                  stroke="#FF5263"
                  fill="url(#gradDanger)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Threat Category Distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Breakdown across Phishing, Digital Arrest, and APK tools
            </p>
          </div>

          <div className="h-52 w-full">
            {hasPieData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.category_distribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    {data.category_distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(16, 26, 48, 0.92)",
                      borderColor: "rgba(255,255,255,0.15)",
                      borderRadius: "14px",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Run your first scan to populate category stats.
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            {data.category_distribution.map((c) => (
              <div key={c.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.name}
                </span>
                <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                  {c.value}
                </span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Recent Scans + Recommendations + Learning Badges */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Recent Scanning Activity */}
        <GlassCard className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Scanning Activity
            </h2>
            <button
              onClick={() => navigate("/dashboard/history")}
              className="text-xs font-semibold text-[#35D9FF] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data.recent_scans.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No scans recorded yet. Start with Phishing, Digital Arrest, or APK Scanner!
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recent_scans.map((scan) => (
                <div
                  key={scan.scan_uid}
                  onClick={() => navigate("/dashboard/history")}
                  className="p-3.5 rounded-[18px] bg-slate-900/4 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 hover:border-[#35D9FF]/35 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono text-[#35D9FF] font-semibold">
                        {scan.scan_uid}
                      </span>
                      <span className="text-[11px] uppercase tracking-wider text-slate-400">
                        {scan.category.replace("_", " ")}
                      </span>
                      {scan.is_sample && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFB84D]/15 text-[#FFB84D] font-semibold">
                          Sample
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate mt-0.5">
                      {scan.target_display}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-slate-300">
                      {scan.risk_score}/100
                    </span>
                    <RiskBadge classification={scan.classification} size="sm" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* Learning Progress, Badges, Alerts & Recommendations */}
        <div className="lg:col-span-5 space-y-5">
          <GlassCard className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Learning Progress &amp; Badges
              </h2>
              <span className="text-xs font-bold text-[#20D9A0] tabular-nums">
                {data.learning_progress.completed_modules}/{data.learning_progress.total_modules} Modules
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${data.learning_progress.percentage}%` }}
                transition={{ duration: 0.7, ease: APPLE_EASE }}
                className="h-full rounded-full bg-gradient-to-r from-[#35D9FF] to-[#20D9A0]"
              />
            </div>

            {data.learning_progress.badges.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {data.learning_progress.badges.map((b) => (
                  <span
                    key={b.module_id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#9B8CFF]/15 text-[#9B8CFF] border border-[#9B8CFF]/30"
                  >
                    <Award className="w-3.5 h-3.5" /> {b.badge_name}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete quizzes in the Learning Center to unlock achievement badges!
              </p>
            )}

            <GlassButton
              variant="secondary"
              size="sm"
              onClick={() => navigate("/dashboard/learning")}
              className="w-full"
            >
              Continue Learning Center <ArrowRight className="w-3.5 h-3.5" />
            </GlassButton>
          </GlassCard>

          <GlassCard className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#35D9FF]" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Personalized Security Recommendations
              </h2>
            </div>
            <ul className="space-y-2">
              {data.recommendations.map((rec) => (
                <li
                  key={rec}
                  className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#20D9A0] shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </GlassCard>
        </div>
      </div>
    </motion.div>
  );
}
