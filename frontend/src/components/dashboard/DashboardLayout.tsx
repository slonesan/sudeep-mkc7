import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Bell,
  Bot,
  FileSearch,
  FileText,
  GlobeLock,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  User,
  UserCog,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { APPLE_EASE, cn, CyberLogo } from "../ui/LiquidGlass";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/dashboard/phishing", label: "Phishing Scanner", icon: GlobeLock },
  { to: "/dashboard/digital-arrest", label: "Digital Arrest Detector", icon: ShieldAlert },
  { to: "/dashboard/apk", label: "APK Scanner", icon: FileSearch },
  { to: "/dashboard/assistant", label: "AI Cyber Assistant", icon: Bot },
  { to: "/dashboard/awareness", label: "Security Awareness", icon: Bell },
  { to: "/dashboard/learning", label: "Learning Center", icon: GraduationCap },
  { to: "/dashboard/history", label: "Scan History", icon: History },
  { to: "/dashboard/reports", label: "Reports", icon: FileText },
  { to: "/dashboard/profile", label: "Profile", icon: User },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const items =
    user?.role === "admin"
      ? [...NAV_ITEMS, { to: "/dashboard/admin", label: "Admin Console", icon: UserCog }]
      : NAV_ITEMS;

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const renderNavLinks = (onItemClick?: () => void) => (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onItemClick}
            className={({ isActive }) =>
              cn(
                "relative flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-sm font-medium transition-colors",
                isActive
                  ? "text-slate-900 dark:text-white font-semibold"
                  : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/6"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="dashboardSidebarPill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-[16px] bg-gradient-to-r from-[#35D9FF]/20 to-[#9B8CFF]/15 border border-[#35D9FF]/35 -z-10"
                  />
                )}
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0",
                    isActive ? "text-[#35D9FF]" : "text-slate-400 dark:text-slate-400"
                  )}
                />
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen relative flex">
      {/* Subtle Ambient Background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-[#35D9FF]/12 blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[460px] h-[460px] rounded-full bg-[#9B8CFF]/12 blur-[120px]" />
        <div className="absolute inset-0 spatial-grid opacity-45" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 xl:w-72 shrink-0 p-4 sticky top-0 h-screen">
        <div className="liquid-glass-deep rounded-[26px] h-full flex flex-col justify-between p-4 overflow-y-auto">
          <div className="space-y-6">
            <Link to="/" className="block px-2 pt-1">
              <CyberLogo size={34} />
            </Link>
            {renderNavLinks()}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-900/10 dark:border-white/10 space-y-3">
            <div className="px-3 py-2.5 rounded-[18px] bg-slate-900/5 dark:bg-white/6 flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                style={{
                  background: `linear-gradient(135deg, hsl(${user?.avatar_hue ?? 195}, 85%, 52%), #9B8CFF)`,
                }}
              >
                {user?.full_name?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {user?.full_name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate capitalize">
                  {user?.role} Account
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-[16px] text-xs font-semibold text-[#FF5263] hover:bg-[#FF5263]/10 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 px-4 sm:px-6 pt-4 pb-2">
          <div className="liquid-glass-nav rounded-[22px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center bg-slate-900/5 dark:bg-white/8 text-slate-800 dark:text-white cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-[#20D9A0]" />
                <span>Protected Workspace</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/dashboard/learning"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#35D9FF]/12 border border-[#35D9FF]/30 text-xs font-semibold text-[#0284c7] dark:text-[#35D9FF]"
              >
                Awareness Score:{" "}
                <span className="tabular-nums font-bold">{user?.awareness_score ?? 0}/100</span>
              </Link>

              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/8 border border-slate-900/10 dark:border-white/15 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="w-4 h-4 text-[#FFB84D]" />
                ) : (
                  <Moon className="w-4 h-4 text-[#080D1B]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 pb-20 pt-2 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          >
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: APPLE_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 h-full liquid-glass-deep p-4 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between px-1">
                  <CyberLogo size={32} />
                  <button
                    onClick={() => setMobileNavOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {renderNavLinks(() => setMobileNavOpen(false))}
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[16px] text-xs font-semibold text-[#FF5263] hover:bg-[#FF5263]/10"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
