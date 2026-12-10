import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { APPLE_EASE, cn, GlassButton, GlassCard } from "../../components/ui/LiquidGlass";

interface ModuleSummary {
  id: number;
  slug: string;
  title: string;
  category: string;
  level: string;
  duration_minutes: number;
  summary: string;
  badge_name: string;
  question_count: number;
  progress: {
    lesson_completed: boolean;
    quiz_score: number;
    quiz_total: number;
    passed: boolean;
    badge_earned: boolean;
  };
}

interface ModuleDetail {
  id: number;
  title: string;
  category: string;
  level: string;
  summary: string;
  content_markdown: string;
  real_world_example: string;
  key_takeaways: string[];
  badge_name: string;
  questions: Array<{
    id: number;
    question: string;
    options: string[];
  }>;
}

export function LearningCenterPage() {
  const [modules, setModules] = useState<ModuleSummary[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedLevel, setSelectedLevel] = useState("all");
  const [loading, setLoading] = useState(true);

  const [activeModule, setActiveModule] = useState<ModuleDetail | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizResult, setQuizResult] = useState<any | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { user, refreshUser } = useAuth();
  const { pushToast } = useToast();

  const loadModules = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        categories: string[];
        items: ModuleSummary[];
      }>("/api/learning/modules");
      setCategories(res.categories || []);
      setModules(res.items || []);
    } catch (err: any) {
      pushToast("Could not load learning modules", "error", err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, []);

  const openModule = async (id: number) => {
    try {
      const detail = await apiRequest<ModuleDetail>(`/api/learning/modules/${id}`);
      setActiveModule(detail);
      setAnswers({});
      setQuizResult(null);
    } catch (err: any) {
      pushToast("Failed to load lesson", "error", err?.message);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeModule) return;
    const answerList = activeModule.questions.map((q, idx) => answers[idx] ?? -1);
    if (answerList.some((a) => a < 0)) {
      pushToast("Please answer every quiz question before submitting", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest("/api/learning/quiz/submit", {
        method: "POST",
        body: JSON.stringify({
          module_id: activeModule.id,
          answers: answerList,
        }),
      });
      setQuizResult(res);
      await refreshUser();
      await loadModules();
      pushToast(
        res.passed
          ? `Badge Unlocked: ${res.badge_name}!`
          : "Quiz graded — review explanations below",
        res.passed ? "success" : "info"
      );
    } catch (err: any) {
      pushToast("Quiz submission failed", "error", err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = modules.filter((m) => {
    const catOk = selectedCategory === "all" || m.category === selectedCategory;
    const lvlOk = selectedLevel === "all" || m.level === selectedLevel;
    return catOk && lvlOk;
  });

  const earnedBadges = modules.filter((m) => m.progress?.badge_earned);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#35D9FF]">
            Cybersecurity Awareness Academy
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Learning Center &amp; Quizzes
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Interactive lessons, real-world scam examples, and instant-feedback quizzes
            across 10 essential digital safety categories.
          </p>
        </div>

        <GlassCard className="px-4 py-3 flex items-center gap-3 shrink-0">
          <GraduationCap className="w-5 h-5 text-[#20D9A0]" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Awareness Score
            </div>
            <div className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
              {user?.awareness_score ?? 0} / 100
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Earned Badges */}
      {earnedBadges.length > 0 && (
        <GlassCard className="p-4 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mr-1">
            <Award className="w-4 h-4 text-[#9B8CFF]" /> Earned Badges:
          </span>
          {earnedBadges.map((b) => (
            <span
              key={b.id}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-[#9B8CFF]/15 text-[#9B8CFF] border border-[#9B8CFF]/30"
            >
              {b.badge_name}
            </span>
          ))}
        </GlassCard>
      )}

      {/* Filters */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedCategory("all")}
            className={cn(
              "px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer",
              selectedCategory === "all"
                ? "bg-[#35D9FF] text-[#080D1B]"
                : "liquid-glass text-slate-600 dark:text-slate-300"
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer",
                selectedCategory === cat
                  ? "bg-[#35D9FF] text-[#080D1B]"
                  : "liquid-glass text-slate-600 dark:text-slate-300"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "Beginner", "Intermediate", "Advanced"].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={cn(
                "px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer",
                selectedLevel === lvl
                  ? "bg-[#9B8CFF] text-white"
                  : "bg-slate-900/5 dark:bg-white/6 text-slate-600 dark:text-slate-300"
              )}
            >
              {lvl === "all" ? "All Levels" : lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Modules Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-52 rounded-[22px] liquid-glass glass-shimmer" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <GlassCard
              key={m.id}
              hoverLift
              className="p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#35D9FF]/12 text-[#0284c7] dark:text-[#35D9FF]">
                    {m.category}
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {m.level}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                  {m.title}
                </h3>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {m.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {m.duration_minutes}m
                  </span>
                  {m.progress?.passed ? (
                    <span className="inline-flex items-center gap-1 text-[#20D9A0] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                    </span>
                  ) : (
                    <span>{m.question_count} Quiz Qs</span>
                  )}
                </div>

                <GlassButton size="sm" onClick={() => openModule(m.id)}>
                  <BookOpen className="w-3.5 h-3.5" />
                  {m.progress?.passed ? "Review" : "Start"}
                </GlassButton>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Interactive Lesson & Quiz Modal */}
      <AnimatePresence>
        {activeModule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModule(null)}
            className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.26, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-3xl w-full max-h-[88vh] overflow-y-auto liquid-glass-deep rounded-[26px] p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold text-[#35D9FF]">
                    {activeModule.category} • {activeModule.level}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {activeModule.title}
                  </h2>
                </div>
                <button
                  onClick={() => setActiveModule(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Lesson Body */}
              <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                {activeModule.content_markdown}
              </div>

              {/* Real-World Example */}
              <div className="p-4 rounded-[18px] bg-[#FFB84D]/12 border border-[#FFB84D]/30 space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-[#D98200] dark:text-[#FFB84D]">
                  Real-World Scam Example
                </div>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100">
                  {activeModule.real_world_example}
                </p>
              </div>

              {/* Key Takeaways */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Key Takeaways
                </div>
                {activeModule.key_takeaways.map((kt) => (
                  <div
                    key={kt}
                    className="flex items-start gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#20D9A0] shrink-0 mt-0.5" />
                    <span>{kt}</span>
                  </div>
                ))}
              </div>

              {/* Interactive Quiz */}
              <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#9B8CFF]" /> Knowledge Check Quiz
                  </h3>
                  <span className="text-xs text-slate-400">
                    Earn Badge: {activeModule.badge_name}
                  </span>
                </div>

                {activeModule.questions.map((q, qIdx) => {
                  const fb = quizResult?.feedback?.find(
                    (f: any) => f.question_id === q.id
                  );
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-[18px] bg-slate-900/4 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 space-y-3"
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {qIdx + 1}. {q.question}
                      </div>

                      <div className="space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const selected = answers[qIdx] === oIdx;
                          const isCorrectOption = fb && fb.correct_index === oIdx;
                          const isWrongSelected =
                            fb && fb.chosen_index === oIdx && !fb.is_correct;

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(quizResult)}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={cn(
                                "w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border transition-all cursor-pointer flex items-center justify-between gap-2",
                                isCorrectOption
                                  ? "bg-[#20D9A0]/15 border-[#20D9A0]/45 text-slate-900 dark:text-white"
                                  : isWrongSelected
                                  ? "bg-[#FF5263]/15 border-[#FF5263]/45 text-slate-900 dark:text-white"
                                  : selected
                                  ? "bg-[#35D9FF]/18 border-[#35D9FF]/50 text-slate-900 dark:text-white"
                                  : "bg-white/50 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-700 dark:text-slate-300"
                              )}
                            >
                              <span>{opt}</span>
                              {isCorrectOption && (
                                <CheckCircle2 className="w-4 h-4 text-[#20D9A0] shrink-0" />
                              )}
                              {isWrongSelected && (
                                <XCircle className="w-4 h-4 text-[#FF5263] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {fb && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                          <strong>Explanation:</strong> {fb.explanation}
                        </p>
                      )}
                    </div>
                  );
                })}

                {quizResult ? (
                  <div className="p-4 rounded-[18px] bg-[#20D9A0]/12 border border-[#20D9A0]/35 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Score: {quizResult.score}/{quizResult.total} • Awareness Score:{" "}
                      {quizResult.awareness_score}/100
                    </div>
                    <GlassButton size="sm" onClick={() => setActiveModule(null)}>
                      Done
                    </GlassButton>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <GlassButton disabled={submitting} onClick={handleSubmitQuiz}>
                      {submitting ? "Grading..." : "Submit Quiz Answers"}
                    </GlassButton>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
