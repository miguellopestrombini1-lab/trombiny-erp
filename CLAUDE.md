# Trombiny ERP: guia rápido para o Claude

Site (React 19 + Vite + Zustand) para controlar equipamentos, shows, equipe e teatros da Trombini Produções. Responda em português simples.

- `npm ci` e `npm run build` (não há testes; conferir no navegador com `npm run dev`).
- Abas em `src/modules/*App.jsx`, escolhidas em `src/App.jsx`. Dados e regras em `src/store/useStore.js`; carga inicial em `src/data/initialData.js`.
- Os dados ficam só no navegador de cada pessoa (localStorage `trombiny-storage-v2`): nada é compartilhado entre aparelhos.
- Google Agenda em `src/hooks/useGoogleCalendar.js`; chaves em `.env` (modelo em `.env.example`).
- Merge na `main` publica na Vercel (produção): combinar com o Miguel antes.
- Repositório público em 01/01/2027: não colocar endereço, telefone ou chave.
