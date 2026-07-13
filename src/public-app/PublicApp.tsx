import React, { useState, useEffect } from "react";
import {
  Search,
  FileText,
  Briefcase,
  Calendar,
  Sparkles,
  Compass,
  ArrowRight,
  User,
  IndianRupee,
  ArrowLeft,
  ChevronRight,
  Info,
  CheckCircle,
  HelpCircle,
  Clock,
  Check,
  RefreshCw,
  GraduationCap,
  Users,
  Sprout,
  Landmark,
  Award,
  Heart,
  Home as HomeIcon,
  Shield,
  Droplet,
  Cpu,
  Flame,
  Star,
  BookmarkPlus,
  BookmarkCheck,
  Crown,
  Scroll,
  Building2
} from "lucide-react";
import { Scheme, Job, Exam, INDIAN_STATES, RESERVATION_CATEGORIES, MYSCHEME_CATEGORIES, MySchemeCategory } from "../types";

// ─── Design tokens ────────────────────────────────────────────────────────────
// Palette: Royal Navy #0F1B35  |  Imperial Gold #C9A84C  |  Pale Gold #E8C97A
//          Cream #FAF7F0        |  Deep Cream #F3EED8    |  Onyx #1A1A2E
//          Slate #6B7280        |  Emerald #1A6B4A
// Typography: "Playfair Display" (serif, display) + "Inter" (body/UI)

const FONT_LINK = `https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap`;

const injectFonts = () => {
  if (typeof document !== "undefined" && !document.getElementById("royal-fonts")) {
    const link = document.createElement("link");
    link.id = "royal-fonts";
    link.rel = "stylesheet";
    link.href = FONT_LINK;
    document.head.appendChild(link);
  }
};

// ─── Reusable royal primitives ────────────────────────────────────────────────

const GoldDivider = ({ className = "" }: { className?: string }) => (
  <div className={`flex items-center gap-3 ${className}`}>
    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-yellow-600/40 to-transparent" />
    <div className="w-1.5 h-1.5 rotate-45 bg-yellow-600/50" />
    <div className="flex-1 h-px bg-gradient-to-r from-transparent via-yellow-600/40 to-transparent" />
  </div>
);

