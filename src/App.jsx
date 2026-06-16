import { useState, useEffect, useRef } from "react";
import PWAUpdatePrompt from "./PWAUpdatePrompt.jsx";
import { supabase } from "./supabaseClient.js";

// ─── DESIGN TOKENS — SOLVIA OFICIAL BRANDING ──────────────────────
const C = {
  bg:      "#F5F7FA",      // fundo cinza claríssimo
  surface: "#FFFFFF",      // branco puro (cards, nav)
  card:    "#FFFFFF",      // card branco
  border:  "#E8ECF2",      // borda suave
  // Cores primárias da Solvia (extraídas do site)
  blue:    "#00A8FF",      // azul Solvia (logo e destaques)
  green:   "#00C37A",      // verde Solvia (gradiente do CTA)
  // Gradiente principal (botão hero do site)
  grad:    "linear-gradient(90deg, #00A8FF 0%, #00C37A 100%)",
  gradDiag:"linear-gradient(135deg, #00A8FF 0%, #00C37A 100%)",
  // Status / semânticas
  success: "#00C37A",
  warning: "#F59E0B",
  danger:  "#EF4444",
  info:    "#00A8FF",
  // Tipografia
  text:    "#111827",      // quase preto (títulos)
  body:    "#374151",      // corpo
  muted:   "#9CA3AF",      // placeholder / label
  subtle:  "#F0F4F8",      // fundo de input
};

const style = (obj) => obj;

