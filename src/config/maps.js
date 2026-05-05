// ✅ CORRIGIDO: Validação adequada de API keys
export const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Validações
export const MAPS_CONFIGURED = MAPS_API_KEY && MAPS_API_KEY !== 'SUA_CHAVE_AQUI' && MAPS_API_KEY.startsWith('AIzaSy');
export const GOOGLE_CONFIGURED = GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID !== 'SEU_CLIENT_ID.apps.googleusercontent.com' && GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com');

export const CASAS_COORDS = {
  C01: {
    nome: 'Casa 01 — Mooca',
    endereco: 'Rua Porto Feliz, 130 - Mooca, São Paulo - SP',
    lat: -23.5505,
    lng: -46.5997,
    cor: '#FF007F',
  },
  C02: {
    nome: 'Casa 02 — Vila Prudente',
    endereco: 'Rua Bruno Cavalcanti Feder, 376 - Vila Prudente, São Paulo - SP',
    lat: -23.5720,
    lng: -46.5740,
    cor: '#007FFF',
  },
};

export const PROFISSIONAIS_CASA2 = ['miguel', 'diogo'];

export const UBER_CONFIG = {
  tarifaBase: 7.50,
  porKm: 2.20,
  porMinuto: 0.45,
  taxaServico: 0.10,
};
