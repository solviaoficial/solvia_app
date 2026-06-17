import { useState, useEffect, useCallback } from "react";
import { supabase } from "./supabaseClient.js";

// ─── DESIGN TOKENS (mesmo branding do app) ────────────────────────
const C = {
  bg:       "#F5F7FA",
  surface:  "#FFFFFF",
  card:     "#FFFFFF",
  border:   "#E8ECF2",
  blue:     "#00A8FF",
  green:    "#00C37A",
  grad:     "linear-gradient(90deg, #00A8FF 0%, #00C37A 100%)",
  gradDiag: "linear-gradient(135deg, #00A8FF 0%, #00C37A 100%)",
  success:  "#00C37A",
  warning:  "#F59E0B",
  danger:   "#EF4444",
  info:     "#00A8FF",
  text:     "#111827",
  body:     "#374151",
  muted:    "#9CA3AF",
  subtle:   "#F0F4F8",
  sidebar:  "#0F172A",
  sideText: "#94A3B8",
  sideActive:"#1E293B",
};

// ─── HELPERS ──────────────────────────────────────────────────────
const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso + (iso.includes("T") ? "" : "T00:00:00"));
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
};
const fmtCents = (cents) => {
  if (cents == null) return "—";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};
const daysUntil = (iso) => {
  if (!iso) return null;
  const diff = new Date(iso + "T00:00:00") - new Date();
  return Math.ceil(diff / 86400000);
};
const initials = (name) => {
  if (!name) return "?";
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
};
const statusColor = (s) => ({
  active: C.success, trialing: C.blue, past_due: C.warning,
  canceled: C.danger, paid: C.success, open: C.warning,
  failed: C.danger, void: C.muted, pending: C.warning,
  signed: C.success, expired: C.danger,
}[s] || C.muted);

const statusLabel = (s) => ({
  active: "Ativo", trialing: "Trial", past_due: "Inadimplente",
  canceled: "Cancelado", paid: "Pago", open: "Em aberto",
  failed: "Falhou", void: "Nulo", pending: "Pendente",
  signed: "Assinado", expired: "Expirado",
}[s] || s);

// ─── GLOBAL STYLES ────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: ${C.sidebar}; font-family: 'Inter', sans-serif; color: ${C.text}; }
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 4px; }

    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fade-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slide-in { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: translateX(0); } }

    .fade-in  { animation: fade-in  0.22s ease forwards; }
    .slide-in { animation: slide-in 0.18s ease forwards; }

    input, textarea, select {
      background: ${C.subtle}; border: 1.5px solid ${C.border};
      border-radius: 10px; color: ${C.text};
      font-family: 'Inter', sans-serif; font-size: 14px;
      outline: none; transition: border-color 0.2s, box-shadow 0.2s;
      padding: 9px 12px; width: 100%;
    }
    input:focus, textarea:focus, select:focus {
      border-color: ${C.blue};
      box-shadow: 0 0 0 3px rgba(0,168,255,0.10);
    }
    input::placeholder, textarea::placeholder { color: ${C.muted}; }

    button { font-family: 'Inter', sans-serif; cursor: pointer; transition: all 0.15s; }
    button:active { transform: scale(0.97); }

    table { border-collapse: collapse; width: 100%; }
    th { font-size: 11px; font-weight: 700; color: ${C.muted}; text-transform: uppercase;
         letter-spacing: 0.07em; padding: 10px 14px; text-align: left;
         border-bottom: 1px solid ${C.border}; }
    td { padding: 13px 14px; font-size: 14px; border-bottom: 1px solid ${C.border}; vertical-align: middle; }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: ${C.subtle}; }

    .btn-primary {
      background: ${C.grad}; border: none; border-radius: 10px; color: white;
      font-weight: 700; font-size: 14px; padding: 9px 18px;
      box-shadow: 0 3px 12px rgba(0,168,255,0.22);
    }
    .btn-primary:hover { opacity: 0.92; }
    .btn-ghost {
      background: none; border: 1.5px solid ${C.border}; border-radius: 10px;
      color: ${C.body}; font-weight: 600; font-size: 14px; padding: 8px 16px;
    }
    .btn-ghost:hover { border-color: ${C.blue}; color: ${C.blue}; }
    .btn-danger {
      background: none; border: 1.5px solid ${C.danger}44; border-radius: 10px;
      color: ${C.danger}; font-weight: 600; font-size: 14px; padding: 8px 16px;
    }
    .btn-danger:hover { background: ${C.danger}08; }

    .card {
      background: ${C.card}; border: 1px solid ${C.border};
      border-radius: 16px; box-shadow: 0 1px 8px rgba(0,0,0,0.04);
    }
    .tag {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 700;
    }
  `}</style>
);

// ─── ÍCONES ───────────────────────────────────────────────────────
const Icon = ({ name, size = 18, color = "currentColor" }) => {
  const p = { stroke: color, strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };
  const icons = {
    dashboard:  <><rect x="3" y="3" width="7" height="7" rx="1" {...p}/><rect x="14" y="3" width="7" height="7" rx="1" {...p}/><rect x="3" y="14" width="7" height="7" rx="1" {...p}/><rect x="14" y="14" width="7" height="7" rx="1" {...p}/></>,
    users:      <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" {...p}/><circle cx="9" cy="7" r="4" {...p}/><path d="M23 21v-2a4 4 0 0 0-3-3.87" {...p}/><path d="M16 3.13a4 4 0 0 1 0 7.75" {...p}/></>,
    contracts:  <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...p}/><polyline points="14 2 14 8 20 8" {...p}/><line x1="16" y1="13" x2="8" y2="13" {...p}/><line x1="16" y1="17" x2="8" y2="17" {...p}/></>,
    finance:    <><line x1="12" y1="1" x2="12" y2="23" {...p}/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" {...p}/></>,
    agents:     <><circle cx="12" cy="12" r="5" {...p}/><path d="M12 7V3" {...p}/><path d="M12 21v-4" {...p}/><path d="M7 12H3" {...p}/><path d="M21 12h-4" {...p}/><path d="M8.5 8.5L5.7 5.7" {...p}/><path d="M18.3 18.3l-2.8-2.8" {...p}/><path d="M8.5 15.5l-2.8 2.8" {...p}/><path d="M18.3 5.7l-2.8 2.8" {...p}/></>,
    settings:   <><circle cx="12" cy="12" r="3" {...p}/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" {...p}/></>,
    logout:     <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" {...p}/><polyline points="16 17 21 12 16 7" {...p}/><line x1="21" y1="12" x2="9" y2="12" {...p}/></>,
    search:     <><circle cx="11" cy="11" r="8" {...p}/><line x1="21" y1="21" x2="16.65" y2="16.65" {...p}/></>,
    chevron:    <polyline points="9 18 15 12 9 6" {...p}/>,
    chevronDown:<polyline points="6 9 12 15 18 9" {...p}/>,
    back:       <><line x1="19" y1="12" x2="5" y2="12" {...p}/><polyline points="12 19 5 12 12 5" {...p}/></>,
    edit:       <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" {...p}/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" {...p}/></>,
    trash:      <><polyline points="3 6 5 6 21 6" {...p}/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" {...p}/></>,
    check:      <polyline points="20 6 9 12 4 9" {...p}/>,
    close:      <><line x1="18" y1="6" x2="6" y2="18" {...p}/><line x1="6" y1="6" x2="18" y2="18" {...p}/></>,
    plus:       <><line x1="12" y1="5" x2="12" y2="19" {...p}/><line x1="5" y1="12" x2="19" y2="12" {...p}/></>,
    copy:       <><rect x="9" y="9" width="13" height="13" rx="2" {...p}/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" {...p}/></>,
    eye:        <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" {...p}/><circle cx="12" cy="12" r="3" {...p}/></>,
    zap:        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" {...p}/>,
    trending:   <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" {...p}/><polyline points="17 6 23 6 23 12" {...p}/></>,
    alert:      <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" {...p}/><line x1="12" y1="9" x2="12" y2="13" {...p}/><line x1="12" y1="17" x2="12.01" y2="17" {...p}/></>,
    refresh:    <><polyline points="23 4 23 10 17 10" {...p}/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" {...p}/></>,
    invoice:    <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" {...p}/><polyline points="14 2 14 8 20 8" {...p}/></>,
    shield:     <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" {...p}/>,
    link:       <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" {...p}/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" {...p}/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
};

// ─── COMPONENTES BASE ─────────────────────────────────────────────
const Badge = ({ status }) => (
  <span className="tag" style={{
    background: `${statusColor(status)}18`,
    color: statusColor(status),
  }}>
    <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor(status), display: "inline-block" }}/>
    {statusLabel(status)}
  </span>
);

const Spinner = ({ size = 20 }) => (
  <div style={{
    width: size, height: size, border: `2px solid ${C.border}`,
    borderTopColor: C.blue, borderRadius: "50%",
    animation: "spin 0.7s linear infinite", flexShrink: 0,
  }}/>
);

const MetricCard = ({ label, value, sub, icon, color = C.blue, onClick }) => (
  <div className="card" onClick={onClick} style={{
    padding: "20px 22px", cursor: onClick ? "pointer" : "default",
    transition: "box-shadow 0.15s",
  }}
    onMouseEnter={e => onClick && (e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,168,255,0.10)")}
    onMouseLeave={e => onClick && (e.currentTarget.style.boxShadow = "")}
  >
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: `${color}18`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={18} color={color} />
      </div>
      {onClick && <Icon name="chevron" size={14} color={C.muted} />}
    </div>
    <p style={{ fontSize: 28, fontWeight: 900, color: C.text, lineHeight: 1 }}>{value ?? <Spinner />}</p>
    <p style={{ fontSize: 13, color: C.muted, marginTop: 5 }}>{label}</p>
    {sub && <p style={{ fontSize: 12, color, fontWeight: 600, marginTop: 4 }}>{sub}</p>}
  </div>
);

const Modal = ({ title, onClose, children, width = 520 }) => (
  <div style={{
    position: "fixed", inset: 0, zIndex: 1000,
    background: "rgba(0,0,0,0.55)", backdropFilter: "blur(4px)",
    display: "flex", alignItems: "center", justifyContent: "center", padding: 20,
  }} onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="card fade-in" style={{ width: "100%", maxWidth: width, maxHeight: "90vh", overflow: "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: `1px solid ${C.border}` }}>
        <h3 style={{ fontSize: 17, fontWeight: 800 }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", color: C.muted, padding: 4 }}>
          <Icon name="close" size={18} color={C.muted} />
        </button>
      </div>
      <div style={{ padding: "24px" }}>{children}</div>
    </div>
  </div>
);

const Confirm = ({ message, onConfirm, onCancel, loading }) => (
  <Modal title="Confirmar ação" onClose={onCancel} width={380}>
    <p style={{ color: C.body, fontSize: 15, marginBottom: 24, lineHeight: 1.6 }}>{message}</p>
    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
      <button className="btn-ghost" onClick={onCancel}>Cancelar</button>
      <button className="btn-danger" onClick={onConfirm} style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {loading ? <Spinner size={14} /> : null} Confirmar
      </button>
    </div>
  </Modal>
);

const Toast = ({ msg, type = "success" }) => (
  <div style={{
    position: "fixed", bottom: 28, right: 28, zIndex: 2000,
    background: type === "success" ? C.success : C.danger,
    color: "white", padding: "12px 20px", borderRadius: 12,
    fontSize: 14, fontWeight: 600, boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
    display: "flex", alignItems: "center", gap: 10,
    animation: "fade-in 0.2s ease forwards",
  }}>
    <Icon name={type === "success" ? "check" : "alert"} size={16} color="white" />
    {msg}
  </div>
);

// ─── SIDEBAR ──────────────────────────────────────────────────────
const SIDEBAR_ITEMS = [
  { id: "dashboard",  label: "Dashboard",  icon: "dashboard" },
  { id: "clients",    label: "Clientes",   icon: "users"     },
  { id: "agents",     label: "Agentes IA", icon: "agents"    },
  { id: "contracts",  label: "Contratos",  icon: "contracts" },
  { id: "finance",    label: "Financeiro", icon: "finance"   },
];

const Sidebar = ({ active, onChange, adminName, onLogout }) => (
  <div style={{
    width: 220, background: C.sidebar, height: "100vh",
    display: "flex", flexDirection: "column", flexShrink: 0,
    position: "fixed", left: 0, top: 0, zIndex: 100,
  }}>
    {/* Logo */}
    <div style={{ padding: "28px 20px 24px", borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: C.grad, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 16, boxShadow: "0 4px 14px rgba(0,168,255,0.35)",
        }}>🤖</div>
        <div>
          <p style={{ color: "white", fontWeight: 800, fontSize: 15, letterSpacing: "-0.01em" }}>Solvia</p>
          <p style={{ color: C.sideText, fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>Admin</p>
        </div>
      </div>
    </div>

    {/* Nav */}
    <nav style={{ flex: 1, padding: "12px 10px", overflowY: "auto" }}>
      {SIDEBAR_ITEMS.map(item => (
        <button key={item.id} onClick={() => onChange(item.id)} style={{
          width: "100%", display: "flex", alignItems: "center", gap: 10,
          padding: "10px 12px", borderRadius: 10, border: "none",
          background: active === item.id ? C.sideActive : "none",
          color: active === item.id ? "white" : C.sideText,
          fontSize: 14, fontWeight: active === item.id ? 700 : 500,
          marginBottom: 2, textAlign: "left",
          transition: "background 0.15s, color 0.15s",
        }}>
          <Icon name={item.icon} size={17} color={active === item.id ? C.blue : C.sideText} />
          {item.label}
          {active === item.id && (
            <div style={{ marginLeft: "auto", width: 4, height: 4, borderRadius: "50%", background: C.blue }}/>
          )}
        </button>
      ))}
    </nav>

    {/* User */}
    <div style={{ padding: "16px 10px", borderTop: `1px solid rgba(255,255,255,0.06)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", marginBottom: 4 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 10,
          background: C.grad, display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 13, fontWeight: 800, color: "white",
        }}>{initials(adminName)}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ color: "white", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{adminName || "Admin"}</p>
          <p style={{ color: C.sideText, fontSize: 10 }}>Super Admin</p>
        </div>
      </div>
      <button onClick={onLogout} style={{
        width: "100%", display: "flex", alignItems: "center", gap: 10,
        padding: "9px 12px", borderRadius: 10, border: "none",
        background: "none", color: C.sideText, fontSize: 13, fontWeight: 500,
      }}>
        <Icon name="logout" size={15} color={C.sideText} />
        Sair
      </button>
    </div>
  </div>
);