// ─── GLOBAL STYLES ────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    body { background: ${C.bg}; font-family: 'Inter', sans-serif; color: ${C.text}; overflow: hidden; }
    ::-webkit-scrollbar { display: none; }

    @keyframes pulse-ring {
      0%   { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0,168,255,0.5); }
      70%  { transform: scale(1);    box-shadow: 0 0 0 10px rgba(0,168,255,0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(0,168,255,0); }
    }
    @keyframes pulse-dot {
      0%, 100% { opacity: 1; } 50% { opacity: 0.35; }
    }
    @keyframes slide-up {
      from { transform: translateY(28px); opacity: 0; }
      to   { transform: translateY(0);    opacity: 1; }
    }
    @keyframes fade-in {
      from { opacity: 0; } to { opacity: 1; }
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    @keyframes glow-pulse {
      0%, 100% { box-shadow: 0 4px 20px rgba(0,168,255,0.18); }
      50%       { box-shadow: 0 8px 36px rgba(0,195,122,0.28), 0 4px 20px rgba(0,168,255,0.22); }
    }
    @keyframes float {
      0%, 100% { transform: translateY(0px); }
      50%       { transform: translateY(-5px); }
    }

    .animate-slide-up { animation: slide-up 0.38s ease forwards; }
    .animate-fade-in  { animation: fade-in  0.28s ease forwards; }
    .animate-glow     { animation: glow-pulse 2.4s ease-in-out infinite; }
    .animate-float    { animation: float 3s ease-in-out infinite; }
    .pulse-active     { animation: pulse-ring 1.6s ease-out infinite; }

    .btn-primary {
      background: ${C.grad};
      border: none; border-radius: 16px; color: white;
      font-family: 'Inter', sans-serif; font-weight: 700;
      cursor: pointer; transition: all 0.2s;
      box-shadow: 0 4px 18px rgba(0,168,255,0.28);
    }
    .btn-primary:active { transform: scale(0.97); opacity: 0.92; }

    .btn-outline {
      background: white; border: 1.5px solid ${C.border};
      border-radius: 16px; color: ${C.body};
      font-family: 'Inter', sans-serif; font-weight: 600;
      cursor: pointer; transition: all 0.2s;
    }
    .btn-outline:active { transform: scale(0.97); background: ${C.subtle}; }

    .card-hover { transition: transform 0.18s, box-shadow 0.18s; }
    .card-hover:active { transform: scale(0.985); box-shadow: 0 2px 12px rgba(0,0,0,0.07); }

    input, textarea, select {
      background: ${C.subtle}; border: 1.5px solid ${C.border};
      border-radius: 14px; color: ${C.text};
      font-family: 'Inter', sans-serif; font-size: 15px;
      outline: none; transition: border-color 0.2s, box-shadow 0.2s;
    }
    input:focus, textarea:focus, select:focus {
      border-color: ${C.blue};
      box-shadow: 0 0 0 3px rgba(0,168,255,0.12);
    }
    input::placeholder, textarea::placeholder { color: ${C.muted}; }

    .progress-bar {
      height: 4px; background: ${C.border}; border-radius: 4px; overflow: hidden;
    }
    .progress-fill {
      height: 100%; border-radius: 4px;
      background: ${C.grad};
      transition: width 0.5s ease;
    }

    .shadow-card { box-shadow: 0 2px 12px rgba(0,0,0,0.06); }
    .shadow-sm   { box-shadow: 0 1px 6px rgba(0,0,0,0.06); }
  `}</style>
);

// ─── ICONS (inline SVG) ────────────────────────────────────────────
const Icon = ({ name, size = 22, color = "currentColor" }) => {
  const icons = {
    home:     <><circle cx="12" cy="10" r="3"/><path d="M12 2L2 7l1 13h18l1-13z"/></>,
    agents:   <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    calendar: <><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>,
    test:     <><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></>,
    user:     <><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></>,
    chevron:  <path d="M9 18l6-6-6-6"/>,
    check:    <><polyline points="20 6 9 12 4 9"/><polyline points="20 6 9 12"/><path d="M9 12l-5 7"/></>,
    checkCircle: <><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></>,
    clock:    <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>,
    bell:     <><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></>,
    zap:      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>,
    star:     <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>,
    phone:    <><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 2.23h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></>,
    message:  <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></>,
    trending: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
    close:    <><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>,
    arrow:    <><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></>,
    refresh:  <><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></>,
    info:     <><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></>,
    whatsapp: <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>,
    creditcard: <><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></>,
    shield:     <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>,
    download:   <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>,
    edit:       <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
    logout:     <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>,
    copy:       <><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></>,
    support:    <><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></>,
    invoice:    <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>,
    lock:       <><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </svg>
  );
};

// ─── MOCK DATA ─────────────────────────────────────────────────────
const AGENTS = [
  { id: 1, name: "Sofia", role: "Atendimento 24h",       avatar: "🤖", status: "active", calls: 142, retention: 98, type: "whatsapp",  color: C.success },
  { id: 2, name: "Max",   role: "Qualificação de Leads", avatar: "⚡", status: "active", calls: 89,  retention: 95, type: "instagram", color: C.blue  },
  { id: 3, name: "Luna",  role: "Suporte Técnico",       avatar: "🌙", status: "paused", calls: 67,  retention: 91, type: "site",      color: C.warning},
];

const SCHEDULINGS = [
  { id: 1, agentId: 1, client: "Maria Silva", date: "Hoje, 14:30", type: "Consulta inicial", channel: "WhatsApp", status: "confirmed" },
  { id: 2, agentId: 1, client: "João Pereira", date: "Hoje, 16:00", type: "Follow-up", channel: "WhatsApp", status: "confirmed" },
  { id: 3, agentId: 2, client: "Ana Costa",   date: "Amanhã, 09:00", type: "Demo produto", channel: "Instagram", status: "pending" },
  { id: 4, agentId: 2, client: "Carlos Lima",  date: "Amanhã, 11:30", type: "Qualificação", channel: "Instagram", status: "confirmed" },
  { id: 5, agentId: 3, client: "Fernanda Alves", date: "Sex, 10:00", type: "Suporte", channel: "Site", status: "pending" },
];

const QUIZ_STEPS = [
  {
    id: 0,
    title: "Sobre seu negócio",
    subtitle: "Vamos entender o que você faz",
    question: "Qual é o segmento da sua empresa?",
    type: "options",
    options: ["E-commerce", "Saúde & Clínicas", "Imobiliária", "Educação", "Serviços B2B", "Varejo Físico", "Outro"],
  },
  {
    id: 1,
    title: "Atendimento atual",
    subtitle: "Como você lida hoje",
    question: "Quantos atendimentos você recebe por dia?",
    type: "options",
    options: ["Menos de 20", "20 a 50", "50 a 100", "100 a 300", "Mais de 300"],
  },
  {
    id: 2,
    title: "Seu maior desafio",
    subtitle: "O que trava seu crescimento",
    question: "Qual é seu maior problema hoje?",
    type: "options",
    options: ["Demora no atendimento", "Perda de leads fora do horário", "Equipe sobrecarregada", "Sem dados dos clientes", "Alto custo de suporte"],
  },
  {
    id: 3,
    title: "Canal principal",
    subtitle: "Onde estão seus clientes",
    question: "Por onde seus clientes mais entram em contato?",
    type: "options",
    options: ["WhatsApp", "Instagram DM", "Site / Chat", "E-mail", "Telefone", "Múltiplos canais"],
  },
  {
    id: 4,
    title: "Quase lá!",
    subtitle: "Para receber seu resultado",
    question: "Seus dados para o relatório personalizado",
    type: "form",
  },
];

// ─── BOTTOM NAV ────────────────────────────────────────────────────
const BottomNav = ({ active, onChange }) => {
  const tabs = [
    { id: "home",     icon: "home",     label: "Início" },
    { id: "agents",   icon: "agents",   label: "Agentes" },
    { id: "schedule", icon: "calendar", label: "Agenda" },
    { id: "trial",    icon: "zap",      label: "Teste" },
    { id: "profile",  icon: "user",     label: "Perfil" },
  ];
  return (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 100,
      background: "rgba(255,255,255,0.97)",
      backdropFilter: "blur(16px)",
      borderTop: `1px solid ${C.border}`,
      display: "flex", padding: "8px 0 22px",
      boxShadow: "0 -2px 16px rgba(0,0,0,0.06)",
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => onChange(t.id)}
          style={{
            flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
            gap: 3, background: "none", border: "none", cursor: "pointer",
            color: active === t.id ? C.blue : C.muted,
            transition: "color 0.2s",
          }}>
          <div style={{
            padding: "5px 14px", borderRadius: 20,
            background: active === t.id ? `rgba(0,168,255,0.10)` : "transparent",
            transition: "background 0.2s",
          }}>
            <Icon name={t.icon} size={20} color={active === t.id ? C.blue : C.muted} />
          </div>
          <span style={{ fontSize: 9, fontWeight: active === t.id ? 700 : 400, letterSpacing: active === t.id ? "-0.01em" : 0 }}>{t.label}</span>
        </button>
      ))}
    </div>
  );
};

// ─── SCREEN: HOME ──────────────────────────────────────────────────
const HomeScreen = ({ onNavigate }) => {
  const activeAgents  = AGENTS.filter(a => a.status === "active").length;
  const todaySchedules = SCHEDULINGS.filter(s => s.date.startsWith("Hoje")).length;
  const totalCalls    = AGENTS.reduce((s, a) => s + a.calls, 0);

  return (
    <div style={{ padding: "0 20px", paddingBottom: 100, overflowY: "auto", height: "100%", background: C.bg }}>
      {/* Header */}
      <div style={{ padding: "56px 0 22px" }} className="animate-slide-up">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ color: C.muted, fontSize: 13, marginBottom: 4 }}>Bem-vindo de volta 👋</p>
            <h1 style={{ fontSize: 27, fontWeight: 900, color: C.text, letterSpacing: "-0.02em" }}>
              Painel{" "}
              <span style={{ background: C.grad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Solvia
              </span>
            </h1>
          </div>
          {/* Solvia logo badge */}
          <div style={{
            width: 46, height: 46, borderRadius: 14,
            background: C.grad,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 22, boxShadow: "0 4px 16px rgba(0,168,255,0.30)",
          }}>🤖</div>
        </div>
      </div>

      {/* Hero Metric */}
      <div className="animate-slide-up animate-glow shadow-card" style={{
        background: C.gradDiag,
        borderRadius: 22, padding: "22px",
        marginBottom: 16, position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -40, right: -40,
          width: 130, height: 130, borderRadius: "50%",
          background: "rgba(255,255,255,0.10)",
        }}/>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase" }}>
          Atendimentos este mês
        </p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, margin: "8px 0" }}>
          <span style={{ fontSize: 50, fontWeight: 900, color: "white", lineHeight: 1 }}>{totalCalls}</span>
          <span style={{ color: "rgba(255,255,255,0.85)", fontSize: 14, fontWeight: 700, marginBottom: 8 }}>↑ 23%</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span style={{ background: "rgba(255,255,255,0.22)", color: "white", padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
            ● {activeAgents} agentes ativos
          </span>
          <span style={{ background: "rgba(255,255,255,0.22)", color: "white", padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
            ✦ {todaySchedules} hoje
          </span>
        </div>
      </div>

      {/* Quick stats */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 24 }}>
        {[
          { label: "Taxa de retenção", value: "96%",        icon: "trending", color: C.success, sub: "+2% vs. mês ant." },
          { label: "Agendamentos hoje",  value: todaySchedules, icon: "calendar", color: C.blue,    sub: "Próx: 14:30" },
        ].map((s, i) => (
          <div key={i} className="card-hover shadow-card" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 18, padding: "16px",
          }}>
            <div style={{
              width: 38, height: 38, borderRadius: 11,
              background: `${s.color}18`,
              display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10,
            }}>
              <Icon name={s.icon} size={18} color={s.color} />
            </div>
            <p style={{ fontSize: 26, fontWeight: 900, color: C.text }}>{s.value}</p>
            <p style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{s.label}</p>
            <p style={{ fontSize: 11, color: s.color, marginTop: 5, fontWeight: 600 }}>{s.sub}</p>
          </div>
        ))}
      </div>

      {/* Agentes preview */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ fontSize: 17, fontWeight: 800, color: C.text }}>Seus Agentes</h2>
          <button onClick={() => onNavigate("agents")} style={{
            background: "none", border: "none", color: C.blue, fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>Ver todos →</button>
        </div>
        {AGENTS.map((a, i) => (
          <div key={a.id} className="card-hover shadow-card" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 18, padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 14, marginBottom: 10,
          }}>
            <div style={{ position: "relative" }}>
              <div className={a.status === "active" ? "pulse-active" : ""} style={{
                width: 48, height: 48, borderRadius: 14,
                background: `${a.color}18`, border: `2px solid ${a.color}40`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22,
              }}>{a.avatar}</div>
              <div style={{
                position: "absolute", bottom: -2, right: -2,
                width: 13, height: 13, borderRadius: "50%",
                background: a.status === "active" ? C.success : C.warning,
                border: `2px solid white`,
              }}/>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{a.name}</p>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{a.role}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 17, fontWeight: 900, color: a.color }}>{a.retention}%</p>
              <p style={{ fontSize: 11, color: C.muted }}>retenção</p>
            </div>
          </div>
        ))}
      </div>

      {/* Trial CTA */}
      <div onClick={() => onNavigate("trial")} className="animate-glow" style={{
        background: C.grad,
        borderRadius: 20, padding: "20px",
        cursor: "pointer", boxShadow: "0 6px 24px rgba(0,168,255,0.28)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 50, height: 50, borderRadius: 14,
            background: "rgba(255,255,255,0.22)",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26,
          }}>⚡</div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 800, fontSize: 16, color: "white" }}>Teste um novo agente</p>
            <p style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 2 }}>Grátis · 2 minutos · Sem cartão</p>
          </div>
          <Icon name="chevron" size={20} color="white" />
        </div>
      </div>
    </div>
  );
};

// ─── SCREEN: AGENTS ────────────────────────────────────────────────
const AgentsScreen = () => {
  const [selected, setSelected] = useState(null);
  const agent = selected ? AGENTS.find(a => a.id === selected) : null;
  const agentSchedules = agent ? SCHEDULINGS.filter(s => s.agentId === agent.id) : [];

  if (agent) return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 100, background: C.bg }} className="animate-fade-in">
      {/* Agent hero */}
      <div style={{
        background: `linear-gradient(180deg, ${agent.color}14 0%, transparent 100%)`,
        padding: "52px 20px 24px",
      }}>
        <button onClick={() => setSelected(null)} style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 10, padding: "7px 14px", color: C.body,
          fontSize: 13, cursor: "pointer", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 6,
          boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
        }}>← Voltar</button>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div className="animate-float" style={{
            width: 72, height: 72, borderRadius: 22,
            background: `${agent.color}18`, border: `2px solid ${agent.color}44`,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36,
          }}>{agent.avatar}</div>
          <div>
            <h2 style={{ fontSize: 26, fontWeight: 900, color: C.text }}>{agent.name}</h2>
            <p style={{ color: C.muted, fontSize: 14 }}>{agent.role}</p>
            <span style={{
              background: agent.status === "active" ? `${C.success}18` : `${C.warning}18`,
              color: agent.status === "active" ? C.success : C.warning,
              padding: "3px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700,
              marginTop: 6, display: "inline-block",
            }}>● {agent.status === "active" ? "Ativo" : "Pausado"}</span>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginTop: 24 }}>
          {[
            { label: "Conversas", value: agent.calls },
            { label: "Retenção", value: `${agent.retention}%` },
            { label: "Canal", value: agent.type === "whatsapp" ? "WA" : agent.type === "instagram" ? "IG" : "Site" },
          ].map((s, i) => (
            <div key={i} className="shadow-sm" style={{
              background: C.card, borderRadius: 14,
              padding: "12px 10px", textAlign: "center",
              border: `1px solid ${C.border}`,
            }}>
              <p style={{ fontSize: 22, fontWeight: 900, color: agent.color }}>{s.value}</p>
              <p style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: "0 20px" }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: C.text, marginBottom: 14 }}>Agendamentos</h3>
        {agentSchedules.length === 0
          ? <p style={{ color: C.muted, fontSize: 14 }}>Nenhum agendamento</p>
          : agentSchedules.map(s => (
            <div key={s.id} className="shadow-sm" style={{
              background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 16, padding: "14px", marginBottom: 10,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <p style={{ fontWeight: 700, fontSize: 15, color: C.text }}>{s.client}</p>
                  <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{s.type} · {s.channel}</p>
                </div>
                <span style={{
                  background: s.status === "confirmed" ? `${C.success}18` : `${C.warning}18`,
                  color: s.status === "confirmed" ? C.success : C.warning,
                  padding: "3px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700,
                }}>{s.status === "confirmed" ? "✓ Conf." : "⏳ Pend."}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10 }}>
                <Icon name="clock" size={13} color={C.muted} />
                <span style={{ color: C.muted, fontSize: 13 }}>{s.date}</span>
              </div>
            </div>
          ))
        }
      </div>
    </div>
  );

  return (
    <div style={{ padding: "56px 20px 100px", overflowY: "auto", height: "100%", background: C.bg }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: C.text, marginBottom: 4 }}>Seus Agentes</h1>
      <p style={{ color: C.muted, fontSize: 14, marginBottom: 24 }}>Toque em um agente para ver detalhes</p>

      {AGENTS.map((a, i) => (
        <div key={a.id} className="card-hover animate-slide-up shadow-card" onClick={() => setSelected(a.id)}
          style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 20, padding: "18px", marginBottom: 14, cursor: "pointer",
            animationDelay: `${i * 0.08}s`,
          }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
            <div style={{ position: "relative" }}>
              <div className={a.status === "active" ? "pulse-active" : ""} style={{
                width: 54, height: 54, borderRadius: 16,
                background: `${a.color}18`, border: `2px solid ${a.color}40`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26,
              }}>{a.avatar}</div>
              <div style={{
                position: "absolute", bottom: -2, right: -2,
                width: 14, height: 14, borderRadius: "50%",
                background: a.status === "active" ? C.success : C.warning,
                border: `2px solid white`,
              }}/>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 800, fontSize: 17, color: C.text }}>{a.name}</p>
              <p style={{ color: C.muted, fontSize: 13 }}>{a.role}</p>
            </div>
            <Icon name="chevron" size={16} color={C.muted} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { label: "Retenção", value: a.retention, max: 100,  color: a.color, display: `${a.retention}%` },
              { label: "Conversas",  value: Math.min(a.calls, 150), max: 150, color: C.blue, display: a.calls },
            ].map((m, j) => (
              <div key={j}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                  <span style={{ fontSize: 11, color: C.muted }}>{m.label}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: m.color }}>{m.display}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{
                    width: `${(m.value / m.max) * 100}%`,
                    background: `linear-gradient(90deg, ${m.color}, ${m.color}99)`,
                  }}/>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── SCREEN: SCHEDULE ──────────────────────────────────────────────
const ScheduleScreen = () => {
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? SCHEDULINGS : SCHEDULINGS.filter(s => s.status === filter);
  const days = ["Hoje", "Amanhã", "Sex"];

  return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 100, background: C.bg }}>
      <div style={{ padding: "56px 20px 0" }}>
        <h1 style={{ fontSize: 26, fontWeight: 900, color: C.text }}>Agenda</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4, marginBottom: 20 }}>Todos os agendamentos dos agentes</p>

        {/* Day pills */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20, overflowX: "auto", paddingBottom: 4 }}>
          {days.map(d => {
            const count = SCHEDULINGS.filter(s => s.date.startsWith(d)).length;
            return (
              <div key={d} className="shadow-sm" style={{
                background: C.card, border: `1px solid ${C.border}`,
                borderRadius: 16, padding: "10px 18px", minWidth: "fit-content", cursor: "pointer",
              }}>
                <p style={{ fontWeight: 700, fontSize: 14, color: C.text }}>{d}</p>
                <p style={{ color: C.blue, fontSize: 12, fontWeight: 700, marginTop: 2 }}>{count} agend.</p>
              </div>
            );
          })}
        </div>

        {/* Filter tabs */}
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {[["all", "Todos"], ["confirmed", "Confirmados"], ["pending", "Pendentes"]].map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)} style={{
              background: filter === v ? C.blue : C.card,
              border: `1.5px solid ${filter === v ? C.blue : C.border}`,
              borderRadius: 20, padding: "7px 16px",
              color: filter === v ? "white" : C.muted,
              fontSize: 13, fontWeight: 600, cursor: "pointer",
              transition: "all 0.2s",
              boxShadow: filter === v ? "0 3px 12px rgba(0,168,255,0.22)" : "none",
            }}>{l}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: "0 20px" }}>
        {filtered.map((s, i) => {
          const agent = AGENTS.find(a => a.id === s.agentId);
          return (
            <div key={s.id} className="card-hover shadow-card animate-slide-up" style={{
              background: C.card, border: `1px solid ${C.border}`,
              borderRadius: 18, padding: "16px", marginBottom: 12,
              animationDelay: `${i * 0.07}s`,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 18 }}>{agent?.avatar}</span>
                    <p style={{ fontWeight: 800, fontSize: 15, color: C.text }}>{s.client}</p>
                  </div>
                  <p style={{ color: C.muted, fontSize: 13 }}>{s.type}</p>
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <span style={{
                      background: `${agent?.color}18`, color: agent?.color,
                      padding: "3px 10px", borderRadius: 8, fontSize: 12, fontWeight: 700,
                    }}>{agent?.name}</span>
                    <span style={{
                      background: C.subtle, color: C.muted,
                      padding: "3px 10px", borderRadius: 8, fontSize: 12,
                    }}>{s.channel}</span>
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{
                    background: s.status === "confirmed" ? `${C.success}18` : `${C.warning}18`,
                    color: s.status === "confirmed" ? C.success : C.warning,
                    padding: "4px 10px", borderRadius: 8, fontSize: 12, fontWeight: 700,
                    display: "block", marginBottom: 8,
                  }}>{s.status === "confirmed" ? "✓" : "⏳"}</span>
                  <p style={{ color: C.muted, fontSize: 12 }}>{s.date.split(", ")[0]}</p>
                  <p style={{ fontWeight: 800, fontSize: 15, marginTop: 2, color: C.text }}>{s.date.split(", ")[1]}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── SCREEN: TRIAL ─────────────────────────────────────────────────
const TrialScreen = () => {
  const [step, setStep] = useState(-1); // -1 = intro
  const [answers, setAnswers] = useState({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [aiResult, setAiResult] = useState("");

  const progress = step >= 0 ? ((step + 1) / QUIZ_STEPS.length) * 100 : 0;
  const current = QUIZ_STEPS[step];

  const handleOption = (opt) => {
    setAnswers(prev => ({ ...prev, [step]: opt }));
    if (step < QUIZ_STEPS.length - 1) {
      setTimeout(() => setStep(s => s + 1), 300);
    }
  };

  const handleSubmit = async () => {
    if (!name || !phone) return;
    setLoading(true);

    const prompt = `Você é um consultor especialista da Solvia, empresa de agentes de IA para negócios. 
Com base no perfil do cliente abaixo, crie uma análise personalizada e impactante em português brasileiro, formatada para celular (texto curto, direto, com emojis relevantes). 

Segmento: ${answers[0]}
Atendimentos/dia: ${answers[1]}
Principal problema: ${answers[2]}
Canal principal: ${answers[3]}
Nome: ${name}

Responda com:
1. Uma saudação personalizada para ${name}
2. Diagnóstico do problema principal em 1 frase impactante
3. Como um agente Solvia resolveria especificamente (2-3 pontos curtos)
4. Uma métrica estimada de melhoria (ex: "Você pode recuperar X leads/dia")
5. CTA final entusiasmado

Seja específico para o segmento "${answers[0]}". Máximo 150 palavras. Formato limpo com emojis.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await res.json();
      const text = data.content?.map(b => b.text || "").join("") || "Análise gerada com sucesso!";
      setAiResult(text);
    } catch (e) {
      setAiResult(`Olá, ${name}! 🎉\n\nCom base no seu perfil, um agente Solvia pode transformar seu atendimento no segmento ${answers[0]}.\n\n⚡ Problema identificado: ${answers[2]}\n\n✅ Nossa IA resolveria isso automatizando seu ${answers[3]} 24h por dia, sem perder nenhum lead, mesmo fora do horário comercial.\n\n📈 Estimativa: recuperar até 40% dos leads perdidos.\n\nVamos começar? A Solvia devolve seu tempo! 🚀`);
    }

    setLoading(false);
    setDone(true);
  };

  // Done screen
  if (done) return (
    <div style={{ padding: "56px 20px 100px", overflowY: "auto", height: "100%", background: C.bg }} className="animate-fade-in">
      <div style={{ textAlign: "center", marginBottom: 28 }}>
        <div className="animate-float" style={{ fontSize: 64, marginBottom: 16 }}>🎯</div>
        <h2 style={{ fontSize: 24, fontWeight: 900, color: C.text }}>Seu Diagnóstico</h2>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Análise personalizada pela IA da Solvia</p>
      </div>

      <div className="shadow-card" style={{
        background: C.card, border: `1.5px solid ${C.blue}33`,
        borderRadius: 20, padding: "20px", marginBottom: 20,
        whiteSpace: "pre-wrap", lineHeight: 1.7, fontSize: 15, color: C.body,
      }}>
        {aiResult}
      </div>

      <button className="btn-primary animate-glow" style={{
        width: "100%", padding: "16px", fontSize: 16, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12,
      }}>
        <span style={{ fontSize: 20 }}>💬</span> Falar com a Solvia no WhatsApp
      </button>

      <button onClick={() => { setStep(-1); setAnswers({}); setName(""); setPhone(""); setDone(false); setAiResult(""); }}
        className="btn-outline" style={{ width: "100%", padding: "14px", fontSize: 14 }}>
        Refazer teste
      </button>
    </div>
  );

  // Loading screen
  if (loading) return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 40, background: C.bg }}>
      <div style={{
        width: 80, height: 80, borderRadius: "50%",
        background: C.grad,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 36, animation: "spin 2s linear infinite",
        boxShadow: "0 8px 32px rgba(0,168,255,0.28)",
      }}>🤖</div>
      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: 18, fontWeight: 800, color: C.text }}>Analisando seu perfil...</p>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>A IA está criando seu diagnóstico personalizado</p>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: 9, height: 9, borderRadius: "50%", background: C.blue,
            animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}/>
        ))}
      </div>
    </div>
  );

  // Intro screen
  if (step === -1) return (
    <div style={{ padding: "56px 20px 100px", overflowY: "auto", height: "100%", background: C.bg }}>
      <div className="animate-slide-up" style={{ textAlign: "center", marginBottom: 32 }}>
        <div className="animate-float" style={{ fontSize: 72, marginBottom: 16 }}>⚡</div>
        <h1 style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.2, marginBottom: 10, color: C.text }}>
          Teste Gratuito<br/>
          <span style={{ background: C.grad, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            de Agente IA
          </span>
        </h1>
        <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6 }}>
          Responda 4 perguntas rápidas e descubra como um agente Solvia pode transformar seu negócio.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 28 }}>
        {[
          { icon: "⏱️", text: "2 minutos para completar" },
          { icon: "🎯", text: "Diagnóstico 100% personalizado pela IA" },
          { icon: "💳", text: "Sem cartão de crédito" },
        ].map((item, i) => (
          <div key={i} className="shadow-sm" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: "14px 16px",
            display: "flex", alignItems: "center", gap: 14,
          }}>
            <span style={{ fontSize: 24 }}>{item.icon}</span>
            <p style={{ fontSize: 15, fontWeight: 500, color: C.body }}>{item.text}</p>
          </div>
        ))}
      </div>

      <button className="btn-primary animate-glow" onClick={() => setStep(0)} style={{
        width: "100%", padding: "18px", fontSize: 17, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
      }}>
        Começar agora <Icon name="arrow" size={18} color="white" />
      </button>
    </div>
  );

  // Quiz step
  const isLast = step === QUIZ_STEPS.length - 1;

  return (
    <div style={{ padding: "0 20px 100px", height: "100%", overflowY: "auto", background: C.bg }} key={step} className="animate-slide-up">
      {/* Top bar */}
      <div style={{ padding: "52px 0 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ color: C.muted, fontSize: 13 }}>Pergunta {step + 1} de {QUIZ_STEPS.length}</span>
          <button onClick={() => setStep(s => s - 1)} style={{
            background: "none", border: "none", color: C.muted, fontSize: 13, cursor: "pointer",
          }}>← Voltar</button>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}/>
        </div>
      </div>

      {/* Step header */}
      <div style={{ marginBottom: 24 }}>
        <p style={{
          color: C.blue, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em",
          textTransform: "uppercase", marginBottom: 6,
        }}>{current.title}</p>
        <h2 style={{ fontSize: 22, fontWeight: 900, color: C.text, lineHeight: 1.3 }}>{current.question}</h2>
      </div>

      {/* Options */}
      {current.type === "options" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {current.options.map((opt, i) => (
            <button key={opt} onClick={() => handleOption(opt)}
              className="card-hover"
              style={{
                background: answers[step] === opt ? `${C.blue}10` : C.card,
                border: `1.5px solid ${answers[step] === opt ? C.blue : C.border}`,
                borderRadius: 14, padding: "16px 18px",
                display: "flex", justifyContent: "space-between", alignItems: "center",
                cursor: "pointer", transition: "all 0.2s",
                boxShadow: answers[step] === opt ? `0 3px 14px rgba(0,168,255,0.14)` : "none",
              }}>
              <span style={{ fontSize: 15, fontWeight: 500, color: C.body }}>{opt}</span>
              {answers[step] === opt && <Icon name="checkCircle" size={20} color={C.blue} />}
            </button>
          ))}
        </div>
      )}

      {/* Form step */}
      {current.type === "form" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, color: C.muted, fontWeight: 500, display: "block", marginBottom: 8 }}>
              Seu nome
            </label>
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="Como podemos te chamar?"
              style={{ width: "100%", padding: "14px 16px" }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, color: C.muted, fontWeight: 500, display: "block", marginBottom: 8 }}>
              WhatsApp
            </label>
            <input value={phone} onChange={e => setPhone(e.target.value)}
              placeholder="(00) 00000-0000" type="tel"
              style={{ width: "100%", padding: "14px 16px" }}
            />
          </div>

          {/* Summary */}
          <div style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 14, padding: "14px", marginTop: 4,
          }}>
            <p style={{ color: C.muted, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>
              Seu perfil
            </p>
            {Object.entries(answers).map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ color: C.muted, fontSize: 13 }}>{QUIZ_STEPS[parseInt(k)].title}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: C.blue }}>{v}</span>
              </div>
            ))}
          </div>

          <button className="btn-primary animate-glow" onClick={handleSubmit}
            disabled={!name || !phone}
            style={{
              width: "100%", padding: "18px", fontSize: 16, fontWeight: 700,
              opacity: (!name || !phone) ? 0.5 : 1, marginTop: 6,
            }}>
            Ver meu diagnóstico IA ✨
          </button>
        </div>
      )}
    </div>
  );
};

