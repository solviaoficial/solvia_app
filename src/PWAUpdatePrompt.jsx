import { useEffect } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

// Cores locais (mesma paleta do App.jsx) para não criar dependência circular
const C = {
  blue: "#00A8FF",
  success: "#00C37A",
  grad: "linear-gradient(90deg, #00A8FF 0%, #00C37A 100%)",
  text: "#111827",
  muted: "#9CA3AF",
  border: "#E8ECF2",
};

// Checa por uma nova versão do service worker a cada 60 minutos.
// Isso garante que usuários com a aba aberta por muito tempo recebam
// atualizações sem precisar fechar e reabrir o app manualmente.
const CHECK_INTERVAL_MS = 60 * 60 * 1000;

export default function PWAUpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        setInterval(() => {
          registration.update().catch(() => {});
        }, CHECK_INTERVAL_MS);
      }
    },
    onRegisterError(error) {
      console.error("Falha ao registrar o Service Worker:", error);
    },
  });

  // "Toast" de offline-ready desaparece sozinho após alguns segundos
  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 4000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  if (!offlineReady && !needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        left: "50%",
        bottom: "calc(env(safe-area-inset-bottom, 0px) + 86px)",
        transform: "translateX(-50%)",
        width: "min(92vw, 400px)",
        zIndex: 999,
        background: "#FFFFFF",
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        boxShadow: "0 10px 34px rgba(0,0,0,0.16)",
        padding: "14px 16px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        fontFamily: "'Inter', sans-serif",
        animation: "slide-up 0.3s ease",
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          minWidth: 38,
          borderRadius: 12,
          background: needRefresh ? C.grad : `${C.success}1A`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
        }}
      >
        {needRefresh ? "⬆️" : "✅"}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13.5, fontWeight: 700, color: C.text, margin: 0 }}>
          {needRefresh ? "Nova versão disponível" : "Pronto para uso offline"}
        </p>
        <p style={{ fontSize: 12, color: C.muted, margin: "2px 0 0" }}>
          {needRefresh
            ? "Atualize para ver as novidades."
            : "O Solvia já funciona sem internet."}
        </p>
      </div>

      {needRefresh ? (
        <button
          onClick={() => updateServiceWorker(true)}
          style={{
            background: C.grad,
            border: "none",
            borderRadius: 12,
            color: "white",
            fontWeight: 700,
            fontSize: 13,
            padding: "9px 14px",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Atualizar
        </button>
      ) : (
        <button
          onClick={close}
          aria-label="Fechar"
          style={{
            background: "none",
            border: "none",
            color: C.muted,
            fontSize: 18,
            lineHeight: 1,
            cursor: "pointer",
            padding: 4,
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}
