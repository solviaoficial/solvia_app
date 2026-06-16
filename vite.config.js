import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Base path automático:
  // - No GitHub Actions, GITHUB_REPOSITORY = "usuario/nome-do-repo" e o app
  //   fica publicado em https://usuario.github.io/nome-do-repo/, então o
  //   base PRECISA ser "/nome-do-repo/".
  // - Localmente (npm run dev/build) ou em Vercel/Netlify (domínio raiz),
  //   GITHUB_REPOSITORY não existe, então o base cai para "/".
  base: process.env.GITHUB_REPOSITORY
    ? `/${process.env.GITHUB_REPOSITORY.split("/")[1]}/`
    : "/",

  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],

      // Garante que o manifest e o SW funcionem também em `vite dev`
      devOptions: {
        enabled: true,
        type: "module",
      },

      manifest: {
        // start_url, scope e id NÃO são definidos aqui de propósito:
        // o vite-plugin-pwa os resolve automaticamente a partir do
        // `base` definido acima, então funcionam tanto em domínio raiz
        // (Vercel/Netlify) quanto em subpasta (GitHub Pages).
        name: "Solvia — IA que devolve o seu tempo",
        short_name: "Solvia",
        description:
          "Painel Solvia: gerencie agentes de IA, agendamentos e atendimentos automatizados via WhatsApp, Instagram e site.",
        display: "standalone",
        display_override: ["window-controls-overlay", "standalone", "browser"],
        orientation: "portrait",
        theme_color: "#00A8FF",
        background_color: "#F5F7FA",
        lang: "pt-BR",
        dir: "ltr",
        categories: ["business", "productivity", "utilities"],
        icons: [
          {
            src: "icons/icon-64.png",
            sizes: "64x64",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "icons/maskable-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        // shortcuts usam caminho relativo para respeitar o base path
        // automaticamente em qualquer ambiente de deploy.
        shortcuts: [
          {
            name: "Agentes",
            short_name: "Agentes",
            url: "./?screen=agents",
            description: "Ver seus agentes de IA",
          },
          {
            name: "Agenda",
            short_name: "Agenda",
            url: "./?screen=schedule",
            description: "Ver agendamentos",
          },
        ],
      },

      workbox: {
        // Garante que assets do build (JS/CSS/HTML/imagens/fonts) entrem no precache
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,woff,woff2}"],
        // SPA: qualquer navegação sem match cai no index.html (offline-first).
        // Não definimos navigateFallback manualmente: o plugin já usa o
        // index.html dentro do `base` configurado por padrão.
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            // Google Fonts stylesheet
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "google-fonts-stylesheets",
            },
          },
          {
            // Google Fonts arquivos de fonte (imutáveis, cache longo)
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: {
                maxAgeSeconds: 60 * 60 * 24 * 365,
                maxEntries: 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
});