// ─── HOOK: TODOS OS DADOS ADMIN ───────────────────────────────────
const useAdminData = () => {
  const [clients,   setClients]   = useState(null);
  const [metrics,   setMetrics]   = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      // Busca todos os profiles (admin tem acesso total via service role / RLS off)
      const { data: profiles, error: eProf } = await supabase
        .from("profiles").select("*").order("created_at", { ascending: false });
      if (eProf) throw eProf;

      const ids = profiles.map(p => p.id);

      const [
        { data: subs   },
        { data: invoices },
        { data: contracts },
        { data: usage   },
        { data: payments },
      ] = await Promise.all([
        supabase.from("subscriptions").select("*").in("profile_id", ids),
        supabase.from("invoices").select("*").in("profile_id", ids),
        supabase.from("contracts").select("*").in("profile_id", ids),
        supabase.from("usage_counters").select("*").in("profile_id", ids).order("period_start", { ascending: false }),
        supabase.from("payment_methods").select("*").in("profile_id", ids).eq("is_default", true),
      ]);

      // Indexar por profile_id
      const subIdx      = Object.fromEntries((subs || []).map(s => [s.profile_id, s]));
      const payIdx      = Object.fromEntries((payments || []).map(p => [p.profile_id, p]));
      const invoiceIdx  = {};
      (invoices || []).forEach(i => { (invoiceIdx[i.profile_id] ||= []).push(i); });
      const contractIdx = {};
      (contracts || []).forEach(c => { (contractIdx[c.profile_id] ||= []).push(c); });
      const usageIdx    = {};
      (usage || []).forEach(u => { if (!usageIdx[u.profile_id]) usageIdx[u.profile_id] = u; });

      const enriched = profiles.map(p => ({
        ...p,
        sub:       subIdx[p.id]      || null,
        payment:   payIdx[p.id]      || null,
        invoices:  invoiceIdx[p.id]  || [],
        contracts: contractIdx[p.id] || [],
        usage:     usageIdx[p.id]    || null,
      }));

      setClients(enriched);

      // Métricas globais
      const totalRevenue   = (subs || []).filter(s => s.status === "active").reduce((a, s) => a + (s.plan_price_cents || 0), 0);
      const activeClients  = (subs || []).filter(s => s.status === "active").length;
      const pastDue        = (subs || []).filter(s => s.status === "past_due").length;
      const pendContracts  = (contracts || []).filter(c => c.status === "pending").length;
      const totalInvoiced  = (invoices || []).filter(i => i.status === "paid").reduce((a, i) => a + (i.amount_cents || 0), 0);
      const totalConv      = (usage || []).reduce((a, u) => a + (u.conversations_count || 0), 0);

      setMetrics({ totalRevenue, activeClients, pastDue, pendContracts, totalInvoiced, totalConv, totalClients: profiles.length });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { clients, metrics, loading, error, reload: load };
};

