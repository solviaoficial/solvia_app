# Solvia — PWA

App da Solvia transformado em Progressive Web App (PWA) completo: instalável na tela de início (Android/iOS/Desktop), funciona offline e atualiza automaticamente quando uma nova versão é publicada.

## O que foi adicionado em relação ao componente original

O componente React (`App.jsx`) foi preservado **visualmente idêntico** — nenhuma tela, animação ou texto foi alterado. Foi corrigido apenas 1 bug pré-existente (`C.blueL` não existia no objeto de cores; agora usa `C.blue`, que já era a cor azul da marca). Tudo o que segue foi adicionado *em volta* dele:

- `vite.config.js` com `vite-plugin-pwa` configurado (manifest + service worker gerados automaticamente no build, via Workbox).
- `manifest.webmanifest` com nome, ícones (incluindo versões *maskable*), cores, modo `standalone` e atalhos (shortcuts) para Agentes e Agenda.
- Ícones gerados em todos os tamanhos exigidos (64, 192, 512, maskable 192/512, apple-touch-icon, favicon).
- Service worker com cache offline-first: o app abre e funciona mesmo sem internet (os dados hoje são mockados, então a experiência completa funciona offline).
- Aviso visual de "nova versão disponível" com botão de atualizar (`PWAUpdatePrompt.jsx`), no estilo visual da Solvia.
- Indicador de "sem conexão" no topo do app.
- Suporte a *safe-area* (notch do iPhone) via `viewport-fit=cover` e `env(safe-area-inset-*)`.
- Workflow do GitHub Actions para publicar automaticamente no GitHub Pages a cada push em `main`.

## Rodando localmente

Requer Node.js 18 ou superior.

```bash
npm install
npm run dev
```

Abre em `http://localhost:5173`. O service worker também funciona em modo dev (`devOptions.enabled: true`), então você pode testar o comportamento de PWA sem precisar fazer build.

## Build de produção

```bash
npm run build
npm run preview
```

`npm run preview` serve a pasta `dist/` localmente, exatamente como ficará em produção — é o comando certo para testar a instalação do PWA antes de publicar.

## Publicando no GitHub Pages (automático)

1. Crie um repositório no GitHub e suba este projeto:
   ```bash
   git init
   git add .
   git commit -m "Solvia PWA"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
   git push -u origin main
   ```
2. No GitHub, vá em **Settings → Pages → Build and deployment → Source** e selecione **GitHub Actions**.
3. Pronto. O workflow em `.github/workflows/deploy.yml` builda e publica automaticamente a cada push em `main`. O endereço final será `https://SEU_USUARIO.github.io/SEU_REPOSITORIO/`.

O `vite.config.js` detecta automaticamente que está rodando dentro do GitHub Actions (variável `GITHUB_REPOSITORY`) e ajusta o `base` path para o nome do repositório — você não precisa editar nada manualmente.

## Publicando em Vercel / Netlify (alternativa)

Funciona sem nenhuma configuração extra: comando de build `npm run build`, diretório de saída `dist`. Como essas plataformas servem o app na raiz do domínio, o `base` cai automaticamente para `/`.

## Testando a instalação do PWA

- **Android (Chrome):** abra o site publicado → menu (⋮) → "Instalar app" ou "Adicionar à tela inicial".
- **iOS (Safari):** abra o site → botão de compartilhar → "Adicionar à Tela de Início". (iOS não mostra prompt automático; é sempre manual, limitação da Apple.)
- **Desktop (Chrome/Edge):** ícone de instalação (⊕) que aparece na barra de endereço.
- **Auditoria técnica:** Chrome DevTools → aba **Application** → **Manifest** (verifica todos os campos) e **Service Workers** (verifica registro e cache).

## Estrutura do projeto

```
solvia-pwa/
├── public/
│   ├── favicon.svg / favicon.ico
│   ├── apple-touch-icon.png
│   └── icons/                  (icon-64/192/512, maskable-192/512)
├── src/
│   ├── App.jsx                 (componente original, intacto)
│   ├── main.jsx                (entry point React)
│   └── PWAUpdatePrompt.jsx     (aviso de atualização do app)
├── .github/workflows/deploy.yml
├── index.html
├── vite.config.js
└── package.json
```

## Observações importantes

- Os dados (agentes, agendamentos, perfil) continuam **mockados** no código, como no arquivo original — nada de backend foi adicionado. Quando você integrar uma API real, lembre-se de excluir as rotas de API do cache do service worker (já preparado em `vite.config.js` via `navigateFallbackDenylist: [/^\/api\//]`).
- PWAs exigem **HTTPS** para o service worker funcionar (exceto em `localhost`). GitHub Pages, Vercel e Netlify já servem em HTTPS por padrão, então isso é automático.
