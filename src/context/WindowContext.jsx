import React, { createContext, useContext, useReducer, useCallback, useRef } from 'react';

const WinCtx = createContext(null);

let zTop = 100;

const DEFAULTS = {
  inventario:    { w: 820, h: 580, x: 80,  y: 60,  title: 'Inventários',    icon: '📦' },
  agenda:        { w: 900, h: 620, x: 120, y: 80,  title: 'Agenda',         icon: '📅' },
  teatros:       { w: 700, h: 520, x: 160, y: 100, title: 'Teatros',        icon: '📍' },
  profissionais: { w: 780, h: 560, x: 200, y: 70,  title: 'Profissionais',  icon: '👤' },
  auditoria:     { w: 860, h: 600, x: 140, y: 90,  title: 'Auditoria',      icon: '📋' },
  novoshow:      { w: 620, h: 680, x: 300, y: 60,  title: 'Nova Filmagem',  icon: '🎬' },
  itemdetalhe:   { w: 420, h: 540, x: 350, y: 80,  title: 'Detalhe',        icon: '🔍' },
  profdetalhe:   { w: 380, h: 560, x: 400, y: 80,  title: 'Profissional',   icon: '👤' },
  showdetalhe:   { w: 520, h: 600, x: 260, y: 80,  title: 'Show',           icon: '🎬' },
};

function reducer(state, action) {
  switch (action.type) {
    case 'OPEN': {
      const existing = state.find(w => w.id === action.id && !action.unique === false);
      if (existing && action.unique) {
        return state.map(w => w.id === action.id ? { ...w, minimized: false, z: ++zTop } : w);
      }
      const def = DEFAULTS[action.kind] || DEFAULTS.inventario;
      const uid = action.unique ? action.id : `${action.kind}-${Date.now()}`;
      const offset = state.length * 24;
      return [...state, {
        id: uid,
        kind: action.kind,
        title: action.title || def.title,
        icon: action.icon || def.icon,
        x: Math.min(def.x + offset, window.innerWidth - def.w - 40),
        y: Math.min(def.y + offset, window.innerHeight - def.h - 80),
        w: def.w,
        h: def.h,
        z: ++zTop,
        minimized: false,
        props: action.props || {},
      }];
    }
    case 'CLOSE':
      return state.filter(w => w.id !== action.id);
    case 'FOCUS':
      return state.map(w => w.id === action.id ? { ...w, z: ++zTop } : w);
    case 'MOVE':
      return state.map(w => w.id === action.id ? { ...w, x: action.x, y: action.y } : w);
    case 'RESIZE':
      return state.map(w => w.id === action.id ? { ...w, w: action.w, h: action.h } : w);
    case 'MINIMIZE':
      return state.map(w => w.id === action.id ? { ...w, minimized: true } : w);
    case 'RESTORE':
      return state.map(w => w.id === action.id ? { ...w, minimized: false, z: ++zTop } : w);
    case 'CLOSE_ALL_KIND':
      return state.filter(w => w.kind !== action.kind);
    default:
      return state;
  }
}

export function WindowProvider({ children }) {
  const [windows, dispatch] = useReducer(reducer, []);

  const openWindow = useCallback((kind, opts = {}) => {
    dispatch({ type: 'OPEN', kind, id: opts.id || kind, unique: opts.unique !== false, ...opts });
  }, []);

  const closeWindow  = useCallback((id) => dispatch({ type: 'CLOSE', id }), []);
  const focusWindow  = useCallback((id) => dispatch({ type: 'FOCUS', id }), []);
  const moveWindow   = useCallback((id, x, y) => dispatch({ type: 'MOVE', id, x, y }), []);
  const resizeWindow = useCallback((id, w, h) => dispatch({ type: 'RESIZE', id, w, h }), []);
  const minimize     = useCallback((id) => dispatch({ type: 'MINIMIZE', id }), []);
  const restore      = useCallback((id) => dispatch({ type: 'RESTORE', id }), []);

  return (
    <WinCtx.Provider value={{ windows, openWindow, closeWindow, focusWindow, moveWindow, resizeWindow, minimize, restore }}>
      {children}
    </WinCtx.Provider>
  );
}

export const useWindows = () => {
  const ctx = useContext(WinCtx);
  if (!ctx) throw new Error('useWindows must be inside WindowProvider');
  return ctx;
};