// ─── VIEW: DASHBOARD ──────────────────────────────────────────────
const DashboardView = ({ metrics, clients, onNavigate }) => {
  const recentClients = (clients || []).slice(0, 5);
  const pendingContracts = (clients || [])
    .flatMap(c => (c.contracts || []).filter(ct => ct.status === "pending").map(ct => ({ ...ct, client: c })))
    .slice(0, 5);
  const pastDueClients = (clients || []).filter(c => c.sub?.status === "past_due").slice(0, 5);

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: C.text }}>Dashboard</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Visão geral de todos os clientes Solvia</p>
      </div>

      {/* Métricas */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <MetricCard label="Clientes ativos"       value={metrics?.activeClients}  icon="users"     color={C.blue}    sub={`${metrics?.totalClients} total`} onClick={() => onNavigate("clients")} />
        <MetricCard label="MRR (receita mensal)"  value={metrics ? fmtCents(metrics.totalRevenue) : null} icon="trending"  color={C.success} sub="assinaturas ativas" />
        <MetricCard label="Total faturado"        value={metrics ? fmtCents(metrics.totalInvoiced) : null} icon="finance"   color={C.success} sub="faturas pagas" />
        <MetricCard label="Inadimplentes"         value={metrics?.pastDue}        icon="alert"     color={C.warning} sub="requerem atenção" onClick={() => onNavigate("finance")} />
        <MetricCard label="Contratos pendentes"   value={metrics?.pendContracts}  icon="contracts" color={C.warning} sub="aguardam assinatura" onClick={() => onNavigate("contracts")} />
        <MetricCard label="Conversas (mês)"       value={metrics?.totalConv?.toLocaleString("pt-BR")} icon="agents" color={C.blue} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Clientes recentes */}
        <div className="card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Clientes recentes</h3>
            <button onClick={() => onNavigate("clients")} style={{ background: "none", border: "none", color: C.blue, fontSize: 13, fontWeight: 600 }}>Ver todos →</button>
          </div>
          {recentClients.map(c => (
            <div key={c.id} style={{ padding: "12px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: C.gradDiag, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                {initials(c.full_name)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.full_name || c.email}</p>
                <p style={{ color: C.muted, fontSize: 12 }}>{c.company || "—"}</p>
              </div>
              {c.sub && <Badge status={c.sub.status} />}
            </div>
          ))}
          {recentClients.length === 0 && <p style={{ padding: "20px", color: C.muted, fontSize: 14 }}>Nenhum cliente ainda.</p>}
        </div>

        {/* Alertas */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Contratos pendentes */}
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>⏳ Contratos pendentes</h3>
              <button onClick={() => onNavigate("contracts")} style={{ background: "none", border: "none", color: C.blue, fontSize: 13, fontWeight: 600 }}>Ver todos →</button>
            </div>
            {pendingContracts.length === 0
              ? <p style={{ padding: "16px 20px", color: C.muted, fontSize: 14 }}>Nenhum pendente ✓</p>
              : pendingContracts.map(ct => (
                <div key={ct.id} style={{ padding: "11px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 13 }}>{ct.client.full_name || ct.client.email}</p>
                    <p style={{ color: C.muted, fontSize: 12 }}>{ct.title}</p>
                  </div>
                  <Badge status="pending" />
                </div>
              ))
            }
          </div>

          {/* Inadimplentes */}
          <div className="card" style={{ overflow: "hidden" }}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${C.border}` }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>⚠️ Inadimplentes</h3>
            </div>
            {pastDueClients.length === 0
              ? <p style={{ padding: "16px 20px", color: C.muted, fontSize: 14 }}>Nenhum inadimplente ✓</p>
              : pastDueClients.map(c => (
                <div key={c.id} style={{ padding: "11px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 13 }}>{c.full_name || c.email}</p>
                    <p style={{ color: C.muted, fontSize: 12 }}>{fmtCents(c.sub?.plan_price_cents)}/mês</p>
                  </div>
                  <Badge status="past_due" />
                </div>
              ))
            }
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── VIEW: CLIENTES ───────────────────────────────────────────────
const ClientsView = ({ clients, reload }) => {
  const [search,    setSearch]    = useState("");
  const [filter,    setFilter]    = useState("all");
  const [selected,  setSelected]  = useState(null);
  const [toast,     setToast]     = useState(null);
  const [confirm,   setConfirm]   = useState(null);
  const [delLoading,setDelLoading]= useState(false);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filtered = (clients || []).filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || (c.full_name || "").toLowerCase().includes(q)
      || (c.email || "").toLowerCase().includes(q)
      || (c.company || "").toLowerCase().includes(q);
    const matchFilter = filter === "all" || c.sub?.status === filter;
    return matchSearch && matchFilter;
  });

  const handleDelete = async () => {
    setDelLoading(true);
    const { error } = await supabase.from("profiles").delete().eq("id", confirm.id);
    setDelLoading(false);
    setConfirm(null);
    if (error) { showToast("Erro ao excluir: " + error.message, "error"); return; }
    showToast("Cliente excluído com sucesso");
    reload();
  };

  if (selected) return (
    <ClientDetail
      client={selected}
      onBack={() => setSelected(null)}
      reload={() => { reload(); setSelected(null); }}
      showToast={showToast}
    />
  );

  return (
    <div className="fade-in">
      {toast && <Toast {...toast} />}
      {confirm && <Confirm message={`Excluir o cliente "${confirm.name}" permanentemente? Esta ação não pode ser desfeita.`} onConfirm={handleDelete} onCancel={() => setConfirm(null)} loading={delLoading} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900, color: C.text }}>Clientes</h1>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>{clients?.length ?? "—"} clientes cadastrados</p>
        </div>
      </div>

      {/* Filtros */}
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 220 }}>
          <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}>
            <Icon name="search" size={16} color={C.muted} />
          </div>
          <input placeholder="Buscar por nome, e-mail ou empresa..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 34 }} />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)} style={{ width: 180 }}>
          <option value="all">Todos os status</option>
          <option value="active">Ativo</option>
          <option value="trialing">Trial</option>
          <option value="past_due">Inadimplente</option>
          <option value="canceled">Cancelado</option>
        </select>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead>
            <tr>
              <th>Cliente</th>
              <th>Empresa</th>
              <th>Plano</th>
              <th>Status</th>
              <th>Próx. cobrança</th>
              <th>Agentes</th>
              <th>Conversas</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: "center", color: C.muted, padding: "32px" }}>Nenhum cliente encontrado.</td></tr>
            )}
            {filtered.map(c => {
              const days = daysUntil(c.sub?.next_billing_date);
              return (
                <tr key={c.id} style={{ cursor: "pointer" }} onClick={() => setSelected(c)}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: C.gradDiag, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
                        {initials(c.full_name)}
                      </div>
                      <div>
                        <p style={{ fontWeight: 600, fontSize: 14 }}>{c.full_name || "—"}</p>
                        <p style={{ color: C.muted, fontSize: 12 }}>{c.email}</p>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: C.body, fontSize: 13 }}>{c.company || "—"}</td>
                  <td>
                    {c.sub ? (
                      <div>
                        <p style={{ fontWeight: 600, fontSize: 13 }}>{c.sub.plan}</p>
                        <p style={{ color: C.muted, fontSize: 12 }}>{fmtCents(c.sub.plan_price_cents)}/mês</p>
                      </div>
                    ) : <span style={{ color: C.muted }}>—</span>}
                  </td>
                  <td>{c.sub ? <Badge status={c.sub.status} /> : <span style={{ color: C.muted, fontSize: 13 }}>Sem plano</span>}</td>
                  <td style={{ fontSize: 13, color: days !== null && days <= 3 ? C.danger : C.body }}>
                    {c.sub?.next_billing_date ? (
                      <span style={{ fontWeight: days !== null && days <= 3 ? 700 : 400 }}>
                        {fmtDate(c.sub.next_billing_date)}
                        {days !== null && days <= 3 && <span style={{ marginLeft: 4 }}>⚠️</span>}
                      </span>
                    ) : "—"}
                  </td>
                  <td style={{ fontSize: 13, textAlign: "center" }}>
                    <span style={{ fontWeight: 700, color: C.blue }}>{c.usage?.agents_used ?? 0}</span>
                    <span style={{ color: C.muted }}>/{c.usage?.agents_limit ?? c.sub?.max_agents ?? 0}</span>
                  </td>
                  <td style={{ fontSize: 13, textAlign: "center" }}>
                    <span style={{ fontWeight: 700 }}>{c.usage?.conversations_count ?? 0}</span>
                    <span style={{ color: C.muted }}>/{c.usage?.conversations_limit ?? 0}</span>
                  </td>
                  <td onClick={e => e.stopPropagation()}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button className="btn-ghost" onClick={() => setSelected(c)} style={{ padding: "5px 10px", fontSize: 12 }}>
                        <Icon name="eye" size={13} color={C.blue} />
                      </button>
                      <button className="btn-danger" onClick={() => setConfirm({ id: c.id, name: c.full_name || c.email })} style={{ padding: "5px 10px", fontSize: 12 }}>
                        <Icon name="trash" size={13} color={C.danger} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── VIEW: DETALHE DO CLIENTE ─────────────────────────────────────
const ClientDetail = ({ client: initialClient, onBack, reload, showToast }) => {
  const [client,   setClient]   = useState(initialClient);
  const [tab,      setTab]      = useState("overview");
  const [editing,  setEditing]  = useState(false);
  const [editData, setEditData] = useState({});
  const [saving,   setSaving]   = useState(false);
  const [editSub,  setEditSub]  = useState(false);
  const [subData,  setSubData]  = useState({});
  const [savingSub,setSavingSub]= useState(false);
  const [addInv,   setAddInv]   = useState(false);
  const [addCt,    setAddCt]    = useState(false);
  const [addUsage, setAddUsage] = useState(false);

  const refreshClient = async () => {
    const { data: p } = await supabase.from("profiles").select("*").eq("id", client.id).single();
    const { data: s } = await supabase.from("subscriptions").select("*").eq("profile_id", client.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const { data: pm } = await supabase.from("payment_methods").select("*").eq("profile_id", client.id).eq("is_default", true).maybeSingle();
    const { data: invs } = await supabase.from("invoices").select("*").eq("profile_id", client.id).order("billing_date", { ascending: false });
    const { data: cts } = await supabase.from("contracts").select("*").eq("profile_id", client.id).order("created_at", { ascending: false });
    const { data: uc } = await supabase.from("usage_counters").select("*").eq("profile_id", client.id).order("period_start", { ascending: false }).limit(1).maybeSingle();
    setClient({ ...p, sub: s, payment: pm, invoices: invs || [], contracts: cts || [], usage: uc });
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      full_name: editData.full_name,
      phone:     editData.phone,
      company:   editData.company,
    }).eq("id", client.id);
    setSaving(false);
    if (error) { showToast("Erro: " + error.message, "error"); return; }
    showToast("Perfil atualizado");
    setEditing(false);
    refreshClient();
  };

  const handleSaveSub = async () => {
    setSavingSub(true);
    const payload = {
      plan:              subData.plan,
      plan_price_cents:  parseInt(subData.plan_price_cents || 0),
      status:            subData.status,
      next_billing_date: subData.next_billing_date || null,
      max_agents:        parseInt(subData.max_agents || 1),
    };
    let error;
    if (client.sub) {
      ({ error } = await supabase.from("subscriptions").update(payload).eq("id", client.sub.id));
    } else {
      ({ error } = await supabase.from("subscriptions").insert({ ...payload, profile_id: client.id }));
    }
    setSavingSub(false);
    if (error) { showToast("Erro: " + error.message, "error"); return; }
    showToast("Assinatura atualizada");
    setEditSub(false);
    refreshClient();
  };

  const c = client;
  const tabs = ["overview", "assinatura", "faturas", "contratos", "uso"];

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 24 }}>
        <button onClick={onBack} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", color: C.body, display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 600 }}>
          <Icon name="back" size={15} color={C.body} /> Voltar
        </button>
        <div style={{ width: 44, height: 44, borderRadius: 13, background: C.gradDiag, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 16, fontWeight: 800 }}>
          {initials(c.full_name)}
        </div>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 900 }}>{c.full_name || c.email}</h1>
          <p style={{ color: C.muted, fontSize: 13 }}>{c.email} {c.company ? `· ${c.company}` : ""}</p>
        </div>
        <div style={{ marginLeft: "auto" }}>
          {c.sub && <Badge status={c.sub.status} />}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 22, borderBottom: `1px solid ${C.border}`, paddingBottom: 1 }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: "none", border: "none", padding: "9px 16px",
            fontSize: 13, fontWeight: tab === t ? 700 : 500,
            color: tab === t ? C.blue : C.muted,
            borderBottom: tab === t ? `2px solid ${C.blue}` : "2px solid transparent",
            transition: "all 0.15s", textTransform: "capitalize",
          }}>{t}</button>
        ))}
      </div>

      {/* Tab: Overview */}
      {tab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
          {/* Dados pessoais */}
          <div className="card" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Dados pessoais</h3>
              <button className="btn-ghost" onClick={() => { setEditing(true); setEditData({ full_name: c.full_name, phone: c.phone, company: c.company }); }} style={{ padding: "5px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                <Icon name="edit" size={13} color={C.blue} /> Editar
              </button>
            </div>
            {[
              { label: "Nome", value: c.full_name },
              { label: "E-mail", value: c.email },
              { label: "Telefone", value: c.phone },
              { label: "Empresa", value: c.company },
              { label: "Cliente desde", value: fmtDate(c.created_at?.slice(0,10)) },
            ].map((row, i) => (
              <div key={i} style={{ marginBottom: 13 }}>
                <p style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 3 }}>{row.label}</p>
                <p style={{ fontSize: 14, fontWeight: 500, color: row.value ? C.text : C.muted }}>{row.value || "—"}</p>
              </div>
            ))}
          </div>

          {/* Resumo financeiro */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="card" style={{ padding: "20px" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Resumo financeiro</h3>
              {[
                { label: "Plano", value: c.sub?.plan || "Sem plano" },
                { label: "Valor mensal", value: fmtCents(c.sub?.plan_price_cents) },
                { label: "Status", value: c.sub ? <Badge status={c.sub.status} /> : "—" },
                { label: "Próx. cobrança", value: fmtDate(c.sub?.next_billing_date) },
                { label: "Total pago", value: fmtCents(c.invoices.filter(i => i.status === "paid").reduce((a, i) => a + i.amount_cents, 0)) },
              ].map((row, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "9px 0", borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
                  <span style={{ fontSize: 13, color: C.muted }}>{row.label}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{row.value}</span>
                </div>
              ))}
            </div>

            <div className="card" style={{ padding: "20px" }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Uso do mês</h3>
              {[
                { label: "Conversas", used: c.usage?.conversations_count || 0, max: c.usage?.conversations_limit || 0, color: C.blue },
                { label: "Agentes", used: c.usage?.agents_used || 0, max: c.usage?.agents_limit || c.sub?.max_agents || 0, color: C.success },
              ].map((u, i) => (
                <div key={i} style={{ marginBottom: i === 0 ? 14 : 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 13, color: C.muted }}>{u.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: u.color }}>{u.used}/{u.max}</span>
                  </div>
                  <div style={{ height: 5, background: C.border, borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", borderRadius: 4, background: u.color, width: `${u.max ? Math.min((u.used/u.max)*100,100) : 0}%`, transition: "width 0.5s" }}/>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Assinatura */}
      {tab === "assinatura" && (
        <div className="card" style={{ padding: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 22 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>{c.sub ? "Assinatura atual" : "Sem assinatura"}</h3>
            <button className="btn-primary" onClick={() => { setEditSub(true); setSubData({ plan: c.sub?.plan || "", plan_price_cents: c.sub?.plan_price_cents || "", status: c.sub?.status || "active", next_billing_date: c.sub?.next_billing_date || "", max_agents: c.sub?.max_agents || 1 }); }} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Icon name={c.sub ? "edit" : "plus"} size={14} color="white" />
              {c.sub ? "Editar" : "Criar assinatura"}
            </button>
          </div>
          {c.sub ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
              {[
                { label: "Plano", value: c.sub.plan },
                { label: "Preço", value: fmtCents(c.sub.plan_price_cents) + "/mês" },
                { label: "Status", value: <Badge status={c.sub.status} /> },
                { label: "Max. agentes", value: c.sub.max_agents },
                { label: "Cliente desde", value: fmtDate(c.sub.member_since) },
                { label: "Próx. cobrança", value: fmtDate(c.sub.next_billing_date) },
                { label: "Gateway sub. ID", value: c.sub.gateway_subscription_id || "—" },
                { label: "Gateway cust. ID", value: c.sub.gateway_customer_id || "—" },
              ].map((row, i) => (
                <div key={i} style={{ background: C.subtle, borderRadius: 10, padding: "13px 16px" }}>
                  <p style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 4 }}>{row.label}</p>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>{row.value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: "center", padding: "40px 0", color: C.muted }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>💳</div>
              <p style={{ fontSize: 15 }}>Este cliente ainda não tem assinatura.</p>
            </div>
          )}
        </div>
      )}

      {/* Tab: Faturas */}
      {tab === "faturas" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Faturas ({c.invoices.length})</h3>
            <button className="btn-primary" onClick={() => setAddInv(true)} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <Icon name="plus" size={14} color="white" /> Nova fatura
            </button>
          </div>
          <div className="card" style={{ overflow: "hidden" }}>
            <table>
              <thead><tr><th>ID / Referência</th><th>Data</th><th>Valor</th><th>Status</th><th>PDF</th></tr></thead>
              <tbody>
                {c.invoices.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: C.muted, padding: "28px" }}>Nenhuma fatura.</td></tr>}
                {c.invoices.map(inv => (
                  <tr key={inv.id}>
                    <td style={{ fontWeight: 600, fontSize: 13, fontFamily: "monospace" }}>{inv.external_invoice_id || inv.id.slice(0,12)}</td>
                    <td style={{ fontSize: 13 }}>{fmtDate(inv.billing_date)}</td>
                    <td style={{ fontWeight: 700 }}>{fmtCents(inv.amount_cents)}</td>
                    <td><Badge status={inv.status} /></td>
                    <td>{inv.pdf_url ? <a href={inv.pdf_url} target="_blank" rel="noreferrer" style={{ color: C.blue, fontSize: 13 }}>Download</a> : <span style={{ color: C.muted, fontSize: 13 }}>—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Contratos */}
      {tab === "contratos" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Contratos ({c.contracts.length})</h3>
            <button className="btn-primary" onClick={() => setAddCt(true)} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <Icon name="plus" size={14} color="white" /> Novo contrato
            </button>
          </div>
          <div className="card" style={{ overflow: "hidden" }}>
            <table>
              <thead><tr><th>Título</th><th>Tipo</th><th>Enviado</th><th>Expira</th><th>Assinado</th><th>Status</th></tr></thead>
              <tbody>
                {c.contracts.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: C.muted, padding: "28px" }}>Nenhum contrato.</td></tr>}
                {c.contracts.map(ct => (
                  <tr key={ct.id}>
                    <td style={{ fontWeight: 600, fontSize: 13, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ct.title}</td>
                    <td style={{ fontSize: 13, color: C.body }}>{ct.type}</td>
                    <td style={{ fontSize: 13 }}>{fmtDate(ct.sent_at)}</td>
                    <td style={{ fontSize: 13, color: ct.expires_at && daysUntil(ct.expires_at) <= 3 ? C.danger : C.body }}>{fmtDate(ct.expires_at)}</td>
                    <td style={{ fontSize: 13 }}>{fmtDate(ct.signed_at)}</td>
                    <td><Badge status={ct.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab: Uso */}
      {tab === "uso" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>Contadores de uso</h3>
            <button className="btn-primary" onClick={() => setAddUsage(true)} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <Icon name="edit" size={14} color="white" /> Atualizar limites
            </button>
          </div>
          {c.usage ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px,1fr))", gap: 16 }}>
              {[
                { label: "Conversas realizadas", value: c.usage.conversations_count, color: C.blue },
                { label: "Limite de conversas",  value: c.usage.conversations_limit, color: C.blue },
                { label: "Agentes utilizados",   value: c.usage.agents_used, color: C.success },
                { label: "Limite de agentes",    value: c.usage.agents_limit, color: C.success },
                { label: "Período",              value: fmtDate(c.usage.period_start), color: C.muted },
              ].map((s, i) => (
                <div key={i} className="card" style={{ padding: "18px 20px" }}>
                  <p style={{ fontSize: 11, color: C.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{s.label}</p>
                  <p style={{ fontSize: 26, fontWeight: 900, color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="card" style={{ padding: "40px", textAlign: "center", color: C.muted }}>
              <div style={{ fontSize: 44, marginBottom: 12 }}>📊</div>
              <p>Nenhum dado de uso registrado ainda.</p>
              <button className="btn-primary" onClick={() => setAddUsage(true)} style={{ marginTop: 16, fontSize: 13 }}>Criar registro de uso</button>
            </div>
          )}
        </div>
      )}

      {/* Modal: editar perfil */}
      {editing && (
        <Modal title="Editar dados do cliente" onClose={() => setEditing(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Nome completo", key: "full_name", placeholder: "Nome do cliente" },
              { label: "Telefone",      key: "phone",     placeholder: "(11) 99999-9999" },
              { label: "Empresa",       key: "company",   placeholder: "Nome da empresa" },
            ].map(f => (
              <div key={f.key}>
                <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>{f.label}</label>
                <input value={editData[f.key] || ""} onChange={e => setEditData(d => ({ ...d, [f.key]: e.target.value }))} placeholder={f.placeholder} />
              </div>
            ))}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button className="btn-ghost" onClick={() => setEditing(false)}>Cancelar</button>
              <button className="btn-primary" onClick={handleSaveProfile} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {saving ? <Spinner size={14} /> : null} Salvar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: editar assinatura */}
      {editSub && (
        <Modal title={c.sub ? "Editar assinatura" : "Criar assinatura"} onClose={() => setEditSub(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Plano</label>
              <input value={subData.plan || ""} onChange={e => setSubData(d => ({ ...d, plan: e.target.value }))} placeholder="Ex: Pro, Enterprise" />
            </div>
            <div>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Preço (em centavos)</label>
              <input type="number" value={subData.plan_price_cents || ""} onChange={e => setSubData(d => ({ ...d, plan_price_cents: e.target.value }))} placeholder="Ex: 49700 = R$497,00" />
              {subData.plan_price_cents && <p style={{ fontSize: 12, color: C.success, marginTop: 4 }}>= {fmtCents(parseInt(subData.plan_price_cents))}</p>}
            </div>
            <div>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Status</label>
              <select value={subData.status} onChange={e => setSubData(d => ({ ...d, status: e.target.value }))}>
                <option value="active">Ativo</option>
                <option value="trialing">Trial</option>
                <option value="past_due">Inadimplente</option>
                <option value="canceled">Cancelado</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Próx. cobrança</label>
              <input type="date" value={subData.next_billing_date || ""} onChange={e => setSubData(d => ({ ...d, next_billing_date: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Máx. agentes</label>
              <input type="number" min="1" value={subData.max_agents || 1} onChange={e => setSubData(d => ({ ...d, max_agents: e.target.value }))} />
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
              <button className="btn-ghost" onClick={() => setEditSub(false)}>Cancelar</button>
              <button className="btn-primary" onClick={handleSaveSub} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {savingSub ? <Spinner size={14} /> : null} Salvar
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: nova fatura */}
      {addInv && <AddInvoiceModal profileId={c.id} onClose={() => setAddInv(false)} onSaved={() => { setAddInv(false); refreshClient(); showToast("Fatura criada"); }} />}

      {/* Modal: novo contrato */}
      {addCt && <AddContractModal profileId={c.id} onClose={() => setAddCt(false)} onSaved={() => { setAddCt(false); refreshClient(); showToast("Contrato criado"); }} />}

      {/* Modal: atualizar uso */}
      {addUsage && <AddUsageModal profileId={c.id} existing={c.usage} onClose={() => setAddUsage(false)} onSaved={() => { setAddUsage(false); refreshClient(); showToast("Uso atualizado"); }} />}
    </div>
  );
};

// ─── MODAL: NOVA FATURA ───────────────────────────────────────────
const AddInvoiceModal = ({ profileId, onClose, onSaved }) => {
  const [form, setForm] = useState({ billing_date: new Date().toISOString().slice(0,10), amount_cents: "", status: "open", external_invoice_id: "", pdf_url: "" });
  const [saving, setSaving] = useState(false);
  const f = (k, v) => setForm(d => ({ ...d, [k]: v }));

  const save = async () => {
    if (!form.billing_date || !form.amount_cents) return;
    setSaving(true);
    const { error } = await supabase.from("invoices").insert({
      profile_id: profileId,
      billing_date: form.billing_date,
      amount_cents: parseInt(form.amount_cents),
      status: form.status,
      external_invoice_id: form.external_invoice_id || null,
      pdf_url: form.pdf_url || null,
    });
    setSaving(false);
    if (!error) onSaved();
  };

  return (
    <Modal title="Nova fatura" onClose={onClose}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Data de cobrança</label><input type="date" value={form.billing_date} onChange={e => f("billing_date", e.target.value)} /></div>
        <div>
          <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Valor (centavos)</label>
          <input type="number" value={form.amount_cents} onChange={e => f("amount_cents", e.target.value)} placeholder="Ex: 49700 = R$497,00" />
          {form.amount_cents && <p style={{ fontSize: 12, color: C.success, marginTop: 4 }}>= {fmtCents(parseInt(form.amount_cents))}</p>}
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Status</label>
          <select value={form.status} onChange={e => f("status", e.target.value)}>
            <option value="open">Em aberto</option><option value="paid">Pago</option><option value="failed">Falhou</option><option value="void">Nulo</option>
          </select>
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>ID externo (gateway)</label><input value={form.external_invoice_id} onChange={e => f("external_invoice_id", e.target.value)} placeholder="in_xxx (Stripe)" /></div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>URL do PDF</label><input value={form.pdf_url} onChange={e => f("pdf_url", e.target.value)} placeholder="https://..." /></div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={save} style={{ display: "flex", alignItems: "center", gap: 8 }}>{saving && <Spinner size={14} />} Criar fatura</button>
        </div>
      </div>
    </Modal>
  );
};

// ─── MODAL: NOVO CONTRATO ─────────────────────────────────────────
const AddContractModal = ({ profileId, onClose, onSaved }) => {
  const today = new Date().toISOString().slice(0,10);
  const [form, setForm] = useState({ title: "", type: "Contratação inicial", status: "pending", sent_at: today, expires_at: "", pages: "", body: "" });
  const [saving, setSaving] = useState(false);
  const f = (k, v) => setForm(d => ({ ...d, [k]: v }));

  const save = async () => {
    if (!form.title) return;
    setSaving(true);
    const { error } = await supabase.from("contracts").insert({
      profile_id: profileId,
      title:      form.title,
      type:       form.type,
      status:     form.status,
      sent_at:    form.sent_at,
      expires_at: form.expires_at || null,
      pages:      form.pages ? parseInt(form.pages) : null,
      body:       form.body || null,
    });
    setSaving(false);
    if (!error) onSaved();
  };

  return (
    <Modal title="Novo contrato" onClose={onClose} width={600}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Título</label><input value={form.title} onChange={e => f("title", e.target.value)} placeholder="Ex: Contrato de Prestação de Serviços" /></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Tipo</label>
            <select value={form.type} onChange={e => f("type", e.target.value)}>
              <option>Contratação inicial</option><option>Novo agente</option><option>Upgrade</option><option>Renovação</option>
            </select>
          </div>
          <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Status</label>
            <select value={form.status} onChange={e => f("status", e.target.value)}>
              <option value="pending">Pendente</option><option value="signed">Assinado</option><option value="expired">Expirado</option><option value="canceled">Cancelado</option>
            </select>
          </div>
          <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Data de envio</label><input type="date" value={form.sent_at} onChange={e => f("sent_at", e.target.value)} /></div>
          <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Expira em</label><input type="date" value={form.expires_at} onChange={e => f("expires_at", e.target.value)} /></div>
          <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Nº de páginas</label><input type="number" min="1" value={form.pages} onChange={e => f("pages", e.target.value)} placeholder="4" /></div>
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Corpo do contrato</label><textarea rows={8} value={form.body} onChange={e => f("body", e.target.value)} placeholder="Texto completo do contrato..." style={{ resize: "vertical" }}/></div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={save} style={{ display: "flex", alignItems: "center", gap: 8 }}>{saving && <Spinner size={14} />} Criar contrato</button>
        </div>
      </div>
    </Modal>
  );
};

// ─── MODAL: ATUALIZAR USO ─────────────────────────────────────────
const AddUsageModal = ({ profileId, existing, onClose, onSaved }) => {
  const firstOfMonth = new Date(); firstOfMonth.setDate(1);
  const [form, setForm] = useState({
    period_start:         existing?.period_start || firstOfMonth.toISOString().slice(0,10),
    conversations_count:  existing?.conversations_count  ?? 0,
    conversations_limit:  existing?.conversations_limit  ?? 500,
    agents_used:          existing?.agents_used   ?? 0,
    agents_limit:         existing?.agents_limit  ?? 5,
  });
  const [saving, setSaving] = useState(false);
  const f = (k, v) => setForm(d => ({ ...d, [k]: v }));

  const save = async () => {
    setSaving(true);
    let error;
    if (existing) {
      ({ error } = await supabase.from("usage_counters").update({
        conversations_count: parseInt(form.conversations_count),
        conversations_limit: parseInt(form.conversations_limit),
        agents_used:         parseInt(form.agents_used),
        agents_limit:        parseInt(form.agents_limit),
      }).eq("id", existing.id));
    } else {
      ({ error } = await supabase.from("usage_counters").insert({
        profile_id:           profileId,
        period_start:         form.period_start,
        conversations_count:  parseInt(form.conversations_count),
        conversations_limit:  parseInt(form.conversations_limit),
        agents_used:          parseInt(form.agents_used),
        agents_limit:         parseInt(form.agents_limit),
      }));
    }
    setSaving(false);
    if (!error) onSaved();
  };

  return (
    <Modal title={existing ? "Atualizar limites de uso" : "Criar registro de uso"} onClose={onClose} width={420}>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {!existing && <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Período (1º dia do mês)</label><input type="date" value={form.period_start} onChange={e => f("period_start", e.target.value)} /></div>}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[
            { label: "Conversas realizadas", key: "conversations_count" },
            { label: "Limite de conversas",  key: "conversations_limit" },
            { label: "Agentes utilizados",   key: "agents_used" },
            { label: "Limite de agentes",    key: "agents_limit" },
          ].map(field => (
            <div key={field.key}>
              <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>{field.label}</label>
              <input type="number" min="0" value={form[field.key]} onChange={e => f(field.key, e.target.value)} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
          <button className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={save} style={{ display: "flex", alignItems: "center", gap: 8 }}>{saving && <Spinner size={14} />} Salvar</button>
        </div>
      </div>
    </Modal>
  );
};

// ─── VIEW: AGENTES IA ─────────────────────────────────────────────
const AgentsView = ({ clients }) => {
  const [selected, setSelected] = useState(null);
  const [agents,   setAgents]   = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [addModal, setAddModal] = useState(false);
  const [toast,    setToast]    = useState(null);

  // Tabela agents no Supabase admin (se não existir ainda, mostra instrução)
  const [tableExists, setTableExists] = useState(null);

  useEffect(() => {
    const checkTable = async () => {
      const { error } = await supabase.from("agents").select("id").limit(1);
      setTableExists(!error || !error.message?.includes("does not exist"));
    };
    checkTable();
  }, []);

  useEffect(() => {
    if (!tableExists) return;
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from("agents").select("*").order("created_at", { ascending: false });
      setAgents(data || []);
      setLoading(false);
    };
    load();
  }, [tableExists, addModal]);

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  if (tableExists === false) return (
    <div className="fade-in">
      <h1 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8 }}>Agentes IA</h1>
      <div className="card" style={{ padding: "32px", maxWidth: 640 }}>
        <div style={{ fontSize: 44, marginBottom: 16 }}>🗄️</div>
        <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 10 }}>Tabela <code style={{ background: C.subtle, padding: "2px 8px", borderRadius: 6, fontSize: 15 }}>agents</code> não encontrada</h3>
        <p style={{ color: C.body, fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>Execute o SQL abaixo no Supabase SQL Editor para criar a tabela de agentes:</p>
        <pre style={{ background: C.sidebar, color: "#7DD3FC", padding: "20px", borderRadius: 12, fontSize: 12, overflowX: "auto", lineHeight: 1.8 }}>{`CREATE TABLE IF NOT EXISTS public.agents (
  id              uuid NOT NULL DEFAULT gen_random_uuid(),
  profile_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name            text NOT NULL,
  role            text NOT NULL,
  channel         text NOT NULL,  -- 'whatsapp' | 'instagram' | 'site'
  status          text NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','paused','disabled')),
  model           text NOT NULL DEFAULT 'claude-sonnet-4-6',
  tokens_used     bigint NOT NULL DEFAULT 0,
  tokens_limit    bigint NOT NULL DEFAULT 1000000,
  system_prompt   text NULL,
  webhook_url     text NULL,
  api_key_hash    text NULL,
  created_at      timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at      timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT agents_pkey PRIMARY KEY (id)
);

ALTER TABLE public.agents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "agents: admin only" ON public.agents;
CREATE POLICY "agents: admin only"
  ON public.agents FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  ));

CREATE INDEX IF NOT EXISTS agents_profile_id_idx ON public.agents (profile_id);`}</pre>
        <button className="btn-primary" onClick={() => setTableExists(true)} style={{ marginTop: 16, fontSize: 13 }}>
          Já executei, verificar novamente
        </button>
      </div>
    </div>
  );

  const clientMap = Object.fromEntries((clients || []).map(c => [c.id, c]));
  const channelEmoji = { whatsapp: "💬", instagram: "📸", site: "🌐" };
  const statusColors = { active: C.success, paused: C.warning, disabled: C.muted };

  return (
    <div className="fade-in">
      {toast && <Toast {...toast} />}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 900 }}>Agentes IA</h1>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>{agents.length} agentes configurados</p>
        </div>
        <button className="btn-primary" onClick={() => setAddModal(true)} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="plus" size={15} color="white" /> Novo agente
        </button>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: "60px" }}><Spinner size={36} /></div>
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <table>
            <thead><tr><th>Agente</th><th>Cliente</th><th>Canal</th><th>Modelo</th><th>Tokens usados</th><th>Limite</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {agents.length === 0 && <tr><td colSpan={8} style={{ textAlign: "center", color: C.muted, padding: "32px" }}>Nenhum agente configurado ainda.</td></tr>}
              {agents.map(ag => {
                const cl = clientMap[ag.profile_id];
                const pct = ag.tokens_limit ? (ag.tokens_used / ag.tokens_limit) * 100 : 0;
                return (
                  <tr key={ag.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: `${statusColors[ag.status]}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🤖</div>
                        <div>
                          <p style={{ fontWeight: 700, fontSize: 14 }}>{ag.name}</p>
                          <p style={{ color: C.muted, fontSize: 12 }}>{ag.role}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13 }}>{cl?.full_name || cl?.email || <span style={{ color: C.muted }}>—</span>}</td>
                    <td><span style={{ fontSize: 16 }}>{channelEmoji[ag.channel] || "🔗"}</span> <span style={{ fontSize: 13, color: C.body }}>{ag.channel}</span></td>
                    <td style={{ fontSize: 12, fontFamily: "monospace", color: C.body }}>{ag.model}</td>
                    <td>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 700 }}>{(ag.tokens_used || 0).toLocaleString("pt-BR")}</p>
                        <div style={{ width: 80, height: 4, background: C.border, borderRadius: 2, marginTop: 4, overflow: "hidden" }}>
                          <div style={{ height: "100%", background: pct > 80 ? C.danger : pct > 50 ? C.warning : C.success, width: `${Math.min(pct,100)}%`, borderRadius: 2 }}/>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13, color: C.muted }}>{(ag.tokens_limit || 0).toLocaleString("pt-BR")}</td>
                    <td>
                      <span className="tag" style={{ background: `${statusColors[ag.status]}18`, color: statusColors[ag.status] }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: statusColors[ag.status], display: "inline-block" }}/>
                        {ag.status === "active" ? "Ativo" : ag.status === "paused" ? "Pausado" : "Desativado"}
                      </span>
                    </td>
                    <td>
                      <button className="btn-ghost" onClick={() => setSelected(ag)} style={{ padding: "5px 10px", fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                        <Icon name="edit" size={13} color={C.blue} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {addModal && <AddAgentModal clients={clients || []} onClose={() => setAddModal(false)} onSaved={() => { setAddModal(false); showToast("Agente criado"); }} />}
      {selected && <EditAgentModal agent={selected} clients={clients || []} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); showToast("Agente atualizado"); setAgents([]); }} />}
    </div>
  );
};