const RoyalBadge = ({ children, variant = "gold" }: { children: React.ReactNode; variant?: "gold" | "navy" | "emerald" | "slate" }) => {
  const variants = {
    gold: "bg-yellow-50 text-yellow-800 border-yellow-300/60",
    navy: "bg-blue-950/10 text-blue-900 border-blue-900/20",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-300/60",
    slate: "bg-slate-100 text-slate-600 border-slate-200",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold tracking-widest uppercase px-2.5 py-1 rounded border ${variants[variant]}`}>
      {children}
    </span>
  );
};

const SectionEyebrow = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2.5 mb-3">
    <div className="w-px h-4 bg-yellow-600" />
    <span className="text-[10px] font-semibold tracking-[0.2em] uppercase text-yellow-700">{children}</span>
  </div>
);

export default function PublicApp() {
  injectFonts();

  const [currentView, setCurrentView] = useState<"home" | "schemes" | "scheme-details" | "jobs" | "exams" | "recommend" | "contact" | "citizen-hub">("home");
  const [selectedSchemeId, setSelectedSchemeId] = useState<string | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<any | null>(null);

  useEffect(() => {
    const handleUrlChange = () => {
      const path = window.location.pathname;
      const match = path.match(/^\/schemes\/([^/]+)/);
      if (match) {
        setSelectedSchemeId(match[1]);
        setCurrentView("scheme-details");
      }
    };
    handleUrlChange();
    window.addEventListener("popstate", handleUrlChange);
    return () => window.removeEventListener("popstate", handleUrlChange);
  }, []);

  useEffect(() => {
    if (selectedSchemeId) {
      fetch(`/api/public/schemes/${selectedSchemeId}`)
        .then(res => { if (!res.ok) throw new Error(); return res.json(); })
        .then(data => setSelectedScheme(data))
        .catch(() => showToast("Failed to load scheme details.", "error"));
    } else {
      setSelectedScheme(null);
    }
  }, [selectedSchemeId]);

  const [citizenUser, setCitizenUser] = useState<any>(() => {
    try { const s = localStorage.getItem("pocket-gov-citizen"); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [citizenAuthMode, setCitizenAuthMode] = useState<"login" | "register">("login");
  const [authPromptSchemeId, setAuthPromptSchemeId] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const showToast = (message: string, type: "success" | "error" | "info" = "success") => setToast({ message, type });
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t); } }, [toast]);

  const [citLoginEmail, setCitLoginEmail] = useState("");
  const [citLoginPassword, setCitLoginPassword] = useState("");
  const [citRegisterName, setCitRegisterName] = useState("");
  const [citRegisterEmail, setCitRegisterEmail] = useState("");
  const [citRegisterPassword, setCitRegisterPassword] = useState("");
  const [citRegisterMobile, setCitRegisterMobile] = useState("");
  const [citRegisterState, setCitRegisterState] = useState("Tamil Nadu");
  const [citRegisterCategory, setCitRegisterCategory] = useState("General");
  const [citAuthError, setCitAuthError] = useState("");
  const [citAuthLoading, setCitAuthLoading] = useState(false);
  const [citAuthSuccess, setCitAuthSuccess] = useState("");

  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const [schemeSearch, setSchemeSearch] = useState("");
  const [schemeState, setSchemeState] = useState("All");
  const [schemeCategory, setSchemeCategory] = useState("All");
  const [schemeMinistry, setSchemeMinistry] = useState("All");
  const [schemeSector, setSchemeSector] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState<MySchemeCategory | null>(null);
  const [schemePage, setSchemePage] = useState(1);
  const [schemeStatusFilter, setSchemeStatusFilter] = useState("All");

  useEffect(() => setSchemePage(1), [schemeSearch, schemeState, schemeCategory, schemeMinistry, schemeSector, schemeStatusFilter]);

  const [jobSearch, setJobSearch] = useState("");
  const [jobState, setJobState] = useState("All");

  const [recommendForm, setRecommendForm] = useState({ age: 24, gender: "Female", state: "Tamil Nadu", income: 180000, occupation: "Student", category: "SC" });
  const [recommendLoading, setRecommendLoading] = useState(false);
  const [recommendResults, setRecommendResults] = useState<Scheme[]>([]);
  const [aiInsights, setAiInsights] = useState("");

  const [contactForm, setContactForm] = useState({ name: "", mobile: "", email: "", state: "Tamil Nadu", district: "", message: "" });
  const [contactSuccess, setContactSuccess] = useState(false);
  const [submittingContact, setSubmittingContact] = useState(false);

  useEffect(() => {
    if (citizenUser) {
      setContactForm(prev => ({ ...prev, name: citizenUser.name || prev.name, email: citizenUser.email || prev.email, mobile: citizenUser.mobile || prev.mobile, state: citizenUser.state || prev.state || "Tamil Nadu" }));
    } else {
      setContactForm(prev => ({ ...prev, name: "", email: "", mobile: "", state: "Tamil Nadu" }));
    }
  }, [citizenUser]);

  useEffect(() => { fetchInitialData(); }, []);

  useEffect(() => {
    const stored = localStorage.getItem("pocket-gov-citizen");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.id) {
          fetch(`/api/public/citizen/profile/${parsed.id}`)
            .then(res => { if (res.ok) return res.json(); if (res.status === 404 || res.status === 401) { localStorage.removeItem("pocket-gov-citizen"); localStorage.removeItem("pocket-gov-citizen-token"); setCitizenUser(null); } throw new Error(); })
            .then(data => { if (data?.citizen) { setCitizenUser(data.citizen); localStorage.setItem("pocket-gov-citizen", JSON.stringify(data.citizen)); } })
            .catch(() => {});
        }
      } catch {}
    }
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [resSchemes, resJobs, resExams] = await Promise.all([fetch("/api/public/schemes"), fetch("/api/public/jobs"), fetch("/api/public/exams")]);
      setSchemes(await resSchemes.json());
      setJobs(await resJobs.json());
      setExams(await resExams.json());
    } catch { } finally { setLoading(false); }
  };

  const handleToggleBookmarkAfterLogin = async (userObj: any, schemeId: string) => {
    try {
      const token = localStorage.getItem("pocket-gov-citizen-token") || `citizen-jwt-${userObj.id}`;
      const response = await fetch(`/api/bookmarks/${schemeId}`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` } });
      const data = await response.json();
      if (response.ok && data.savedSchemes) {
        setCitizenUser((current: any) => { const u = { ...current, savedSchemes: data.savedSchemes }; localStorage.setItem("pocket-gov-citizen", JSON.stringify(u)); return u; });
        showToast(data.message || "Scheme saved to your collection.", "success");
      }
    } catch {}
  };

  const handleCitizenLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setCitAuthLoading(true); setCitAuthError(""); setCitAuthSuccess("");
    try {
      const response = await fetch("/api/public/citizen/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: citLoginEmail, password: citLoginPassword }) });
      const data = await response.json();
      if (response.ok && data.citizen) {
        setCitizenUser(data.citizen); localStorage.setItem("pocket-gov-citizen", JSON.stringify(data.citizen));
        if (data.token) localStorage.setItem("pocket-gov-citizen-token", data.token);
        setCitAuthSuccess("Welcome back. Loading your profile…"); setCitLoginEmail(""); setCitLoginPassword("");
        setRecommendForm(prev => ({ ...prev, state: data.citizen.state || "Tamil Nadu", category: data.citizen.category || "General" }));
        if (authPromptSchemeId) { await handleToggleBookmarkAfterLogin(data.citizen, authPromptSchemeId); setAuthPromptSchemeId(null); setTimeout(() => setIsAuthModalOpen(false), 600); }
        setTimeout(() => setCitAuthSuccess(""), 1500);
      } else { setCitAuthError(data.error || "Incorrect credentials. Please try again."); }
    } catch { setCitAuthError("Unable to reach authentication service."); } finally { setCitAuthLoading(false); }
  };

  const handleCitizenRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setCitAuthLoading(true); setCitAuthError(""); setCitAuthSuccess("");
    try {
      const response = await fetch("/api/public/citizen/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: citRegisterName, email: citRegisterEmail, password: citRegisterPassword, mobile: citRegisterMobile, state: citRegisterState, category: citRegisterCategory }) });
      const data = await response.json();
      if (response.ok && data.citizen) {
        setCitizenUser(data.citizen); localStorage.setItem("pocket-gov-citizen", JSON.stringify(data.citizen));
        if (data.token) localStorage.setItem("pocket-gov-citizen-token", data.token);
        setCitAuthSuccess("Account created. Welcome aboard."); setCitRegisterName(""); setCitRegisterEmail(""); setCitRegisterPassword(""); setCitRegisterMobile("");
        setRecommendForm(prev => ({ ...prev, state: data.citizen.state || "Tamil Nadu", category: data.citizen.category || "General" }));
        if (authPromptSchemeId) { await handleToggleBookmarkAfterLogin(data.citizen, authPromptSchemeId); setAuthPromptSchemeId(null); setTimeout(() => setIsAuthModalOpen(false), 600); }
        setTimeout(() => setCitAuthSuccess(""), 1500);
      } else { setCitAuthError(data.error || "Registration failed. Please try again."); }
    } catch { setCitAuthError("Unable to establish server connection."); } finally { setCitAuthLoading(false); }
  };

  const handleToggleBookmark = async (schemeId: string) => {
    if (!citizenUser) { setAuthPromptSchemeId(schemeId); setIsAuthModalOpen(true); return; }
    try {
      const token = localStorage.getItem("pocket-gov-citizen-token") || `citizen-jwt-${citizenUser.id}`;
      const response = await fetch(`/api/bookmarks/${schemeId}`, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` } });
      const data = await response.json();
      if (response.ok && data.savedSchemes) {
        setCitizenUser((prev: any) => { const u = { ...prev, savedSchemes: data.savedSchemes }; localStorage.setItem("pocket-gov-citizen", JSON.stringify(u)); return u; });
        showToast(data.message || "Collection updated.", "success");
      } else { showToast(data.error || "Could not update collection.", "error"); }
    } catch { showToast("Network error.", "error"); }
  };

  const handleCitizenLogout = () => { setCitizenUser(null); localStorage.removeItem("pocket-gov-citizen"); localStorage.removeItem("pocket-gov-citizen-token"); setCurrentView("home"); };

  const handleRecommendSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setRecommendLoading(true);
    try {
      const response = await fetch("/api/public/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(recommendForm) });
      const data = await response.json();
      if (data.recommendations) { setRecommendResults(data.recommendations); setAiInsights(data.aiInsights || ""); }
    } catch {} finally { setRecommendLoading(false); }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmittingContact(true);
    try {
      const response = await fetch("/api/public/enquiry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(contactForm) });
      if (response.ok) { setContactSuccess(true); setContactForm({ name: "", mobile: "", email: "", state: "Tamil Nadu", district: "", message: "" }); }
    } catch {} finally { setSubmittingContact(false); }
  };

  const uniqueMinistries = Array.from(new Set(schemes.map(s => s.ministry))).filter(Boolean).sort();

  const filteredSchemes = schemes.filter(s => {
    const matchesSearch = [s.schemeName, s.description, s.ministry, s.sector].join(" ").toLowerCase().includes(schemeSearch.toLowerCase());
    const matchesState = schemeState === "All" || s.state === "All" || s.state.toLowerCase() === schemeState.toLowerCase();
    const matchesCategory = schemeCategory === "All" || s.category === "All" || s.category.toLowerCase() === schemeCategory.toLowerCase();
    const matchesMinistry = schemeMinistry === "All" || s.ministry?.toLowerCase().includes(schemeMinistry.toLowerCase());
    const matchesSector = schemeSector === "All" || s.sector === "All" || s.sector?.toLowerCase() === schemeSector.toLowerCase();
    const isActive = !s.status || s.status.toUpperCase() === "ACTIVE";
    const matchesStatus = schemeStatusFilter === "All" || (schemeStatusFilter === "Active" && isActive) || (schemeStatusFilter === "Inactive" && !isActive);
    return matchesSearch && matchesState && matchesCategory && matchesMinistry && matchesSector && matchesStatus;
  });

  const schemesPerPage = 10;
  const totalSchemePages = Math.ceil(filteredSchemes.length / schemesPerPage) || 1;
  const paginatedSchemes = filteredSchemes.slice((schemePage - 1) * schemesPerPage, schemePage * schemesPerPage);

  const filteredJobs = jobs.filter(j => {
    const matchesSearch = [j.jobTitle, j.organization, j.department, j.qualification].join(" ").toLowerCase().includes(jobSearch.toLowerCase());
    const matchesState = jobState === "All" || j.state === "All" || j.state.toLowerCase() === jobState.toLowerCase();
    return matchesSearch && matchesState;
  });

  const renderCategoryIcon = (iconName: string, className: string = "w-5 h-5") => {
    const icons: Record<string, React.ReactNode> = {
      GraduationCap: <GraduationCap className={className} />, Users: <Users className={className} />, Sprout: <Sprout className={className} />,
      Landmark: <Landmark className={className} />, Briefcase: <Briefcase className={className} />, Award: <Award className={className} />,
      Heart: <Heart className={className} />, Home: <HomeIcon className={className} />, Shield: <Shield className={className} />,
      Droplet: <Droplet className={className} />, Cpu: <Cpu className={className} />, Flame: <Flame className={className} />,
      Compass: <Compass className={className} />,
    };
    return icons[iconName] ?? <FileText className={className} />;
  };

  // ─── Input & select shared style ─────────────────────────────────────────
  const inputCls = "w-full text-xs px-3 py-2.5 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-yellow-600/50 focus:border-yellow-600/50 transition text-stone-800 placeholder:text-stone-400";
  const selectCls = "w-full text-xs px-3 py-2.5 bg-white border border-stone-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-yellow-600/50 text-stone-800";
  const labelCls = "block text-[10px] font-semibold tracking-widest uppercase text-stone-500 mb-1.5";

  // ─── Scheme card ──────────────────────────────────────────────────────────
  const SchemeCard = ({ s, compact = false }: { s: Scheme; compact?: boolean; key?: React.Key }) => {
    const isSaved = citizenUser && (citizenUser.savedSchemes || []).includes(s.id);
    const isCentral = s.state === "All";
    const isActive = !s.status || s.status.toUpperCase() === "ACTIVE";
    return (
      <div
        onClick={() => { setSelectedSchemeId(s.id); setCurrentView("scheme-details"); window.history.pushState({}, "", `/schemes/${s.id}`); }}
        className="group bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between cursor-pointer hover:border-yellow-500/60 hover:shadow-[0_4px_24px_rgba(201,168,76,0.12)] transition-all duration-200"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <RoyalBadge variant={isCentral ? "navy" : "gold"}>{isCentral ? "Central" : s.state}</RoyalBadge>
              <RoyalBadge variant={isActive ? "emerald" : "slate"}>{isActive ? "Active" : "Closed"}</RoyalBadge>
            </div>
            <span className="text-[10px] text-stone-400 font-mono shrink-0">{s.schemeId}</span>
          </div>
          <h4 style={{ fontFamily: "'Playfair Display', serif" }} className="text-base font-semibold text-stone-900 leading-snug group-hover:text-yellow-800 transition-colors">
            {s.schemeName}
          </h4>
          {!compact && <p className="text-xs text-stone-500 leading-relaxed line-clamp-2">{s.description}</p>}
          <div className="flex flex-wrap gap-1.5">
            <span className="text-[10px] px-2 py-0.5 bg-stone-100 text-stone-600 rounded font-medium">{s.category}</span>
            {s.incomeLimit && <span className="text-[10px] px-2 py-0.5 bg-stone-100 text-stone-600 rounded font-medium">≤ ₹{s.incomeLimit.toLocaleString()}</span>}
            {s.gender !== "All" && <span className="text-[10px] px-2 py-0.5 bg-rose-50 text-rose-700 rounded font-medium">{s.gender}</span>}
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
          <span className="text-stone-400 text-[10px] italic truncate max-w-[140px]">{s.ministry}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); handleToggleBookmark(s.id); }}
              className={`p-1.5 rounded-lg border transition-all ${isSaved ? "bg-yellow-50 text-yellow-600 border-yellow-300" : "bg-white text-stone-400 border-stone-200 hover:text-yellow-500 hover:border-yellow-300"}`}
            >
              {isSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setSelectedSchemeId(s.id); setCurrentView("scheme-details"); window.history.pushState({}, "", `/schemes/${s.id}`); }}
              className="bg-stone-900 hover:bg-yellow-700 text-white text-[10px] font-semibold px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
            >
              View Details <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ─── Auth forms (reused in hub and modal) ────────────────────────────────
  const AuthForms = ({ isModal = false }: { isModal?: boolean }) => (
    <div className="space-y-5">
      <div className="grid grid-cols-2 p-1 bg-stone-100 rounded-lg gap-1">
        {(["login", "register"] as const).map(mode => (
          <button key={mode} type="button" onClick={() => { setCitizenAuthMode(mode); setCitAuthError(""); setCitAuthSuccess(""); }}
            className={`py-2 text-xs font-semibold rounded-md transition-all ${citizenAuthMode === mode ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"}`}>
            {mode === "login" ? "Sign In" : "Create Profile"}
          </button>
        ))}
      </div>

      {citAuthError && <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-lg">{citAuthError}</div>}
      {citAuthSuccess && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-lg text-center">{citAuthSuccess}</div>}

      {citizenAuthMode === "login" ? (
        <form onSubmit={handleCitizenLoginSubmit} className="space-y-4">
          <div><label className={labelCls}>Email Address</label><input required type="email" placeholder="citizen@gov.in" value={citLoginEmail} onChange={e => setCitLoginEmail(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Password</label><input required type="password" placeholder="••••••••" value={citLoginPassword} onChange={e => setCitLoginPassword(e.target.value)} className={inputCls} /></div>
          <button type="submit" disabled={citAuthLoading} className="w-full bg-stone-900 hover:bg-yellow-700 text-white font-semibold text-xs py-3 rounded-lg transition-colors">
            {citAuthLoading ? "Verifying…" : isModal ? "Sign In & Save Scheme" : "Sign In to Account"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleCitizenRegisterSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>Full Name</label><input required type="text" placeholder="Aravind Swamy" value={citRegisterName} onChange={e => setCitRegisterName(e.target.value)} className={inputCls} /></div>
            <div><label className={labelCls}>Mobile</label><input required type="tel" maxLength={10} placeholder="9876543210" value={citRegisterMobile} onChange={e => setCitRegisterMobile(e.target.value)} className={inputCls} /></div>
          </div>
          <div><label className={labelCls}>Email</label><input required type="email" placeholder="aravind@gmail.com" value={citRegisterEmail} onChange={e => setCitRegisterEmail(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>Password</label><input required type="password" placeholder="Min 6 characters" value={citRegisterPassword} onChange={e => setCitRegisterPassword(e.target.value)} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>State</label><select value={citRegisterState} onChange={e => setCitRegisterState(e.target.value)} className={selectCls}>{INDIAN_STATES.filter(s => s !== "All").map(s => <option key={s}>{s}</option>)}</select></div>
            <div><label className={labelCls}>Category</label><select value={citRegisterCategory} onChange={e => setCitRegisterCategory(e.target.value)} className={selectCls}>{RESERVATION_CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></div>
          </div>
          <button type="submit" disabled={citAuthLoading} className="w-full bg-stone-900 hover:bg-yellow-700 text-white font-semibold text-xs py-3 rounded-lg transition-colors">
            {citAuthLoading ? "Creating Profile…" : isModal ? "Register & Save Scheme" : "Create Citizen Account"}
          </button>
        </form>
      )}
    </div>
  );

  // ─────────────────────────────────────────────────────────────────────────
  //  RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen font-sans flex flex-col" style={{ fontFamily: "'Inter', sans-serif", backgroundColor: "#FAF8F4" }}>

      {/* ── Thin announcement strip ── */}
      <div className="border-b border-yellow-700/20 px-4 py-1.5 text-center" style={{ backgroundColor: "#0F1B35" }}>
        <p className="text-[10px] font-medium tracking-widest uppercase text-yellow-400/80">
          Government of India &nbsp;·&nbsp; National Citizen Welfare Portal &nbsp;·&nbsp; Digital India Initiative
        </p>
      </div>

      {/* ── Royal Header ── */}
      <header className="sticky top-0 z-50 border-b border-yellow-700/25 shadow-sm" style={{ backgroundColor: "#0F1B35" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-6">

          {/* Brand */}
          <button onClick={() => setCurrentView("home")} className="flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-full border-2 border-yellow-600/50 flex items-center justify-center" style={{ background: "linear-gradient(135deg, #1a2f55 0%, #0F1B35 100%)" }}>
              <Crown className="w-4 h-4 text-yellow-500" />
            </div>
            <div className="text-left">
              <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: "15px", color: "#FAF8F4", letterSpacing: "0.02em", lineHeight: 1.2 }}>
                Pocket Government
              </p>
              <p className="text-[9px] tracking-[0.18em] uppercase text-yellow-500/70">Citizen Welfare Portal</p>
            </div>
          </button>

          {/* Navigation */}
          <nav className="flex items-center gap-0.5 text-xs flex-wrap justify-end">
            {[
              { id: "home", label: "Home" },
              { id: "schemes", label: "Schemes" },
              { id: "jobs", label: "Govt Jobs" },
              { id: "exams", label: "Exams" },
              { id: "contact", label: "Enquiry" },
            ].map(({ id, label }) => (
              <button key={id}
                onClick={() => setCurrentView(id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${(currentView === id || (id === "schemes" && currentView === "scheme-details")) ? "text-yellow-400 bg-white/10" : "text-stone-300 hover:text-yellow-300 hover:bg-white/5"}`}>
                {label}
              </button>
            ))}
            <button
              onClick={() => setCurrentView("recommend")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${currentView === "recommend" ? "bg-yellow-600 text-white" : "bg-yellow-600/20 text-yellow-400 hover:bg-yellow-600/30 border border-yellow-600/30"}`}>
              <Sparkles className="w-3 h-3" /> AI Recommender
            </button>
            <button
              onClick={() => setCurrentView("citizen-hub")}
              className={`ml-1 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all ${currentView === "citizen-hub" ? "bg-white text-stone-900 border-white" : "border-white/20 text-stone-200 hover:bg-white/10 hover:border-white/30"}`}>
              <User className="w-3 h-3" />
              {citizenUser ? citizenUser.name.split(" ")[0] : "Login"}
            </button>
          </nav>
        </div>

        {/* Gold accent line */}
        <div className="h-px w-full" style={{ background: "linear-gradient(90deg, transparent 0%, #C9A84C 30%, #E8C97A 50%, #C9A84C 70%, transparent 100%)" }} />
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {loading && (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-2 border-yellow-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs tracking-widest uppercase text-stone-400">Retrieving official records…</p>
          </div>
        )}

        {!loading && (
          <>

            {/* ════════════════ HOME ════════════════ */}
            {currentView === "home" && (
              <div className="space-y-12">

                {/* Hero */}
                <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  {/* Gold accent bar at top */}
                  <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />

                  <div className="px-8 sm:px-14 py-12 sm:py-16 flex flex-col lg:flex-row items-center gap-10">
                    {/* Text */}
                    <div className="flex-1 space-y-5 max-w-2xl">
                      <SectionEyebrow>National Single-Window Initiative</SectionEyebrow>
                      <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: "clamp(28px, 4vw, 42px)", lineHeight: 1.2 }} className="text-stone-900">
                        Every Citizen.<br />
                        <span style={{ color: "#8B6914" }}>Every Entitlement.</span>
                      </h2>
                      <p className="text-stone-500 text-sm leading-relaxed max-w-lg">
                        We index Central Ministries and State Departments to match your reservation category, income bracket, gender, and occupation with eligible welfare schemes — instantly and accurately.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <button onClick={() => setCurrentView("recommend")}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-white transition-all shadow-sm hover:shadow-md"
                          style={{ background: "linear-gradient(135deg, #8B6914 0%, #C9A84C 100%)" }}>
                          <Sparkles className="w-3.5 h-3.5" /> AI Scheme Matcher
                        </button>
                        <button onClick={() => setCurrentView("schemes")}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 transition-all border border-stone-200">
                          Browse All Schemes <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Stats cluster */}
                    <div className="shrink-0 grid grid-cols-2 gap-3 w-full lg:w-72">
                      {[
                        { label: "Indexed Schemes", value: "4,728", sub: `${schemes.length} loaded` },
                        { label: "Open Vacancies", value: jobs.reduce((s, j) => s + j.vacancies, 0).toLocaleString(), sub: "active posts" },
                        { label: "Exam Alerts", value: String(exams.length), sub: "notifications" },
                        { label: "AI Engine", value: "Live", sub: "real-time match", accent: true },
                      ].map(stat => (
                        <div key={stat.label} className={`p-4 rounded-xl border ${stat.accent ? "border-yellow-300/60 bg-yellow-50" : "border-stone-200 bg-stone-50"}`}>
                          <p className="text-[10px] font-semibold tracking-widest uppercase text-stone-400">{stat.label}</p>
                          <p style={{ fontFamily: "'Playfair Display', serif" }} className={`text-xl font-bold mt-1 ${stat.accent ? "text-yellow-800" : "text-stone-900"}`}>{stat.value}</p>
                          <p className="text-[10px] text-stone-400 mt-0.5">{stat.sub}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Featured content grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                  {/* Schemes column */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Scroll className="w-4 h-4 text-yellow-700" />
                        <span style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-800 text-base">Featured Welfare Schemes</span>
                      </div>
                      <button onClick={() => setCurrentView("schemes")} className="text-xs text-yellow-700 hover:text-yellow-900 font-medium flex items-center gap-0.5 transition-colors">
                        View All <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {schemes.slice(0, 4).map(s => <SchemeCard key={s.id} s={s} />)}
                    </div>
                  </div>

                  {/* Right panel */}
                  <div className="space-y-6">

                    {/* Jobs */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-indigo-600" />
                          <span style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-800 text-base">Recruitment</span>
                        </div>
                        <button onClick={() => setCurrentView("jobs")} className="text-xs text-indigo-600 hover:underline font-medium">View All</button>
                      </div>
                      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden divide-y divide-stone-100">
                        {jobs.slice(0, 3).map(job => (
                          <div key={job.id} className="p-4 hover:bg-stone-50 transition-colors space-y-1.5">
                            <p className="font-semibold text-xs text-stone-900">{job.jobTitle}</p>
                            <div className="flex justify-between text-[11px] text-stone-500">
                              <span>{job.organization}</span>
                              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-medium">{job.vacancies} posts</span>
                            </div>
                            <p className="text-[11px] text-stone-400">Deadline: <span className="font-medium text-stone-600">{job.lastDate}</span></p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Exams */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-emerald-700" />
                          <span style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-800 text-base">Upcoming Exams</span>
                        </div>
                        <button onClick={() => setCurrentView("exams")} className="text-xs text-emerald-700 hover:underline font-medium">View All</button>
                      </div>
                      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden divide-y divide-stone-100">
                        {exams.slice(0, 2).map(exam => (
                          <div key={exam.id} className="p-4 hover:bg-stone-50 transition-colors space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-semibold text-xs text-stone-900">{exam.examName}</p>
                              <RoyalBadge variant="emerald">{exam.conductingBody}</RoyalBadge>
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
                              <Clock className="w-3 h-3" /> Exam: <strong className="text-stone-700">{exam.examDate}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Category registry */}
                <div className="space-y-6">
                  <GoldDivider />
                  <div className="flex items-end justify-between">
                    <div>
                      <SectionEyebrow>Official myScheme.gov.in Registry</SectionEyebrow>
                      <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="text-xl font-semibold text-stone-900">
                        Browse by Welfare Sector
                      </h3>
                      <p className="text-xs text-stone-500 mt-1">4,728 schemes across 13 major categories</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {MYSCHEME_CATEGORIES.map(cat => (
                      <button key={cat.name} onClick={() => setSelectedCategory(cat)}
                        className="group text-left bg-white border border-stone-200 rounded-xl p-5 hover:border-yellow-500/60 hover:shadow-[0_4px_20px_rgba(201,168,76,0.10)] transition-all duration-200 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="p-2 bg-stone-100 group-hover:bg-yellow-50 rounded-lg transition-colors text-stone-500 group-hover:text-yellow-700">
                            {renderCategoryIcon(cat.iconName, "w-4 h-4")}
                          </div>
                          <span className="text-[10px] font-semibold text-stone-400 font-mono">{cat.count}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-stone-800 group-hover:text-yellow-800 transition-colors leading-tight">{cat.name}</p>
                          <p className="text-[11px] text-stone-400 mt-0.5 line-clamp-2">{cat.description}</p>
                        </div>
                        <div className="text-[10px] text-yellow-700 font-semibold flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          Explore <ArrowRight className="w-3 h-3" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* ════════════════ SCHEMES ════════════════ */}
            {currentView === "schemes" && (
              <div className="space-y-6">
                <div className="border-b border-stone-200 pb-5">
                  <SectionEyebrow>Official Directory</SectionEyebrow>
                  <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">Government Welfare Schemes</h2>
                  <p className="text-stone-500 text-sm mt-1">Central subsidies, state initiatives, agricultural benefits, and scholarship grants.</p>
                </div>

                {/* Filters */}
                <div className="bg-white p-5 rounded-xl border border-stone-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
                  <div className="lg:col-span-1 space-y-1">
                    <label className={labelCls}>Search</label>
                    <div className="relative">
                      <input type="text" placeholder="PM-Kisan, scholarship…" value={schemeSearch} onChange={e => setSchemeSearch(e.target.value)} className={inputCls + " pl-8"} />
                      <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" />
                    </div>
                  </div>
                  <div><label className={labelCls}>Sector</label><select value={schemeSector} onChange={e => setSchemeSector(e.target.value)} className={selectCls}><option value="All">All Sectors</option>{MYSCHEME_CATEGORIES.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}</select></div>
                  <div><label className={labelCls}>State</label><select value={schemeState} onChange={e => setSchemeState(e.target.value)} className={selectCls}>{INDIAN_STATES.map(s => <option key={s}>{s}</option>)}</select></div>
                  <div><label className={labelCls}>Category</label><select value={schemeCategory} onChange={e => setSchemeCategory(e.target.value)} className={selectCls}>{RESERVATION_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></div>
                  <div><label className={labelCls}>Ministry</label><select value={schemeMinistry} onChange={e => setSchemeMinistry(e.target.value)} className={selectCls}><option value="All">All</option>{uniqueMinistries.map(m => <option key={m}>{m}</option>)}</select></div>
                  <div><label className={labelCls}>Status</label><select value={schemeStatusFilter} onChange={e => setSchemeStatusFilter(e.target.value)} className={selectCls}><option value="All">All</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select></div>
                </div>

                {/* Category ribbon */}
                <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-3">
                  <p className="text-[10px] font-semibold tracking-widest uppercase text-stone-400 flex items-center gap-1.5"><Compass className="w-3 h-3 text-yellow-600" /> Filter by category</p>
                  <div className="flex flex-wrap gap-2">
                    {MYSCHEME_CATEGORIES.map(cat => {
                      const active = schemeSector.toLowerCase() === cat.name.toLowerCase();
                      return (
                        <button key={cat.name} onClick={() => { if (active) { setSchemeSector("All"); } else { setSchemeSector(cat.name); setSchemeSearch(""); } setSelectedCategory(cat); }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${active ? "border-yellow-600 bg-yellow-50 text-yellow-800" : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50"}`}>
                          {renderCategoryIcon(cat.iconName, "w-3 h-3")}
                          {cat.name}
                          <span className={`font-mono text-[10px] ${active ? "text-yellow-600" : "text-stone-400"}`}>({cat.count})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Results */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-stone-600 font-medium">
                      <span className="font-semibold text-stone-900">{filteredSchemes.length}</span> schemes matched
                      {(schemeSearch || schemeState !== "All" || schemeCategory !== "All" || schemeMinistry !== "All" || schemeSector !== "All") && (
                        <button onClick={() => { setSchemeSearch(""); setSchemeState("All"); setSchemeCategory("All"); setSchemeMinistry("All"); setSchemeSector("All"); setSchemeStatusFilter("All"); fetchInitialData(); }}
                          className="ml-3 text-xs text-yellow-700 hover:text-yellow-900 font-medium underline">Clear filters</button>
                      )}
                    </p>
                    <button onClick={fetchInitialData} className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-800 border border-stone-200 px-2.5 py-1.5 rounded-lg bg-white transition-colors">
                      <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} /> Refresh
                    </button>
                  </div>

                  {filteredSchemes.length === 0 ? (
                    <div className="bg-white border border-stone-200 rounded-xl p-16 text-center space-y-3">
                      <HelpCircle className="w-8 h-8 text-stone-300 mx-auto" />
                      <p className="font-medium text-stone-700">No schemes match your filters.</p>
                      <p className="text-xs text-stone-400">Try clearing some filters to broaden the results.</p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {paginatedSchemes.map(s => <SchemeCard key={s.id} s={s} />)}
                      </div>

                      {totalSchemePages > 1 && (
                        <div className="flex items-center justify-between bg-white border border-stone-200 rounded-xl px-5 py-3.5">
                          <p className="text-xs text-stone-500">
                            {(schemePage - 1) * schemesPerPage + 1}–{Math.min(schemePage * schemesPerPage, filteredSchemes.length)} of {filteredSchemes.length}
                          </p>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => { setSchemePage(p => Math.max(p - 1, 1)); window.scrollTo({ top: 300, behavior: "smooth" }); }} disabled={schemePage === 1}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${schemePage === 1 ? "text-stone-300 border-stone-100 bg-stone-50 cursor-not-allowed" : "text-stone-600 border-stone-200 hover:bg-stone-50"}`}>Previous</button>
                            {Array.from({ length: totalSchemePages }, (_, i) => i + 1).filter(n => n === 1 || n === totalSchemePages || Math.abs(n - schemePage) <= 1).map((n, idx, arr) => (
                              <React.Fragment key={n}>
                                {idx > 0 && n - arr[idx - 1] > 1 && <span className="text-stone-400 text-xs px-1">…</span>}
                                <button onClick={() => { setSchemePage(n); window.scrollTo({ top: 300, behavior: "smooth" }); }}
                                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${schemePage === n ? "bg-stone-900 text-white" : "border border-stone-200 text-stone-600 hover:bg-stone-50"}`}>{n}</button>
                              </React.Fragment>
                            ))}
                            <button onClick={() => { setSchemePage(p => Math.min(p + 1, totalSchemePages)); window.scrollTo({ top: 300, behavior: "smooth" }); }} disabled={schemePage === totalSchemePages}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${schemePage === totalSchemePages ? "text-stone-300 border-stone-100 bg-stone-50 cursor-not-allowed" : "text-stone-600 border-stone-200 hover:bg-stone-50"}`}>Next</button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ════════════════ SCHEME DETAILS ════════════════ */}
            {currentView === "scheme-details" && selectedScheme && (
              <div className="space-y-6">
                <button onClick={() => setCurrentView("schemes")} className="flex items-center gap-1.5 text-xs text-stone-500 hover:text-stone-900 font-medium transition-colors">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Directory
                </button>

                <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-sm">
                  {/* Header bar */}
                  <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />
                  <div className="px-8 sm:px-10 py-8 border-b border-stone-100" style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a2f55 100%)" }}>
                    <div className="flex flex-wrap items-center gap-2 mb-4">
                      <RoyalBadge variant="gold">{selectedScheme.state === "All" ? "Central Scheme" : `${selectedScheme.state} State`}</RoyalBadge>
                      <span className="text-stone-400 text-xs">{selectedScheme.ministry}</span>
                    </div>
                    <h2 style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: "clamp(20px, 3vw, 28px)", color: "#FAF8F4" }}>
                      {selectedScheme.schemeName}
                    </h2>
                    <p className="text-stone-300 text-sm mt-2 max-w-3xl leading-relaxed">{selectedScheme.description}</p>
                  </div>

                  <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-7">
                      {[
                        { title: "Eligibility Criteria", content: selectedScheme.eligibility, style: "bg-stone-50 border-stone-100 text-stone-700" },
                        { title: "Benefits Provided", content: selectedScheme.benefits, style: "bg-emerald-50 border-emerald-100 text-emerald-900", icon: <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" /> },
                      ].map(section => (
                        <div key={section.title} className="space-y-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-0.5 h-4 rounded-full bg-yellow-600" />
                            <h3 className="text-xs font-semibold tracking-widest uppercase text-stone-500">{section.title}</h3>
                          </div>
                          <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm leading-relaxed ${section.style}`}>
                            {section.icon && section.icon}
                            <p>{section.content}</p>
                          </div>
                        </div>
                      ))}

                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-0.5 h-4 rounded-full bg-yellow-600" />
                          <h3 className="text-xs font-semibold tracking-widest uppercase text-stone-500">Required Documents</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {selectedScheme.documentsRequired.map((doc: string, idx: number) => (
                            <div key={idx} className="flex items-center gap-2.5 bg-stone-50 border border-stone-100 rounded-lg px-3 py-2.5">
                              <span className="w-5 h-5 bg-yellow-100 text-yellow-800 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0">{idx + 1}</span>
                              <span className="text-xs text-stone-700">{doc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                      <div className="bg-stone-50 border border-stone-200 rounded-xl p-5 space-y-4">
                        <h4 className="text-xs font-semibold tracking-widest uppercase text-stone-400 pb-3 border-b border-stone-200">Eligibility Parameters</h4>
                        <dl className="space-y-3 text-xs">
                          {[
                            { label: "Income Limit", value: `₹${selectedScheme.incomeLimit.toLocaleString()} per annum` },
                            { label: "Age Limit", value: `${selectedScheme.ageLimit} years` },
                            { label: "Gender", value: selectedScheme.gender },
                            { label: "Category", value: selectedScheme.category },
                          ].map(({ label, value }) => (
                            <div key={label} className="flex justify-between items-center">
                              <dt className="text-stone-400 font-medium">{label}</dt>
                              <dd className="font-semibold text-stone-800">{value}</dd>
                            </div>
                          ))}
                        </dl>

                        <div className="pt-3 border-t border-stone-200 space-y-2">
                          <a href={selectedScheme.applicationLink} target="_blank" rel="noreferrer"
                            className="block w-full text-center py-2.5 rounded-lg text-xs font-semibold text-white transition-all"
                            style={{ background: "linear-gradient(135deg, #1A6B4A 0%, #0f5c3d 100%)" }}>
                            Apply on Official Portal ↗
                          </a>
                          <button onClick={() => handleToggleBookmark(selectedScheme.id)}
                            className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium border transition-all ${citizenUser && (citizenUser.savedSchemes || []).includes(selectedScheme.id) ? "bg-yellow-50 text-yellow-800 border-yellow-300" : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"}`}>
                            {citizenUser && (citizenUser.savedSchemes || []).includes(selectedScheme.id) ? <><BookmarkCheck className="w-3.5 h-3.5" /> Saved</> : <><BookmarkPlus className="w-3.5 h-3.5" /> Save to Collection</>}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════ AI RECOMMENDER ════════════════ */}
            {currentView === "recommend" && (
              <div className="space-y-6">
                <div className="border-b border-stone-200 pb-5">
                  <SectionEyebrow>Artificial Intelligence</SectionEyebrow>
                  <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">Personalised Scheme Matcher</h2>
                  <p className="text-stone-500 text-sm mt-1">Submit your household profile to receive AI-curated scheme recommendations.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Form */}
                  <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-5 self-start">
                    <h3 className="text-xs font-semibold tracking-widest uppercase text-stone-400 pb-3 border-b border-stone-100 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Demographic Profile</h3>
                    <form onSubmit={handleRecommendSubmit} className="space-y-4">
                      <div><label className={labelCls}>Age</label><input type="number" value={recommendForm.age} min={1} max={100} onChange={e => setRecommendForm({ ...recommendForm, age: Number(e.target.value) })} className={inputCls} /></div>
                      <div>
                        <label className={labelCls}>Gender</label>
                        <div className="grid grid-cols-3 gap-2">
                          {["Female", "Male", "Other"].map(g => (
                            <button key={g} type="button" onClick={() => setRecommendForm({ ...recommendForm, gender: g })}
                              className={`py-2 rounded-lg text-xs font-medium border transition-all ${recommendForm.gender === g ? "bg-stone-900 text-white border-stone-900" : "bg-white text-stone-600 border-stone-200 hover:bg-stone-50"}`}>{g}</button>
                          ))}
                        </div>
                      </div>
                      <div><label className={labelCls}>State</label><select value={recommendForm.state} onChange={e => setRecommendForm({ ...recommendForm, state: e.target.value })} className={selectCls}>{INDIAN_STATES.filter(s => s !== "All").map(s => <option key={s}>{s}</option>)}</select></div>
                      <div><label className={labelCls}>Annual Income (₹)</label><div className="relative"><input type="number" value={recommendForm.income} min={0} step={10000} onChange={e => setRecommendForm({ ...recommendForm, income: Number(e.target.value) })} className={inputCls + " pl-8"} /><IndianRupee className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" /></div></div>
                      <div><label className={labelCls}>Occupation</label><select value={recommendForm.occupation} onChange={e => setRecommendForm({ ...recommendForm, occupation: e.target.value })} className={selectCls}><option value="Student">Student</option><option value="Farmer & Agricultural Laborer">Farmer</option><option value="Unemployed / Jobseeker">Unemployed</option><option value="Daily Wage Laborer">Daily Wage</option><option value="Self-Employed / Micro Merchant">Self-Employed</option><option value="Retired Senior Citizen">Retired</option></select></div>
                      <div><label className={labelCls}>Reservation Category</label><select value={recommendForm.category} onChange={e => setRecommendForm({ ...recommendForm, category: e.target.value })} className={selectCls}>{RESERVATION_CATEGORIES.filter(c => c !== "All").map(c => <option key={c}>{c}</option>)}</select></div>
                      <button type="submit" disabled={recommendLoading}
                        className="w-full py-2.5 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-2 transition-all"
                        style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a3060 100%)" }}>
                        {recommendLoading ? "Analysing…" : "Generate Recommendations"}
                        <Sparkles className={`w-3.5 h-3.5 text-yellow-400 ${recommendLoading ? "animate-spin" : ""}`} />
                      </button>
                    </form>
                  </div>

                  {/* Results */}
                  <div className="lg:col-span-2 space-y-5">
                    {recommendResults.length === 0 ? (
                      <div className="bg-white border border-stone-200 rounded-xl p-16 text-center space-y-4 h-full flex flex-col items-center justify-center">
                        <Sparkles className="w-10 h-10 text-stone-300" />
                        <p className="font-medium text-stone-700">Awaiting profile submission</p>
                        <p className="text-xs text-stone-400 max-w-xs">Fill in your demographic details and click Generate to receive personalised recommendations.</p>
                      </div>
                    ) : (
                      <>
                        {aiInsights && (
                          <div className="rounded-xl border border-stone-200 overflow-hidden">
                            <div className="h-0.5 w-full" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />
                            <div className="p-5 space-y-3" style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a2f55 100%)" }}>
                              <div className="flex items-center gap-2">
                                <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
                                <span className="text-[10px] tracking-widest uppercase font-semibold text-yellow-400">Gemini AI Advisory</span>
                              </div>
                              <p className="text-stone-200 text-xs leading-relaxed whitespace-pre-line">{aiInsights}</p>
                            </div>
                          </div>
                        )}
                        <p className="text-xs text-stone-500 font-medium uppercase tracking-widest">{recommendResults.length} Recommended Schemes</p>
                        <div className="space-y-3">
                          {recommendResults.map(rec => (
                            <div key={rec.id} onClick={() => { setSelectedSchemeId(rec.id); setCurrentView("scheme-details"); window.history.pushState({}, "", `/schemes/${rec.id}`); }}
                              className="bg-white border border-stone-200 rounded-xl p-5 flex justify-between items-center gap-4 hover:border-yellow-500/60 hover:shadow-[0_4px_20px_rgba(201,168,76,0.10)] transition-all cursor-pointer">
                              <div className="space-y-1.5 flex-1">
                                <RoyalBadge variant={rec.state === "All" ? "navy" : "gold"}>{rec.state === "All" ? "National" : rec.state}</RoyalBadge>
                                <h5 style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-900 text-sm">{rec.schemeName}</h5>
                                <p className="text-xs text-stone-500 line-clamp-2">{rec.description}</p>
                              </div>
                              <div className="shrink-0 text-right space-y-1.5">
                                <p className="text-[10px] text-stone-400 uppercase font-semibold tracking-wide">Match</p>
                                <p style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-bold text-stone-900">{rec.score}%</p>
                                <button onClick={e => { e.stopPropagation(); setSelectedSchemeId(rec.id); setCurrentView("scheme-details"); window.history.pushState({}, "", `/schemes/${rec.id}`); }}
                                  className="text-[10px] font-semibold px-3 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors">View →</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════ JOBS ════════════════ */}
            {currentView === "jobs" && (
              <div className="space-y-6">
                <div className="border-b border-stone-200 pb-5">
                  <SectionEyebrow>Recruitment</SectionEyebrow>
                  <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">Government Job Vacancies</h2>
                  <p className="text-stone-500 text-sm mt-1">UPSC, SSC, Banking, and State Service Commission openings.</p>
                </div>

                <div className="bg-white p-4 rounded-xl border border-stone-200 flex flex-col sm:flex-row gap-4">
                  <div className="flex-1 relative"><Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-2.5" /><input type="text" placeholder="Inspector, Graduate Trainee…" value={jobSearch} onChange={e => setJobSearch(e.target.value)} className={inputCls + " pl-8"} /></div>
                  <div className="w-full sm:w-44"><select value={jobState} onChange={e => setJobState(e.target.value)} className={selectCls}>{INDIAN_STATES.map(s => <option key={s}>{s}</option>)}</select></div>
                </div>

                <p className="text-xs text-stone-400 font-medium">{filteredJobs.length} vacancies found</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredJobs.map(j => (
                    <div key={j.id} className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between hover:border-indigo-200 transition-all">
                      <div className="space-y-3">
                        <div className="flex justify-between items-start gap-2">
                          <RoyalBadge variant="navy">{j.organization}</RoyalBadge>
                          <span className="text-[10px] text-stone-400 italic">{j.department}</span>
                        </div>
                        <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-900 text-base">{j.jobTitle}</h3>
                        <div className="grid grid-cols-2 gap-2 text-xs bg-stone-50 rounded-lg p-3 border border-stone-100">
                          <div><p className="text-[10px] uppercase font-semibold text-stone-400 tracking-wider">Vacancies</p><p className="font-semibold text-stone-900 mt-0.5">{j.vacancies} Posts</p></div>
                          <div><p className="text-[10px] uppercase font-semibold text-stone-400 tracking-wider">Salary</p><p className="font-semibold text-stone-900 mt-0.5">{j.salary}</p></div>
                          <div className="col-span-2 pt-2 border-t border-stone-200 mt-1"><p className="text-[10px] uppercase font-semibold text-stone-400 tracking-wider">Qualification</p><p className="font-medium text-stone-700 mt-0.5">{j.qualification}</p></div>
                        </div>
                      </div>
                      <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                        <span className="text-xs text-red-600 font-medium">Deadline: {j.lastDate}</span>
                        <a href={j.applyLink} target="_blank" rel="noreferrer" className="text-xs font-semibold px-4 py-2 rounded-lg text-white transition-colors" style={{ backgroundColor: "#1a2f55" }}>Apply Online ↗</a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ════════════════ EXAMS ════════════════ */}
            {currentView === "exams" && (
              <div className="space-y-6">
                <div className="border-b border-stone-200 pb-5">
                  <SectionEyebrow>Examination Calendar</SectionEyebrow>
                  <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">Upcoming Examination Notifications</h2>
                  <p className="text-stone-500 text-sm mt-1">Schedules and registration windows from conducting public service bodies.</p>
                </div>

                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr style={{ backgroundColor: "#0F1B35", color: "#FAF8F4" }}>
                          {["Examination", "Jurisdiction", "Registration Window", "Exam Date", ""].map(h => (
                            <th key={h} className="px-5 py-3.5 text-[10px] font-semibold tracking-widest uppercase">{h}</th>
                          ))}
                        </tr>
                        <tr><td colSpan={5} className="h-px p-0" style={{ background: "linear-gradient(90deg, #C9A84C, #E8C97A, #C9A84C)" }} /></tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {exams.map(exam => (
                          <tr key={exam.id} className="hover:bg-stone-50 transition-colors">
                            <td className="px-5 py-4">
                              <p className="font-semibold text-stone-900 text-xs">{exam.examName}</p>
                              <p className="text-[11px] text-stone-400 mt-0.5">{exam.conductingBody}</p>
                            </td>
                            <td className="px-5 py-4 text-xs text-stone-600 font-medium">{exam.state === "All" ? "National" : exam.state}</td>
                            <td className="px-5 py-4 text-xs space-y-1">
                              <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />{exam.applicationStartDate}</div>
                              <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-red-500" />{exam.applicationEndDate}</div>
                            </td>
                            <td className="px-5 py-4"><span className="text-xs font-mono font-semibold bg-stone-100 text-stone-700 px-2.5 py-1 rounded-lg">{exam.examDate}</span></td>
                            <td className="px-5 py-4"><a href={exam.officialWebsite} target="_blank" rel="noreferrer" className="text-xs font-semibold text-yellow-700 hover:text-yellow-900 transition-colors">Portal ↗</a></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════ CONTACT ════════════════ */}
            {currentView === "contact" && (
              <div className="max-w-xl mx-auto space-y-6">
                <div className="text-center space-y-2">
                  <SectionEyebrow>Support Desk</SectionEyebrow>
                  <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">Citizen Support & Enquiries</h2>
                  <p className="text-stone-500 text-sm">Submit questions regarding eligibility, transfers, or registration issues.</p>
                </div>

                <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                  {contactSuccess ? (
                    <div className="text-center py-10 space-y-4">
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full mx-auto flex items-center justify-center">
                        <Check className="w-6 h-6" />
                      </div>
                      <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-900 text-lg">Enquiry Submitted</h3>
                      <p className="text-xs text-stone-500 max-w-xs mx-auto">Your request has been logged. A coordinator will contact you shortly.</p>
                      <button onClick={() => setContactSuccess(false)} className="text-xs font-medium text-stone-600 border border-stone-200 px-4 py-2 rounded-lg hover:bg-stone-50 transition-colors">Submit Another</button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className={labelCls}>Full Name</label><input required type="text" placeholder="Aravind Swamy" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} className={inputCls} /></div>
                        <div><label className={labelCls}>Mobile</label><input required type="tel" maxLength={10} placeholder="9876543210" value={contactForm.mobile} onChange={e => setContactForm({ ...contactForm, mobile: e.target.value })} className={inputCls} /></div>
                      </div>
                      <div><label className={labelCls}>Email</label><input required type="email" placeholder="aravind@gmail.com" value={contactForm.email} onChange={e => setContactForm({ ...contactForm, email: e.target.value })} className={inputCls} /></div>
                      <div className="grid grid-cols-2 gap-4">
                        <div><label className={labelCls}>State</label><select value={contactForm.state} onChange={e => setContactForm({ ...contactForm, state: e.target.value })} className={selectCls}>{INDIAN_STATES.filter(s => s !== "All").map(s => <option key={s}>{s}</option>)}</select></div>
                        <div><label className={labelCls}>District</label><input required type="text" placeholder="Madurai" value={contactForm.district} onChange={e => setContactForm({ ...contactForm, district: e.target.value })} className={inputCls} /></div>
                      </div>
                      <div><label className={labelCls}>Message</label><textarea required rows={4} placeholder="Describe your query…" value={contactForm.message} onChange={e => setContactForm({ ...contactForm, message: e.target.value })} className={inputCls + " resize-none"} /></div>
                      <button type="submit" disabled={submittingContact} className="w-full py-2.5 rounded-lg text-xs font-semibold text-white transition-all" style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a3060 100%)" }}>
                        {submittingContact ? "Submitting…" : "Submit Enquiry"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* ════════════════ CITIZEN HUB ════════════════ */}
            {currentView === "citizen-hub" && (
              <div className="max-w-4xl mx-auto space-y-6 pb-12">
                {!citizenUser ? (
                  <div className="max-w-md mx-auto space-y-6">
                    <div className="text-center space-y-2">
                      <SectionEyebrow>Citizen Locker</SectionEyebrow>
                      <h2 style={{ fontFamily: "'Playfair Display', serif" }} className="text-2xl font-semibold text-stone-900">National Citizen Hub</h2>
                      <p className="text-stone-500 text-xs">Create a profile to bookmark schemes, manage collections, and personalise your dashboard.</p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-sm">
                      <AuthForms />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Welcome */}
                    <div className="rounded-2xl border border-stone-200 overflow-hidden">
                      <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />
                      <div className="px-8 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4" style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a2f55 100%)" }}>
                        <div className="space-y-1">
                          <RoyalBadge variant="gold">Verified Citizen</RoyalBadge>
                          <h2 style={{ fontFamily: "'Playfair Display', serif", color: "#FAF8F4", fontSize: "22px", fontWeight: 700, marginTop: "6px" }}>
                            Welcome back, {citizenUser.name.split(" ")[0]}
                          </h2>
                          <p className="text-stone-400 text-xs">Reference: <span className="font-mono text-stone-300">{citizenUser.id}</span> · {citizenUser.state}</p>
                        </div>
                        <button onClick={handleCitizenLogout} className="text-xs font-medium px-4 py-2 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-500/10 transition-colors">Sign Out</button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Profile sidebar */}
                      <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 self-start">
                        <h3 className="text-xs font-semibold tracking-widest uppercase text-stone-400 border-b border-stone-100 pb-2.5 flex items-center gap-1.5"><User className="w-3 h-3" /> Profile</h3>
                        <dl className="space-y-3.5 text-xs">
                          {[{ label: "Name", value: citizenUser.name }, { label: "Email", value: citizenUser.email }, { label: "Mobile", value: `+91 ${citizenUser.mobile}` }, { label: "State", value: citizenUser.state }, { label: "Category", value: citizenUser.category }].map(({ label, value }) => (
                            <div key={label}>
                              <dt className="text-[10px] uppercase font-semibold text-stone-400 tracking-wider">{label}</dt>
                              <dd className="font-medium text-stone-800 mt-0.5 truncate">{value}</dd>
                            </div>
                          ))}
                        </dl>
                        <button onClick={() => { setRecommendForm(p => ({ ...p, state: citizenUser.state, category: citizenUser.category })); setCurrentView("recommend"); }}
                          className="w-full py-2.5 rounded-lg text-xs font-semibold text-white text-center transition-all"
                          style={{ background: "linear-gradient(135deg, #8B6914 0%, #C9A84C 100%)" }}>
                          Open AI Matcher
                        </button>
                      </div>

                      {/* Main content */}
                      <div className="md:col-span-2 space-y-5">
                        {/* Bookmarks */}
                        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                            <h3 className="text-sm font-semibold text-stone-900" style={{ fontFamily: "'Playfair Display', serif" }}>Saved Schemes</h3>
                            <span className="text-[10px] font-semibold bg-stone-100 text-stone-600 px-2 py-0.5 rounded-full">{(citizenUser.savedSchemes || []).length} saved</span>
                          </div>
                          {!(citizenUser.savedSchemes?.length > 0) ? (
                            <div className="text-center py-10 space-y-2">
                              <p className="text-xs text-stone-500">No schemes saved yet.</p>
                              <button onClick={() => setCurrentView("schemes")} className="text-xs text-yellow-700 font-medium hover:underline">Browse schemes →</button>
                            </div>
                          ) : (
                            <div className="divide-y divide-stone-100">
                              {schemes.filter(s => (citizenUser.savedSchemes || []).includes(s.id)).map(s => (
                                <div key={s.id} className="py-3.5 flex items-start justify-between gap-4">
                                  <div className="space-y-1 min-w-0">
                                    <p className="text-[10px] font-medium text-stone-400 font-mono">{s.schemeId} · {s.ministry}</p>
                                    <button onClick={() => { setSelectedSchemeId(s.id); setCurrentView("scheme-details"); }} className="font-semibold text-stone-900 text-xs hover:text-yellow-800 transition-colors text-left">{s.schemeName}</button>
                                    <p className="text-[11px] text-stone-400 line-clamp-1">{s.description}</p>
                                  </div>
                                  <div className="flex gap-1.5 shrink-0">
                                    <button onClick={() => { setSelectedSchemeId(s.id); setCurrentView("scheme-details"); }} className="text-[10px] font-medium px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 transition-colors">View</button>
                                    <button onClick={() => handleToggleBookmark(s.id)} className="text-[10px] font-medium px-2.5 py-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors">Remove</button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Local matches */}
                        <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                            <h3 className="text-sm font-semibold text-stone-900" style={{ fontFamily: "'Playfair Display', serif" }}>Local Matches</h3>
                            <span className="text-[10px] font-medium text-stone-400 bg-stone-50 border border-stone-200 px-2 py-0.5 rounded-full">{citizenUser.state} · {citizenUser.category}</span>
                          </div>
                          <div className="space-y-2.5">
                            {schemes.filter(s => (s.state === "All" || s.state.toLowerCase() === citizenUser.state.toLowerCase()) && (s.category === "All" || s.category.toLowerCase() === citizenUser.category.toLowerCase())).slice(0, 4).map(s => {
                              const isSaved = (citizenUser.savedSchemes || []).includes(s.id);
                              return (
                                <div key={s.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border border-stone-100 hover:border-stone-200 transition-colors">
                                  <div className="space-y-0.5 min-w-0">
                                    <span className="text-[9px] uppercase font-semibold text-emerald-600 tracking-wider">Eligible</span>
                                    <p className="text-xs font-semibold text-stone-800 truncate">{s.schemeName}</p>
                                  </div>
                                  <button onClick={() => handleToggleBookmark(s.id)}
                                    className={`shrink-0 text-[10px] font-medium px-3 py-1.5 rounded-lg transition-colors ${isSaved ? "bg-stone-100 text-stone-600" : "bg-stone-900 text-white hover:bg-yellow-700"}`}>
                                    {isSaved ? "Saved" : "Save"}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="mt-16 border-t border-stone-800 py-8" style={{ backgroundColor: "#0F1B35" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-px w-full mb-6" style={{ background: "linear-gradient(90deg, transparent 0%, #C9A84C 30%, #E8C97A 50%, #C9A84C 70%, transparent 100%)" }} />
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[11px]">
            <div className="text-center md:text-left">
              <p style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-200">Ministry of Electronics & Information Technology</p>
              <p className="text-stone-500 mt-0.5">National Informatics Centre · Digital India Initiative</p>
            </div>
            <div className="text-stone-500 text-center md:text-right">
              <p></p>
              <p className="mt-1"></p>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Category Modal ── */}
      {selectedCategory && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ backgroundColor: "rgba(15,27,53,0.7)", backdropFilter: "blur(4px)" }}>
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-stone-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="h-1 w-full shrink-0" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-stone-100 shrink-0" style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a2f55 100%)" }}>
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-xl text-yellow-400">{renderCategoryIcon(selectedCategory.iconName, "w-5 h-5")}</div>
                <div>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", color: "#FAF8F4", fontWeight: 700, fontSize: "18px" }}>{selectedCategory.name}</h3>
                  <RoyalBadge variant="gold">{selectedCategory.count} Live Schemes</RoyalBadge>
                </div>
              </div>
              <button onClick={() => setSelectedCategory(null)} className="text-stone-400 hover:text-white bg-white/10 hover:bg-white/20 w-8 h-8 rounded-full flex items-center justify-center text-sm transition-colors">×</button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              <div>
                <p className="text-[10px] font-semibold tracking-widest uppercase text-stone-400 mb-2">Sector Overview</p>
                <p className="text-sm text-stone-600 leading-relaxed">{selectedCategory.description}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-widest uppercase text-stone-400 mb-2">Subcategories</p>
                <div className="flex flex-wrap gap-1.5">{selectedCategory.subcategories.map((sub, i) => <span key={i} className="px-2.5 py-1 bg-stone-100 text-stone-700 text-xs rounded-lg font-medium border border-stone-200">{sub}</span>)}</div>
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-widest uppercase text-stone-400 mb-2">Flagship Programmes</p>
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
                  {selectedCategory.popularSchemes.map((scheme, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs">
                      <Check className="w-3.5 h-3.5 text-yellow-600 shrink-0 mt-0.5" />
                      <span className="font-medium text-stone-800">{scheme}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-yellow-50 border border-yellow-200/60 rounded-xl p-4 flex items-start gap-3">
                <Info className="w-4 h-4 text-yellow-700 shrink-0 mt-0.5" />
                <p className="text-xs text-yellow-800 leading-relaxed">These schemes are accessible through unified citizen service centres or at <strong>www.myscheme.gov.in</strong>. Create a Citizen Account here to check AI-matched eligibility instantly.</p>
              </div>
            </div>
            <div className="px-6 py-4 bg-stone-50 border-t border-stone-200 flex justify-end gap-2 shrink-0">
              <button onClick={() => setSelectedCategory(null)} className="px-4 py-2 text-xs font-medium text-stone-500 hover:text-stone-800 transition-colors">Close</button>
              <button onClick={() => { setSelectedCategory(null); setCurrentView("schemes"); setSchemeSector(selectedCategory.name); setSchemeSearch(""); setTimeout(() => window.scrollTo({ top: 300, behavior: "smooth" }), 100); }}
                className="px-4 py-2 text-xs font-semibold text-white rounded-lg transition-all flex items-center gap-1.5"
                style={{ background: "linear-gradient(135deg, #0F1B35 0%, #1a3060 100%)" }}>
                Browse Schemes <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Auth Modal ── */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4" style={{ backgroundColor: "rgba(15,27,53,0.75)", backdropFilter: "blur(4px)" }}>
          <div className="bg-white rounded-2xl w-full max-w-md border border-stone-200 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="h-1 w-full" style={{ background: "linear-gradient(90deg, #C9A84C 0%, #E8C97A 50%, #C9A84C 100%)" }} />
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <SectionEyebrow>Citizen Account</SectionEyebrow>
                  <h3 style={{ fontFamily: "'Playfair Display', serif" }} className="font-semibold text-stone-900 text-lg mt-1">Sign in to save schemes</h3>
                </div>
                <button onClick={() => { setIsAuthModalOpen(false); setAuthPromptSchemeId(null); }} className="text-stone-400 hover:text-stone-700 text-sm w-8 h-8 flex items-center justify-center rounded-full hover:bg-stone-100 transition-colors">×</button>
              </div>
              {authPromptSchemeId && schemes.find(s => s.id === authPromptSchemeId) && (
                <div className="bg-yellow-50 border border-yellow-200/60 rounded-lg p-3 flex items-start gap-2">
                  <Star className="w-3.5 h-3.5 text-yellow-600 shrink-0 mt-0.5" />
                  <div><p className="text-[10px] font-semibold text-yellow-700 uppercase tracking-wider">Saving</p><p className="text-xs font-semibold text-stone-800 mt-0.5">{schemes.find(s => s.id === authPromptSchemeId)?.schemeName}</p></div>
                </div>
              )}
              <AuthForms isModal />
            </div>
          </div>
        </div>
      )}

      {/* ── Toast ── */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[150] max-w-sm bg-white border border-stone-200 shadow-xl rounded-xl p-4 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full shrink-0 ${toast.type === "success" ? "bg-emerald-500" : toast.type === "error" ? "bg-red-500" : "bg-blue-500"}`} />
            <span className="text-stone-800 font-medium">{toast.message}</span>
          </div>
          <button onClick={() => setToast(null)} className="text-stone-400 hover:text-stone-700 ml-1 text-xs">×</button>
        </div>
      )}
    </div>
  );
}