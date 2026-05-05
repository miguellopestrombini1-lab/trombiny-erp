import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import {
  EQUIPAMENTOS_INICIAIS, PROFISSIONAIS_INICIAIS, TEATROS_INICIAIS,
  SHOWS_INICIAIS, AUDITORIA_INICIAL, ABAS_MENU_INICIAIS,
} from '../data/initialData';

const AppContext = createContext(null);

function load(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch { return fallback; }
}

const initialState = {
  equipamentos:  load('trb_equipamentos',  EQUIPAMENTOS_INICIAIS),
  profissionais: load('trb_profissionais', PROFISSIONAIS_INICIAIS),
  teatros:       load('trb_teatros',       TEATROS_INICIAIS),
  shows:         load('trb_shows',         SHOWS_INICIAIS),
  auditoria:     load('trb_auditoria',     AUDITORIA_INICIAL),
  abasMenu:      load('trb_abas',          ABAS_MENU_INICIAIS),
  googleUser:    load('trb_google_user',   null),
};

function log(state, entry) {
  return [...state.auditoria, { id: uuidv4(), timestamp: new Date().toISOString(), ...entry }];
}

function reducer(state, action) {
  let next;
  switch (action.type) {
    // ── EQUIPAMENTOS ──────────────────────────────
    case 'ADD_EQUIPAMENTO': {
      const eq = action.payload;
      next = {
        ...state,
        equipamentos: [...state.equipamentos, eq],
        auditoria: log(state, { autor: action.autor || 'Sistema', acao: 'CADASTRO', item: eq.id, origem: null, destino: eq.localizacao_atual, justificativa: `Cadastro: ${eq.nome_modelo}` }),
      };
      break;
    }
    case 'UPDATE_EQUIPAMENTO':
      next = { ...state, equipamentos: state.equipamentos.map(e => e.id === action.payload.id ? { ...e, ...action.payload } : e) };
      break;
    case 'UPDATE_SAUDE': {
      const { id, status_saude, descricao_dano, foto_dano, autor } = action.payload;
      const old = state.equipamentos.find(e => e.id === id);
      next = {
        ...state,
        equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, status_saude, descricao_dano, foto_dano } : e),
        auditoria: log(state, { autor: autor || 'Operador', acao: 'ATUALIZAÇÃO SAÚDE', item: id, origem: old?.status_saude, destino: status_saude, justificativa: descricao_dano || 'Saúde atualizada' }),
      };
      break;
    }
    case 'MOVER_EQUIPAMENTO': {
      const { id, destino, justificativa, autor } = action.payload;
      const old = state.equipamentos.find(e => e.id === id);
      next = {
        ...state,
        equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, localizacao_atual: destino } : e),
        auditoria: log(state, { autor: autor || 'Operador', acao: 'MOVIMENTAÇÃO', item: id, origem: old?.localizacao_atual, destino, justificativa }),
      };
      break;
    }
    // ── SHOWS ─────────────────────────────────────
    case 'ADD_SHOW': {
      const show = { ...action.payload, id: action.payload.id || uuidv4(), snapshot_kit: [...action.payload.equipamentos] };
      const logs = show.equipamentos.map(eqId => ({
        id: uuidv4(), timestamp: new Date().toISOString(), autor: action.autor || 'Sistema',
        acao: 'SAÍDA SHOW', item: eqId,
        origem: state.equipamentos.find(e => e.id === eqId)?.localizacao_atual || '?',
        destino: show.local_id, justificativa: `Show ${show.id}: ${show.nome}`,
      }));
      next = { ...state, shows: [...state.shows, show], auditoria: [...state.auditoria, ...logs] };
      break;
    }
    case 'UPDATE_SHOW':
      next = { ...state, shows: state.shows.map(s => s.id === action.payload.id ? { ...s, ...action.payload } : s) };
      break;
    case 'LIBERAR_SHOW': {
      const { showId, autor } = action.payload;
      const show = state.shows.find(s => s.id === showId);
      if (!show) { next = state; break; }
      const updEqs = state.equipamentos.map(e =>
        show.equipamentos.includes(e.id) ? { ...e, localizacao_atual: show.retorno_casa } : e
      );
      const logs = show.equipamentos.map(eqId => ({
        id: uuidv4(), timestamp: new Date().toISOString(), autor: autor || 'Sistema',
        acao: 'LIBERAÇÃO MANUAL', item: eqId, origem: show.local_id, destino: show.retorno_casa,
        justificativa: `Liberação manual show ${showId}`,
      }));
      next = { ...state, equipamentos: updEqs, shows: state.shows.map(s => s.id === showId ? { ...s, status: 'Finalizado' } : s), auditoria: [...state.auditoria, ...logs] };
      break;
    }
    // ── PROFISSIONAIS ──────────────────────────────
    case 'ADD_PROFISSIONAL':
      next = { ...state, profissionais: [...state.profissionais, action.payload] };
      break;
    case 'UPDATE_PROFISSIONAL':
      next = { ...state, profissionais: state.profissionais.map(p => p.id === action.payload.id ? { ...p, ...action.payload } : p) };
      break;
    // ── TEATROS ───────────────────────────────────
    case 'ADD_TEATRO':
      next = { ...state, teatros: [...state.teatros, action.payload] };
      break;
    case 'UPDATE_TEATRO':
      next = { ...state, teatros: state.teatros.map(t => t.id === action.payload.id ? { ...t, ...action.payload } : t) };
      break;
    // ── ABAS MENU ─────────────────────────────────
    case 'UPDATE_ABAS':
      next = { ...state, abasMenu: action.payload };
      break;
    // ── GOOGLE AUTH ────────────────────────────────
    case 'SET_GOOGLE_USER':
      next = { ...state, googleUser: action.payload };
      break;
    case 'LOGOUT_GOOGLE':
      next = { ...state, googleUser: null };
      break;
    default:
      next = state;
  }

  // Persist to localStorage
  if (next !== state) {
    const keys = { equipamentos: 'trb_equipamentos', profissionais: 'trb_profissionais', teatros: 'trb_teatros', shows: 'trb_shows', auditoria: 'trb_auditoria', abasMenu: 'trb_abas', googleUser: 'trb_google_user' };
    Object.entries(keys).forEach(([k, v]) => {
      if (next[k] !== state[k]) localStorage.setItem(v, JSON.stringify(next[k]));
    });
  }
  return next;
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const d = dispatch;

  const actions = {
    addEquipamento:    useCallback((p, a) => d({ type: 'ADD_EQUIPAMENTO', payload: p, autor: a }), []),
    updateEquipamento: useCallback((p) => d({ type: 'UPDATE_EQUIPAMENTO', payload: p }), []),
    updateSaude:       useCallback((p) => d({ type: 'UPDATE_SAUDE', payload: p }), []),
    moverEquipamento:  useCallback((p) => d({ type: 'MOVER_EQUIPAMENTO', payload: p }), []),
    addShow:           useCallback((p, a) => d({ type: 'ADD_SHOW', payload: p, autor: a }), []),
    updateShow:        useCallback((p) => d({ type: 'UPDATE_SHOW', payload: p }), []),
    liberarShow:       useCallback((p) => d({ type: 'LIBERAR_SHOW', payload: p }), []),
    addProfissional:   useCallback((p) => d({ type: 'ADD_PROFISSIONAL', payload: p }), []),
    updateProfissional:useCallback((p) => d({ type: 'UPDATE_PROFISSIONAL', payload: p }), []),
    addTeatro:         useCallback((p) => d({ type: 'ADD_TEATRO', payload: p }), []),
    updateTeatro:      useCallback((p) => d({ type: 'UPDATE_TEATRO', payload: p }), []),
    updateAbas:        useCallback((p) => d({ type: 'UPDATE_ABAS', payload: p }), []),
    setGoogleUser:     useCallback((p) => d({ type: 'SET_GOOGLE_USER', payload: p }), []),
    logoutGoogle:      useCallback(() => d({ type: 'LOGOUT_GOOGLE' }), []),
  };

  return (
    <AppContext.Provider value={{ ...state, ...actions }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
