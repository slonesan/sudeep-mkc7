import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch,
  Info,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { downloadFileBlob, getStoredToken } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import {
  APPLE_EASE,
  cn,
  GlassButton,
  GlassCard,
  RiskBadge,
  RiskScoreRing,
} from "../../components/ui/LiquidGlass";

export function ApkScannerPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const { pushToast } = useToast();

  const validateAndSetFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".apk")) {
      pushToast("Invalid file type", "error", "Only Android .apk packages are accepted.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      pushToast("File too large", "error", "Maximum APK size is 50 MB.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadScan = async (overrideFile?: File) => {
    const targetFile = overrideFile || selectedFile;
    if (!targetFile) {
      pushToast("Select an .apk file first", "error");
      return;
    }
    setScanning(true);
    try {
      const formData = new FormData();
      formData.append("file", targetFile);
      const token = getStoredToken();
      const res = await fetch("/api/scans/apk", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "APK analysis failed");
      }
      setResult(data);
      pushToast(`APK inspection complete (${data.classification})`, "success");
    } catch (err: any) {
      pushToast("APK inspection failed", "error", err?.message);
    } finally {
      setScanning(false);
    }
  };

  const handleDownloadSampleApk = async () => {
    try {
      await downloadFileBlob("/api/scans/apk/sample-apk", "CyberShield_Test_Sample.apk");
      pushToast("Sample test APK downloaded", "info", "Upload it below to run static analysis.");
    } catch (err: any) {
      pushToast("Could not download sample APK", "error", err?.message);
    }
  };

  const handleDownloadPdf = async () => {
    if (!result?.scan_uid) return;
    try {
      await downloadFileBlob(
        `/api/scans/${result.scan_uid}/pdf`,
        `${result.scan_uid}_APK_Report.pdf`
      );
      pushToast("PDF report downloaded", "success");
    } catch (err: any) {
      pushToast("Download failed", "error", err?.message);
    }
  };

  const details = result?.details;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#20D9A0]">
            Module 03 • Isolated Static Analysis
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Malicious APK Scanner
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Upload Android .apk installers (max 50 MB) for isolated static inspection of
            package metadata, signing certificates, and sensitive permissions.
          </p>
        </div>

        <GlassButton size="sm" variant="secondary" onClick={handleDownloadSampleApk}>
          <Download className="w-3.5 h-3.5" /> Download Safe Sample .apk
        </GlassButton>
      </div>

      {/* Upload Dropzone */}
      <GlassCard deep className="p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) validateAndSetFile(f);
          }}
          className={cn(
            "rounded-[22px] border-2 border-dashed p-8 text-center transition-all",
            dragging
              ? "border-[#20D9A0] bg-[#20D9A0]/10"
              : "border-slate-300 dark:border-white/20 hover:border-[#35D9FF]/50"
          )}
        >
          <div className="w-14 h-14 rounded-[20px] bg-[#20D9A0]/15 text-[#20D9A0] flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {selectedFile ? selectedFile.name : "Drag & drop an Android .apk file here"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {selectedFile
              ? `${(selectedFile.size / 1024).toFixed(1)} KB • Ready for isolated static inspection`
              : "Validated by magic header PK\\x03\\x04 • Never executed on host"}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[16px] liquid-glass text-xs font-semibold text-slate-800 dark:text-white cursor-pointer hover:border-[#35D9FF]/45">
              <FileSearch className="w-4 h-4 text-[#35D9FF]" />
              Browse .apk File
              <input
                type="file"
                accept=".apk"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) validateAndSetFile(f);
                }}
                className="hidden"
              />
            </label>

            <GlassButton
              disabled={!selectedFile || scanning}
              onClick={() => handleUploadScan()}
            >
              {scanning ? "Inspecting APK..." : "Run Static APK Analysis"}
            </GlassButton>
          </div>
        </div>
      </GlassCard>

      {/* Results View */}
      {!scanning && result && details && (
        <div className="space-y-5">
          <GlassCard deep className="p-6 sm:p-7">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
              <RiskScoreRing score={details.risk_score} classification={details.classification} />

              <div className="flex-1 space-y-3 text-center md:text-left min-w-0">
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                  <RiskBadge classification={details.classification} />
                  <span className="text-xs font-mono text-slate-400">
                    Scan ID: {result.scan_uid}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                    {details.analysis_engine}
                  </span>
                </div>

                <div className="grid sm:grid-cols-3 gap-2.5 text-left">
                  <div className="p-3 rounded-xl bg-slate-900/5 dark:bg-white/6">
                    <div className="text-[10px] uppercase text-slate-400">Application</div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {details.app_name}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/5 dark:bg-white/6">
                    <div className="text-[10px] uppercase text-slate-400">Package Name</div>
                    <div className="text-xs font-mono font-semibold text-[#35D9FF] truncate">
                      {details.package_name}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/5 dark:bg-white/6">
                    <div className="text-[10px] uppercase text-slate-400">Version</div>
                    <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white truncate">
                      {details.version_name} ({details.version_code})
                    </div>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 break-all">
                  SHA-256: {details.sha256}
                </div>

                <GlassButton size="sm" variant="secondary" onClick={handleDownloadPdf}>
                  <Download className="w-3.5 h-3.5" /> Download PDF Report
                </GlassButton>
              </div>
            </div>
          </GlassCard>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Suspicious Permissions + Warnings */}
            <div className="lg:col-span-7 space-y-5">
              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#FF5263]" />
                  Sensitive &amp; Suspicious Permissions (
                  {details.suspicious_permissions?.length || 0})
                </h2>

                {details.suspicious_permissions?.length ? (
                  <div className="space-y-2.5">
                    {details.suspicious_permissions.map((sp: any) => (
                      <div
                        key={sp.permission}
                        className="p-3.5 rounded-[18px] bg-slate-900/5 dark:bg-white/5 border border-slate-900/8 dark:border-white/10 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                            {sp.short_name}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase",
                              sp.severity === "danger"
                                ? "bg-[#FF5263]/15 text-[#FF5263]"
                                : "bg-[#FFB84D]/15 text-[#FFB84D]"
                            )}
                          >
                            {sp.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {sp.description}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No high-risk SMS, Accessibility, or Overlay permissions flagged.
                  </p>
                )}
              </GlassCard>

              {details.security_warnings?.length > 0 && (
                <GlassCard className="p-6 space-y-3">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#FFB84D]" />
                    Security &amp; Combination Warnings
                  </h2>
                  <ul className="space-y-2">
                    {details.security_warnings.map((w: string) => (
                      <li
                        key={w}
                        className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed flex items-start gap-2"
                      >
                        <AlertTriangle className="w-3.5 h-3.5 text-[#FFB84D] shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}
            </div>

            {/* Signatures, All Requested Permissions & Recommendations */}
            <div className="lg:col-span-5 space-y-5">
              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Signing &amp; Manifest Profile
                </h2>
                <div className="space-y-2 text-xs">
                  {details.signatures?.map((sig: string) => (
                    <div
                      key={sig}
                      className="p-2.5 rounded-xl bg-slate-900/5 dark:bg-white/5 font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all"
                    >
                      {sig}
                    </div>
                  ))}
                </div>
                <div className="pt-2">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                    All Requested Permissions ({details.requested_permissions?.length || 0})
                  </div>
                  <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                    {details.requested_permissions?.map((p: string) => (
                      <span
                        key={p}
                        className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-900/6 dark:bg-white/8 text-slate-600 dark:text-slate-300"
                      >
                        {p.replace("android.permission.", "")}
                      </span>
                    ))}
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-6 space-y-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#20D9A0]" />
                  Recommendations
                </h2>
                <ul className="space-y-2">
                  {details.recommendations?.map((r: string) => (
                    <li
                      key={r}
                      className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D9A0] shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
                <div className="p-3 rounded-xl bg-[#35D9FF]/10 border border-[#35D9FF]/25 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#35D9FF] shrink-0 mt-0.5" />
                  <span>{details.disclaimer}</span>
                </div>
              </GlassCard>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