// ─── SCREEN: PROFILE ──────────────────────────────────────────────
// ─── HELPERS ──────────────────────────────────────────────────────
const fmtDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtCents = (cents) => {
  if (cents == null) return "—";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
};

const daysUntil = (isoDate) => {
  if (!isoDate) return null;
  const diff = new Date(isoDate + "T00:00:00") - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
};

const useProfileData = (refreshKey = 0) => {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error("Não autenticado");
        const uid = user.id;

        const [
          { data: profile,  error: eP  },
          { data: subs,     error: eS  },
          { data: payments, error: ePm },
          { data: invs,     error: eI  },
          { data: contracts,error: eCt },
          { data: usage,    error: eU  },
        ] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", uid).single(),
          supabase.from("subscriptions").select("*").eq("profile_id", uid).order("created_at", { ascending: false }).limit(1).single(),
          supabase.from("payment_methods").select("*").eq("profile_id", uid).eq("is_default", true).maybeSingle(),
          supabase.from("invoices").select("*").eq("profile_id", uid).order("billing_date", { ascending: false }),
          supabase.from("contracts").select("*").eq("profile_id", uid).order("created_at", { ascending: false }),
          supabase.from("usage_counters").select("*").eq("profile_id", uid).order("period_start", { ascending: false }).limit(1).maybeSingle(),
        ]);

        if (eP) throw eP;

        const sub  = subs     || {};
        const card = payments || {};
        const uc   = usage    || {};

        const nextBillingIso = sub.next_billing_date || null;
        const days           = daysUntil(nextBillingIso);

        if (!cancelled) setData({
          // profile
          name:      profile.full_name || user.email,
          email:     profile.email     || user.email,
          phone:     profile.phone     || "—",
          company:   profile.company   || "—",
          // subscription
          plan:           sub.plan            || "—",
          planPrice:      fmtCents(sub.plan_price_cents),
          planPriceCents: sub.plan_price_cents,
          status:         sub.status          || "—",
          nextBilling:    fmtDate(nextBillingIso),
          nextBillingIso,
          daysUntil:      days,
          memberSince:    fmtDate(sub.member_since),
          maxAgents:      sub.max_agents       || 0,
          // payment method
          cardBrand:  card.card_brand  || "—",
          cardLast4:  card.card_last4  || "••••",
          cardExpiry: card.card_expiry || "—",
          // invoices
          invoices: (invs || []).map(inv => ({
            id:     inv.external_invoice_id || inv.id.slice(0, 12).toUpperCase(),
            date:   fmtDate(inv.billing_date),
            amount: fmtCents(inv.amount_cents),
            status: inv.status,
            pdfUrl: inv.pdf_url || null,
          })),
          // usage
          usage: {
            conversations: uc.conversations_count  || 0,
            limit:         uc.conversations_limit  || 0,
            agents:        uc.agents_used          || 0,
            maxAgents:     uc.agents_limit         || sub.max_agents || 0,
          },
          // contracts
          contracts: (contracts || []).map(c => ({
            id:        c.id,
            title:     c.title,
            type:      c.type,
            status:    c.status,
            sentAt:    fmtDate(c.sent_at),
            expiresAt: fmtDate(c.expires_at),
            signedAt:  fmtDate(c.signed_at),
            pages:     c.pages,
            body:      c.body || "",
          })),
        });
      } catch (err) {
        if (!cancelled) setError(err.message || "Erro ao carregar dados");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [refreshKey]);

  return { data, loading, error };
};

