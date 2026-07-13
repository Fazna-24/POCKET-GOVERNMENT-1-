import React, { useState, useEffect } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer
} from "recharts";
import {
  LayoutDashboard, FileText, Briefcase, Calendar, Mail, Users,
  LogOut, RefreshCw, Moon, Sun, Plus, Trash2, Edit3, CheckCircle,
  AlertCircle, Search, Filter, User, ExternalLink, Info, Crown
} from "lucide-react";
import { Scheme, Job, Exam, Enquiry, Applicant, INDIAN_STATES, RESERVATION_CATEGORIES } from "../types";

// ─── Font injection ───────────────────────────────────────────────────────────
const injectFonts = () => {
  if (typeof document !== "undefined" && !document.getElementById("royal-crm-fonts")) {
    const link = document.createElement("link");
    link.id = "royal-crm-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap";
    document.head.appendChild(link);
  }
};

// ─── Shared design primitives ─────────────────────────────────────────────────
const GoldRule = () => (
  <div className="h-px w-full shrink-0" style={{ background: "linear-gradient(90deg, transparent 0%, #C9A84C 30%, #E8C97A 50%, #C9A84C 70%, transparent 100%)" }} />
);

const SectionEyebrow = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 mb-1">
    <div className="w-px h-3.5 bg-yellow-600 shrink-0" />
    <span className="text-[10px] font-semibold tracking-[0.18em] uppercase text-yellow-700">{children}</span>
  </div>
);

type BadgeVariant = "gold" | "navy" | "emerald" | "slate" | "rose" | "indigo" | "amber";
const BADGE_STYLES: Record<BadgeVariant, string> = {
  gold:    "bg-yellow-50 text-yellow-800 border-yellow-300/60",
  navy:    "bg-blue-950/10 text-blue-900 border-blue-900/20",
  emerald: "bg-emerald-50 text-emerald-800 border-emerald-300/60",
  slate:   "bg-stone-100 text-stone-600 border-stone-200",
  rose:    "bg-red-50 text-red-700 border-red-200",
  indigo:  "bg-indigo-50 text-indigo-700 border-indigo-200",
  amber:   "bg-amber-50 text-amber-800 border-amber-300/60",
};

const RoyalBadge = ({ children, variant = "slate" }: { children: React.ReactNode; variant?: BadgeVariant }) => (
  <span className={`inline-flex items-center text-[10px] font-semibold tracking-widest uppercase px-2 py-0.5 rounded border ${BADGE_STYLES[variant]}`}>
    {children}
  </span>
);