const AgentForm = ({ form, setForm, clients }) => {
  const f = (k, v) => setForm(d => ({ ...d, [k]: v }));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div>
        <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Cliente</label>
        <select value={form.profile_id || ""} onChange={e => f("profile_id", e.target.value)}>
          <option value="">Selecionar cliente...</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.full_name || c.email} {c.company ? `— ${c.company}` : ""}</option>)}
        </select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Nome do agente</label><input value={form.name || ""} onChange={e => f("name", e.target.value)} placeholder="Ex: Sofia" /></div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Função</label><input value={form.role || ""} onChange={e => f("role", e.target.value)} placeholder="Ex: Atendimento 24h" /></div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Canal</label>
          <select value={form.channel || "whatsapp"} onChange={e => f("channel", e.target.value)}>
            <option value="whatsapp">WhatsApp</option><option value="instagram">Instagram</option><option value="site">Site / Chat</option><option value="email">E-mail</option>
          </select>
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Status</label>
          <select value={form.status || "active"} onChange={e => f("status", e.target.value)}>
            <option value="active">Ativo</option><option value="paused">Pausado</option><option value="disabled">Desativado</option>
          </select>
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Modelo</label>
          <select value={form.model || "claude-sonnet-4-6"} onChange={e => f("model", e.target.value)}>
            <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
            <option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option>
            <option value="claude-opus-4-6">Claude Opus 4.6</option>
          </select>
        </div>
        <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Limite de tokens</label><input type="number" value={form.tokens_limit || 1000000} onChange={e => f("tokens_limit", parseInt(e.target.value))} /></div>
      </div>
      <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Webhook URL</label><input value={form.webhook_url || ""} onChange={e => f("webhook_url", e.target.value)} placeholder="https://..." /></div>
      <div><label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>System Prompt</label><textarea rows={5} value={form.system_prompt || ""} onChange={e => f("system_prompt", e.target.value)} placeholder="Instruções do agente..." style={{ resize: "vertical" }}/></div>
    </div>
  );
};

