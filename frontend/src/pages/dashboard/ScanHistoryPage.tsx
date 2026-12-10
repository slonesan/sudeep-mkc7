import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  Eye,
  FileText,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest, downloadFileBlob } from "../../lib/api";
import { useToast } from "../../context/ToastContext";
import { APPLE_EASE, GlassButton, GlassCard, RiskBadge } from "../../components/ui/LiquidGlass";

interface ScanItem {
  id: number;
  scan_uid: string;
  category: string;
  target_display: string;
  target_masked: string;
  risk_score: number;
  classification: string;
  summary: string;
  details: any;
  is_sample: boolean;
  created_at: string;
}

export function ScanHistoryPage({ reportsMode = false }: { reportsMode?: boolean }) {
  const [items, setItems] = useState<ScanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [classification, setClassification] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ScanItem | null>(null);
  const { pushToast } = useToast();

  const fetchScans = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (classification !== "all") params.set("classification", classification);
      if (query.trim()) params.set("q", query.trim());
      const res = await apiRequest<{ items: ScanItem[] }>(
        `/api/scans?${params.toString()}`
      );
      setItems(res.items || []);
    } catch (err: any) {
      pushToast("Could not load scan history", "error", err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScans();
  }, [category, classification]);

  const handleDelete = async (uid: string) => {
    try {
      await apiRequest(`/api/scans/${uid}`, { method: "DELETE" });
      setItems((prev) => prev.filter((item) => item.scan_uid !== uid));
      if (selected?.scan_uid === uid) setSelected(null);
      pushToast("Scan record deleted", "success");
    } catch (err: any) {
      pushToast("Delete failed", "error", err?.message);
    }
  };

  const handleClearAll = async () => {
    try {
      await apiRequest("/api/scans", { method: "DELETE" });
      setItems([]);
      setSelected(null);
      pushToast("Scan history cleared", "success");
    } catch (err: any) {
      pushToast("Could not clear history", "error", err?.message);
    }
  };

  const handlePdf = async (uid: string) => {
    try {
      await downloadFileBlob(`/api/scans/${uid}/pdf`, `${uid}_CyberShield_Report.pdf`);
      pushToast("PDF report downloaded", "success");
    } catch (err: any) {
      pushToast("PDF download failed", "error", err?.message);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#35D9FF]">
            {reportsMode ? "Downloadable PDF Evidence" : "Private User Telemetry"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            {reportsMode ? "Security Reports Center" : "Scan History"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {reportsMode
              ? "Export clean, structured PDF inspection reports for your URL, Digital Arrest, and APK scans."
              : "Search, filter, inspect, or export your personal scan history."}
          </p>
        </div>

        {items.length > 0 && (
          <GlassButton size="sm" variant="danger" onClick={handleClearAll}>
            <Trash2 className="w-3.5 h-3.5" /> Clear History
          </GlassButton>
        )}
      </div>

      {/* Search & Filters */}
      <GlassCard className="p-4 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchScans();
          }}
          className="flex-1 flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Scan ID, URL, filename, or summary..."
              className="w-full pl-10 pr-4 py-2 rounded-[14px] bg-white/70 dark:bg-white/6 border border-slate-900/10 dark:border-white/15 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none"
            />
          </div>
          <GlassButton type="submit" size="sm">
            Search
          </GlassButton>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-[14px] bg-white/75 dark:bg-[#101A30] border border-slate-900/10 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-white"
          >
            <option value="all">All Categories</option>
            <option value="phishing">Phishing URL</option>
            <option value="digital_arrest">Digital Arrest</option>
            <option value="apk">APK Scanner</option>
          </select>

          <select
            value={classification}
            onChange={(e) => setClassification(e.target.value)}
            className="px-3 py-2 rounded-[14px] bg-white/75 dark:bg-[#101A30] border border-slate-900/10 dark:border-white/15 text-xs font-medium text-slate-800 dark:text-white"
          >
            <option value="all">All Severities</option>
            <option value="Safe">Safe</option>
            <option value="Suspicious">Suspicious</option>
            <option value="Dangerous">Dangerous</option>
          </select>
        </div>
      </GlassCard>

      {/* Records List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded-[20px] liquid-glass glass-shimmer" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            No matching scan records found
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Run a Phishing, Digital Arrest, or APK inspection to generate persistent records and PDF reports.
          </p>
        </GlassCard>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <GlassCard
              key={item.scan_uid}
              className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#35D9FF]">
                    {item.scan_uid}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-900/6 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-semibold">
                    {item.category.replace("_", " ")}
                  </span>
                  {item.is_sample && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFB84D]/15 text-[#FFB84D] font-semibold">
                      Sample Demo Record
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {item.target_display}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                  {item.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span className="text-xs font-extrabold tabular-nums text-slate-700 dark:text-slate-200">
                  {item.risk_score}/100
                </span>
                <RiskBadge classification={item.classification} size="sm" />
                <GlassButton size="sm" variant="secondary" onClick={() => setSelected(item)}>
                  <Eye className="w-3.5 h-3.5" /> View
                </GlassButton>
                <GlassButton size="sm" onClick={() => handlePdf(item.scan_uid)}>
                  <Download className="w-3.5 h-3.5" /> PDF
                </GlassButton>
                <button
                  onClick={() => handleDelete(item.scan_uid)}
                  className="p-2 rounded-xl text-[#FF5263] hover:bg-[#FF5263]/12 transition-colors cursor-pointer"
                  aria-label="Delete scan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full max-h-[85vh] overflow-y-auto liquid-glass-deep rounded-[26px] p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-sm font-mono font-bold text-[#35D9FF]">
                    {selected.scan_uid}
                  </span>
                  <RiskBadge classification={selected.classification} />
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="text-xs font-mono bg-slate-900/5 dark:bg-white/6 p-3 rounded-xl break-all text-slate-800 dark:text-slate-200">
                {selected.target_display}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {selected.summary}
              </p>

              <pre className="text-[11px] font-mono bg-slate-900/6 dark:bg-[#080D1B]/75 p-4 rounded-2xl overflow-x-auto text-slate-700 dark:text-slate-300">
                {JSON.stringify(selected.details, null, 2)}
              </pre>

              <div className="flex justify-end gap-2">
                <GlassButton size="sm" onClick={() => handlePdf(selected.scan_uid)}>
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </GlassButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