// Gold gradient button
const GoldBtn = ({ children, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...props}
    className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold transition-opacity disabled:opacity-60 ${className}`}
    style={{ background: "linear-gradient(135deg, #8B6914 0%, #C9A84C 100%)", color: "#0F1B35" }}
  >
    {children}
  </button>
);

// Chart palette — navy & gold tones
const CHART_COLORS = ["#C9A84C", "#0F1B35", "#1A6B4A", "#8B6914", "#6b7280", "#1a3060"];

// ─── CrmApp ───────────────────────────────────────────────────────────────────
export default function CrmApp() {
  injectFonts();

  const [token, setToken] = useState<string | null>(localStorage.getItem("pocket-gov-token"));
  const [themeMode, setThemeMode] = useState<"light" | "dark">("light");
  const isDark = themeMode === "dark";

  // Theme-aware colour tokens
  const bg         = isDark ? "#0e0e14" : "#FAF8F4";
  const cardBg     = isDark ? "#111118" : "#ffffff";
  const cardBorder = isDark ? "#1f1f2e" : "#e7e5e4";
  const textMain   = isDark ? "#FAF8F4" : "#1c1917";
  const textMuted  = "#78716c";

  // Auth
  const [authMode, setAuthMode]           = useState<"login" | "register">("login");
  const [loginEmail, setLoginEmail]       = useState("admin@schemefinder.in");
  const [loginPassword, setLoginPassword] = useState("admin123");
  const [registerName, setRegisterName]   = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerRole, setRegisterRole]   = useState("ROLE_STATE_ADMIN");
  const [loginError, setLoginError]       = useState("");
  const [loginLoading, setLoginLoading]   = useState(false);

  // Nav
  const [crmView, setCrmView] = useState<"dashboard" | "schemes" | "jobs" | "exams" | "enquiries" | "applicants">("dashboard");

  // Data
  const [metrics, setMetrics]       = useState<any>({});
  const [charts, setCharts]         = useState<any>({ schemeDistribution: [], stateDistribution: [], monthlyEnquiries: [], jobCategories: [], applicationTrends: [] });
  const [schemes, setSchemes]       = useState<Scheme[]>([]);
  const [jobs, setJobs]             = useState<Job[]>([]);
  const [exams, setExams]           = useState<Exam[]>([]);
  const [enquiries, setEnquiries]   = useState<Enquiry[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading]       = useState(true);
  const [syncing, setSyncing]       = useState(false);
  const [bannerMsg, setBannerMsg]   = useState("");

  // Scheme list
  const [schemeSearch, setSchemeSearch] = useState("");
  const [schemePage, setSchemePage]     = useState(1);
  const PER_PAGE = 6;

  // Modals
  const [isSchemeModalOpen, setIsSchemeModalOpen] = useState(false);
  const [modalMode, setModalMode]                 = useState<"create" | "edit">("create");
  const [editingSchemeId, setEditingSchemeId]     = useState<string | null>(null);
  const defaultSchemeForm = { schemeName: "", description: "", ministry: "Ministry of Agriculture and Farmers Welfare", state: "All", category: "All", eligibility: "", benefits: "", applicationLink: "https://", documentsRequired: "Aadhaar Card, Land Holding Documents, Bank Account Details", incomeLimit: 300000, ageLimit: 100, gender: "All", status: "ACTIVE" };
  const [schemeForm, setSchemeForm] = useState(defaultSchemeForm);

  const [isJobModalOpen, setIsJobModalOpen]   = useState(false);
  const defaultJobForm = { jobTitle: "", department: "", organization: "", qualification: "", ageLimit: 35, vacancies: 1, salary: "As per Rules", lastDate: new Date(Date.now() + 30*86400000).toISOString().split("T")[0], applyLink: "https://www.myscheme.gov.in", state: "All", category: "All" };
  const [jobForm, setJobForm] = useState(defaultJobForm);

  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const defaultExamForm = { examName: "", conductingBody: "", notificationDate: new Date().toISOString().split("T")[0], examDate: new Date(Date.now()+60*86400000).toISOString().split("T")[0], applicationStartDate: new Date().toISOString().split("T")[0], applicationEndDate: new Date(Date.now()+30*86400000).toISOString().split("T")[0], officialWebsite: "https://www.myscheme.gov.in", state: "All" };
  const [examForm, setExamForm] = useState(defaultExamForm);

  // Filters
  const [applicantFilter, setApplicantFilter]       = useState("All");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("All");
  const [enquirySearch, setEnquirySearch]           = useState("");

  useEffect(() => { if (token) loadCrmData(); }, [token, crmView]);

  const authHeaders = () => ({ "Authorization": `Bearer ${token}` } as HeadersInit);

  const loadCrmData = async () => {
    try {
      setLoading(true);
      const h = authHeaders();
      const [resDash, resS, resJ, resE, resEnq, resApp] = await Promise.all([
        fetch("/api/admin/dashboard", { headers: h }),
        fetch("/api/admin/schemes",   { headers: h }),
        fetch("/api/admin/jobs",      { headers: h }),
        fetch("/api/admin/exams",     { headers: h }),
        fetch("/api/admin/enquiries", { headers: h }),
        fetch("/api/admin/applicants",{ headers: h }),
      ]);
      if (resDash.status === 401 || resDash.status === 403) { handleLogout(); return; }
      const d = await resDash.json();
      setMetrics(d.metrics);
      setCharts({ schemeDistribution: d.schemeDistribution, stateDistribution: d.stateDistribution, monthlyEnquiries: d.monthlyEnquiries, jobCategories: d.jobCategories, applicationTrends: d.applicationTrends });
      setSchemes(await resS.json()); setJobs(await resJ.json()); setExams(await resE.json());
      setEnquiries(await resEnq.json()); setApplicants(await resApp.json());
    } catch {} finally { setLoading(false); }
  };

  const showBanner = (msg: string) => { setBannerMsg(msg); setTimeout(() => setBannerMsg(""), 4000); };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setLoginLoading(true); setLoginError("");
    try {
      const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: loginEmail, password: loginPassword }) });
      const d = await r.json();
      if (r.ok && d.token) { setToken(d.token); localStorage.setItem("pocket-gov-token", d.token); }
      else setLoginError(d.error || "Incorrect credentials.");
    } catch { setLoginError("Unable to reach server."); } finally { setLoginLoading(false); }
  };

  const handleAdminRegister = async (e: React.FormEvent) => {
    e.preventDefault(); setLoginLoading(true); setLoginError("");
    try {
      const r = await fetch("/api/admin/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: registerName, email: registerEmail, password: registerPassword, role: registerRole }) });
      const d = await r.json();
      if (r.ok && d.token) { setToken(d.token); localStorage.setItem("pocket-gov-token", d.token); }
      else setLoginError(d.error || "Registration failed.");
    } catch { setLoginError("Unable to reach server."); } finally { setLoginLoading(false); }
  };

  const handleLogout = () => { setToken(null); localStorage.removeItem("pocket-gov-token"); setCrmView("dashboard"); };

  const triggerSync = async () => {
    setSyncing(true);
    try { const r = await fetch("/api/admin/sync", { method: "POST", headers: authHeaders() }); const d = await r.json(); showBanner(d.message); loadCrmData(); }
    catch {} finally { setSyncing(false); }
  };

  const apiFetch = async (url: string, method: string, body?: any) => {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json", ...authHeaders() }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return r;
  };

  const handleSaveScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = modalMode === "create" ? "/api/admin/schemes" : `/api/admin/schemes/${editingSchemeId}`;
    const r = await apiFetch(url, modalMode === "create" ? "POST" : "PUT", schemeForm);
    if (r.ok) { showBanner(modalMode === "create" ? "Scheme created." : "Scheme updated."); setIsSchemeModalOpen(false); loadCrmData(); }
    else { const e = await r.json(); alert(e.error || "Failed."); }
  };

  const handleDeleteScheme = async (id: string) => {
    if (!confirm("Delete this scheme?")) return;
    const r = await apiFetch(`/api/admin/schemes/${id}`, "DELETE");
    if (r.ok) { showBanner("Scheme deleted."); loadCrmData(); }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await apiFetch("/api/admin/jobs", "POST", jobForm);
    if (r.ok) { showBanner("Vacancy published."); setIsJobModalOpen(false); loadCrmData(); }
    else { const e = await r.json(); alert(e.error || "Failed."); }
  };

  const handleDeleteJob = async (id: string) => {
    if (!confirm("Delete this vacancy?")) return;
    const r = await apiFetch(`/api/admin/jobs/${id}`, "DELETE");
    if (r.ok) { showBanner("Job deleted."); loadCrmData(); }
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await apiFetch("/api/admin/exams", "POST", examForm);
    if (r.ok) { showBanner("Exam published."); setIsExamModalOpen(false); loadCrmData(); }
    else { const e = await r.json(); alert(e.error || "Failed."); }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm("Delete this exam?")) return;
    const r = await apiFetch(`/api/admin/exams/${id}`, "DELETE");
    if (r.ok) { showBanner("Exam removed."); loadCrmData(); }
  };

  const handleUpdateEnquiry = async (id: string, status: string) => {
    const r = await apiFetch(`/api/admin/enquiries/${id}`, "PUT", { status });
    if (r.ok) { showBanner("Status updated."); loadCrmData(); }
  };

  const handleUpdateApplicant = async (id: string, status: string, notes: string) => {
    const r = await apiFetch(`/api/admin/applicants/${id}`, "PUT", { applicationStatus: status, notes });
    if (r.ok) { showBanner("Applicant updated."); loadCrmData(); }
  };

  const filteredSchemes   = schemes.filter(s => [s.schemeName, s.ministry, s.schemeId].join(" ").toLowerCase().includes(schemeSearch.toLowerCase()));
  const paginatedSchemes  = filteredSchemes.slice((schemePage - 1) * PER_PAGE, schemePage * PER_PAGE);
  const totalPages        = Math.ceil(filteredSchemes.length / PER_PAGE);
  const newEnquiryCount   = enquiries.filter(e => e.status === "NEW").length;

  // ── Shared input/select styles (light/dark-aware) ──────────────────────────
  const iCls  = `w-full text-xs px-3 py-2.5 rounded-lg border focus:outline-none focus:ring-1 focus:ring-yellow-600/40 focus:border-yellow-600/40 transition ${isDark ? "bg-stone-800 border-stone-700 text-stone-100 placeholder:text-stone-500" : "bg-white border-stone-200 text-stone-800 placeholder:text-stone-400"}`;
  const sCls  = `w-full text-xs px-3 py-2.5 rounded-lg border focus:outline-none focus:ring-1 focus:ring-yellow-600/40 ${isDark ? "bg-stone-800 border-stone-700 text-stone-100" : "bg-white border-stone-200 text-stone-800"}`;
  const lCls  = "block text-[10px] font-semibold tracking-widest uppercase text-stone-500 mb-1.5";

  // ─── Modal wrapper style ──────────────────────────────────────────────────
  const modalCard = `rounded-2xl w-full max-w-2xl border shadow-2xl overflow-y-auto max-h-[90vh]`;

  // ════════════════════════════════════════════════════════════════════════════
  //  LOGIN SCREEN
  // ════════════════════════════════════════════════════════════════════════════
  if (!token) {
    return (
      <div className="min-h-screen flex flex-col" style={{ fontFamily: "'Inter', sans-serif", backgroundColor: "#0F1B35" }}>
        <GoldRule />
        <div className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md space-y-6">
            {/* Brand */}
            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-full border-2 border-yellow-600/40 flex items-center justify-center mx-auto" style={{ background: "linear-gradient(135deg,#1a2f55,#0F1B35)" }}>
                <Crown className="w-6 h-6 text-yellow-500" />
              </div>
              <div>
                <h1 style={{ fontFamily: "'Playfair Display',serif", fontWeight: 700, fontSize: "22px", color: "#FAF8F4" }}>Administration Portal</h1>
                <p className="text-[10px] tracking-[0.2em] uppercase mt-1" style={{ color: "rgba(201,168,76,0.7)" }}>Pocket Government CRM</p>
              </div>
            </div>

            <div className="rounded-2xl border overflow-hidden" style={{ background: "rgba(255,255,255,0.04)", borderColor: "rgba(255,255,255,0.08)", backdropFilter: "blur(8px)" }}>
              <div className="p-6 sm:p-8 space-y-5">
                {/* Tabs */}
                <div className="grid grid-cols-2 p-1 rounded-lg gap-1" style={{ backgroundColor: "rgba(255,255,255,0.06)" }}>
                  {(["login","register"] as const).map(m => (
                    <button key={m} onClick={() => { setAuthMode(m); setLoginError(""); }}
                      className="py-2 text-xs font-semibold rounded-md transition-all"
                      style={authMode === m ? { background: "linear-gradient(135deg,#8B6914,#C9A84C)", color: "#0F1B35" } : { color: "rgba(255,255,255,0.45)" }}>
                      {m === "login" ? "Sign In" : "Create Account"}
                    </button>
                  ))}
                </div>

                {loginError && (
                  <div className="flex items-center gap-2 bg-red-950/40 border border-red-800/60 text-red-300 text-xs p-3 rounded-lg">
                    <AlertCircle className="w-4 h-4 shrink-0" />{loginError}
                  </div>
                )}

                {/* Dark input style */}
                {(() => {
                  const dInput = "w-full text-xs px-3 py-2.5 rounded-lg border border-white/10 bg-white/5 text-stone-100 placeholder:text-stone-600 focus:outline-none focus:ring-1 focus:ring-yellow-600/40 transition";
                  const dLabel = "block text-[10px] font-semibold tracking-widest uppercase text-stone-400 mb-1.5";
                  const dSelect = "w-full text-xs px-3 py-2.5 rounded-lg border border-white/10 bg-stone-900 text-stone-200 focus:outline-none focus:ring-1 focus:ring-yellow-600/40";

                  return authMode === "login" ? (
                    <form onSubmit={handleAdminLogin} className="space-y-4">
                      <div><label className={dLabel}>Admin Email</label><input required type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="admin@schemefinder.in" className={dInput} /></div>
                      <div><label className={dLabel}>Password</label><input required type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="••••••••" className={dInput} /></div>
                      <GoldBtn type="submit" disabled={loginLoading} className="w-full">{loginLoading ? "Authenticating…" : "Sign In to CRM"}</GoldBtn>
                    </form>
                  ) : (
                    <form onSubmit={handleAdminRegister} className="space-y-4">
                      <div><label className={dLabel}>Full Name</label><input required type="text" value={registerName} onChange={e => setRegisterName(e.target.value)} placeholder="Dr. Rajesh Kumar" className={dInput} /></div>
                      <div><label className={dLabel}>Official Email</label><input required type="email" value={registerEmail} onChange={e => setRegisterEmail(e.target.value)} placeholder="rajesh@schemefinder.in" className={dInput} /></div>
                      <div><label className={dLabel}>Password</label><input required type="password" value={registerPassword} onChange={e => setRegisterPassword(e.target.value)} placeholder="Min 6 characters" className={dInput} /></div>
                      <div><label className={dLabel}>Role</label>
                        <select value={registerRole} onChange={e => setRegisterRole(e.target.value)} className={dSelect}>
                          <option value="ROLE_SUPER_ADMIN">Super Admin — All India</option>
                          <option value="ROLE_STATE_ADMIN">State Admin</option>
                          <option value="ROLE_MINISTRY_STAFF">Ministry Staff</option>
                        </select>
                      </div>
                      <GoldBtn type="submit" disabled={loginLoading} className="w-full">{loginLoading ? "Creating account…" : "Register & Sign In"}</GoldBtn>
                    </form>
                  );
                })()}

                <p className="text-center text-[10px] text-stone-600 border-t border-white/10 pt-4">
                  Demo: <span className="text-stone-400 font-mono">admin@schemefinder.in</span> / <span className="text-stone-400 font-mono">admin123</span>
                </p>
              </div>
            </div>
          </div>
        </div>
        <GoldRule />
        <p className="text-center py-4 text-[10px] tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.18)" }}>Confidential · Logged Access · Digital India CRM</p>
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════════════════════
  //  MAIN CRM
  // ════════════════════════════════════════════════════════════════════════════
  const navGroups = [
    { label: "Analytics", items: [{ id: "dashboard", label: "Dashboard", icon: LayoutDashboard }] },
    { label: "Welfare & Content", items: [
      { id: "schemes", label: "Manage Schemes", icon: FileText },
      { id: "jobs",    label: "Job Vacancies",  icon: Briefcase },
      { id: "exams",   label: "Exams Registry", icon: Calendar },
    ]},
    { label: "Citizen Relations", items: [
      { id: "enquiries",  label: "Enquiries",        icon: Mail  },
      { id: "applicants", label: "Applicant Tracker", icon: Users },
    ]},
  ];

  const PAGE_TITLE: Record<string, string> = { dashboard: "Analytics Dashboard", schemes: "Scheme Registry", jobs: "Job Vacancies", exams: "Exam Notifications", enquiries: "Citizen Enquiries", applicants: "Applicant Tracker" };

  const chartTooltipStyle = { fontSize: 11, borderRadius: 8, backgroundColor: cardBg, color: textMain, border: `1px solid ${cardBorder}` };
  const chartGrid         = isDark ? "#1f1f2e" : "#f0ede8";

  return (
    <div className="min-h-screen flex flex-col md:flex-row" style={{ fontFamily: "'Inter',sans-serif", backgroundColor: bg, color: textMain }}>

      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className="w-full md:w-56 md:h-screen md:sticky md:top-0 flex flex-col shrink-0 overflow-y-auto border-r"
        style={{ backgroundColor: "#0F1B35", borderColor: "rgba(201,168,76,0.15)" }}>

        {/* Brand bar */}
        <div className="px-4 py-4 border-b flex items-center justify-between shrink-0" style={{ borderColor: "rgba(201,168,76,0.15)" }}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full border border-yellow-600/40 flex items-center justify-center shrink-0" style={{ background: "linear-gradient(135deg,#1a2f55,#0F1B35)" }}>
              <Crown className="w-3.5 h-3.5 text-yellow-500" />
            </div>
            <div>
              <p style={{ fontFamily: "'Playfair Display',serif", fontWeight: 700, fontSize: "13px", color: "#FAF8F4", lineHeight: 1.2 }}>PG Control</p>
              <p className="text-[9px] tracking-widest uppercase" style={{ color: "rgba(201,168,76,0.6)" }}>Admin CRM</p>
            </div>
          </div>
          <button onClick={() => setThemeMode(isDark ? "light" : "dark")} className="p-1.5 rounded-lg" style={{ color: "rgba(255,255,255,0.4)" }}>
            {isDark ? <Sun className="w-3.5 h-3.5 text-yellow-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>

        <GoldRule />

        {/* Nav */}
        <nav className="flex-1 px-2.5 py-4 space-y-4 text-xs">
          {navGroups.map(g => (
            <div key={g.label}>
              <p className="px-3 mb-1.5 text-[9px] font-semibold tracking-[0.18em] uppercase" style={{ color: "rgba(255,255,255,0.25)" }}>{g.label}</p>
              {g.items.map(({ id, label, icon: Icon }) => {
                const active = crmView === id;
                return (
                  <button key={id} onClick={() => { setCrmView(id as any); setSchemePage(1); }}
                    className="w-full text-left px-3 py-2 rounded-lg flex items-center gap-2.5 transition-all mb-0.5 text-xs"
                    style={active ? { background: "linear-gradient(135deg,#8B6914,#C9A84C)", color: "#0F1B35", fontWeight: 600 } : { color: "rgba(255,255,255,0.5)" }}>
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {label}
                    {id === "enquiries" && newEnquiryCount > 0 && (
                      <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: "#C9A84C", color: "#0F1B35" }}>{newEnquiryCount}</span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Sync panel */}
        <div className="mx-3 mb-3 p-3 rounded-xl border space-y-2.5 shrink-0" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(201,168,76,0.15)" }}>
          <div>
            <p className="text-[9px] font-semibold tracking-widest uppercase text-stone-500">External Sync</p>
            <p className="text-[10px] text-stone-400 font-mono mt-0.5">myScheme.gov.in</p>
          </div>
          <GoldBtn onClick={triggerSync} disabled={syncing} className="w-full text-[10px]">
            <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Syncing…" : "Sync API"}
          </GoldBtn>
        </div>

        {/* User */}
        <div className="px-3 pb-4 border-t pt-3 shrink-0" style={{ borderColor: "rgba(201,168,76,0.1)" }}>
          <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg mb-2" style={{ backgroundColor: "rgba(255,255,255,0.04)" }}>
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: "linear-gradient(135deg,#8B6914,#C9A84C)", color: "#0F1B35" }}>AD</div>
            <div><p className="text-[11px] font-semibold text-stone-200 leading-tight">Chief Admin</p><p className="text-[9px] text-stone-500">System Authority</p></div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-[11px] text-stone-500 hover:text-red-400 hover:bg-red-950/20 transition-colors">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────────────────────────── */}
      <main className="flex-1 p-5 sm:p-7 space-y-6 overflow-x-hidden">

        {/* Banner */}
        {bannerMsg && (
          <div className="flex items-center gap-2 text-xs px-4 py-3 rounded-xl border border-emerald-300/40 bg-emerald-50 text-emerald-800">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />{bannerMsg}
          </div>
        )}

        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b pb-5" style={{ borderColor: cardBorder }}>
          <div>
            <SectionEyebrow>Admin Operations</SectionEyebrow>
            <h2 style={{ fontFamily: "'Playfair Display',serif", fontWeight: 700, fontSize: "22px", color: textMain, marginTop: "2px" }}>{PAGE_TITLE[crmView]}</h2>
          </div>
          <p className="text-[10px] font-mono sm:text-right" style={{ color: textMuted }}>
            Last sync: {metrics?.lastSyncTime ? new Date(metrics.lastSyncTime).toLocaleTimeString() : "Scheduler active"}
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="w-9 h-9 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: "#C9A84C", borderTopColor: "transparent" }} />
            <p className="text-xs tracking-widest" style={{ color: textMuted }}>Loading data…</p>
          </div>
        )}

        {!loading && (
          <>
            {/* ─── DASHBOARD ─────────────────────────────────────────────────── */}
            {crmView === "dashboard" && (
              <div className="space-y-6">
                {/* Metric cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  {[
                    { label: "Total Schemes",    val: metrics.totalSchemes },
                    { label: "Active Jobs",       val: metrics.totalJobs },
                    { label: "Exam Alerts",       val: metrics.totalExams },
                    { label: "Enquiries",         val: metrics.totalEnquiries, badge: newEnquiryCount > 0 ? `${newEnquiryCount} new` : null },
                    { label: "Applicants",        val: metrics.totalApplicants },
                  ].map(({ label, val, badge }) => (
                    <div key={label} className="rounded-xl border p-4" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                      <p className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: textMuted }}>{label}</p>
                      <div className="flex items-end justify-between mt-2">
                        <p style={{ fontFamily: "'Playfair Display',serif", fontSize: "22px", fontWeight: 700, color: textMain, lineHeight: 1 }}>{val ?? "—"}</p>
                        {badge && <RoyalBadge variant="amber">{badge}</RoyalBadge>}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {[
                    {
                      title: "Schemes by Category", eyebrow: "Category Distribution",
                      chart: (
                        <BarChart data={charts.schemeDistribution}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGrid} />
                          <XAxis dataKey="name" stroke={textMuted} fontSize={10} />
                          <YAxis stroke={textMuted} fontSize={10} />
                          <Tooltip contentStyle={chartTooltipStyle} />
                          <Bar dataKey="value" radius={[3,3,0,0]}>
                            {charts.schemeDistribution.map((_: any, i: number) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      )
                    },
                    {
                      title: "State Distribution", eyebrow: "State Coverage",
                      chart: (
                        <PieChart>
                          <Pie data={charts.stateDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={75} paddingAngle={3} dataKey="value">
                            {charts.stateDistribution.map((_: any, i: number) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={chartTooltipStyle} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      )
                    }
                  ].map(({ title, eyebrow, chart }) => (
                    <div key={title} className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                      <div><SectionEyebrow>{eyebrow}</SectionEyebrow>
                        <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: "14px", fontWeight: 600, color: textMain }}>{title}</h3>
                      </div>
                      <div className="h-52"><ResponsiveContainer width="100%" height="100%">{chart}</ResponsiveContainer></div>
                    </div>
                  ))}

                  {/* Line chart */}
                  <div className="rounded-xl border p-5 space-y-3 lg:col-span-2" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                    <div><SectionEyebrow>Engagement Trends</SectionEyebrow>
                      <h3 style={{ fontFamily: "'Playfair Display',serif", fontSize: "14px", fontWeight: 600, color: textMain }}>Monthly Enquiry & Submission Volume</h3>
                    </div>
                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={charts.monthlyEnquiries}>
                          <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                          <XAxis dataKey="month" stroke={textMuted} fontSize={10} />
                          <YAxis stroke={textMuted} fontSize={10} />
                          <Tooltip contentStyle={chartTooltipStyle} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Line type="monotone" dataKey="enquiries"   name="Enquiries"   stroke="#C9A84C" strokeWidth={2} activeDot={{ r: 5 }} />
                          <Line type="monotone" dataKey="submissions" name="Submissions" stroke="#1A6B4A" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ─── SCHEMES ───────────────────────────────────────────────────── */}
            {crmView === "schemes" && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5" style={{ color: textMuted }} />
                    <input type="text" placeholder="Search schemes…" value={schemeSearch} onChange={e => { setSchemeSearch(e.target.value); setSchemePage(1); }} className={iCls + " pl-8"} />
                  </div>
                  <GoldBtn onClick={() => { setModalMode("create"); setSchemeForm(defaultSchemeForm); setIsSchemeModalOpen(true); }} className="w-full sm:w-auto shrink-0">
                    <Plus className="w-3.5 h-3.5" /> Add Scheme
                  </GoldBtn>
                </div>

                <div className="rounded-xl border overflow-hidden shadow-sm" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                  <GoldRule />
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr style={{ backgroundColor: "#0F1B35", color: "#FAF8F4" }}>
                          {["Reference","Scheme","Eligibility Params","Status",""].map(h => (
                            <th key={h} className="px-4 py-3.5 text-[10px] font-semibold tracking-widest uppercase">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: cardBorder }}>
                        {paginatedSchemes.map(s => (
                          <tr key={s.id} className="transition-colors" style={{ borderColor: cardBorder }}>
                            <td className="px-4 py-3.5">
                              <p className="font-mono text-[10px]" style={{ color: textMuted }}>{s.id}</p>
                              <p className="font-semibold text-yellow-700 text-[10px] mt-0.5">{s.schemeId}</p>
                            </td>
                            <td className="px-4 py-3.5 max-w-xs">
                              <p className="font-semibold text-sm" style={{ color: textMain }}>{s.schemeName}</p>
                              <p className="text-[10px] italic mt-0.5 truncate" style={{ color: textMuted }}>{s.ministry}</p>
                            </td>
                            <td className="px-4 py-3.5 text-[11px] space-y-0.5" style={{ color: textMuted }}>
                              <p>Category: <span className="font-semibold" style={{ color: textMain }}>{s.category}</span></p>
                              <p>Income: <span className="font-semibold" style={{ color: textMain }}>≤ ₹{s.incomeLimit.toLocaleString()}</span></p>
                              <p>Gender: <span className="font-semibold" style={{ color: textMain }}>{s.gender}</span></p>
                            </td>
                            <td className="px-4 py-3.5">
                              <RoyalBadge variant={s.status === "ACTIVE" ? "emerald" : "rose"}>{s.status}</RoyalBadge>
                            </td>
                            <td className="px-4 py-3.5 text-right space-x-1">
                              <button onClick={() => { setModalMode("edit"); setEditingSchemeId(s.id); setSchemeForm({ schemeName: s.schemeName, description: s.description, ministry: s.ministry, state: s.state, category: s.category, eligibility: s.eligibility, benefits: s.benefits, applicationLink: s.applicationLink, documentsRequired: s.documentsRequired.join(", "), incomeLimit: s.incomeLimit, ageLimit: s.ageLimit, gender: s.gender, status: s.status }); setIsSchemeModalOpen(true); }}
                                className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button onClick={() => handleDeleteScheme(s.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {totalPages > 1 && (
                    <div className="px-5 py-3 border-t flex items-center justify-between" style={{ borderColor: cardBorder, backgroundColor: isDark ? "#0e0e14" : "#faf8f4" }}>
                      <p className="text-xs" style={{ color: textMuted }}>Page {schemePage} of {totalPages}</p>
                      <div className="flex gap-2">
                        {(["Previous","Next"] as const).map((lbl, idx) => (
                          <button key={lbl} disabled={idx === 0 ? schemePage === 1 : schemePage === totalPages}
                            onClick={() => setSchemePage(p => idx === 0 ? p - 1 : p + 1)}
                            className="px-3 py-1.5 text-xs rounded-lg border transition-colors disabled:opacity-40"
                            style={{ borderColor: cardBorder, color: textMuted }}>{lbl}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ─── JOBS ──────────────────────────────────────────────────────── */}
            {crmView === "jobs" && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5 bg-blue-50 border border-blue-200/60 rounded-xl p-3.5 text-xs text-blue-800 max-w-2xl leading-relaxed">
                    <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    Vacancies are synced every 6 hours from <strong>www.myscheme.gov.in</strong>. Manual additions go live immediately.
                  </div>
                  <GoldBtn onClick={() => { setJobForm(defaultJobForm); setIsJobModalOpen(true); }} className="w-full sm:w-auto shrink-0">
                    <Plus className="w-3.5 h-3.5" /> Add Vacancy
                  </GoldBtn>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {jobs.map(job => (
                    <div key={job.id} className="rounded-xl border p-5 flex flex-col justify-between" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <RoyalBadge variant="indigo">{job.organization}</RoyalBadge>
                          <button onClick={() => handleDeleteJob(job.id)} className="p-1 rounded text-stone-400 hover:text-red-500 transition-colors shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                        <h4 style={{ fontFamily: "'Playfair Display',serif", fontWeight: 600, fontSize: "14px", color: textMain }}>{job.jobTitle}</h4>
                        <p className="text-[10px] italic" style={{ color: textMuted }}>{job.department}</p>
                      </div>
                      <div className="mt-4 pt-3 border-t text-[11px] space-y-1.5" style={{ borderColor: cardBorder }}>
                        {[["Vacancies",`${job.vacancies} posts`],["State",job.state==="All"?"National":job.state],["Qualification",job.qualification],["Deadline",job.lastDate?new Date(job.lastDate).toLocaleDateString():"N/A"]].map(([k,v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <span style={{ color: textMuted }}>{k}</span>
                            <span className="font-medium truncate max-w-[130px] text-right" style={{ color: textMain }}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ─── EXAMS ─────────────────────────────────────────────────────── */}
            {crmView === "exams" && (
              <div className="space-y-5">
                <div className="flex justify-end">
                  <GoldBtn onClick={() => { setExamForm(defaultExamForm); setIsExamModalOpen(true); }}>
                    <Plus className="w-3.5 h-3.5" /> Add Exam
                  </GoldBtn>
                </div>
                <div className="rounded-xl border overflow-hidden shadow-sm" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                  <GoldRule />
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr style={{ backgroundColor: "#0F1B35", color: "#FAF8F4" }}>
                          {["Examination","Body","Exam Date","Application Window","Link",""].map(h => (
                            <th key={h} className="px-4 py-3.5 text-[10px] font-semibold tracking-widest uppercase">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: cardBorder }}>
                        {exams.map(ex => (
                          <tr key={ex.id} className="transition-colors" style={{ borderColor: cardBorder }}>
                            <td className="px-4 py-3.5 font-semibold" style={{ color: textMain }}>{ex.examName}</td>
                            <td className="px-4 py-3.5 font-medium" style={{ color: textMuted }}>{ex.conductingBody}</td>
                            <td className="px-4 py-3.5">
                              <span className="font-mono text-[10px] px-2 py-1 rounded-lg font-semibold" style={{ backgroundColor: isDark?"#1a1a28":"#f5f3ee", color: textMain }}>{ex.examDate}</span>
                            </td>
                            <td className="px-4 py-3.5 text-[11px] space-y-0.5" style={{ color: textMuted }}>
                              <div className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />{ex.applicationStartDate}</div>
                              <div className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />{ex.applicationEndDate}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <a href={ex.officialWebsite} target="_blank" rel="noreferrer" className="text-yellow-700 hover:text-yellow-900 font-semibold flex items-center gap-0.5">Portal <ExternalLink className="w-3 h-3" /></a>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <button onClick={() => handleDeleteExam(ex.id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ─── ENQUIRIES ─────────────────────────────────────────────────── */}
            {crmView === "enquiries" && (() => {
              const filtered = enquiries.filter(enq => {
                const ms = enquiryStatusFilter === "All" || enq.status === enquiryStatusFilter;
                const q  = enquirySearch.toLowerCase();
                const mm = !q || [enq.name,enq.email,enq.mobile,enq.district,enq.state,enq.message].join(" ").toLowerCase().includes(q);
                return ms && mm;
              });

              return (
                <div className="space-y-5">
                  <div className="rounded-xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-3" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="text-[10px] font-semibold tracking-widest uppercase flex items-center gap-1 mr-1" style={{ color: textMuted }}><Filter className="w-3 h-3" />Status</span>
                      {["All","NEW","CONTACTED","IN_PROGRESS","CLOSED"].map(st => {
                        const cnt = st === "All" ? enquiries.length : enquiries.filter(e => e.status === st).length;
                        const act = enquiryStatusFilter === st;
                        return (
                          <button key={st} onClick={() => setEnquiryStatusFilter(st)}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all"
                            style={act ? { background: "linear-gradient(135deg,#8B6914,#C9A84C)", color: "#0F1B35", borderColor: "#C9A84C" } : { backgroundColor: isDark?"#1a1a28":"#faf8f4", borderColor: cardBorder, color: textMuted }}>
                            {st.replace("_"," ")}
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-semibold" style={act ? { backgroundColor:"rgba(0,0,0,0.15)", color:"#0F1B35" } : { backgroundColor: isDark?"#222230":"#e7e5e4", color: textMuted }}>{cnt}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="relative w-full md:w-56">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5" style={{ color: textMuted }} />
                      <input type="text" placeholder="Search…" value={enquirySearch} onChange={e => setEnquirySearch(e.target.value)} className={iCls + " pl-8"} />
                    </div>
                  </div>

                  {filtered.length === 0 ? (
                    <div className="rounded-xl border py-14 text-center" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                      <p className="text-sm" style={{ color: textMuted }}>No enquiries match your filters.</p>
                      {(enquiryStatusFilter !== "All" || enquirySearch) && <button onClick={() => { setEnquiryStatusFilter("All"); setEnquirySearch(""); }} className="text-xs text-yellow-700 font-medium hover:underline mt-2">Reset filters</button>}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filtered.map(enq => (
                        <div key={enq.id} className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: cardBorder }}>
                            <div>
                              <h4 style={{ fontFamily: "'Playfair Display',serif", fontWeight: 600, color: textMain, fontSize: "14px" }}>{enq.name}</h4>
                              <p className="text-[11px] mt-0.5" style={{ color: textMuted }}>{enq.mobile} · {enq.email} · {enq.district}, {enq.state}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono" style={{ color: textMuted }}>{new Date(enq.createdAt).toLocaleDateString()}</span>
                              <select value={enq.status} onChange={e => handleUpdateEnquiry(enq.id, e.target.value)}
                                className="text-[10px] font-semibold px-2 py-1 rounded-lg border focus:outline-none"
                                style={{ backgroundColor: isDark?"#1a1a28":"#faf8f4", borderColor: cardBorder, color: textMain }}>
                                <option value="NEW">New</option>
                                <option value="CONTACTED">Contacted</option>
                                <option value="IN_PROGRESS">In Progress</option>
                                <option value="CLOSED">Closed</option>
                              </select>
                            </div>
                          </div>
                          <p className="text-xs italic leading-relaxed border-l-2 border-yellow-600/40 pl-3" style={{ color: textMuted }}>"{enq.message}"</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ─── APPLICANTS ────────────────────────────────────────────────── */}
            {crmView === "applicants" && (
              <div className="space-y-5">
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-[10px] font-semibold tracking-widest uppercase flex items-center gap-1 mr-1" style={{ color: textMuted }}><Filter className="w-3 h-3" />Phase</span>
                  {["All","NEW","DOCUMENT_PENDING","APPLIED","APPROVED","REJECTED"].map(st => (
                    <button key={st} onClick={() => setApplicantFilter(st)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all"
                      style={applicantFilter === st ? { background:"linear-gradient(135deg,#8B6914,#C9A84C)", color:"#0F1B35", borderColor:"#C9A84C" } : { backgroundColor: isDark?"#1a1a28":"#faf8f4", borderColor: cardBorder, color: textMuted }}>
                      {st.replace("_"," ")}
                    </button>
                  ))}
                </div>
                <div className="space-y-4">
                  {applicants.filter(a => applicantFilter === "All" || a.applicationStatus === applicantFilter).map(app => (
                    <RoyalApplicantCard key={app.id} applicant={app} isDark={isDark} cardBg={cardBg} cardBorder={cardBorder} textMain={textMain} textMuted={textMuted}
                      onSave={(s, n) => handleUpdateApplicant(app.id, s, n)} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* ════════════════ MODALS ════════════════════════════════════════════ */}
      {(isSchemeModalOpen || isJobModalOpen || isExamModalOpen) && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ backgroundColor: "rgba(15,27,53,0.78)", backdropFilter: "blur(4px)" }}>

          {/* SCHEME MODAL */}
          {isSchemeModalOpen && (
            <div className={modalCard} style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
              <GoldRule />
              <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: cardBorder }}>
                <div><SectionEyebrow>Scheme Management</SectionEyebrow>
                  <h3 style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:"18px", color:textMain }}>{modalMode==="create"?"Create Welfare Scheme":"Edit Scheme"}</h3></div>
                <button onClick={() => setIsSchemeModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors text-sm">×</button>
              </div>
              <form onSubmit={handleSaveScheme} className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div><label className={lCls}>Scheme Name</label><input required type="text" placeholder="Pradhan Mantri Kisan Samman Nidhi" value={schemeForm.schemeName} onChange={e => setSchemeForm({...schemeForm,schemeName:e.target.value})} className={iCls} /></div>
                <div><label className={lCls}>Description</label><textarea required rows={2} value={schemeForm.description} onChange={e => setSchemeForm({...schemeForm,description:e.target.value})} className={iCls+" resize-none"} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Ministry</label><input required type="text" value={schemeForm.ministry} onChange={e => setSchemeForm({...schemeForm,ministry:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>State</label><select value={schemeForm.state} onChange={e => setSchemeForm({...schemeForm,state:e.target.value})} className={sCls}>{INDIAN_STATES.map(s=><option key={s}>{s}</option>)}</select></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className={lCls}>Category</label><select value={schemeForm.category} onChange={e => setSchemeForm({...schemeForm,category:e.target.value})} className={sCls}>{RESERVATION_CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
                  <div><label className={lCls}>Income Limit (₹)</label><input type="number" value={schemeForm.incomeLimit} onChange={e => setSchemeForm({...schemeForm,incomeLimit:Number(e.target.value)})} className={iCls} /></div>
                  <div><label className={lCls}>Age Limit</label><input type="number" value={schemeForm.ageLimit} onChange={e => setSchemeForm({...schemeForm,ageLimit:Number(e.target.value)})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className={lCls}>Gender</label><select value={schemeForm.gender} onChange={e => setSchemeForm({...schemeForm,gender:e.target.value})} className={sCls}><option value="All">All</option><option value="Female">Female</option><option value="Male">Male</option></select></div>
                  <div><label className={lCls}>Application URL</label><input type="text" value={schemeForm.applicationLink} onChange={e => setSchemeForm({...schemeForm,applicationLink:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Status</label><select value={schemeForm.status} onChange={e => setSchemeForm({...schemeForm,status:e.target.value})} className={sCls}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></div>
                </div>
                <div><label className={lCls}>Documents Required (comma-separated)</label><input type="text" value={schemeForm.documentsRequired} onChange={e => setSchemeForm({...schemeForm,documentsRequired:e.target.value})} className={iCls} /></div>
                <div><label className={lCls}>Eligibility Criteria</label><textarea required rows={2} value={schemeForm.eligibility} onChange={e => setSchemeForm({...schemeForm,eligibility:e.target.value})} className={iCls+" resize-none"} /></div>
                <div><label className={lCls}>Benefits</label><input required type="text" value={schemeForm.benefits} onChange={e => setSchemeForm({...schemeForm,benefits:e.target.value})} className={iCls} /></div>
                <GoldBtn type="submit" className="w-full">{modalMode==="create"?"Publish Scheme":"Save Changes"}</GoldBtn>
              </form>
            </div>
          )}

          {/* JOB MODAL */}
          {isJobModalOpen && (
            <div className={modalCard} style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
              <GoldRule />
              <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: cardBorder }}>
                <div><SectionEyebrow>Recruitment</SectionEyebrow>
                  <h3 style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:"18px", color:textMain }}>Add Job Vacancy</h3></div>
                <button onClick={() => setIsJobModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors text-sm">×</button>
              </div>
              <form onSubmit={handleSaveJob} className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Job Title</label><input required type="text" placeholder="Junior Research Fellow" value={jobForm.jobTitle} onChange={e => setJobForm({...jobForm,jobTitle:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Department</label><input required type="text" placeholder="Department of Space" value={jobForm.department} onChange={e => setJobForm({...jobForm,department:e.target.value})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Organisation</label><input required type="text" placeholder="ISRO" value={jobForm.organization} onChange={e => setJobForm({...jobForm,organization:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Qualification</label><input required type="text" placeholder="B.Tech / M.Sc" value={jobForm.qualification} onChange={e => setJobForm({...jobForm,qualification:e.target.value})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className={lCls}>Age Limit</label><input type="number" value={jobForm.ageLimit} onChange={e => setJobForm({...jobForm,ageLimit:Number(e.target.value)})} className={iCls} /></div>
                  <div><label className={lCls}>Vacancies</label><input type="number" value={jobForm.vacancies} onChange={e => setJobForm({...jobForm,vacancies:Number(e.target.value)})} className={iCls} /></div>
                  <div><label className={lCls}>Salary</label><input type="text" placeholder="₹56,100/month" value={jobForm.salary} onChange={e => setJobForm({...jobForm,salary:e.target.value})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Deadline</label><input type="date" value={jobForm.lastDate} onChange={e => setJobForm({...jobForm,lastDate:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Apply Link</label><input type="url" value={jobForm.applyLink} onChange={e => setJobForm({...jobForm,applyLink:e.target.value})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>State</label><select value={jobForm.state} onChange={e => setJobForm({...jobForm,state:e.target.value})} className={sCls}>{INDIAN_STATES.map(s=><option key={s}>{s}</option>)}</select></div>
                  <div><label className={lCls}>Category</label><select value={jobForm.category} onChange={e => setJobForm({...jobForm,category:e.target.value})} className={sCls}>{RESERVATION_CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
                </div>
                <GoldBtn type="submit" className="w-full">Publish Vacancy</GoldBtn>
              </form>
            </div>
          )}

          {/* EXAM MODAL */}
          {isExamModalOpen && (
            <div className={modalCard} style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
              <GoldRule />
              <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: cardBorder }}>
                <div><SectionEyebrow>Exam Registry</SectionEyebrow>
                  <h3 style={{ fontFamily:"'Playfair Display',serif", fontWeight:700, fontSize:"18px", color:textMain }}>Add Exam Notification</h3></div>
                <button onClick={() => setIsExamModalOpen(false)} className="w-8 h-8 rounded-full flex items-center justify-center text-stone-400 hover:bg-stone-100 hover:text-stone-700 transition-colors text-sm">×</button>
              </div>
              <form onSubmit={handleSaveExam} className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Exam Name</label><input required type="text" placeholder="UPSC Civil Services" value={examForm.examName} onChange={e => setExamForm({...examForm,examName:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Conducting Body</label><input required type="text" placeholder="UPSC" value={examForm.conductingBody} onChange={e => setExamForm({...examForm,conductingBody:e.target.value})} className={iCls} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div><label className={lCls}>Notification Date</label><input type="date" value={examForm.notificationDate} onChange={e => setExamForm({...examForm,notificationDate:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Exam Date</label><input type="date" value={examForm.examDate} onChange={e => setExamForm({...examForm,examDate:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>State</label><select value={examForm.state} onChange={e => setExamForm({...examForm,state:e.target.value})} className={sCls}>{INDIAN_STATES.map(s=><option key={s}>{s}</option>)}</select></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={lCls}>Applications Open</label><input type="date" value={examForm.applicationStartDate} onChange={e => setExamForm({...examForm,applicationStartDate:e.target.value})} className={iCls} /></div>
                  <div><label className={lCls}>Applications Close</label><input type="date" value={examForm.applicationEndDate} onChange={e => setExamForm({...examForm,applicationEndDate:e.target.value})} className={iCls} /></div>
                </div>
                <div><label className={lCls}>Official Website</label><input type="url" value={examForm.officialWebsite} onChange={e => setExamForm({...examForm,officialWebsite:e.target.value})} className={iCls} /></div>
                <GoldBtn type="submit" className="w-full">Publish Exam Notification</GoldBtn>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Royal Applicant Card ─────────────────────────────────────────────────────
interface RoyalApplicantCardProps {
  applicant: Applicant;
  isDark: boolean;
  cardBg: string;
  cardBorder: string;
  textMain: string;
  textMuted: string;
  onSave: (status: string, notes: string) => Promise<void>;
}

function RoyalApplicantCard({ applicant, isDark, cardBg, cardBorder, textMain, textMuted, onSave }: RoyalApplicantCardProps) {
  const [status, setStatus]     = useState(applicant.applicationStatus);
  const [notes, setNotes]       = useState(applicant.notes);
  const [hasEdits, setHasEdits] = useState(false);

  const BADGE_MAP: Record<string, "amber"|"indigo"|"navy"|"emerald"|"rose"> = {
    NEW:"amber", DOCUMENT_PENDING:"indigo", APPLIED:"navy", APPROVED:"emerald", REJECTED:"rose"
  };

  const inputCls = `w-full text-xs px-3 py-2 rounded-lg border focus:outline-none ${isDark ? "bg-stone-800 border-stone-700 text-stone-100" : "bg-white border-stone-200 text-stone-800"}`;
  const selectCls = `w-full text-xs px-3 py-2 rounded-lg border focus:outline-none ${isDark ? "bg-stone-800 border-stone-700 text-stone-100" : "bg-white border-stone-200 text-stone-800"}`;

  return (
    <div className="rounded-xl border p-5 space-y-4" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b" style={{ borderColor: cardBorder }}>
        <div>
          <div className="flex items-center gap-2">
            <User className="w-3.5 h-3.5 text-yellow-600" />
            <h4 style={{ fontFamily:"'Playfair Display',serif", fontWeight:600, fontSize:"14px", color:textMain }}>{applicant.name}</h4>
          </div>
          <p className="text-[11px] mt-0.5" style={{ color: textMuted }}>{applicant.mobile} · {applicant.email}</p>
        </div>
        <span className={`inline-flex items-center text-[10px] font-semibold tracking-widest uppercase px-2 py-0.5 rounded border ${{amber:"bg-amber-50 text-amber-800 border-amber-300/60",indigo:"bg-indigo-50 text-indigo-700 border-indigo-200",navy:"bg-blue-950/10 text-blue-900 border-blue-900/20",emerald:"bg-emerald-50 text-emerald-800 border-emerald-300/60",rose:"bg-red-50 text-red-700 border-red-200"}[BADGE_MAP[applicant.applicationStatus] || "slate"]}`}>
          {applicant.applicationStatus.replace("_"," ")}
        </span>
      </div>

      <div>
        <p className="text-[10px] font-semibold tracking-widest uppercase mb-1.5" style={{ color: textMuted }}>Recommended Schemes</p>
        <div className="flex flex-wrap gap-1.5">
          {applicant.recommendedSchemes.map((name, i) => (
            <span key={i} className="text-[10px] px-2 py-0.5 rounded-lg border font-medium" style={{ backgroundColor: isDark?"#1a1a28":"#faf8f4", borderColor: cardBorder, color: textMain }}>{name}</span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
        <div>
          <label className="block text-[10px] font-semibold tracking-widest uppercase mb-1.5" style={{ color: textMuted }}>Phase</label>
          <select value={status} onChange={e => { setStatus(e.target.value); setHasEdits(true); }} className={selectCls}>
            <option value="NEW">New</option>
            <option value="DOCUMENT_PENDING">Document Pending</option>
            <option value="APPLIED">Applied</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[10px] font-semibold tracking-widest uppercase mb-1.5" style={{ color: textMuted }}>Staff Notes</label>
          <div className="flex gap-2">
            <input type="text" value={notes} onChange={e => { setNotes(e.target.value); setHasEdits(true); }} className={inputCls + " flex-1"} />
            {hasEdits && (
              <button onClick={() => { onSave(status, notes); setHasEdits(false); }}
                className="px-3 py-2 rounded-lg text-xs font-semibold shrink-0 transition-opacity"
                style={{ background:"linear-gradient(135deg,#8B6914,#C9A84C)", color:"#0F1B35" }}>
                Save
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}