const ProfileScreen = () => {
  const [subView, setSubView] = useState(null); // null | "payment" | "invoices" | "plan" | "support" | "contracts"
  const [copied, setCopied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const { data: p, loading: profileLoading, error: profileError } = useProfileData(refreshKey);

  if (profileLoading) return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, background: C.bg }}>
      <div style={{ width: 56, height: 56, borderRadius: "50%", background: C.grad, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, animation: "spin 2s linear infinite" }}>🤖</div>
      <p style={{ color: C.muted, fontSize: 15 }}>Carregando perfil...</p>
    </div>
  );

  if (profileError || !p) return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 32, background: C.bg }}>
      <span style={{ fontSize: 48 }}>⚠️</span>
      <p style={{ fontWeight: 700, fontSize: 16, color: C.text }}>Erro ao carregar perfil</p>
      <p style={{ color: C.muted, fontSize: 14, textAlign: "center" }}>{profileError}</p>
    </div>
  );

  const handleCopy = (text) => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // ── SUB: PAYMENT METHOD ──
  if (subView === "payment") return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 90 }} className="animate-fade-in">
      <div style={{ padding: "52px 20px 24px" }}>
        <button onClick={() => setSubView(null)} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "6px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          marginBottom: 22, display: "flex", alignItems: "center", gap: 6,
        }}>← Voltar</button>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Forma de Pagamento</h2>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Cartão salvo na conta</p>
      </div>

      {/* Current card */}
      <div style={{ padding: "0 20px" }}>
        <div className="animate-glow" style={{
          background: `linear-gradient(135deg, #1a1a3a, #2a1a4a)`,
          border: `1px solid ${C.blue}55`,
          borderRadius: 22, padding: "24px", marginBottom: 20,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: -30, right: -30,
            width: 120, height: 120, borderRadius: "50%",
            background: `radial-gradient(circle, ${C.blue}30, transparent)`,
          }}/>
          <div style={{
            position: "absolute", bottom: -20, left: 20,
            width: 80, height: 80, borderRadius: "50%",
            background: `radial-gradient(circle, ${C.success}20, transparent)`,
          }}/>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
            <div style={{
              background: "rgba(255,255,255,0.1)", borderRadius: 8,
              padding: "4px 10px", fontSize: 13, fontWeight: 700, color: "white",
            }}>{p.cardBrand}</div>
            <Icon name="creditcard" size={28} color={`${C.blue}cc`} />
          </div>
          <p style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.15em", marginBottom: 20 }}>
            •••• •••• •••• {p.cardLast4}
          </p>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginBottom: 2 }}>TITULAR</p>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{p.name.toUpperCase()}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 11, marginBottom: 2 }}>VALIDADE</p>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{p.cardExpiry}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        {[
          { icon: "edit", label: "Trocar cartão", sub: "Adicione um novo método de pagamento", color: C.blue },
          { icon: "shield", label: "Pagamento seguro", sub: "Criptografia SSL 256-bit · PCI DSS", color: C.success },
        ].map((item, i) => (
          <div key={i} className="card-hover" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: "16px", marginBottom: 12,
            display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: `${item.color}22`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name={item.icon} size={18} color={item.color} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600, fontSize: 15 }}>{item.label}</p>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{item.sub}</p>
            </div>
            {i === 0 && <Icon name="chevron" size={16} color={C.muted} />}
          </div>
        ))}

        <div style={{
          background: `${C.warning}15`, border: `1px solid ${C.warning}33`,
          borderRadius: 14, padding: "14px 16px", marginTop: 8,
          display: "flex", gap: 12, alignItems: "flex-start",
        }}>
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>
            <p style={{ fontWeight: 600, fontSize: 14, color: C.warning }}>Próxima cobrança em {p.daysUntil} dias</p>
            <p style={{ color: C.muted, fontSize: 13, marginTop: 3 }}>
              {p.planPrice}/mês será cobrado no cartão {p.cardBrand} •••{p.cardLast4} em {p.nextBilling}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  // ── SUB: INVOICES ──
  if (subView === "invoices") return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 90 }} className="animate-fade-in">
      <div style={{ padding: "52px 20px 24px" }}>
        <button onClick={() => setSubView(null)} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "6px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          marginBottom: 22, display: "flex", alignItems: "center", gap: 6,
        }}>← Voltar</button>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Histórico de Faturas</h2>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Todas as cobranças da sua conta</p>
      </div>

      <div style={{ padding: "0 20px" }}>
        {/* Summary card */}
        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 18, padding: "18px", marginBottom: 20,
          display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14,
        }}>
          {[
            { label: "Total pago (2026)", value: "R$ 1.988", color: C.success },
            { label: "Faturas em aberto", value: "0", color: C.muted },
          ].map((s, i) => (
            <div key={i}>
              <p style={{ color: C.muted, fontSize: 12, marginBottom: 4 }}>{s.label}</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        {p.invoices.map((inv, i) => (
          <div key={inv.id} className="card-hover" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: "16px", marginBottom: 10,
            display: "flex", alignItems: "center", gap: 14,
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 12,
              background: `${C.success}22`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name="invoice" size={18} color={C.success} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 600, fontSize: 14 }}>{inv.id}</p>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{inv.date}</p>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontWeight: 700, fontSize: 15 }}>{inv.amount}</p>
              <span style={{
                background: `${C.success}22`, color: C.success,
                padding: "2px 8px", borderRadius: 6, fontSize: 11, fontWeight: 600,
                display: "inline-block", marginTop: 4,
              }}>✓ Pago</span>
            </div>
          </div>
        ))}

        <button style={{
          width: "100%", padding: "14px", fontSize: 14, fontWeight: 600,
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 14,
          color: C.muted, cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", gap: 8, marginTop: 4,
        }}>
          <Icon name="download" size={16} color={C.muted} />
          Exportar todas as faturas
        </button>
      </div>
    </div>
  );

  // ── SUB: PLAN ──
  if (subView === "plan") return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 90 }} className="animate-fade-in">
      <div style={{ padding: "52px 20px 24px" }}>
        <button onClick={() => setSubView(null)} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "6px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          marginBottom: 22, display: "flex", alignItems: "center", gap: 6,
        }}>← Voltar</button>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Meu Plano</h2>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Detalhes e uso da assinatura</p>
      </div>

      <div style={{ padding: "0 20px" }}>
        {/* Plan card */}
        <div className="animate-glow" style={{
          background: `linear-gradient(135deg, ${C.blue}22, ${C.success}11)`,
          border: `1px solid ${C.blue}55`,
          borderRadius: 22, padding: "22px", marginBottom: 20,
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <p style={{ color: C.muted, fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>Plano atual</p>
              <h3 style={{ fontSize: 28, fontWeight: 900, marginTop: 4 }}>
                Solvia <span style={{ background: `linear-gradient(135deg, ${C.blue}, ${C.success})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Pro</span>
              </h3>
            </div>
            <div style={{ textAlign: "right" }}>
              <p style={{ fontSize: 26, fontWeight: 900 }}>{p.planPrice}</p>
              <p style={{ color: C.muted, fontSize: 12 }}>/mês</p>
            </div>
          </div>
          <div style={{ height: 1, background: `${C.blue}33`, margin: "0 0 16px" }}/>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {[
              { label: "Agentes ativos", value: `${p.usage.agents}/${p.usage.maxAgents}` },
              { label: "Conversas/mês", value: `${p.usage.conversations}/${p.usage.limit}` },
              { label: "Renovação", value: p.nextBilling },
              { label: "Cliente desde", value: p.memberSince },
            ].map((s, i) => (
              <div key={i} style={{ background: "rgba(0,0,0,0.2)", borderRadius: 10, padding: "10px 12px" }}>
                <p style={{ color: C.muted, fontSize: 11 }}>{s.label}</p>
                <p style={{ fontWeight: 700, fontSize: 14, marginTop: 2 }}>{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Usage bars */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: "18px", marginBottom: 16 }}>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Uso este mês</p>
          {[
            { label: "Conversas", used: p.usage.conversations, max: p.usage.limit, color: C.blue },
            { label: "Agentes", used: p.usage.agents, max: p.usage.maxAgents, color: C.success },
          ].map((u, i) => (
            <div key={i} style={{ marginBottom: i === 0 ? 16 : 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7 }}>
                <span style={{ fontSize: 13, color: C.muted }}>{u.label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: u.color }}>{u.used} / {u.max}</span>
              </div>
              <div className="progress-bar" style={{ height: 6 }}>
                <div className="progress-fill" style={{
                  width: `${(u.used / u.max) * 100}%`,
                  background: `linear-gradient(90deg, ${u.color}, ${u.color}88)`,
                  height: "100%",
                }}/>
              </div>
            </div>
          ))}
        </div>

        {/* Upgrade CTA */}
        <div style={{
          background: `linear-gradient(135deg, ${C.blue}22, ${C.success}11)`,
          border: `1px solid ${C.blue}44`,
          borderRadius: 18, padding: "18px", marginBottom: 14,
        }}>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>✨ Upgrade para Enterprise</p>
          <p style={{ color: C.muted, fontSize: 13, marginBottom: 14 }}>Agentes ilimitados, relatórios avançados e suporte prioritário 24h.</p>
          <button className="btn-primary" style={{ width: "100%", padding: "13px", fontSize: 14, fontWeight: 700 }}>
            Ver planos disponíveis
          </button>
        </div>

        {/* Cancel */}
        <button style={{
          width: "100%", padding: "14px", fontSize: 14,
          background: "none", border: `1px solid ${C.danger}44`, borderRadius: 14,
          color: C.danger, cursor: "pointer", fontWeight: 500,
        }}>
          Cancelar assinatura
        </button>
      </div>
    </div>
  );

  // ── SUB: SUPPORT ──
  if (subView === "support") return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 90 }} className="animate-fade-in">
      <div style={{ padding: "52px 20px 24px" }}>
        <button onClick={() => setSubView(null)} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "6px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          marginBottom: 22, display: "flex", alignItems: "center", gap: 6,
        }}>← Voltar</button>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Suporte</h2>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Fale com a equipe Solvia</p>
      </div>
      <div style={{ padding: "0 20px" }}>
        {[
          { icon: "whatsapp", label: "WhatsApp Suporte", sub: "Resposta em até 5 minutos", color: C.success, badge: "Recomendado" },
          { icon: "message", label: "Chat no App", sub: "Disponível agora", color: C.success, badge: null },
          { icon: "message", label: "Abrir chamado", sub: "Resposta em até 24h", color: C.blue, badge: null },
        ].map((item, i) => (
          <div key={i} className="card-hover" style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: "16px", marginBottom: 12,
            display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
          }}>
            <div style={{
              width: 46, height: 46, borderRadius: 13,
              background: `${item.color}22`,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon name={item.icon} size={20} color={item.color} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <p style={{ fontWeight: 600, fontSize: 15 }}>{item.label}</p>
                {item.badge && (
                  <span style={{ background: `${C.success}22`, color: C.success, padding: "2px 7px", borderRadius: 6, fontSize: 10, fontWeight: 700 }}>
                    {item.badge}
                  </span>
                )}
              </div>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>{item.sub}</p>
            </div>
            <Icon name="chevron" size={16} color={C.muted} />
          </div>
        ))}

        <div style={{
          background: C.card, border: `1px solid ${C.border}`,
          borderRadius: 16, padding: "16px", marginTop: 8,
        }}>
          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>📚 Artigos rápidos</p>
          {["Como configurar um novo agente", "Integrando com WhatsApp Business", "Entendendo seus relatórios"].map((t, i) => (
            <div key={i} style={{
              padding: "10px 0",
              borderBottom: i < 2 ? `1px solid ${C.border}` : "none",
              display: "flex", justifyContent: "space-between", alignItems: "center",
            }}>
              <p style={{ color: C.muted, fontSize: 13 }}>{t}</p>
              <Icon name="chevron" size={14} color={C.muted} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ── SUB: CONTRACTS ──
  if (subView === "contracts") {
    const pending = p.contracts.filter(c => c.status === "pending");
    const signed  = p.contracts.filter(c => c.status === "signed");
    const [reading, setReading]   = useState(null); // contract being read
    const [signing, setSigning]   = useState(false);
    const [signed2, setSigned2]   = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const scrollRef = useRef(null);

    const handleScroll = (e) => {
      const el = e.target;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setScrolled(true);
    };

    const handleSign = async () => {
      setSigning(true);
      const { error: signErr } = await supabase
        .from("contracts")
        .update({ status: "signed", signed_at: new Date().toISOString().slice(0, 10) })
        .eq("id", reading.id);
      setSigning(false);
      if (signErr) {
        alert("Erro ao assinar contrato: " + signErr.message);
        return;
      }
      setSigned2(true);
    };

    // ── Signed success ──
    if (signed2) return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px", background: C.bg, textAlign: "center" }} className="animate-fade-in">
        <div className="animate-float" style={{ fontSize: 72, marginBottom: 20 }}>✅</div>
        <h2 style={{ fontSize: 24, fontWeight: 900, color: C.text, marginBottom: 8 }}>Contrato assinado!</h2>
        <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, marginBottom: 32 }}>
          Seu contrato foi assinado com sucesso e já está salvo no seu histórico.
        </p>
        <button className="btn-primary" onClick={() => { setSigned2(false); setReading(null); setRefreshKey(k => k + 1); }} style={{ width: "100%", padding: "16px", fontSize: 15, fontWeight: 700 }}>
          Voltar aos contratos
        </button>
      </div>
    );

    // ── Reading contract ──
    if (reading) return (
      <div style={{ height: "100%", display: "flex", flexDirection: "column", background: C.bg }} className="animate-fade-in">
        {/* Header */}
        <div style={{ padding: "52px 20px 16px", background: C.card, borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
          <button onClick={() => setReading(null)} style={{
            background: "none", border: "none", color: C.blue, fontSize: 13, fontWeight: 700,
            cursor: "pointer", marginBottom: 14, display: "flex", alignItems: "center", gap: 6,
          }}>← Voltar</button>
          <h2 style={{ fontSize: 16, fontWeight: 800, color: C.text, lineHeight: 1.3 }}>{reading.title}</h2>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <span style={{ background: `${C.blue}15`, color: C.blue, padding: "3px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700 }}>{reading.type}</span>
            <span style={{ background: C.subtle, color: C.muted, padding: "3px 10px", borderRadius: 8, fontSize: 11 }}>{reading.pages} páginas</span>
            <span style={{ background: C.subtle, color: C.muted, padding: "3px 10px", borderRadius: 8, fontSize: 11 }}>Enviado {reading.sentAt}</span>
          </div>
          {!scrolled && (
            <div style={{ marginTop: 12, background: `${C.warning}18`, border: `1px solid ${C.warning}33`, borderRadius: 10, padding: "8px 12px", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16 }}>👇</span>
              <p style={{ color: C.warning, fontSize: 12, fontWeight: 600 }}>Leia o contrato até o final para assinar</p>
            </div>
          )}
        </div>

        {/* Contract body */}
        <div ref={scrollRef} onScroll={handleScroll} style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          <div style={{ background: C.card, borderRadius: 16, padding: "20px", border: `1px solid ${C.border}`, lineHeight: 1.8, fontSize: 14, color: C.body, whiteSpace: "pre-wrap" }}>
            {reading.body}
          </div>
          <div style={{ height: 20 }}/>
        </div>

        {/* Sign button */}
        <div style={{ padding: "16px 20px 36px", background: C.card, borderTop: `1px solid ${C.border}`, flexShrink: 0 }}>
          {scrolled ? (
            <>
              <div style={{ background: `${C.success}12`, border: `1px solid ${C.success}33`, borderRadius: 12, padding: "10px 14px", marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 16 }}>🔐</span>
                <p style={{ fontSize: 12, color: C.success, fontWeight: 600 }}>Assinatura com validade jurídica · IP registrado</p>
              </div>
              <button className="btn-primary animate-glow" onClick={handleSign} style={{
                width: "100%", padding: "17px", fontSize: 16, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                opacity: signing ? 0.75 : 1,
              }}>
                {signing
                  ? <><div style={{ width: 18, height: 18, border: "2px solid white", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}/> Assinando...</>
                  : <>✍️ Assinar contrato</>
                }
              </button>
            </>
          ) : (
            <button disabled style={{ width: "100%", padding: "17px", fontSize: 15, fontWeight: 700, background: C.subtle, border: `1px solid ${C.border}`, borderRadius: 16, color: C.muted, cursor: "not-allowed" }}>
              Role até o final para assinar
            </button>
          )}
        </div>
      </div>
    );

    // ── Contracts list ──
    return (
      <div style={{ height: "100%", overflowY: "auto", paddingBottom: 100, background: C.bg }} className="animate-fade-in">
        <div style={{ padding: "52px 20px 24px" }}>
          <button onClick={() => setSubView(null)} style={{
            background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
            padding: "7px 14px", color: C.body, fontSize: 13, cursor: "pointer",
            marginBottom: 22, display: "flex", alignItems: "center", gap: 6, boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
          }}>← Voltar</button>
          <h2 style={{ fontSize: 22, fontWeight: 900, color: C.text }}>Contratos</h2>
          <p style={{ color: C.muted, fontSize: 14, marginTop: 4 }}>Assine e acompanhe seus contratos</p>
        </div>

        <div style={{ padding: "0 20px" }}>
          {/* Pending */}
          {pending.length > 0 && (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Aguardando assinatura</span>
                <span style={{ background: C.danger, color: "white", padding: "2px 8px", borderRadius: 20, fontSize: 11, fontWeight: 800 }}>{pending.length}</span>
              </div>
              {pending.map(c => (
                <div key={c.id} className="card-hover shadow-card" onClick={() => setReading(c)} style={{
                  background: C.card, border: `1.5px solid ${C.blue}44`,
                  borderRadius: 18, padding: "18px", marginBottom: 14, cursor: "pointer",
                  position: "relative", overflow: "hidden",
                }}>
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: C.grad }}/>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <div style={{ flex: 1, paddingRight: 12 }}>
                      <p style={{ fontWeight: 800, fontSize: 15, color: C.text, lineHeight: 1.3 }}>{c.title}</p>
                      <p style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{c.type} · {c.pages} páginas</p>
                    </div>
                    <span style={{ background: `${C.warning}20`, color: C.warning, padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 800, flexShrink: 0 }}>⏳ Pendente</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <p style={{ fontSize: 12, color: C.muted }}>Enviado em <span style={{ color: C.body, fontWeight: 600 }}>{c.sentAt}</span></p>
                      <p style={{ fontSize: 12, color: C.danger, fontWeight: 600, marginTop: 2 }}>⚠️ Expira em {c.expiresAt}</p>
                    </div>
                    <div style={{ background: C.grad, borderRadius: 12, padding: "8px 16px", display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ color: "white", fontSize: 13, fontWeight: 700 }}>Assinar</span>
                      <Icon name="chevron" size={14} color="white" />
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}

          {/* Signed */}
          {signed.length > 0 && (
            <>
              <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12, marginTop: pending.length > 0 ? 8 : 0 }}>Assinados</p>
              {signed.map(c => (
                <div key={c.id} className="card-hover shadow-sm" style={{
                  background: C.card, border: `1px solid ${C.border}`,
                  borderRadius: 16, padding: "16px", marginBottom: 12,
                  display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
                }}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `${C.success}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon name="invoice" size={20} color={C.success} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 700, fontSize: 14, color: C.text, lineHeight: 1.3 }}>{c.title}</p>
                    <p style={{ color: C.muted, fontSize: 12, marginTop: 3 }}>Assinado em {c.signedAt}</p>
                  </div>
                  <span style={{ background: `${C.success}15`, color: C.success, padding: "4px 10px", borderRadius: 8, fontSize: 11, fontWeight: 700 }}>✓ Assinado</span>
                </div>
              ))}
            </>
          )}

          {p.contracts.length === 0 && (
            <div style={{ textAlign: "center", padding: "60px 20px" }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>📄</div>
              <p style={{ fontWeight: 700, fontSize: 16, color: C.text }}>Nenhum contrato ainda</p>
              <p style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>Quando você iniciar com a Solvia, seu contrato aparecerá aqui para assinar.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── MAIN PROFILE VIEW ──
  return (
    <div style={{ height: "100%", overflowY: "auto", paddingBottom: 90 }}>
      {/* Header hero */}
      <div style={{
        background: `linear-gradient(180deg, ${C.blue}18 0%, transparent 100%)`,
        padding: "52px 20px 24px",
      }}>
        {/* Avatar + name */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
          <div className="animate-glow" style={{
            width: 68, height: 68, borderRadius: 22,
            background: `linear-gradient(135deg, ${C.blue}, ${C.success})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 28, fontWeight: 900, color: "white",
            boxShadow: `0 8px 32px ${C.blue}55`,
          }}>
            {p.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>{p.name}</h2>
            <p style={{ color: C.muted, fontSize: 13, marginTop: 2 }}>{p.company}</p>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
              <span style={{
                background: `${C.success}22`, color: C.success,
                padding: "3px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700,
              }}>● Plano {p.plan} · Ativo</span>
            </div>
          </div>
          <button style={{
            background: C.card, border: `1px solid ${C.border}`,
            borderRadius: 10, padding: "8px", cursor: "pointer",
          }}>
            <Icon name="edit" size={16} color={C.muted} />
          </button>
        </div>

        {/* Billing alert card */}
        <div style={{
          background: p.daysUntil <= 3
            ? `linear-gradient(135deg, ${C.warning}18, ${C.danger}08)`
            : `linear-gradient(135deg, ${C.blue}18, ${C.success}08)`,
          border: `1px solid ${p.daysUntil <= 3 ? C.warning : C.blue}44`,
          borderRadius: 18, padding: "16px 18px",
          display: "flex", alignItems: "center", gap: 14,
        }}>
          <div style={{
            width: 46, height: 46, borderRadius: 13,
            background: p.daysUntil <= 3 ? `${C.warning}22` : `${C.blue}22`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Icon name="creditcard" size={20} color={p.daysUntil <= 3 ? C.warning : C.blue} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 14 }}>
              {p.daysUntil <= 3 ? `⚠️ Vence em ${p.daysUntil} dias` : `Próx. vencimento: ${p.nextBilling}`}
            </p>
            <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
              {p.planPrice}/mês · {p.cardBrand} •••{p.cardLast4}
            </p>
          </div>
          <button onClick={() => setSubView("payment")} style={{
            background: p.daysUntil <= 3 ? C.warning : C.blue,
            border: "none", borderRadius: 10, padding: "7px 12px",
            color: "white", fontSize: 12, fontWeight: 700, cursor: "pointer",
          }}>
            {p.daysUntil <= 3 ? "Pagar" : "Ver"}
          </button>
        </div>

        {/* Pending contracts alert */}
        {p.contracts.filter(c => c.status === "pending").length > 0 && (
          <div onClick={() => setSubView("contracts")} className="card-hover" style={{
            background: `${C.danger}08`, border: `1.5px solid ${C.danger}44`,
            borderRadius: 18, padding: "14px 16px", marginTop: 12,
            display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
          }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: `${C.danger}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <span style={{ fontSize: 20 }}>📄</span>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontWeight: 700, fontSize: 14, color: C.danger }}>Contrato aguardando assinatura</p>
              <p style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>Toque para ler e assinar</p>
            </div>
            <Icon name="chevron" size={16} color={C.danger} />
          </div>
        )}
      </div>

      {/* Main sections */}
      <div style={{ padding: "0 20px" }}>

        {/* Account info */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, marginBottom: 16, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>Dados da conta</p>
          </div>
          {[
            { label: "E-mail", value: p.email, icon: "message" },
            { label: "Telefone", value: p.phone, icon: "phone" },
            { label: "Empresa", value: p.company, icon: "agents" },
          ].map((row, i, arr) => (
            <div key={i} style={{
              padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
              borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none",
            }}>
              <Icon name={row.icon} size={16} color={C.muted} />
              <div style={{ flex: 1 }}>
                <p style={{ color: C.muted, fontSize: 11, marginBottom: 2 }}>{row.label}</p>
                <p style={{ fontSize: 14, fontWeight: 500 }}>{row.value}</p>
              </div>
              <Icon name="edit" size={14} color={`${C.muted}66`} />
            </div>
          ))}
        </div>

        {/* Quick menu */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, marginBottom: 16, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>Assinatura & Pagamento</p>
          </div>
          {[
            { icon: "zap",        label: "Meu Plano",           sub: `Solvia ${p.plan} · ${p.planPrice}/mês`, color: C.blue,    sub_view: "plan" },
            { icon: "creditcard", label: "Forma de Pagamento",  sub: `${p.cardBrand} •••• ${p.cardLast4}`,   color: C.success, sub_view: "payment" },
            { icon: "invoice",    label: "Histórico de Faturas",sub: `${p.invoices.length} faturas disponíveis`, color: C.success, sub_view: "invoices" },
            { icon: "shield",     label: "Contratos",           sub: `${p.contracts.filter(c=>c.status==="pending").length > 0 ? "⚠️ " + p.contracts.filter(c=>c.status==="pending").length + " aguardando assinatura" : p.contracts.length + " contrato(s) ativo(s)"}`, color: p.contracts.filter(c=>c.status==="pending").length > 0 ? C.warning : C.blue, sub_view: "contracts" },
          ].map((item, i, arr) => (
            <div key={i} className="card-hover" onClick={() => setSubView(item.sub_view)}
              style={{
                padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
                borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none",
                cursor: "pointer",
              }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: `${item.color}22`,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Icon name={item.icon} size={17} color={item.color} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: 14 }}>{item.label}</p>
                <p style={{ color: C.muted, fontSize: 12, marginTop: 1 }}>{item.sub}</p>
              </div>
              <Icon name="chevron" size={16} color={C.muted} />
            </div>
          ))}
        </div>

        {/* Usage summary */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, padding: "16px", marginBottom: 16 }}>
          <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Uso do mês atual</p>
          {[
            { label: "Conversas realizadas", used: p.usage.conversations, max: p.usage.limit, color: C.blue, unit: "" },
            { label: "Agentes utilizados", used: p.usage.agents, max: p.usage.maxAgents, color: C.success, unit: "" },
          ].map((u, i) => (
            <div key={i} style={{ marginBottom: i === 0 ? 14 : 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, color: C.muted }}>{u.label}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: u.color }}>{u.used}/{u.max}</span>
              </div>
              <div className="progress-bar" style={{ height: 5 }}>
                <div className="progress-fill" style={{
                  width: `${(u.used / u.max) * 100}%`,
                  background: `linear-gradient(90deg, ${u.color}, ${u.color}88)`,
                  height: "100%",
                }}/>
              </div>
            </div>
          ))}
        </div>

        {/* Other options */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, marginBottom: 16, overflow: "hidden" }}>
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.border}` }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.08em" }}>Configurações</p>
          </div>
          {[
            { icon: "bell",    label: "Notificações",      sub: "Alertas de vencimento e uso", color: C.warning, sub_view: null },
            { icon: "lock",    label: "Segurança",         sub: "Senha e autenticação",        color: C.blue, sub_view: null },
            { icon: "support", label: "Suporte",           sub: "Fale com nossa equipe",       color: C.success,   sub_view: "support" },
          ].map((item, i, arr) => (
            <div key={i} className="card-hover" onClick={() => item.sub_view && setSubView(item.sub_view)}
              style={{
                padding: "14px 16px", display: "flex", alignItems: "center", gap: 12,
                borderBottom: i < arr.length - 1 ? `1px solid ${C.border}` : "none",
                cursor: "pointer",
              }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: `${item.color}22`,
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Icon name={item.icon} size={17} color={item.color} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 600, fontSize: 14 }}>{item.label}</p>
                <p style={{ color: C.muted, fontSize: 12, marginTop: 1 }}>{item.sub}</p>
              </div>
              <Icon name="chevron" size={16} color={C.muted} />
            </div>
          ))}
        </div>

        {/* Logout */}
        <button onClick={async () => { await supabase.auth.signOut(); }} style={{
          width: "100%", padding: "15px", fontSize: 14, fontWeight: 600,
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 16,
          color: C.danger, cursor: "pointer", display: "flex", alignItems: "center",
          justifyContent: "center", gap: 10, marginBottom: 8,
        }}>
          <Icon name="logout" size={16} color={C.danger} />
          Sair da conta
        </button>

        {/* Version */}
        <p style={{ textAlign: "center", color: `${C.muted}88`, fontSize: 11, padding: "6px 0 8px" }}>
          Solvia App v1.0 · Cliente desde {p.memberSince}
        </p>
      </div>
    </div>
  );
};

// ─── SOCIAL BUTTON ────────────────────────────────────────────────
const SocialBtn = ({ logo, label, onClick }) => (
  <button onClick={onClick} className="card-hover" style={{
    width: "100%", padding: "15px 18px",
    background: C.card, border: `1.5px solid ${C.border}`,
    borderRadius: 14, cursor: "pointer",
    display: "flex", alignItems: "center", gap: 14,
    transition: "border-color 0.2s",
  }}
    onMouseEnter={e => e.currentTarget.style.borderColor = C.blue}
    onMouseLeave={e => e.currentTarget.style.borderColor = C.border}
  >
    <span style={{ fontSize: 22, lineHeight: 1 }}>{logo}</span>
    <span style={{ color: C.text, fontSize: 15, fontWeight: 600, flex: 1, textAlign: "left" }}>{label}</span>
    <Icon name="chevron" size={16} color={C.muted} />
  </button>
);

// ─── INPUT FIELD ──────────────────────────────────────────────────
const Field = ({ label, type = "text", value, onChange, placeholder, right }) => (
  <div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
      <label style={{ fontSize: 13, color: C.muted, fontWeight: 500 }}>{label}</label>
      {right}
    </div>
    <input
      type={type} value={value} onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      style={{ width: "100%", padding: "14px 16px" }}
    />
  </div>
);

// ─── SCREEN: SPLASH ───────────────────────────────────────────────
const SplashScreen = ({ onDone }) => {
  useEffect(() => { const t = setTimeout(onDone, 2200); return () => clearTimeout(t); }, []);
  return (
    <div style={{
      height: "100%", display: "flex", flexDirection: "column",
      alignItems: "center", justifyContent: "center", gap: 0,
      background: `radial-gradient(ellipse at 50% 40%, ${C.blue}22 0%, transparent 65%)`,
    }}>
      <div className="animate-float animate-glow" style={{
        width: 90, height: 90, borderRadius: 28,
        background: `linear-gradient(135deg, ${C.blue}, ${C.success})`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 44, marginBottom: 24,
        boxShadow: `0 16px 60px ${C.blue}55`,
      }}>🤖</div>
      <h1 className="animate-fade-in" style={{
        fontSize: 38, fontWeight: 900, letterSpacing: "-0.02em",
        background: `linear-gradient(135deg, ${C.text}, ${C.blue})`,
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
      }}>Solvia</h1>
      <p className="animate-fade-in" style={{ color: C.muted, fontSize: 15, marginTop: 8, animationDelay: "0.2s" }}>
        IA que devolve o seu tempo
      </p>
      <div style={{ position: "absolute", bottom: 52, display: "flex", gap: 6 }}>
        {[0, 1, 2].map(i => (
          <div key={i} style={{
            width: i === 0 ? 22 : 6, height: 6, borderRadius: 3,
            background: i === 0 ? C.blue : C.border,
            transition: "all 0.3s",
          }}/>
        ))}
      </div>
    </div>
  );
};

// ─── SCREEN: LOGIN ────────────────────────────────────────────────
const LoginScreen = ({ onLogin, onGoRegister, onGoForgot }) => {
  const [oauthLoading, setOauthLoading] = useState(null); // "google" | "apple" | null
  const [oauthError, setOauthError] = useState("");

  const handleOAuthLogin = async (provider) => {
    setOauthError("");
    setOauthLoading(provider);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider, // "google" | "apple"
      options: { redirectTo: window.location.origin },
    });
    // Em caso de sucesso o navegador É REDIRECIONADO para o provider — este código abaixo
    // só executa se a chamada falhar antes do redirect (ex: config errada).
    if (oauthErr) {
      setOauthError(oauthErr.message);
      setOauthLoading(null);
    }
  };
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  const handleLogin = async () => {
    if (!email || !password) { setError("Preencha e-mail e senha."); return; }
    setError(""); setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authError) { setError(authError.message); return; }
    onLogin();
  };

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "0 24px 40px" }}>
      {/* Header area */}
      <div style={{ paddingTop: 64, paddingBottom: 36, textAlign: "center" }} className="animate-slide-up">
        <div className="animate-float" style={{
          width: 64, height: 64, borderRadius: 20,
          background: `linear-gradient(135deg, ${C.blue}, ${C.success})`,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 30, margin: "0 auto 20px",
          boxShadow: `0 8px 32px ${C.blue}44`,
        }}>🤖</div>
        <h1 style={{ fontSize: 26, fontWeight: 900 }}>Bem-vindo de volta</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>Entre na sua conta Solvia</p>
      </div>

      {/* Social logins */}
      <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        <SocialBtn
          logo="🍎"
          label={oauthLoading === "apple" ? "Redirecionando..." : "Continuar com Apple"}
          onClick={() => handleOAuthLogin("apple")}
        />
        <SocialBtn
          logo="🔵"
          label={oauthLoading === "google" ? "Redirecionando..." : "Continuar com Google"}
          onClick={() => handleOAuthLogin("google")}
        />
      </div>

      {/* Divider */}
      <div className="animate-fade-in" style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <div style={{ flex: 1, height: 1, background: C.border }}/>
        <span style={{ color: C.muted, fontSize: 13 }}>ou entre com e-mail</span>
        <div style={{ flex: 1, height: 1, background: C.border }}/>
      </div>

      {/* Email + Password */}
      <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 6 }}>
        <Field label="E-mail" type="email" value={email} onChange={setEmail} placeholder="seu@email.com.br" />
        <Field
          label="Senha" type={showPass ? "text" : "password"}
          value={password} onChange={setPassword} placeholder="Sua senha"
          right={
            <button onClick={() => setShowPass(s => !s)} style={{
              background: "none", border: "none", color: C.blue,
              fontSize: 12, fontWeight: 600, cursor: "pointer",
            }}>{showPass ? "Ocultar" : "Mostrar"}</button>
          }
        />
      </div>

      {/* Forgot */}
      <div style={{ textAlign: "right", marginBottom: 20 }}>
        <button onClick={onGoForgot} style={{
          background: "none", border: "none", color: C.blue,
          fontSize: 13, fontWeight: 600, cursor: "pointer",
        }}>Esqueci minha senha</button>
      </div>

      {/* Error */}
      {(error || oauthError) && (
        <div style={{
          background: `${C.danger}18`, border: `1px solid ${C.danger}44`,
          borderRadius: 12, padding: "10px 14px", marginBottom: 16,
          color: C.danger, fontSize: 13, fontWeight: 500,
        }}>⚠️ {error || oauthError}</div>
      )}

      {/* Login btn */}
      <button className="btn-primary animate-glow" onClick={handleLogin} style={{
        width: "100%", padding: "17px", fontSize: 16, fontWeight: 700,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
        opacity: loading ? 0.7 : 1, marginBottom: 24,
      }}>
        {loading
          ? <><div style={{ width: 18, height: 18, border: `2px solid white`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}/> Entrando...</>
          : <>Entrar <Icon name="arrow" size={17} color="white" /></>
        }
      </button>

      {/* Register link */}
      <p style={{ textAlign: "center", color: C.muted, fontSize: 14 }}>
        Não tem conta?{" "}
        <button onClick={onGoRegister} style={{
          background: "none", border: "none", color: C.blue,
          fontWeight: 700, fontSize: 14, cursor: "pointer",
        }}>Criar conta grátis</button>
      </p>
    </div>
  );
};

// ─── SCREEN: REGISTER ─────────────────────────────────────────────
const RegisterScreen = ({ onLogin, onGoLogin }) => {
  const [oauthLoading, setOauthLoading] = useState(null);
  const [oauthError, setOauthError] = useState("");

  const handleOAuthLogin = async (provider) => {
    setOauthError("");
    setOauthLoading(provider);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin },
    });
    if (oauthErr) {
      setOauthError(oauthErr.message);
      setOauthLoading(null);
    }
  };

  const [name, setName]         = useState("");
  const [company, setCompany]   = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [showPass, setShowPass] = useState(false);
  const [agree, setAgree]       = useState(false);
  const [loading, setLoading]   = useState(false);
  const [errors, setErrors]     = useState({});
  const [step, setStep]         = useState(1); // 1 = dados pessoais, 2 = senha

  const validateStep1 = () => {
    const e = {};
    if (!name.trim())    e.name    = "Informe seu nome.";
    if (!email.trim())   e.email   = "Informe o e-mail.";
    if (!email.includes("@")) e.email = "E-mail inválido.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e = {};
    if (password.length < 6)  e.password = "Mínimo 6 caracteres.";
    if (password !== confirm)  e.confirm  = "Senhas não coincidem.";
    if (!agree)                e.agree    = "Aceite os termos para continuar.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validateStep1()) setStep(2); };

  const handleRegister = async () => {
    if (!validateStep2()) return;
    setLoading(true);
    const { error: authError } = await supabase.auth.signUp({ email, password });
    setLoading(false);
    if (authError) { setErrors({ confirm: authError.message }); return; }
    onLogin();
  };

  const strength = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthLabel = ["", "Fraca", "Média", "Forte"];
  const strengthColor = ["", C.danger, C.warning, C.success];

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "0 24px 40px" }}>
      {/* Header */}
      <div style={{ paddingTop: 56, paddingBottom: 28 }} className="animate-slide-up">
        <button onClick={onGoLogin} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "7px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6, marginBottom: 24,
        }}>← Voltar</button>

        <h1 style={{ fontSize: 26, fontWeight: 900 }}>Criar conta</h1>
        <p style={{ color: C.muted, fontSize: 14, marginTop: 6 }}>
          {step === 1 ? "Seus dados básicos" : "Defina sua senha"}
        </p>

        {/* Step progress */}
        <div style={{ display: "flex", gap: 8, marginTop: 20 }}>
          {[1, 2].map(s => (
            <div key={s} style={{
              flex: 1, height: 4, borderRadius: 2,
              background: s <= step
                ? `linear-gradient(90deg, ${C.blue}, ${C.success})`
                : C.border,
              transition: "background 0.3s",
            }}/>
          ))}
        </div>
      </div>

      {step === 1 ? (
        <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Social shortcuts */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 6 }}>
            <SocialBtn
              logo="🍎"
              label={oauthLoading === "apple" ? "Redirecionando..." : "Cadastrar com Apple"}
              onClick={() => handleOAuthLogin("apple")}
            />
            <SocialBtn
              logo="🔵"
              label={oauthLoading === "google" ? "Redirecionando..." : "Cadastrar com Google"}
              onClick={() => handleOAuthLogin("google")}
            />
          </div>
          {oauthError && (
            <div style={{
              background: `${C.danger}18`, border: `1px solid ${C.danger}44`,
              borderRadius: 12, padding: "10px 14px", marginBottom: 4,
              color: C.danger, fontSize: 13, fontWeight: 500,
            }}>⚠️ {oauthError}</div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
            <div style={{ flex: 1, height: 1, background: C.border }}/>
            <span style={{ color: C.muted, fontSize: 13 }}>ou preencha os dados</span>
            <div style={{ flex: 1, height: 1, background: C.border }}/>
          </div>

          <Field label="Nome completo" value={name} onChange={setName} placeholder="Rafael Mendes" />
          {errors.name && <p style={{ color: C.danger, fontSize: 12, marginTop: -8 }}>⚠️ {errors.name}</p>}

          <Field label="Empresa (opcional)" value={company} onChange={setCompany} placeholder="Nome da sua empresa" />

          <Field label="E-mail" type="email" value={email} onChange={setEmail} placeholder="seu@email.com.br" />
          {errors.email && <p style={{ color: C.danger, fontSize: 12, marginTop: -8 }}>⚠️ {errors.email}</p>}

          <button className="btn-primary" onClick={handleNext} style={{
            width: "100%", padding: "17px", fontSize: 16, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 6,
          }}>
            Continuar <Icon name="arrow" size={17} color="white" />
          </button>
        </div>
      ) : (
        <div className="animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Field
            label="Senha" type={showPass ? "text" : "password"}
            value={password} onChange={setPassword} placeholder="Mínimo 6 caracteres"
            right={
              <button onClick={() => setShowPass(s => !s)} style={{
                background: "none", border: "none", color: C.blue,
                fontSize: 12, fontWeight: 600, cursor: "pointer",
              }}>{showPass ? "Ocultar" : "Mostrar"}</button>
            }
          />
          {/* Password strength */}
          {password.length > 0 && (
            <div style={{ marginTop: -6 }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
                {[1,2,3].map(i => (
                  <div key={i} style={{
                    flex: 1, height: 3, borderRadius: 2,
                    background: i <= strength ? strengthColor[strength] : C.border,
                    transition: "background 0.3s",
                  }}/>
                ))}
              </div>
              <p style={{ fontSize: 12, color: strengthColor[strength], fontWeight: 600 }}>
                Senha {strengthLabel[strength]}
              </p>
            </div>
          )}
          {errors.password && <p style={{ color: C.danger, fontSize: 12 }}>⚠️ {errors.password}</p>}

          <Field label="Confirmar senha" type={showPass ? "text" : "password"}
            value={confirm} onChange={setConfirm} placeholder="Repita a senha"
          />
          {errors.confirm && <p style={{ color: C.danger, fontSize: 12, marginTop: -8 }}>⚠️ {errors.confirm}</p>}

          {/* Terms */}
          <div onClick={() => setAgree(a => !a)} style={{
            display: "flex", alignItems: "flex-start", gap: 12, cursor: "pointer",
            background: C.card, border: `1.5px solid ${agree ? C.blue : C.border}`,
            borderRadius: 12, padding: "13px",
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: 6, flexShrink: 0,
              background: agree ? C.blue : "transparent",
              border: `2px solid ${agree ? C.blue : C.border}`,
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.2s",
            }}>
              {agree && <Icon name="checkCircle" size={13} color="white" />}
            </div>
            <p style={{ fontSize: 13, color: C.muted, lineHeight: 1.5 }}>
              Concordo com os{" "}
              <span style={{ color: C.blue, fontWeight: 600 }}>Termos de Uso</span>
              {" "}e a{" "}
              <span style={{ color: C.blue, fontWeight: 600 }}>Política de Privacidade</span>
              {" "}da Solvia.
            </p>
          </div>
          {errors.agree && <p style={{ color: C.danger, fontSize: 12, marginTop: -8 }}>⚠️ {errors.agree}</p>}

          <button className="btn-primary animate-glow" onClick={handleRegister} style={{
            width: "100%", padding: "17px", fontSize: 16, fontWeight: 700,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginTop: 4,
            opacity: loading ? 0.7 : 1,
          }}>
            {loading
              ? <><div style={{ width: 18, height: 18, border: `2px solid white`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}/> Criando conta...</>
              : <>Criar minha conta <span style={{ fontSize: 18 }}>🚀</span></>
            }
          </button>
        </div>
      )}

      {/* Login link */}
      <p style={{ textAlign: "center", color: C.muted, fontSize: 14, marginTop: 24 }}>
        Já tem conta?{" "}
        <button onClick={onGoLogin} style={{
          background: "none", border: "none", color: C.blue,
          fontWeight: 700, fontSize: 14, cursor: "pointer",
        }}>Entrar</button>
      </p>
    </div>
  );
};

// ─── SCREEN: FORGOT PASSWORD ──────────────────────────────────────
const ForgotScreen = ({ onGoLogin }) => {
  const [email, setEmail]   = useState("");
  const [sent, setSent]     = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!email) return;
    setLoading(true);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email);
    setLoading(false);
    if (authError) { return; }
    setSent(true);
  };

  return (
    <div style={{ height: "100%", overflowY: "auto", padding: "0 24px 40px" }}>
      <div style={{ paddingTop: 56, paddingBottom: 28 }} className="animate-slide-up">
        <button onClick={onGoLogin} style={{
          background: C.card, border: `1px solid ${C.border}`, borderRadius: 10,
          padding: "7px 14px", color: C.text, fontSize: 13, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 6, marginBottom: 24,
        }}>← Voltar</button>
      </div>

      {sent ? (
        <div className="animate-slide-up" style={{ textAlign: "center", paddingTop: 20 }}>
          <div className="animate-float" style={{ fontSize: 72, marginBottom: 20 }}>📬</div>
          <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 10 }}>E-mail enviado!</h2>
          <p style={{ color: C.muted, fontSize: 15, lineHeight: 1.6, marginBottom: 32 }}>
            Enviamos um link de redefinição para{" "}
            <span style={{ color: C.blue, fontWeight: 600 }}>{email}</span>.
            Verifique sua caixa de entrada.
          </p>
          <button className="btn-primary" onClick={onGoLogin} style={{
            width: "100%", padding: "16px", fontSize: 15, fontWeight: 700,
          }}>
            Voltar para o login
          </button>
          <p style={{ color: C.muted, fontSize: 13, marginTop: 20 }}>
            Não recebeu?{" "}
            <button onClick={() => setSent(false)} style={{
              background: "none", border: "none", color: C.blue,
              fontWeight: 600, fontSize: 13, cursor: "pointer",
            }}>Reenviar</button>
          </p>
        </div>
      ) : (
        <div className="animate-slide-up">
          <div style={{ marginBottom: 32 }}>
            <div style={{
              width: 60, height: 60, borderRadius: 18,
              background: `${C.blue}22`, border: `1px solid ${C.blue}44`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 28, marginBottom: 20,
            }}>🔐</div>
            <h1 style={{ fontSize: 26, fontWeight: 900 }}>Esqueceu a senha?</h1>
            <p style={{ color: C.muted, fontSize: 14, marginTop: 8, lineHeight: 1.6 }}>
              Sem problema. Informe seu e-mail e enviaremos um link para redefinir sua senha.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <Field label="E-mail cadastrado" type="email" value={email} onChange={setEmail} placeholder="seu@email.com.br" />

            <button className="btn-primary animate-glow" onClick={handleSend} style={{
              width: "100%", padding: "17px", fontSize: 15, fontWeight: 700,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
              opacity: loading ? 0.7 : 1, marginTop: 4,
            }}>
              {loading
                ? <><div style={{ width: 18, height: 18, border: `2px solid white`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}/> Enviando...</>
                : "Enviar link de redefinição"
              }
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── APP ROOT ──────────────────────────────────────────────────────
export default function SolviaApp() {
  const [auth, setAuth]     = useState("splash"); // splash | login | register | forgot | app
  const [screen, setScreen] = useState("home");
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  // Verifica sessão real do Supabase ao iniciar
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setAuth("app");
      } else {
        setAuth("login");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setAuth("app");
      } else {
        setAuth("login");
        setScreen("home");
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Detecta perda/retorno de conexão — útil porque o app fica instalável
  // e os dados hoje são mockados, mas no futuro virão de uma API real.
  useEffect(() => {
    const goOnline  = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const screens = { home: HomeScreen, agents: AgentsScreen, schedule: ScheduleScreen, trial: TrialScreen, profile: ProfileScreen };
  const Screen  = screens[screen];

  const handleLogin    = () => setAuth("app");
  const handleLogout   = () => { setAuth("login"); setScreen("home"); };

  // Inject logout into ProfileScreen via context trick: wrap onNavigate
  const handleNavigate = (dest) => {
    if (dest === "logout") { handleLogout(); return; }
    setScreen(dest);
  };

  return (
    <>
      <GlobalStyles />
      <div style={{
        maxWidth: 430, margin: "0 auto",
        height: "100dvh", position: "relative",
        background: C.bg, overflow: "hidden",
        display: "flex", flexDirection: "column",
        paddingTop: "env(safe-area-inset-top, 0px)",
      }}>
        {/* Ambient glow */}
        <div style={{
          position: "absolute", top: -100, left: "50%", transform: "translateX(-50%)",
          width: 300, height: 300, borderRadius: "50%",
          background: `radial-gradient(circle, ${C.blue}15 0%, transparent 70%)`,
          pointerEvents: "none", zIndex: 0,
        }}/>

        {!isOnline && (
          <div style={{
            position: "absolute", top: "env(safe-area-inset-top, 0px)", left: 0, right: 0, zIndex: 50,
            background: C.warning, color: "white", textAlign: "center",
            fontSize: 12, fontWeight: 700, padding: "6px 0",
          }}>
            Sem conexão — mostrando dados salvos
          </div>
        )}

        <div style={{ flex: 1, overflow: "hidden", position: "relative", zIndex: 1 }} className="animate-fade-in">
          {auth === "splash"   && <SplashScreen   onDone={() => setAuth("login")} />}
          {auth === "login"    && <LoginScreen     onLogin={handleLogin} onGoRegister={() => setAuth("register")} onGoForgot={() => setAuth("forgot")} />}
          {auth === "register" && <RegisterScreen  onLogin={handleLogin} onGoLogin={() => setAuth("login")} />}
          {auth === "forgot"   && <ForgotScreen    onGoLogin={() => setAuth("login")} />}
          {auth === "app"      && <Screen onNavigate={handleNavigate} />}
        </div>

        {auth === "app" && <BottomNav active={screen} onChange={setScreen} />}
      </div>

      <PWAUpdatePrompt />
    </>
  );
}