const AddAgentModal = ({ clients, onClose, onSaved }) => {
  const [form, setForm] = useState({ name: "", role: "", channel: "whatsapp", status: "active", model: "claude-sonnet-4-6", tokens_limit: 1000000, tokens_used: 0, system_prompt: "", webhook_url: "", profile_id: "" });
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!form.name || !form.profile_id) return;
    setSaving(true);
    const { error } = await supabase.from("agents").insert(form);
    setSaving(false);
    if (!error) onSaved();
  };
  return (
    <Modal title="Novo agente" onClose={onClose} width={600}>
      <AgentForm form={form} setForm={setForm} clients={clients} />
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
        <button className="btn-ghost" onClick={onClose}>Cancelar</button>
        <button className="btn-primary" onClick={save} style={{ display: "flex", alignItems: "center", gap: 8 }}>{saving && <Spinner size={14} />} Criar agente</button>
      </div>
    </Modal>
  );
};

const EditAgentModal = ({ agent, clients, onClose, onSaved }) => {
  const [form, setForm] = useState({ ...agent });
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [delLoading, setDelLoading] = useState(false);
  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("agents").update({
      name: form.name, role: form.role, channel: form.channel, status: form.status,
      model: form.model, tokens_limit: form.tokens_limit, tokens_used: form.tokens_used,
      system_prompt: form.system_prompt, webhook_url: form.webhook_url, profile_id: form.profile_id,
    }).eq("id", agent.id);
    setSaving(false);
    if (!error) onSaved();
  };
  const del = async () => {
    setDelLoading(true);
    await supabase.from("agents").delete().eq("id", agent.id);
    setDelLoading(false);
    onSaved();
  };
  return (
    <Modal title="Editar agente" onClose={onClose} width={600}>
      {confirmDel && <Confirm message={`Excluir o agente "${agent.name}" permanentemente?`} onConfirm={del} onCancel={() => setConfirmDel(false)} loading={delLoading} />}
      <AgentForm form={form} setForm={setForm} clients={clients} />
      <div style={{ marginTop: 14 }}>
        <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Tokens usados (leitura)</label>
        <input type="number" value={form.tokens_used || 0} onChange={e => setForm(d => ({ ...d, tokens_used: parseInt(e.target.value) }))} />
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "space-between", marginTop: 18 }}>
        <button className="btn-danger" onClick={() => setConfirmDel(true)} style={{ display: "flex", alignItems: "center", gap: 6 }}><Icon name="trash" size={13} color={C.danger} /> Excluir</button>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={save} style={{ display: "flex", alignItems: "center", gap: 8 }}>{saving && <Spinner size={14} />} Salvar</button>
        </div>
      </div>
    </Modal>
  );
};

