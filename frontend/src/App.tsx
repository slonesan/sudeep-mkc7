import React, { Suspense, lazy } from "react";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { CyberShieldAIWidget } from "./components/ai/CyberShieldAIWidget";
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";

const DashboardLayout = lazy(() =>
  import("./components/dashboard/DashboardLayout").then((m) => ({
    default: m.DashboardLayout,
  }))
);
const OverviewPage = lazy(() =>
  import("./pages/dashboard/OverviewPage").then((m) => ({ default: m.OverviewPage }))
);
const PhishingScannerPage = lazy(() =>
  import("./pages/dashboard/PhishingScannerPage").then((m) => ({
    default: m.PhishingScannerPage,
  }))
);
const DigitalArrestPage = lazy(() =>
  import("./pages/dashboard/DigitalArrestPage").then((m) => ({
    default: m.DigitalArrestPage,
  }))
);
const ApkScannerPage = lazy(() =>
  import("./pages/dashboard/ApkScannerPage").then((m) => ({ default: m.ApkScannerPage }))
);
const AssistantWorkspacePage = lazy(() =>
  import("./pages/dashboard/AssistantWorkspacePage").then((m) => ({
    default: m.AssistantWorkspacePage,
  }))
);
const AlertsAndAwarenessPage = lazy(() =>
  import("./pages/dashboard/AlertsAndAwarenessPage").then((m) => ({
    default: m.AlertsAndAwarenessPage,
  }))
);
const LearningCenterPage = lazy(() =>
  import("./pages/dashboard/LearningCenterPage").then((m) => ({
    default: m.LearningCenterPage,
  }))
);
const ScanHistoryPage = lazy(() =>
  import("./pages/dashboard/ScanHistoryPage").then((m) => ({
    default: m.ScanHistoryPage,
  }))
);
const ProfileSettingsPage = lazy(() =>
  import("./pages/dashboard/ProfileSettingsPage").then((m) => ({
    default: m.ProfileSettingsPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import("./pages/dashboard/AdminDashboardPage").then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

function GlassSuspenseFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="liquid-glass-deep rounded-[24px] px-6 py-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
        Loading CyberShield module...
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="liquid-glass-deep rounded-[24px] px-6 py-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
          Restoring encrypted CyberShield session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/auth?mode=login&redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }
  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user || user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<GlassSuspenseFallback />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/login" element={<Navigate to="/auth?mode=login" replace />} />
                  <Route
                    path="/register"
                    element={<Navigate to="/auth?mode=register" replace />}
                  />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<OverviewPage />} />
                    <Route path="phishing" element={<PhishingScannerPage />} />
                    <Route path="digital-arrest" element={<DigitalArrestPage />} />
                    <Route path="apk" element={<ApkScannerPage />} />
                    <Route path="assistant" element={<AssistantWorkspacePage />} />
                    <Route path="awareness" element={<AlertsAndAwarenessPage />} />
                    <Route path="learning" element={<LearningCenterPage />} />
                    <Route path="history" element={<ScanHistoryPage />} />
                    <Route path="reports" element={<ScanHistoryPage reportsMode />} />
                    <Route
                      path="profile"
                      element={<ProfileSettingsPage initialTab="profile" />}
                    />
                    <Route
                      path="settings"
                      element={<ProfileSettingsPage initialTab="settings" />}
                    />
                    <Route
                      path="admin"
                      element={
                        <AdminRoute>
                          <AdminDashboardPage />
                        </AdminRoute>
                      }
                    />
                  </Route>

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
              <CyberShieldAIWidget />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
