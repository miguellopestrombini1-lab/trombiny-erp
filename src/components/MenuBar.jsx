import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { useWindows } from '../context/WindowContext';
import { Plus, ChevronDown } from 'lucide-react';

const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

export default function MenuBar() {
  const { abasMenu, updateAbas, googleUser, setGoogleUser, logoutGoogle } = useApp();
  const { openWindow } = useWindows();
  const [time, setTime] = useState('');
  const [ctxMenu, setCtxMenu] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [renameVal, setRenameVal] = useState('');
  const [showGoogleMenu, setShowGoogleMenu] = useState(false);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
    };
    tick();
    const id = setInterval(tick, 10000);
    return () => clearInterval(id);
  }, []);

  const sorted = [...abasMenu].filter(a => a.visivel).sort((a, b) => a.ordem - b.ordem);

  function handleTabClick(tab) {
    openWindow(tab.id, { unique: true });
  }

  function handleTabRightClick(e, tab) {
    e.preventDefault();
    setCtxMenu({ x: e.clientX, y: e.clientY, tab });
  }

  function startRename(tab) {
    setRenaming(tab.id);
    setRenameVal(tab.label);
    setCtxMenu(null);
  }

  function commitRename(tabId) {
    if (renameVal.trim()) {
      updateAbas(abasMenu.map(a => a.id === tabId ? { ...a, label: renameVal.trim() } : a));
    }
    setRenaming(null);
  }

  function hideTab(tabId) {
    updateAbas(abasMenu.map(a => a.id === tabId ? { ...a, visivel: false } : a));
    setCtxMenu(null);
  }

  // Close ctx menu on outside click
  useEffect(() => {
    if (!ctxMenu) return;
    const h = () => setCtxMenu(null);
    window.addEventListener('mousedown', h);
    return () => window.removeEventListener('mousedown', h);
  }, [ctxMenu]);

  return (
    <>
      <div className="menubar">
        {/* Logo */}
        <div className="menubar-logo">
          <div className="menubar-logo-icon">T</div>
          <span>Trombiny</span>
        </div>

        {/* Tabs */}
        {sorted.map(tab => (
          <div key={tab.id} style={{ position: 'relative' }}>
            {renaming === tab.id ? (
              <input
                autoFocus
                value={renameVal}
                onChange={e => setRenameVal(e.target.value)}
                onBlur={() => commitRename(tab.id)}
                onKeyDown={e => { if (e.key === 'Enter') commitRename(tab.id); if (e.key === 'Escape') setRenaming(null); }}
                style={{
                  background: 'rgba(255,0,127,0.12)', border: '1px solid var(--pink)', borderRadius: 8,
                  padding: '4px 10px', color: 'var(--pink)', fontSize: 13, fontWeight: 600,
                  outline: 'none', fontFamily: 'inherit', width: `${Math.max(80, renameVal.length * 8 + 24)}px`,
                }}
              />
            ) : (
              <button
                className="menubar-tab"
                onClick={() => handleTabClick(tab)}
                onContextMenu={e => handleTabRightClick(e, tab)}
              >
                {tab.label}
              </button>
            )}
          </div>
        ))}

        {/* Hidden tabs restore */}
        {abasMenu.some(a => !a.visivel) && (
          <button className="menubar-tab" style={{ color: 'var(--text3)', fontSize: 11 }}
            onClick={() => updateAbas(abasMenu.map(a => ({ ...a, visivel: true })))}>
            + Mostrar todas
          </button>
        )}

        {/* Nova filmagem shortcut */}
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 8 }}
          onClick={() => openWindow('novoshow', { unique: true })}>
          <Plus size={12} /> Nova Filmagem
        </button>

        {/* Right side */}
        <div className="menubar-right">
          <span className="menubar-time">{time}</span>

          {googleUser ? (
            <div style={{ position: 'relative' }}>
              <div
                onClick={() => setShowGoogleMenu(p => !p)}
                className="contact-avatar-placeholder"
                style={{
                  width: 28, height: 28, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                  background: 'linear-gradient(135deg,var(--pink),var(--blue))',
                  position: 'static', border: '1.5px solid var(--border2)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '50%',
                }}
              >
                {googleUser.initials}
              </div>
              {showGoogleMenu && (
                <div className="ctx-menu" style={{ right: 0, top: 36, left: 'auto' }}
                  onMouseDown={e => e.stopPropagation()}>
                  <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{googleUser.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{googleUser.email}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {ctxMenu && (
        <div
          className="ctx-menu"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          onMouseDown={e => e.stopPropagation()}
        >
          <div className="ctx-item" onClick={() => { handleTabClick(ctxMenu.tab); setCtxMenu(null); }}>
            📂 Abrir
          </div>
          <div className="ctx-item" onClick={() => startRename(ctxMenu.tab)}>
            ✏️ Renomear
          </div>
          <div className="ctx-sep" />
          <div className="ctx-item danger" onClick={() => hideTab(ctxMenu.tab.id)}>
            🙈 Ocultar aba
          </div>
        </div>
      )}
    </>
  );
}
