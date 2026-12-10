import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { APPLE_EASE, cn, CyberLogo, GlassButton } from "../ui/LiquidGlass";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Threat Detection", href: "#how-it-works" },
  { label: "Learning Center", href: "/dashboard/learning", isRoute: true },
  { label: "About Us", href: "#why-cybershield" },
];

export function LandingNavbar() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("#home");

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 280, damping: 35, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const sections = ["#home", "#features", "#how-it-works", "#why-cybershield"];
      const offsetY = window.scrollY + 180;
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.querySelector(sections[i]) as HTMLElement | null;
        if (el && el.offsetTop <= offsetY) {
          setActiveHash(sections[i]);
          break;
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLinkClick = (item: (typeof NAV_LINKS)[number]) => {
    setMobileOpen(false);
    if (item.isRoute) {
      navigate(item.href);
      return;
    }
    setActiveHash(item.href);
    const el = document.querySelector(item.href);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-4 sm:px-6 pt-3.5 pointer-events-none">
      <motion.nav
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: APPLE_EASE }}
        className={cn(
          "pointer-events-auto mx-auto max-w-7xl liquid-glass-nav rounded-[24px] transition-all duration-300 relative overflow-hidden",
          scrolled ? "px-4 sm:px-6 py-2.5 shadow-xl" : "px-5 sm:px-7 py-3.5"
        )}
      >
        {/* Scroll progress hairline */}
        <motion.div
          style={{ scaleX }}
          className="origin-left absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#35D9FF] via-[#9B8CFF] to-[#20D9A0]"
        />

        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <CyberLogo size={36} />
          </Link>

          {/* Desktop nav pills */}
          <div className="hidden lg:flex items-center gap-1 rounded-full p-1 bg-slate-900/5 dark:bg-white/5 border border-slate-900/8 dark:border-white/10">
            {NAV_LINKS.map((item) => {
              const isActive = !item.isRoute && activeHash === item.href;
              return (
                <button
                  key={item.label}
                  onClick={() => handleLinkClick(item)}
                  className={cn(
                    "relative px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer",
                    isActive
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="landingNavPill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white dark:bg-white/14 shadow-sm border border-slate-900/8 dark:border-white/15 -z-10"
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              aria-label="Toggle dark and light theme"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/8 border border-slate-900/10 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-900/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {theme === "dark" ? (
                  <motion.span
                    key="sun"
                    initial={{ rotate: -60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 60, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Sun className="w-4 h-4 text-[#FFB84D]" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="moon"
                    initial={{ rotate: 60, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -60, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Moon className="w-4 h-4 text-[#080D1B]" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {user ? (
              <GlassButton size="sm" onClick={() => navigate("/dashboard")}>
                Dashboard <ArrowRight className="w-3.5 h-3.5" />
              </GlassButton>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <GlassButton
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/auth?mode=login")}
                >
                  Login
                </GlassButton>
                <GlassButton
                  size="sm"
                  onClick={() => navigate("/auth?mode=register")}
                >
                  Get Started <ArrowRight className="w-3.5 h-3.5" />
                </GlassButton>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center bg-slate-900/5 dark:bg-white/8 border border-slate-900/10 dark:border-white/15 text-slate-800 dark:text-white cursor-pointer"
              aria-label="Open menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: APPLE_EASE }}
              className="lg:hidden overflow-hidden pt-3 mt-3 border-t border-slate-900/10 dark:border-white/10 space-y-2"
            >
              {NAV_LINKS.map((item) => (
                <button
                  key={item.label}
                  onClick={() => handleLinkClick(item)}
                  className="w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-white/10"
                >
                  {item.label}
                </button>
              ))}
              {!user && (
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <GlassButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate("/auth?mode=login");
                    }}
                  >
                    Login
                  </GlassButton>
                  <GlassButton
                    size="sm"
                    onClick={() => {
                      setMobileOpen(false);
                      navigate("/auth?mode=register");
                    }}
                  >
                    Get Started
                  </GlassButton>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}
