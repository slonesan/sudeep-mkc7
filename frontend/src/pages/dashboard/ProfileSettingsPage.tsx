import React, { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  KeyRound,
  Moon,
  Shield,
  Sun,
  Trash2,
  User,
} from "lucide-react";
import { apiRequest } from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { APPLE_EASE, GlassButton, GlassCard } from "../../components/ui/LiquidGlass";

export function ProfileSettingsPage({ initialTab = "profile" }: { initialTab?: "profile" | "settings" }) {
  const { user, refreshUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || "");
  const [avatarHue, setAvatarHue] = useState(user?.avatar_hue || 195);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [notifyAlerts, setNotifyAlerts] = useState(user?.notify_alerts ?? true);
  const [notifySummary, setNotifySummary] = useState(user?.notify_scan_summary ?? true);
  const [persona, setPersona] = useState(user?.chatbot_persona || "friendly");
  const [contextAware, setContextAware] = useState(user?.chatbot_context_aware ?? true);
  const [saveChat, setSaveChat] = useState(user?.save_chat_history ?? true);
  const [maskUrls, setMaskUrls] = useState(user?.mask_history_urls ?? true);

  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ full_name: fullName, avatar_hue: avatarHue }),
      });
      await refreshUser();
      pushToast("Profile updated", "success");
    } catch (err: any) {
      pushToast("Update failed", "error", err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest("/api/auth/password", {
        method: "PUT",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setCurrentPassword("");
      setNewPassword("");
      pushToast("Password updated securely", "success");
    } catch (err: any) {
      pushToast("Password change failed", "error", err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      await apiRequest("/api/auth/preferences", {
        method: "PUT",
        body: JSON.stringify({
          theme_preference: theme,
          notify_alerts: notifyAlerts,
          notify_scan_summary: notifySummary,
          chatbot_persona: persona,
          chatbot_context_aware: contextAware,
          save_chat_history: saveChat,
          mask_history_urls: maskUrls,
        }),
      });
      await refreshUser();
      pushToast("Preferences saved", "success");
    } catch (err: any) {
      pushToast("Could not save preferences", "error", err?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleClearScans = async () => {
    try {
      await apiRequest("/api/scans", { method: "DELETE" });
      pushToast("Scan history cleared", "success");
    } catch (err: any) {
      pushToast("Failed to clear scans", "error", err?.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Permanently delete your account and all scan history?")) return;
    try {
      await apiRequest("/api/auth/account", { method: "DELETE" });
      await logout();
      pushToast("Account deleted", "info");
      navigate("/");
    } catch (err: any) {
      pushToast("Could not delete account", "error", err?.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div>
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#35D9FF]">
          Account &amp; Privacy Controls
        </span>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
          {initialTab === "profile" ? "User Profile & Security" : "Platform Settings"}
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Profile Details */}
        <GlassCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#35D9FF]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Profile Information
            </h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-lg"
                style={{
                  background: `linear-gradient(135deg, hsl(${avatarHue}, 85%, 52%), #9B8CFF)`,
                }}
              >
                {fullName?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Avatar Accent Hue ({avatarHue}°)
                </label>
                <input
                  type="range"
                  min={160}
                  max={320}
                  value={avatarHue}
                  onChange={(e) => setAvatarHue(Number(e.target.value))}
                  className="w-full accent-[#35D9FF]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[14px] bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ""}
                className="w-full px-4 py-2.5 rounded-[14px] bg-slate-900/5 dark:bg-white/4 border border-slate-900/10 dark:border-white/10 text-sm text-slate-500"
              />
            </div>

            <GlassButton type="submit" disabled={saving}>
              Save Profile
            </GlassButton>
          </form>
        </GlassCard>

        {/* Change Password */}
        <GlassCard className="lg:col-span-6 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-[#9B8CFF]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Change Password
            </h2>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[14px] bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                New Password (min 8 chars, letters &amp; numbers)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-[14px] bg-white/75 dark:bg-white/7 border border-slate-900/10 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <GlassButton type="submit" disabled={saving} variant="secondary">
              Update Password
            </GlassButton>
          </form>
        </GlassCard>

        {/* Theme, Chatbot & Privacy Preferences */}
        <GlassCard className="lg:col-span-7 p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Bot className="w-5 h-5 text-[#20D9A0]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Theme, AI Assistant &amp; Privacy Preferences
            </h2>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  Appearance Theme
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Switch between Liquid Glass Dark &amp; Light mode
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    theme === "dark"
                      ? "bg-[#35D9FF] text-[#080D1B]"
                      : "liquid-glass text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" /> Dark
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                    theme === "light"
                      ? "bg-[#35D9FF] text-[#080D1B]"
                      : "liquid-glass text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" /> Light
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">
                  CyberShield AI Tone
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Adjust explanation style across assistant conversations
                </div>
              </div>
              <select
                value={persona}
                onChange={(e) => setPersona(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-white/75 dark:bg-[#101A30] border border-slate-900/10 dark:border-white/15 text-xs font-semibold text-slate-900 dark:text-white"
              >
                <option value="friendly">Beginner-Friendly</option>
                <option value="concise">Concise</option>
                <option value="technical">Technical Analyst</option>
              </select>
            </div>

            {[
              [
                "Security Alert Notifications",
                "Highlight newly published critical CERT-In & I4C advisories",
                notifyAlerts,
                setNotifyAlerts,
              ],
              [
                "Context-Aware AI Guidance",
                "Allow CyberShield AI to read your active scanner page context",
                contextAware,
                setContextAware,
              ],
              [
                "Persist AI Chat History",
                "Save assistant sessions in your encrypted account database",
                saveChat,
                setSaveChat,
              ],
              [
                "Mask URLs & Snippets in History",
                "Conceal sensitive query parameters inside scan history tables",
                maskUrls,
                setMaskUrls,
              ],
            ].map(([label, desc, val, setter]: any) => (
              <label
                key={label}
                className="flex items-center justify-between gap-4 cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={val}
                  onChange={(e) => setter(e.target.checked)}
                  className="w-4 h-4 accent-[#35D9FF]"
                />
              </label>
            ))}

            <GlassButton onClick={handleSavePreferences} disabled={saving}>
              Save Preferences
            </GlassButton>
          </div>
        </GlassCard>

        {/* Data & Danger Zone */}
        <GlassCard className="lg:col-span-5 p-6 space-y-5 border-[#FF5263]/25">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#FF5263]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Data Privacy &amp; Account Controls
            </h2>
          </div>

          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              Remove all stored scan telemetry from your account or permanently delete
              your CyberShield profile.
            </p>
            <div className="flex flex-col gap-2.5 pt-2">
              <GlassButton variant="secondary" size="sm" onClick={handleClearScans}>
                <Trash2 className="w-3.5 h-3.5" /> Clear My Scan History
              </GlassButton>
              <GlassButton variant="danger" size="sm" onClick={handleDeleteAccount}>
                <Trash2 className="w-3.5 h-3.5" /> Permanently Delete Account
              </GlassButton>
            </div>
          </div>
        </GlassCard>
      </div>
    </motion.div>
  );
}
