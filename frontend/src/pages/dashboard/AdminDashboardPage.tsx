import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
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
  Bell,
  BookOpen,
  Plus,
  ShieldAlert,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import { APPLE_EASE, cn, GlassButton, GlassCard } from "../../components/ui/LiquidGlass";

export function AdminDashboardPage() {
  const [tab, setTab] = useState<"analytics" | "users" | "content" | "alerts">("analytics");
  const [overview, setOverview] = useState<any | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const { pushToast } = useToast();

  // Form states
  const [alertTitle, setAlertTitle] = useState("");
  const [alertCategory, setAlertCategory] = useState("Phishing");
  const [alertSeverity, setAlertSeverity] = useState("High");
  const [alertSource, setAlertSource] = useState("CERT-In Advisory");
  const [alertSummary, setAlertSummary] = useState("");

  const [quizModuleId, setQuizModuleId] = useState<number>(1);
  const [quizQuestion, setQuizQuestion] = useState("");
  const [quizOpts, setQuizOpts] = useState(["Option A", "Option B", "Option C", "Option D"]);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizExplanation, setQuizExplanation] = useState("");

  const loadAll = async () => {
    try {
      const [ov, us, md, qz, al] = await Promise.all([
        apiRequest("/api/admin/overview"),
        apiRequest("/api/admin/users"),
        apiRequest("/api/learning/modules"),
        apiRequest("/api/admin/quizzes"),
        apiRequest("/api/alerts"),
      ]);
      setOverview(ov);
      setUsers(us.items || []);
      setModules(md.items || []);
      if (md.items?.length) setQuizModuleId(md.items[0].id);
      setQuizzes(qz.items || []);
      setAlerts(al.items || []);
    } catch (err: any) {
      pushToast("Admin fetch error", "error", err?.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleUserActive = async (u: any) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      pushToast(`Updated ${u.full_name}`, "success");
      loadAll();
    } catch (err: any) {
      pushToast("Update failed", "error", err?.message);
    }
  };

  const toggleUserRole = async (u: any) => {
    try {
      await apiRequest(`/api/admin/users/${u.id}`, {
        method: "PATCH",
        body: JSON.stringify({ role: u.role === "admin" ? "user" : "admin" }),
      });
      pushToast(`Updated role for ${u.full_name}`, "success");
      loadAll();
    } catch (err: any) {
      pushToast("Role update failed", "error", err?.message);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/admin/alerts", {
        method: "POST",
        body: JSON.stringify({
          title: alertTitle,
          category: alertCategory,
          severity: alertSeverity,
          source_name: alertSource,
          source_url: "https://cybercrime.gov.in/",
          published_date: new Date().toISOString().slice(0, 10),
          summary: alertSummary,
          recommendations: ["Verify independently before clicking or paying."],
        }),
      });
      setAlertTitle("");
      setAlertSummary("");
      pushToast("Security alert published", "success");
      loadAll();
    } catch (err: any) {
      pushToast("Failed to create alert", "error", err?.message);
    }
  };

  const handleDeleteAlert = async (id: number) => {
    try {
      await apiRequest(`/api/admin/alerts/${id}`, { method: "DELETE" });
      pushToast("Alert removed", "success");
      loadAll();
    } catch (err: any) {
      pushToast("Delete failed", "error", err?.message);
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest("/api/admin/quizzes", {
        method: "POST",
        body: JSON.stringify({
          module_id: quizModuleId,
          question: quizQuestion,
          options: quizOpts,
          correct_index: quizCorrect,
          explanation: quizExplanation,
        }),
      });
      setQuizQuestion("");
      setQuizExplanation("");
      pushToast("Quiz question added", "success");
      loadAll();
    } catch (err: any) {
      pushToast("Failed to add quiz", "error", err?.message);
    }
  };

  const handleDeleteQuiz = async (id: number) => {
    try {
      await apiRequest(`/api/admin/quizzes/${id}`, { method: "DELETE" });
      pushToast("Quiz question deleted", "success");
      loadAll();
    } catch (err: any) {
      pushToast("Delete failed", "error", err?.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#9B8CFF]">
            Role-Based Governance Console
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Admin Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["analytics", "Analytics", Activity],
            ["users", "Users", Users],
            ["content", "Learning & Quizzes", BookOpen],
            ["alerts", "Threat Alerts", Bell],
          ].map(([key, label, Icon]: any) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "px-3.5 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer",
                tab === key
                  ? "bg-gradient-to-r from-[#35D9FF] to-[#9B8CFF] text-[#080D1B]"
                  : "liquid-glass text-slate-600 dark:text-slate-300"
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ["Total Users", overview.metrics.total_users, Users, "#35D9FF"],
            ["Total Scans", overview.metrics.total_scans, Activity, "#20D9A0"],
            ["Dangerous Detected", overview.metrics.dangerous_detected, ShieldAlert, "#FF5263"],
            ["Learning Modules", overview.metrics.learning_modules, BookOpen, "#9B8CFF"],
          ].map(([label, val, Icon, color]: any) => (
            <GlassCard key={label} className="p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
                <div className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-1">
                  {val}
                </div>
              </div>
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `${color}1F`, color }}
              >
                <Icon className="w-5 h-5" />
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* TAB: ANALYTICS */}
      {tab === "analytics" && overview && (
        <div className="grid lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-7 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Most Common Threat Categories
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overview.category_breakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(16, 26, 48, 0.92)",
                      borderColor: "rgba(255,255,255,0.15)",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                  />
                  <Bar dataKey="count" fill="#35D9FF" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-5 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Classification Breakdown
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={overview.classification_breakdown}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {overview.classification_breakdown.map((entry: any) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(16, 26, 48, 0.92)",
                      borderColor: "rgba(255,255,255,0.15)",
                      borderRadius: "12px",
                      color: "#fff",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB: USERS */}
      {tab === "users" && (
        <GlassCard className="p-5 space-y-3 overflow-x-auto">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <UserCog className="w-4 h-4 text-[#35D9FF]" /> User Management
          </h2>
          <div className="space-y-2.5">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-3.5 rounded-[18px] bg-slate-900/4 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {u.full_name}{" "}
                    <span className="text-xs font-normal text-slate-400">({u.email})</span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Role: <strong className="uppercase">{u.role}</strong> • Scans:{" "}
                    {u.scan_count} • Status: {u.is_active ? "Active" : "Suspended"}
                  </div>
                </div>
                <div className="flex gap-2">
                  <GlassButton size="sm" variant="secondary" onClick={() => toggleUserRole(u)}>
                    Switch Role
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    variant={u.is_active ? "danger" : "primary"}
                    onClick={() => toggleUserActive(u)}
                  >
                    {u.is_active ? "Deactivate" : "Activate"}
                  </GlassButton>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* TAB: LEARNING & QUIZZES */}
      {tab === "content" && (
        <div className="grid lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#20D9A0]" /> Add Quiz Question
            </h2>
            <form onSubmit={handleCreateQuiz} className="space-y-3 text-xs">
              <select
                value={quizModuleId}
                onChange={(e) => setQuizModuleId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-[#101A30] border border-white/15 text-slate-900 dark:text-white"
              >
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={quizQuestion}
                onChange={(e) => setQuizQuestion(e.target.value)}
                placeholder="Question prompt..."
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
              />
              {quizOpts.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  value={opt}
                  onChange={(e) =>
                    setQuizOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
                />
              ))}
              <select
                value={quizCorrect}
                onChange={(e) => setQuizCorrect(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-[#101A30] border border-white/15 text-slate-900 dark:text-white"
              >
                {[0, 1, 2, 3].map((i) => (
                  <option key={i} value={i}>
                    Correct Option #{i + 1}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={quizExplanation}
                onChange={(e) => setQuizExplanation(e.target.value)}
                placeholder="Explanation shown after submission..."
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
              />
              <GlassButton type="submit" size="sm" className="w-full">
                Create Quiz Question
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 p-6 space-y-3 max-h-[540px] overflow-y-auto">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Managed Quiz Bank ({quizzes.length})
            </h2>
            {quizzes.map((q) => (
              <div
                key={q.id}
                className="p-3.5 rounded-2xl bg-slate-900/4 dark:bg-white/5 border border-white/10 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[#35D9FF]">
                    {q.module_title}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {q.question}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteQuiz(q.id)}
                  className="p-1.5 text-[#FF5263] hover:bg-[#FF5263]/10 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </GlassCard>
        </div>
      )}

      {/* TAB: THREAT ALERTS */}
      {tab === "alerts" && (
        <div className="grid lg:grid-cols-12 gap-5">
          <GlassCard className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#FFB84D]" /> Publish Security Advisory
            </h2>
            <form onSubmit={handleCreateAlert} className="space-y-3 text-xs">
              <input
                type="text"
                required
                value={alertTitle}
                onChange={(e) => setAlertTitle(e.target.value)}
                placeholder="Advisory headline..."
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={alertCategory}
                  onChange={(e) => setAlertCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white/75 dark:bg-[#101A30] border border-white/15 text-slate-900 dark:text-white"
                >
                  <option>Phishing</option>
                  <option>Digital Arrest</option>
                  <option>Android Malware</option>
                  <option>UPI Fraud</option>
                  <option>Government Advisory</option>
                </select>
                <select
                  value={alertSeverity}
                  onChange={(e) => setAlertSeverity(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white/75 dark:bg-[#101A30] border border-white/15 text-slate-900 dark:text-white"
                >
                  <option>Critical</option>
                  <option>High</option>
                  <option>Moderate</option>
                  <option>Advisory</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={alertSource}
                onChange={(e) => setAlertSource(e.target.value)}
                placeholder="Verified source name"
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
              />
              <textarea
                rows={4}
                required
                value={alertSummary}
                onChange={(e) => setAlertSummary(e.target.value)}
                placeholder="Advisory summary..."
                className="w-full px-3 py-2 rounded-xl bg-white/75 dark:bg-white/7 border border-white/15 text-slate-900 dark:text-white"
              />
              <GlassButton type="submit" size="sm" className="w-full">
                Publish Alert
              </GlassButton>
            </form>
          </GlassCard>

          <GlassCard className="lg:col-span-7 p-6 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Active Alerts ({alerts.length})
            </h2>
            {alerts.map((a) => (
              <div
                key={a.id}
                className="p-3.5 rounded-2xl bg-slate-900/4 dark:bg-white/5 border border-white/10 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="text-[11px] font-semibold text-[#FFB84D]">
                    {a.severity} • {a.category} • {a.published_date}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {a.title}
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteAlert(a.id)}
                  className="p-1.5 text-[#FF5263] hover:bg-[#FF5263]/10 rounded-xl cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </GlassCard>
        </div>
      )}
    </motion.div>
  );
}