// ─── VIEW: CONTRATOS ──────────────────────────────────────────────
const ContractsView = ({ clients }) => {
  const [filter, setFilter] = useState("pending");
  const [search, setSearch] = useState("");

  const allContracts = (clients || []).flatMap(c =>
    (c.contracts || []).map(ct => ({ ...ct, client: c }))
  );

  const filtered = allContracts.filter(ct => {
    const matchFilter = filter === "all" || ct.status === filter;
    const q = search.toLowerCase();
    const matchSearch = !q || ct.title?.toLowerCase().includes(q) || (ct.client?.full_name || "").toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900 }}>Contratos</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>{allContracts.length} contratos no total · {allContracts.filter(c=>c.status==="pending").length} pendentes</p>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}><Icon name="search" size={15} color={C.muted} /></div>
          <input placeholder="Buscar por título ou cliente..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {[["all","Todos"],["pending","Pendentes"],["signed","Assinados"],["expired","Expirados"],["canceled","Cancelados"]].map(([v,l]) => (
            <button key={v} onClick={() => setFilter(v)} style={{
              background: filter === v ? C.blue : C.card,
              border: `1.5px solid ${filter === v ? C.blue : C.border}`,
              borderRadius: 8, padding: "7px 14px",
              color: filter === v ? "white" : C.muted,
              fontSize: 13, fontWeight: 600,
            }}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead><tr><th>Título</th><th>Cliente</th><th>Tipo</th><th>Enviado</th><th>Expira</th><th>Assinado</th><th>Status</th></tr></thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: C.muted, padding: "32px" }}>Nenhum contrato encontrado.</td></tr>}
            {filtered.map(ct => {
              const days = daysUntil(ct.expires_at);
              const expiring = days !== null && days <= 3 && ct.status === "pending";
              return (
                <tr key={ct.id}>
                  <td style={{ fontWeight: 600, fontSize: 13, maxWidth: 220 }}>{ct.title}</td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 28, height: 28, borderRadius: 8, background: C.gradDiag, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 10, fontWeight: 800, flexShrink: 0 }}>{initials(ct.client?.full_name)}</div>
                      <span style={{ fontSize: 13 }}>{ct.client?.full_name || ct.client?.email}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: C.body }}>{ct.type}</td>
                  <td style={{ fontSize: 13 }}>{fmtDate(ct.sent_at)}</td>
                  <td style={{ fontSize: 13, color: expiring ? C.danger : C.body, fontWeight: expiring ? 700 : 400 }}>
                    {fmtDate(ct.expires_at)}{expiring && " ⚠️"}
                  </td>
                  <td style={{ fontSize: 13 }}>{fmtDate(ct.signed_at)}</td>
                  <td><Badge status={ct.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── VIEW: FINANCEIRO ─────────────────────────────────────────────
const FinanceView = ({ clients, metrics }) => {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const allInvoices = (clients || []).flatMap(c =>
    (c.invoices || []).map(inv => ({ ...inv, client: c }))
  ).sort((a, b) => new Date(b.billing_date) - new Date(a.billing_date));

  const filtered = allInvoices.filter(inv => {
    const matchFilter = filter === "all" || inv.status === filter;
    const q = search.toLowerCase();
    const matchSearch = !q || (inv.client?.full_name || "").toLowerCase().includes(q) || (inv.external_invoice_id || "").toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });

  const inadimplentes = (clients || []).filter(c => c.sub?.status === "past_due");

  return (
    <div className="fade-in">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 900 }}>Financeiro</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Receita, faturas e inadimplência</p>
      </div>

      {/* Métricas financeiras */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        <MetricCard label="MRR atual"        value={metrics ? fmtCents(metrics.totalRevenue) : null}   icon="trending" color={C.success} />
        <MetricCard label="Total faturado"   value={metrics ? fmtCents(metrics.totalInvoiced) : null}  icon="invoice"  color={C.blue} />
        <MetricCard label="Inadimplentes"    value={inadimplentes.length}  icon="alert"    color={C.warning} sub={inadimplentes.length > 0 ? fmtCents(inadimplentes.reduce((a,c)=>a+(c.sub?.plan_price_cents||0),0)) + " em risco" : "Tudo em dia ✓"} />
        <MetricCard label="Faturas em aberto" value={allInvoices.filter(i=>i.status==="open").length}  icon="finance"  color={C.warning} />
      </div>

      {/* Inadimplentes */}
      {inadimplentes.length > 0 && (
        <div className="card" style={{ marginBottom: 24, overflow: "hidden", border: `1.5px solid ${C.warning}44` }}>
          <div style={{ padding: "14px 20px", borderBottom: `1px solid ${C.border}`, background: `${C.warning}08` }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: C.warning }}>⚠️ Clientes inadimplentes</h3>
          </div>
          <table>
            <thead><tr><th>Cliente</th><th>Plano</th><th>Valor em risco</th><th>Próx. cobrança</th><th>Cartão</th></tr></thead>
            <tbody>
              {inadimplentes.map(c => (
                <tr key={c.id}>
                  <td>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 14 }}>{c.full_name || c.email}</p>
                      <p style={{ color: C.muted, fontSize: 12 }}>{c.email}</p>
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>{c.sub?.plan || "—"}</td>
                  <td style={{ fontWeight: 700, color: C.warning }}>{fmtCents(c.sub?.plan_price_cents)}</td>
                  <td style={{ fontSize: 13, color: C.danger, fontWeight: 600 }}>{fmtDate(c.sub?.next_billing_date)}</td>
                  <td style={{ fontSize: 13 }}>
                    {c.payment ? `${c.payment.card_brand} ••••${c.payment.card_last4}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Todas as faturas */}
      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 200 }}>
          <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}><Icon name="search" size={15} color={C.muted} /></div>
          <input placeholder="Buscar por cliente ou ID..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {[["all","Todas"],["paid","Pagas"],["open","Em aberto"],["failed","Falhas"]].map(([v,l]) => (
            <button key={v} onClick={() => setFilter(v)} style={{
              background: filter === v ? C.blue : C.card,
              border: `1.5px solid ${filter === v ? C.blue : C.border}`,
              borderRadius: 8, padding: "7px 14px",
              color: filter === v ? "white" : C.muted, fontSize: 13, fontWeight: 600,
            }}>{l}</button>
          ))}
        </div>
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        <table>
          <thead><tr><th>Cliente</th><th>ID / Referência</th><th>Data</th><th>Valor</th><th>Status</th><th>PDF</th></tr></thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: C.muted, padding: "32px" }}>Nenhuma fatura encontrada.</td></tr>}
            {filtered.map(inv => (
              <tr key={inv.id}>
                <td>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 8, background: C.gradDiag, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 10, fontWeight: 800, flexShrink: 0 }}>{initials(inv.client?.full_name)}</div>
                    <div>
                      <p style={{ fontWeight: 600, fontSize: 13 }}>{inv.client?.full_name || inv.client?.email}</p>
                      <p style={{ color: C.muted, fontSize: 11 }}>{inv.client?.company || ""}</p>
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: 12, fontFamily: "monospace", color: C.body }}>{inv.external_invoice_id || inv.id.slice(0,12)}</td>
                <td style={{ fontSize: 13 }}>{fmtDate(inv.billing_date)}</td>
                <td style={{ fontWeight: 700 }}>{fmtCents(inv.amount_cents)}</td>
                <td><Badge status={inv.status} /></td>
                <td>{inv.pdf_url ? <a href={inv.pdf_url} target="_blank" rel="noreferrer" style={{ color: C.blue, fontSize: 13, display: "flex", alignItems: "center", gap: 4 }}><Icon name="invoice" size={13} color={C.blue} /> PDF</a> : <span style={{ color: C.muted, fontSize: 13 }}>—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── TELA DE LOGIN ADMIN ──────────────────────────────────────────
const AdminLogin = ({ onLogin }) => {
  const [email, setEmail]     = useState("");
  const [pass,  setPass]      = useState("");
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!email || !pass) { setError("Preencha e-mail e senha."); return; }
    setError(""); setLoading(true);
    const { data, error: authErr } = await supabase.auth.signInWithPassword({ email, password: pass });
    if (authErr) { setError(authErr.message); setLoading(false); return; }
    // Verificar is_admin
    const { data: profile } = await supabase.from("profiles").select("is_admin, full_name").eq("id", data.user.id).single();
    setLoading(false);
    if (!profile?.is_admin) {
      await supabase.auth.signOut();
      setError("Acesso negado. Este usuário não é administrador.");
      return;
    }
    onLogin(profile.full_name || email);
  };

  return (
    <div style={{ height: "100vh", background: C.sidebar, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 380, background: C.card, borderRadius: 20, padding: "40px", boxShadow: "0 24px 80px rgba(0,0,0,0.4)" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: C.grad, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, margin: "0 auto 16px", boxShadow: `0 8px 28px rgba(0,168,255,0.35)` }}>🤖</div>
          <h1 style={{ fontSize: 22, fontWeight: 900 }}>Solvia Admin</h1>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Acesso restrito a administradores</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>E-mail</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@solvia.com.br" onKeyDown={e => e.key === "Enter" && handle()} />
          </div>
          <div>
            <label style={{ fontSize: 12, color: C.muted, fontWeight: 600, display: "block", marginBottom: 6 }}>Senha</label>
            <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handle()} />
          </div>
          {error && <div style={{ background: `${C.danger}15`, border: `1px solid ${C.danger}44`, borderRadius: 10, padding: "10px 14px", color: C.danger, fontSize: 13 }}>⚠️ {error}</div>}
          <button className="btn-primary" onClick={handle} style={{ width: "100%", padding: "14px", fontSize: 15, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4 }}>
            {loading ? <><Spinner size={16} /> Verificando...</> : "Entrar no painel"}
          </button>
        </div>
        <div style={{ marginTop: 24, padding: "14px", background: C.subtle, borderRadius: 10, border: `1px solid ${C.border}` }}>
          <p style={{ fontSize: 12, color: C.muted, fontWeight: 600, marginBottom: 6 }}>⚙️ SQL necessário no Supabase:</p>
          <code style={{ fontSize: 11, color: C.body, display: "block", lineHeight: 1.7 }}>
            ALTER TABLE public.profiles<br/>
            ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false;<br/><br/>
            -- Depois torne-se admin:<br/>
            UPDATE public.profiles SET is_admin = true<br/>
            WHERE email = 'seu@email.com';
          </code>
        </div>
      </div>
    </div>
  );
};

// ─── APP ROOT ─────────────────────────────────────────────────────
export default function AdminPanel() {
  const [auth,      setAuth]      = useState("checking"); // checking | login | admin
  const [adminName, setAdminName] = useState("");
  const [view,      setView]      = useState("dashboard");

  const { clients, metrics, loading, error, reload } = useAdminData();

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { setAuth("login"); return; }
      const { data: profile } = await supabase.from("profiles").select("is_admin, full_name").eq("id", session.user.id).single();
      if (profile?.is_admin) { setAdminName(profile.full_name || session.user.email); setAuth("admin"); }
      else { await supabase.auth.signOut(); setAuth("login"); }
    });
  }, []);

  const handleLogout = async () => { await supabase.auth.signOut(); setAuth("login"); };

  if (auth === "checking") return (
    <div style={{ height: "100vh", background: C.sidebar, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <Spinner size={40} />
    </div>
  );

  if (auth === "login") return (
    <>
      <GlobalStyles />
      <AdminLogin onLogin={(name) => { setAdminName(name); setAuth("admin"); }} />
    </>
  );

  return (
    <>
      <GlobalStyles />
      <div style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
        <Sidebar active={view} onChange={setView} adminName={adminName} onLogout={handleLogout} />
        <main style={{ marginLeft: 220, flex: 1, padding: "32px 36px", overflowY: "auto", minHeight: "100vh" }}>
          {loading && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20, color: C.muted, fontSize: 13 }}>
              <Spinner size={16} /> Carregando dados de todos os clientes...
            </div>
          )}
          {error && (
            <div style={{ background: `${C.danger}12`, border: `1px solid ${C.danger}44`, borderRadius: 12, padding: "12px 18px", marginBottom: 20, color: C.danger, fontSize: 14, display: "flex", alignItems: "center", gap: 10 }}>
              <Icon name="alert" size={16} color={C.danger} /> Erro ao carregar dados: {error}
              <button onClick={reload} style={{ background: "none", border: "none", color: C.blue, fontWeight: 700, cursor: "pointer", marginLeft: 8, display: "flex", alignItems: "center", gap: 4 }}>
                <Icon name="refresh" size={14} color={C.blue} /> Tentar novamente
              </button>
            </div>
          )}

          {view === "dashboard" && <DashboardView metrics={metrics} clients={clients} onNavigate={setView} />}
          {view === "clients"   && <ClientsView clients={clients} reload={reload} />}
          {view === "agents"    && <AgentsView clients={clients} />}
          {view === "contracts" && <ContractsView clients={clients} />}
          {view === "finance"   && <FinanceView clients={clients} metrics={metrics} />}
        </main>
      </div>
    </>
  );
}
