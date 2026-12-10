import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { apiRequest } from "../lib/api";
import { APPLE_EASE, CyberLogo, GlassButton, GlassCard } from "../components/ui/LiquidGlass";

type AuthMode = "login" | "register" | "forgot" | "reset";

export function AuthPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = (searchParams.get("mode") as AuthMode) || "login";
  const redirectTarget = searchParams.get("redirect") || "/dashboard";

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [devResetInfo, setDevResetInfo] = useState<string | null>(null);

  const { login, register, user } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const m = searchParams.get("mode") as AuthMode;
    if (m && ["login", "register", "forgot", "reset"].includes(m)) {
      setMode(m);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  useEffect(() => {
    apiRequest<{ enabled: boolean }>("/api/auth/google/status")
      .then((res) => setGoogleEnabled(Boolean(res.enabled)))
      .catch(() => setGoogleEnabled(false));
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setSearchParams((prev) => {
      prev.set("mode", next);
      return prev;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
        pushToast("Welcome back to CyberShield", "success");
        navigate(redirectTarget, { replace: true });
      } else if (mode === "register") {
        await register(fullName, email, password);
        pushToast("Account created securely", "success");
        navigate(redirectTarget, { replace: true });
      } else if (mode === "forgot") {
        const res = await apiRequest<{
          message: string;
          dev_reset_token?: string;
          dev_notice?: string;
        }>("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        pushToast("Reset instructions issued", "info", res.message);
        if (res.dev_reset_token) {
          setResetToken(res.dev_reset_token);
          setDevResetInfo(res.dev_notice || "Local development reset token populated.");
          switchMode("reset");
        }
      } else if (mode === "reset") {
        await apiRequest("/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token: resetToken, new_password: password }),
        });
        pushToast("Password updated", "success", "Sign in with your new password.");
        setPassword("");
        switchMode("login");
      }
    } catch (err: any) {
      pushToast("Authentication failed", "error", err?.message || "Please verify your details.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, demoPwd: string, label: string) => {
    setSubmitting(true);
    try {
      await login(demoEmail, demoPwd);
      pushToast(`Signed in as ${label}`, "success");
      navigate(demoEmail.startsWith("admin") ? "/dashboard/admin" : redirectTarget, {
        replace: true,
      });
    } catch (err: any) {
      pushToast("Demo sign-in failed", "error", err?.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#35D9FF]/15 blur-[110px]" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-[#9B8CFF]/15 blur-[110px]" />
        <div className="absolute inset-0 spatial-grid opacity-55" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: APPLE_EASE }}
        className="w-full max-w-md space-y-5"
      >
        <div className="flex items-center justify-between">
          <Link to="/">
            <CyberLogo size={36} />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-300 hover:text-[#35D9FF]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </Link>
        </div>

        <GlassCard deep className="p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {mode === "login" && "Sign in to CyberShield"}
              {mode === "register" && "Create your CyberShield account"}
              {mode === "forgot" && "Reset your password"}
              {mode === "reset" && "Choose a new password"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {mode === "login" &&
                "Access protected scanners, saved PDF reports, and personalized learning progress."}
              {mode === "register" &&
                "Passwords are bcrypt-hashed with secure JWT session management."}
              {mode === "forgot" &&
                "Enter your email to generate a time-limited recovery token."}
              {mode === "reset" && "Enter the reset token and your new strong password."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[16px] bg-white/70 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
                  />
                </div>
              </div>
            )}

            {mode !== "reset" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[16px] bg-white/70 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
                  />
                </div>
              </div>
            )}

            {mode === "reset" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Reset Token
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste recovery token"
                    className="w-full pl-10 pr-4 py-2.5 rounded-[16px] bg-white/70 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
                  />
                </div>
                {devResetInfo && (
                  <p className="text-[11px] text-[#35D9FF]">{devResetInfo}</p>
                )}
              </div>
            )}

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {mode === "reset" ? "New Password" : "Password"}
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-medium text-[#35D9FF] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "login" ? 1 : 8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "login" ? "Enter your password" : "Min 8 chars, letters & numbers"
                    }
                    className="w-full pl-10 pr-11 py-2.5 rounded-[16px] bg-white/70 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#35D9FF]/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <GlassButton type="submit" disabled={submitting} className="w-full">
              {submitting
                ? "Verifying..."
                : mode === "login"
                ? "Sign In"
                : mode === "register"
                ? "Create Account"
                : mode === "forgot"
                ? "Issue Reset Token"
                : "Update Password"}
              <ArrowRight className="w-4 h-4" />
            </GlassButton>
          </form>

          {googleEnabled && (mode === "login" || mode === "register") && (
            <div className="pt-1">
              <GlassButton variant="secondary" className="w-full">
                Continue with Google
              </GlassButton>
            </div>
          )}

          {/* Quick Demo Evaluators Access */}
          {(mode === "login" || mode === "register") && (
            <div className="pt-4 border-t border-slate-900/10 dark:border-white/10 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#35D9FF]" /> Quick Demo Accounts
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    handleDemoLogin("demo@cybershield.ai", "CyberDemo@2026", "Demo User")
                  }
                  className="px-3 py-2 rounded-[14px] text-xs font-semibold liquid-glass hover:border-[#35D9FF]/45 text-slate-800 dark:text-white transition-all cursor-pointer"
                >
                  Demo User Login
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() =>
                    handleDemoLogin("admin@cybershield.ai", "AdminShield@2026", "Admin")
                  }
                  className="px-3 py-2 rounded-[14px] text-xs font-semibold liquid-glass hover:border-[#9B8CFF]/45 text-slate-800 dark:text-white transition-all cursor-pointer"
                >
                  Admin Demo Login
                </button>
              </div>
            </div>
          )}

          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === "login" ? (
              <>
                New to CyberShield?{" "}
                <button
                  onClick={() => switchMode("register")}
                  className="font-semibold text-[#35D9FF] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  onClick={() => switchMode("login")}
                  className="font-semibold text-[#35D9FF] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </div>
        </GlassCard>

        <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#20D9A0]" />
          <span>Protected by bcrypt hashing &amp; JWT session isolation</span>
        </div>
      </motion.div>
    </div>
  );
}
