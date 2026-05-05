
`jsx
// File: src\App.jsx
import React, { useState } from 'react';
import useStore from './store/useStore';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ConflictShelf from './components/ConflictShelf';
import ZoomControl from './components/ZoomControl';
import AgendaApp from './modules/AgendaApp';
import InventarioApp from './modules/InventarioApp';
import ProfissionaisApp from './modules/ProfissionaisApp';
import TeatrosApp from './modules/TeatrosApp';
import AuditoriaApp from './modules/AuditoriaApp';
import './index.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('inventario');
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);

  const renderContent = () => {
    switch (activeTab) {
      case 'agenda': return <AgendaApp />;
      case 'inventario': return <InventarioApp editMode={editMode} />;
      case 'profissionais': return <ProfissionaisApp />;
      case 'teatros': return <TeatrosApp />;
      case 'auditoria': return <AuditoriaApp />;
      default: return <InventarioApp editMode={editMode} />;
    }
  };

  const safeZoom = Math.max(0.1, zoom || 1);
  return (
    <div className="layout-root" style={{ 
      transform: `scale(${safeZoom})`, 
      transformOrigin: 'top left', 
      width: `${100 / safeZoom}%`, 
      height: `${100 / safeZoom}%`,
      background: 'var(--bg)'
    }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="layout-main">
        <TopBar editMode={editMode} setEditMode={setEditMode} />
        
        <div className="layout-content">
          {renderContent()}
        </div>

        <ConflictShelf />
      </div>

      <ZoomControl zoom={zoom} setZoom={setZoom} />
    </div>
  );
}

`

`jsx
// File: src\components\ConflictShelf.jsx
import React from 'react';
import useStore from '../store/useStore';
import { CASAS } from '../data/initialData';

export default function ConflictShelf() {
  const { equipamentos, shows } = useStore();
  const agora = new Date();

  // Próximos shows em 48h
  const proxShows = shows.filter(s => {
    const i = new Date(s.data_inicio);
    return i > agora && (i - agora) < 172800000 && s.status === 'Agendado';
  });

  // Detectar conflitos de localização
  const conflitos = [];
  proxShows.forEach(show => {
    show.equipamentos.forEach(eqId => {
      const eq = equipamentos.find(e => e.id === eqId);
      if (eq && eq.localizacao_atual !== show.retorno_casa) {
        conflitos.push({ eq, show, retorno: show.retorno_casa });
      }
    });
  });

  const total = conflitos.length;

  if (total === 0) return null;

  return (
    <div className="conflict-shelf">
      <span style={{ fontSize: 11, fontWeight: 700, color: '#ff5050', textTransform: 'uppercase' }}>
        ⚠️ {total} Conflitos
      </span>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1 }}>
        {conflitos.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'rgba(255,70,70,0.1)', border: '1px solid rgba(255,70,70,0.2)', whiteSpace: 'nowrap', flexShrink: 0 }}>
            <span style={{ fontSize: 11.5, color: '#ff5050', fontWeight: 500 }}>
              <strong>{c.eq.id}</strong> em {CASAS[c.eq.localizacao_atual]?.nome} → show <em>"{c.show.nome}"</em> exige {CASAS[c.retorno]?.nome}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\DashboardGrid.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

const INITIAL_WIDGETS = [
  { id: 'w-stats', type: 'stats' },
  { id: 'w-nextshow', type: 'nextshow' },
  { id: 'w-alerts', type: 'alerts' }
];

function SortableItem({ id, editMode, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 1,
    position: 'relative'
  };

  return (
    <div ref={setNodeRef} style={style} className="card">
      {editMode && (
        <div
          {...attributes}
          {...listeners}
          style={{ position: 'absolute', top: 10, right: 10, cursor: 'grab', color: 'var(--text3)', padding: 4 }}
        >
          <GripVertical size={16} />
        </div>
      )}
      {children}
    </div>
  );
}

export default function DashboardGrid({ editMode }) {
  const [items, setItems] = useState(INITIAL_WIDGETS);
  const { equipamentos, shows } = useStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event) {
    const { active, over } = event;
    if (active.id !== over.id) {
      setItems((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  // --- Widget Renderers ---
  const renderWidget = (type) => {
    switch (type) {
      case 'stats': {
        const total = equipamentos.length;
        const c01 = equipamentos.filter(e => e.localizacao_atual === 'C01').length;
        const c02 = equipamentos.filter(e => e.localizacao_atual === 'C02').length;
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Visão Geral de Equipamentos</h3>
            <div style={{ display: 'flex', gap: 20 }}>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--pink)' }}>{total}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>TOTAL</div></div>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--pink)' }}>{c01}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>CASA 01</div></div>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--blue)' }}>{c02}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>CASA 02</div></div>
            </div>
          </div>
        );
      }
      case 'nextshow': {
        const next = shows.filter(s => s.status === 'Agendado').sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio))[0];
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Próximo Show</h3>
            {next ? (
              <div>
                <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--yellow)' }}>{next.nome}</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 8 }}>{new Date(next.data_inicio).toLocaleString('pt-BR')}</div>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>Nenhum show agendado.</div>
            )}
          </div>
        );
      }
      case 'alerts': {
        const bad = equipamentos.filter(e => e.status_saude === '🔴');
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Alertas Críticos</h3>
            {bad.length > 0 ? (
              <div style={{ color: '#ff5050', fontSize: 24, fontWeight: 700 }}>{bad.length} itens danificados</div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--green)' }}>Todos os equipamentos operantes.</div>
            )}
          </div>
        );
      }
      default: return null;
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 24 }}>Dashboard</h2>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items} strategy={rectSortingStrategy}>
          <div className="dashboard-grid">
            {items.map((item) => (
              <SortableItem key={item.id} id={item.id} editMode={editMode}>
                {renderWidget(item.type)}
              </SortableItem>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

`

`jsx
// File: src\components\Desktop.jsx
import React from 'react';
import { useWindows } from '../context/WindowContext';
import Window from '../components/Window';
import InventarioApp from '../modules/InventarioApp';
import AgendaApp from '../modules/AgendaApp';
import ProfissionaisApp from '../modules/ProfissionaisApp';
import TeatrosApp from '../modules/TeatrosApp';
import AuditoriaApp from '../modules/AuditoriaApp';
import { useApp } from '../context/AppContext';
import { CASAS } from '../data/initialData';
import { Zap, Package, Film, Calendar, MapPin, Users, FileText } from 'lucide-react';

/* ── Map kind → component ─── */
const MODULE_MAP = {
  inventario:    InventarioApp,
  agenda:        AgendaApp,
  teatros:       TeatrosApp,
  profissionais: ProfissionaisApp,
  auditoria:     AuditoriaApp,
  novoshow:      NovoShowLauncher,
};

export default function Desktop() {
  const { windows, openWindow } = useWindows();

  return (
    <div className="desktop-area">
      {/* Render all open windows */}
      {windows.map(win => {
        const Comp = MODULE_MAP[win.kind];
        if (!Comp) return null;
        return (
          <Window key={win.id} win={win}>
            <Comp {...win.props} winId={win.id} />
          </Window>
        );
      })}

      {/* Empty state desktop widgets */}
      {windows.filter(w => !w.minimized).length === 0 && <DesktopHome />}
    </div>
  );
}

/* ── Desktop home (no windows open) ─── */
function DesktopHome() {
  const { equipamentos, shows, profissionais } = useApp();
  const { openWindow } = useWindows();
  const agora = new Date();

  const totalAtivos = equipamentos.filter(e => e.status_saude !== '⚪').length;
  const emC01 = equipamentos.filter(e => e.localizacao_atual === 'C01' && e.status_saude !== '⚪').length;
  const emC02 = equipamentos.filter(e => e.localizacao_atual === 'C02' && e.status_saude !== '⚪').length;
  const danificados = equipamentos.filter(e => e.status_saude === '🔴').length;
  const showsAgendados = shows.filter(s => s.status === 'Agendado').length;

  const proxShow = shows.filter(s => new Date(s.data_inicio) > agora && s.status === 'Agendado')
    .sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio))[0];

  const SHORTCUTS = [
    { kind: 'inventario',    icon: '📦', label: 'Inventários', color: 'var(--pink)' },
    { kind: 'agenda',        icon: '📅', label: 'Agenda',       color: 'var(--yellow)' },
    { kind: 'profissionais', icon: '👤', label: 'Profissionais',color: 'var(--green)' },
    { kind: 'teatros',       icon: '📍', label: 'Teatros',      color: 'var(--blue)' },
    { kind: 'auditoria',     icon: '📋', label: 'Auditoria',    color: 'var(--text2)' },
  ];

  return (
    <div style={{
      position: 'absolute', inset: 0,
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 40, padding: 40,
    }}>
      {/* Hero */}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 2, marginBottom: 8 }}>
          {agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })}
        </div>
        <h1 style={{ fontSize: 52, fontWeight: 800, letterSpacing: -2, background: 'linear-gradient(135deg,var(--pink),var(--blue))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Trombiny OS
        </h1>
        <p style={{ fontSize: 14, color: 'var(--text3)', marginTop: 4 }}>Custódia Logística de Ativos Audiovisuais</p>
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
        {[
          { label: 'Total Ativos', val: totalAtivos, c: 'var(--pink)' },
          { label: 'Casa 01', val: emC01, c: 'var(--pink)' },
          { label: 'Casa 02', val: emC02, c: 'var(--blue)' },
          { label: 'Shows Agendados', val: showsAgendados, c: 'var(--yellow)' },
          { label: 'Danificados', val: danificados, c: '#ff5050' },
        ].map(s => (
          <div key={s.label} style={{
            padding: '18px 24px', borderRadius: 16,
            background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)',
            backdropFilter: 'blur(20px)', textAlign: 'center', minWidth: 110,
          }}>
            <div style={{ fontSize: 30, fontWeight: 800, color: s.c }}>{s.val}</div>
            <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Next show */}
      {proxShow && (
        <div style={{
          padding: '14px 20px', borderRadius: 14,
          background: 'rgba(255,215,0,0.06)', border: '1px solid rgba(255,215,0,0.18)',
          maxWidth: 480, width: '100%', cursor: 'pointer',
        }} onClick={() => openWindow('agenda', { unique: true })}>
          <div style={{ fontSize: 10, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
            📅 Próximo Show
          </div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{proxShow.nome}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>
            {new Date(proxShow.data_inicio).toLocaleString('pt-BR')} · {proxShow.equipamentos.length} equipamentos
          </div>
        </div>
      )}

      {/* App shortcuts */}
      <div style={{ display: 'flex', gap: 20 }}>
        {SHORTCUTS.map(s => (
          <div key={s.kind} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, cursor: 'pointer' }}
            onClick={() => openWindow(s.kind, { unique: true })}>
            <div style={{
              width: 56, height: 56, borderRadius: 16,
              background: `${s.color}14`, border: `1px solid ${s.color}30`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, transition: 'all .15s',
            }}>
              {s.icon}
            </div>
            <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 500 }}>{s.label}</span>
          </div>
        ))}
      </div>

      <button className="btn btn-primary" onClick={() => openWindow('novoshow', { unique: true })}>
        <Zap size={14} /> Nova Filmagem
      </button>
    </div>
  );
}

/* ── NovoShow quicklaunch (opens AgendaApp modal inline) ─── */
function NovoShowLauncher({ winId }) {
  const { closeWindow } = useWindows();
  // Just immediately redirect to AgendaApp with modal open
  return (
    <div style={{ padding: 24 }}>
      <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 16 }}>
        Use o módulo de Agenda para criar uma nova filmagem com todas as opções disponíveis.
      </p>
      <button className="btn btn-primary" onClick={() => {
        closeWindow(winId);
        // open agenda
      }}>Abrir Agenda</button>
    </div>
  );
}

`

`jsx
// File: src\components\ErrorBoundary.jsx
import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🔴 Error Boundary capturou erro:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '100vh', padding: 40,
          background: 'var(--bg)', color: 'var(--text)', textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 20 }}>⚠️</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12, color: '#ff5050' }}>
            Erro ao Carregar o Sistema
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text2)', maxWidth: 600, lineHeight: 1.6, marginBottom: 24 }}>
            O sistema encontrou um erro durante a inicialização. Verifique se todas as variáveis de ambiente estão configuradas corretamente.
          </p>
          <details style={{
            background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.3)',
            borderRadius: 12, padding: 16, maxWidth: 600, width: '100%', textAlign: 'left',
          }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: 8 }}>
              Detalhes técnicos
            </summary>
            <pre style={{
              fontSize: 12, overflow: 'auto', padding: 12,
              background: 'rgba(0,0,0,0.2)', borderRadius: 8, color: '#ff8080',
            }}>
              {this.state.error?.toString()}
            </pre>
          </details>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 24, padding: '12px 24px', borderRadius: 10,
              background: 'var(--pink)', color: '#fff', border: 'none',
              fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            🔄 Recarregar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

`

`jsx
// File: src\components\MenuBar.jsx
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

`

`jsx
// File: src\components\MoverModal.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { CASAS } from '../data/initialData';

export default function MoverModal({ equipamento, onClose }) {
  const { moverEquipamento } = useApp();
  const [destino, setDestino] = useState('');
  const [justificativa, setJustificativa] = useState('');

  function handleSave() {
    if (!destino) { alert('Selecione o destino.'); return; }
    if (!justificativa.trim()) { alert('Justificativa obrigatória para movimentação manual.'); return; }
    moverEquipamento({ id: equipamento.id, destino, justificativa, autor: 'Operador' });
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>📦 Mover Equipamento</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 20 }}>
            <strong style={{ color: 'var(--text)' }}>{equipamento.id}</strong> — {equipamento.nome_modelo}<br />
            <span>Localização atual: <strong style={{ color: 'var(--yellow)' }}>{CASAS[equipamento.localizacao_atual]?.nome || equipamento.localizacao_atual}</strong></span>
          </p>
          <div className="form-group">
            <label className="form-label">Destino *</label>
            <select className="form-input" value={destino} onChange={e => setDestino(e.target.value)}>
              <option value="">Selecionar destino...</option>
              {Object.entries(CASAS).map(([k, v]) => (
                <option key={k} value={k}>{v.nome}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Motivo da Movimentação *</label>
            <textarea className="form-input" rows={3} placeholder="Justifique a movimentação manual..."
              value={justificativa} onChange={e => setJustificativa(e.target.value)} style={{ resize: 'vertical' }} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}>Confirmar Movimentação</button>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\NovoShowModal.jsx
import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { PROFISSIONAIS, CASAS, CATEGORIAS } from '../data/initialData';
import { AlertTriangle, X, Plus, Zap } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function NovoShowModal({ onClose }) {
  const { equipamentos, teatros, addShow } = useApp();

  const [form, setForm] = useState({
    nome: '',
    local_id: '',
    profissionais: [],
    equipamentos_sel: [],
    data_inicio: '',
    data_fim: '',
    link_backup: '',
  });

  const [avisos, setAvisos] = useState([]);

  // Auto-fill retorno_casa based on professionals
  function calcRetorno(profs) {
    if (!profs.length) return '';
    const casas = profs.map(pid => PROFISSIONAIS.find(p => p.id === pid)?.casa_base).filter(Boolean);
    const unique = [...new Set(casas)];
    return unique.length === 1 ? unique[0] : 'C01';
  }

  const retorno_casa = calcRetorno(form.profissionais);

  function toggleProf(pid) {
    setForm(f => ({
      ...f,
      profissionais: f.profissionais.includes(pid)
        ? f.profissionais.filter(x => x !== pid)
        : [...f.profissionais, pid],
    }));
  }

  function toggleEq(eid) {
    setForm(f => ({
      ...f,
      equipamentos_sel: f.equipamentos_sel.includes(eid)
        ? f.equipamentos_sel.filter(x => x !== eid)
        : [...f.equipamentos_sel, eid],
    }));
  }

  function checkKit() {
    const warns = [];
    const selecionados = equipamentos.filter(e => form.equipamentos_sel.includes(e.id));
    const cats = selecionados.map(e => e.categoria);
    if (cats.includes('Câmera') && !cats.includes('Memória')) warns.push('⚠️ Câmera sem Memória selecionada.');
    if (cats.includes('Câmera') && !cats.includes('Bateria')) warns.push('⚠️ Câmera sem Bateria selecionada.');
    setAvisos(warns);
    return warns;
  }

  function handleSave() {
    if (!form.nome || !form.local_id || !form.data_inicio || !form.data_fim || !form.profissionais.length) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }
    const warns = checkKit();
    const show = {
      id: `show-${uuidv4().slice(0, 6)}`,
      nome: form.nome,
      local_id: form.local_id,
      profissionais: form.profissionais,
      equipamentos: form.equipamentos_sel,
      data_inicio: new Date(form.data_inicio).toISOString(),
      data_fim: new Date(form.data_fim).toISOString(),
      status: 'Agendado',
      retorno_casa: retorno_casa || 'C01',
      link_backup: form.link_backup,
      snapshot_kit: [...form.equipamentos_sel],
      google_event_id: null,
    };
    addShow(show, form.profissionais[0]);
    onClose();
  }

  const activeEqs = equipamentos.filter(e => e.status_saude !== '⚪');

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h3>🎬 Nova Filmagem</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Nome do Show *</label>
            <input className="form-input" placeholder="Ex: Cobertura - Teatro Alfa" value={form.nome}
              onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Local *</label>
              <select className="form-input" value={form.local_id}
                onChange={e => setForm(f => ({ ...f, local_id: e.target.value }))}>
                <option value="">Selecionar teatro...</option>
                {teatros.map(t => <option key={t.id} value={t.id}>{t.apelido}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Baú de Retorno</label>
              <div className="form-input" style={{ color: retorno_casa ? 'var(--green)' : 'var(--text-3)', fontWeight: 600 }}>
                {retorno_casa ? CASAS[retorno_casa]?.nome : '— (selecione profissional)'}
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Início *</label>
              <input className="form-input" type="datetime-local" value={form.data_inicio}
                onChange={e => setForm(f => ({ ...f, data_inicio: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Fim *</label>
              <input className="form-input" type="datetime-local" value={form.data_fim}
                onChange={e => setForm(f => ({ ...f, data_fim: e.target.value }))} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Profissionais * <span style={{ color: 'var(--text-3)', textTransform: 'none', fontWeight: 400 }}>(define retorno automático)</span></label>
            <div className="checkbox-grid">
              {PROFISSIONAIS.map(p => (
                <label key={p.id} className={`checkbox-item ${form.profissionais.includes(p.id) ? 'checked' : ''}`}
                  style={form.profissionais.includes(p.id) ? { borderColor: p.cor, color: p.cor, background: `${p.cor}15` } : {}}>
                  <input type="checkbox" checked={form.profissionais.includes(p.id)} onChange={() => toggleProf(p.id)} />
                  <span>{p.nome}</span>
                  <span style={{ fontSize: 10, opacity: 0.6, marginLeft: 'auto' }}>{CASAS[p.casa_base]?.nome}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Equipamentos do Kit ({form.equipamentos_sel.length} selecionados)</label>
            <div className="checkbox-grid" style={{ maxHeight: 200, overflowY: 'auto' }}>
              {activeEqs.map(eq => (
                <label key={eq.id} className={`checkbox-item ${form.equipamentos_sel.includes(eq.id) ? 'checked' : ''}`}>
                  <input type="checkbox" checked={form.equipamentos_sel.includes(eq.id)} onChange={() => toggleEq(eq.id)} />
                  <span style={{ fontSize: 11 }}>{eq.status_saude} {eq.id}</span>
                  <span style={{ fontSize: 10, color: 'var(--text-3)', marginLeft: 'auto', maxWidth: 70, overflow: 'hidden', textOverflow: 'ellipsis' }}>{eq.nome_modelo}</span>
                </label>
              ))}
            </div>
          </div>

          {avisos.map((a, i) => (
            <div key={i} className="alert alert-warn">
              <AlertTriangle size={14} style={{ marginTop: 1 }} /> {a}
            </div>
          ))}

          <div className="form-group">
            <label className="form-label">Link de Backup dos Arquivos</label>
            <input className="form-input" placeholder="https://drive.google.com/..." value={form.link_backup}
              onChange={e => setForm(f => ({ ...f, link_backup: e.target.value }))} />
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}>
            <Zap size={14} /> Salvar Show
          </button>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\SaudeModal.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { X } from 'lucide-react';

const OPCOES = ['🟢', '🟡', '🔴', '⚪'];

export default function SaudeModal({ equipamento, onClose }) {
  const { updateSaude } = useApp();
  const [status, setStatus] = useState(equipamento.status_saude);
  const [descricao, setDescricao] = useState('');
  const [foto, setFoto] = useState(null);

  const precisaDescricao = status === '🟡' || status === '🔴';

  function handleSave() {
    if (precisaDescricao && !descricao.trim()) {
      alert('Descreva o dano para este status.');
      return;
    }
    updateSaude({
      id: equipamento.id,
      status_saude: status,
      descricao_dano: descricao,
      foto_dano: foto,
      autor: 'Operador',
    });
    onClose();
  }

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setFoto(ev.target.result);
    reader.readAsDataURL(file);
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>🔧 Saúde do Equipamento</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 20 }}>
            <strong style={{ color: 'var(--text)' }}>{equipamento.id}</strong> — {equipamento.nome_modelo}
          </p>

          <div className="form-group">
            <label className="form-label">Status de Saúde</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {OPCOES.map(op => (
                <button
                  key={op}
                  onClick={() => setStatus(op)}
                  style={{
                    fontSize: 28,
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: status === op ? '2px solid rgba(255,255,255,0.4)' : '2px solid transparent',
                    background: status === op ? 'rgba(255,255,255,0.08)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    transform: status === op ? 'scale(1.15)' : 'scale(1)',
                  }}
                >
                  {op}
                </button>
              ))}
            </div>
            {status === '⚪' && (
              <div className="alert alert-warn" style={{ marginTop: 10 }}>
                Item marcado como Aposentado ficará oculto de seleções ativas.
              </div>
            )}
          </div>

          {precisaDescricao && (
            <>
              <div className="form-group">
                <label className="form-label">Descrição do Dano *</label>
                <textarea
                  className="form-input"
                  rows={3}
                  placeholder="Descreva o problema encontrado..."
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Foto do Dano</label>
                <input type="file" accept="image/*" onChange={handleFoto}
                  style={{ color: 'var(--text-2)', fontSize: 13 }} />
                {foto && (
                  <img src={foto} alt="Dano" style={{ marginTop: 10, maxWidth: '100%', borderRadius: 8, border: '1px solid var(--border)' }} />
                )}
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}>Salvar</button>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\shared\ConfirmModal.jsx
import React, { useEffect } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ message, onConfirm, onCancel }) {
  useEffect(() => {
    const handle = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [onCancel]);

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color="#ff5050" />
            <h3 style={{ fontSize: 16 }}>Confirmar exclusão</h3>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onCancel}>
            <X size={16}/>
          </button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.6 }}>{message}</p>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onCancel}>Cancelar</button>
          <button className="btn btn-danger" onClick={onConfirm}>Sim, excluir</button>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\shared\Toast.jsx
import React, { useEffect } from 'react';

export default function Toast({ message, type = 'success', onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  const colors = {
    success: { bg: 'rgba(57,255,20,0.12)', border: 'rgba(57,255,20,0.3)', color: 'var(--green)' },
    error:   { bg: 'rgba(255,70,70,0.12)', border: 'rgba(255,70,70,0.3)', color: '#ff5050' },
    info:    { bg: 'rgba(0,127,255,0.12)', border: 'rgba(0,127,255,0.3)', color: 'var(--blue)' },
  };
  const c = colors[type] || colors.info;

  return (
    <div style={{
      position: 'fixed', bottom: 80, right: 24, zIndex: 9999,
      background: c.bg, border: `1px solid ${c.border}`, color: c.color,
      padding: '12px 20px', borderRadius: 12, fontSize: 13, fontWeight: 600,
      backdropFilter: 'blur(20px)', animation: 'slideUp 0.2s ease',
      maxWidth: 340, boxShadow: '0 8px 32px rgba(0,0,0,0.4)'
    }}>
      {message}
    </div>
  );
}

`

`jsx
// File: src\components\Sidebar.jsx
import React from 'react';
import { LayoutDashboard, Calendar, Package, MapPin, Users, FileText } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'agenda', label: 'Agenda', icon: <Calendar size={16} /> },
    { id: 'inventario', label: 'Inventário', icon: <Package size={16} /> },
    { id: 'profissionais', label: 'Profissionais', icon: <Users size={16} /> },
    { id: 'teatros', label: 'Teatros', icon: <MapPin size={16} /> },
    { id: 'auditoria', label: 'Auditoria', icon: <FileText size={16} /> },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">T</div>
        <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: -0.3 }}>Trombiny OS</span>
      </div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => (
          <div 
            key={item.id} 
            className={`sidebar-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            {item.label}
          </div>
        ))}
      </div>

      <div style={{ padding: '10px', fontSize: 10, color: 'var(--text3)', textAlign: 'center' }}>
        v27.0 - Workspace
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\TopBar.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Settings, Lock, LogOut, CalendarCheck, AlertCircle } from 'lucide-react';
import { useGoogleLogin, googleLogout } from '@react-oauth/google';
import { GOOGLE_CONFIGURED } from '../config/maps';
import Toast from './shared/Toast';

export default function TopBar({ editMode, setEditMode }) {
  const { googleUser, setGoogleUser, logoutGoogle } = useStore();
  const [toast, setToast] = useState(null);

  // ✅ CORRIGIDO: Scopes corretos e refresh token
  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        
        if (!res.ok) throw new Error('Falha ao buscar perfil');
        
        const profile = await res.json();

        setGoogleUser({
          name: profile.name,
          email: profile.email,
          picture: profile.picture,
          accessToken: tokenResponse.access_token,
          refreshToken: tokenResponse.refresh_token,
          expiresAt: Date.now() + (tokenResponse.expires_in * 1000),
        });

        setToast({ message: `Bem-vindo, ${profile.name}!`, type: 'success' });
      } catch (err) {
        console.error('Google Login Error:', err);
        setToast({ message: 'Falha ao conectar com o Google.', type: 'error' });
      }
    },
    onError: (error) => {
      console.error('Google OAuth Error:', error);
      setToast({ message: 'Erro na autenticação com o Google.', type: 'error' });
    },
    scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar',
    flow: 'implicit', // ou 'auth-code' se tiver backend
  });

  function handleLogout() {
    googleLogout();
    logoutGoogle();
    setToast({ message: 'Desconectado do Google.', type: 'info' });
  }

  return (
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          className={`btn btn-sm ${editMode ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? <Lock size={14} /> : <Settings size={14} />}
          {editMode ? 'Salvar Layout' : 'Editar Layout'}
        </button>
        {editMode && (
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>
            Arraste os itens para reorganizar
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {googleUser ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--surface2)', padding: '4px 12px', borderRadius: 20,
            }}>
              {googleUser.picture ? (
                <img src={googleUser.picture} alt=""
                  style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{
                  width: 22, height: 22, borderRadius: '50%',
                  background: 'var(--pink)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 10, fontWeight: 700,
                }}>
                  {googleUser.name?.[0]}
                </div>
              )}
              <span style={{ fontSize: 12, fontWeight: 500 }}>{googleUser.name}</span>
            </div>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={handleLogout} title="Desconectar Google">
              <LogOut size={14} />
            </button>
          </div>
        ) : GOOGLE_CONFIGURED ? (
          <button
            style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13,
              padding: '6px 14px', background: '#fff', color: '#000',
              border: 'none', borderRadius: 20, fontWeight: 600, cursor: 'pointer',
            }}
            onClick={() => login()}
          >
            <span style={{ fontWeight: 800, color: 'var(--blue)' }}>G</span> Conectar Google
          </button>
        ) : (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px',
            background: 'rgba(255,165,0,0.1)', border: '1px solid rgba(255,165,0,0.3)',
            borderRadius: 10, fontSize: 11, color: '#FFA500',
          }}>
            <AlertCircle size={14} />
            Google não configurado
          </div>
        )}
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}

`

`jsx
// File: src\components\Window.jsx
import React, { useRef, useState, useCallback } from 'react';
import { useWindows } from '../context/WindowContext';
import { GripVertical } from 'lucide-react';

export default function Window({ win, children }) {
  const { closeWindow, focusWindow, moveWindow, resizeWindow, minimize } = useWindows();
  const ref = useRef(null);
  const dragState = useRef(null);
  const resizeState = useRef(null);

  // ── Drag ──────────────────────────────
  const onTitleMouseDown = useCallback((e) => {
    if (e.target.closest('.win-dot')) return;
    e.preventDefault();
    focusWindow(win.id);
    const startX = e.clientX - win.x;
    const startY = e.clientY - win.y;
    dragState.current = { startX, startY };

    const onMove = (e) => {
      if (!dragState.current) return;
      let nx = e.clientX - dragState.current.startX;
      let ny = e.clientY - dragState.current.startY;
      nx = Math.max(0, Math.min(nx, window.innerWidth - win.w));
      ny = Math.max(44, Math.min(ny, window.innerHeight - 100));
      moveWindow(win.id, nx, ny);
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [win, focusWindow, moveWindow]);

  // ── Resize ─────────────────────────────
  const onResizeMouseDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const startW = win.w, startH = win.h;
    const startX = e.clientX, startY = e.clientY;

    const onMove = (e) => {
      const nw = Math.max(320, startW + e.clientX - startX);
      const nh = Math.max(200, startH + e.clientY - startY);
      resizeWindow(win.id, nw, nh);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [win, resizeWindow]);

  if (win.minimized) return null;

  return (
    <div
      ref={ref}
      className={`win`}
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      onMouseDown={() => focusWindow(win.id)}
    >
      {/* Title bar */}
      <div className="win-titlebar" onMouseDown={onTitleMouseDown}>
        <div className="win-dots">
          <div className="win-dot win-dot-close" onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }} />
          <div className="win-dot win-dot-min" onClick={(e) => { e.stopPropagation(); minimize(win.id); }} />
          <div className="win-dot win-dot-max" />
        </div>
        <span className="win-icon">{win.icon}</span>
        <span className="win-title">{win.title}</span>
      </div>

      {/* Content */}
      <div className="win-body">
        {children}
      </div>

      {/* Resize handle */}
      <div className="win-resize" onMouseDown={onResizeMouseDown}>
        <GripVertical size={10} />
      </div>
    </div>
  );
}

`

`jsx
// File: src\components\ZoomControl.jsx
import React from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export default function ZoomControl({ zoom, setZoom }) {
  const zoomLevels = [0.75, 0.85, 1, 1.15, 1.25, 1.5];

  function handleZoomIn() {
    const currentIndex = zoomLevels.indexOf(zoom);
    if (currentIndex < zoomLevels.length - 1) {
      setZoom(zoomLevels[currentIndex + 1]);
    }
  }

  function handleZoomOut() {
    const currentIndex = zoomLevels.indexOf(zoom);
    if (currentIndex > 0) {
      setZoom(zoomLevels[currentIndex - 1]);
    }
  }

  function resetZoom() {
    setZoom(1);
  }

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9000,
      display: 'flex', alignItems: 'center', gap: 8,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(20px)',
      border: '1px solid var(--border2)', borderRadius: 12, padding: 8,
    }}>
      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={handleZoomOut}
        disabled={zoom === zoomLevels[0]}
        title="Reduzir zoom"
      >
        <ZoomOut size={14} />
      </button>

      <div style={{
        minWidth: 60, textAlign: 'center', fontSize: 13, fontWeight: 600,
        color: 'var(--text)', cursor: 'pointer',
      }} onClick={resetZoom} title="Resetar zoom (100%)">
        {Math.round(zoom * 100)}%
      </div>

      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={handleZoomIn}
        disabled={zoom === zoomLevels[zoomLevels.length - 1]}
        title="Aumentar zoom"
      >
        <ZoomIn size={14} />
      </button>

      <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={resetZoom}
        title="Resetar zoom"
      >
        <Maximize2 size={14} />
      </button>
    </div>
  );
}

`

`js
// File: src\config\maps.js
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

`

`jsx
// File: src\context\AppContext.jsx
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

`

`jsx
// File: src\context\WindowContext.jsx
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

`

`js
// File: src\data\initialData.js
export const CASAS = {
  C01: { nome: 'Casa 01', cor: '#FF007F' },
  C02: { nome: 'Casa 02', cor: '#007FFF' },
};

export const CATEGORIAS = ['Câmera', 'Lente', 'Tripé', 'Memória', 'Bateria', 'Iluminação', 'Áudio', 'Monitor', 'Cabo', 'Acessório'];

export const PROFISSIONAIS_INICIAIS = [
  {
    id: 'jhonny',
    nome: 'Jhonny',
    nome_completo: 'Jhonny Trombini',
    cargo: 'Diretor de Fotografia',
    casa_base: 'C01',
    cor: '#FF007F',
    foto_perfil: null,
    idade: 32,
    local_onde_mora: 'Vila Madalena, São Paulo, SP',
    descricao_biografica: 'DOP especializado em coberturas ao vivo e eventos culturais. 10 anos de experiência.',
  },
  {
    id: 'bia',
    nome: 'Bia',
    nome_completo: 'Beatriz Cardoso',
    cargo: 'Operadora de Câmera',
    casa_base: 'C01',
    cor: '#FFD700',
    foto_perfil: null,
    idade: 28,
    local_onde_mora: 'Pinheiros, São Paulo, SP',
    descricao_biografica: 'Especialista em câmera steadicam e movimentos fluidos.',
  },
  {
    id: 'diogo',
    nome: 'Diogo',
    nome_completo: 'Diogo Ferreira',
    cargo: 'Assistente de Câmera',
    casa_base: 'C02',
    cor: '#39FF14',
    foto_perfil: null,
    idade: 25,
    local_onde_mora: 'Moema, São Paulo, SP',
    descricao_biografica: 'Foco e pulling técnico. Especialista em lentes anamórficas.',
  },
  {
    id: 'miguel',
    nome: 'Miguel',
    nome_completo: 'Miguel Santos',
    cargo: 'Técnico de Equipamentos',
    casa_base: 'C02',
    cor: '#007FFF',
    foto_perfil: null,
    idade: 30,
    local_onde_mora: 'Santo André, SP',
    descricao_biografica: 'Responsável pela manutenção, calibração e custódia do inventário.',
  },
];

export const EQUIPAMENTOS_INICIAIS = [
  { id: 'CAM-01', nome_modelo: 'Sony FX3', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CAM-02', nome_modelo: 'Sony A7S III', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CAM-03', nome_modelo: 'Canon R5C', categoria: 'Câmera', status_saude: '🟡', localizacao_atual: 'C02', foto_real: null, descricao_dano: 'Botão de ISO com folga' },
  { id: 'LEN-01', nome_modelo: 'Sigma 24-70mm f/2.8', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LEN-02', nome_modelo: 'Tamron 17-28mm f/2.8', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'LEN-03', nome_modelo: 'Sony 85mm f/1.4 GM', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-01', nome_modelo: 'CFexpress 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-02', nome_modelo: 'SD 128GB V90', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MEM-03', nome_modelo: 'CFexpress 512GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'BAT-01', nome_modelo: 'NP-FZ100 ×3', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'BAT-02', nome_modelo: 'NP-FZ100 ×2', categoria: 'Bateria', status_saude: '🟡', localizacao_atual: 'C01', foto_real: null, descricao_dano: 'Bateria 2 com carga reduzida' },
  { id: 'TRI-01', nome_modelo: 'Manfrotto 504X', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TRI-02', nome_modelo: 'Sachtler FSB 6', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'ILU-01', nome_modelo: 'Aputure 300X', categoria: 'Iluminação', status_saude: '🔴', localizacao_atual: 'C02', foto_real: null, descricao_dano: 'Controlador queimado' },
  { id: 'ILU-02', nome_modelo: 'Nanlite Forza 60B', categoria: 'Iluminação', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'AUD-01', nome_modelo: 'Rode Wireless GO II', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'AUD-02', nome_modelo: 'Zoom H6', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
  { id: 'MON-01', nome_modelo: 'Atomos Ninja V', categoria: 'Monitor', status_saude: '🟢', localizacao_atual: 'C02', foto_real: null },
];

export const TEATROS_INICIAIS = [
  { id: 'TAL', apelido: 'Teatro Alfa', endereco: 'R. Bento Freitas, 306 - República, São Paulo, SP', lat: -23.5421, lng: -46.6440, foto: null },
  { id: 'TMU', apelido: 'Teatro Municipal SP', endereco: 'Praça Ramos de Azevedo, s/n - República, São Paulo, SP', lat: -23.5452, lng: -46.6394, foto: null },
  { id: 'TSB', apelido: 'Teatro Sérgio Cardoso', endereco: 'R. Rui Barbosa, 153 - Bela Vista, São Paulo, SP', lat: -23.5607, lng: -46.6466, foto: null },
];

export const SHOWS_INICIAIS = [
  {
    id: 'show-001',
    nome: 'Cobertura — Teatro Alfa Opening',
    local_id: 'TAL',
    profissionais: ['jhonny', 'miguel'],
    equipamentos: ['CAM-01', 'LEN-01', 'MEM-01', 'AUD-01', 'TRI-01', 'BAT-02'],
    data_inicio: new Date(Date.now() - 86400000 * 2).toISOString(),
    data_fim: new Date(Date.now() - 86400000 * 2 + 18000000).toISOString(),
    status: 'Finalizado',
    retorno_casa: 'C01',
    link_backup: 'https://drive.google.com/example-alfa',
    snapshot_kit: ['CAM-01', 'LEN-01', 'MEM-01', 'AUD-01', 'TRI-01', 'BAT-02'],
    google_event_id: null,
  },
  {
    id: 'show-002',
    nome: 'Show — Teatro Municipal',
    local_id: 'TMU',
    profissionais: ['bia', 'diogo'],
    equipamentos: ['CAM-02', 'CAM-03', 'LEN-02', 'MEM-02', 'MEM-03', 'BAT-01'],
    data_inicio: new Date(Date.now() + 86400000).toISOString(),
    data_fim: new Date(Date.now() + 86400000 + 21600000).toISOString(),
    status: 'Agendado',
    retorno_casa: 'C01',
    link_backup: '',
    snapshot_kit: [],
    google_event_id: null,
  },
  {
    id: 'show-003',
    nome: 'Ensaio Fotográfico — Sérgio Cardoso',
    local_id: 'TSB',
    profissionais: ['jhonny'],
    equipamentos: ['CAM-01', 'LEN-03', 'MEM-01', 'BAT-02', 'ILU-02'],
    data_inicio: new Date(Date.now() + 86400000 * 3).toISOString(),
    data_fim: new Date(Date.now() + 86400000 * 3 + 14400000).toISOString(),
    status: 'Agendado',
    retorno_casa: 'C01',
    link_backup: '',
    snapshot_kit: [],
    google_event_id: null,
  },
];

export const AUDITORIA_INICIAL = [
  { id: 'aud-001', timestamp: new Date(Date.now() - 86400000 * 5).toISOString(), autor: 'Sistema', acao: 'CADASTRO', item: 'CAM-01', origem: null, destino: 'C01', justificativa: 'Cadastro inicial' },
  { id: 'aud-002', timestamp: new Date(Date.now() - 86400000 * 4).toISOString(), autor: 'Sistema', acao: 'CADASTRO', item: 'ILU-01', origem: null, destino: 'C02', justificativa: 'Cadastro inicial' },
  { id: 'aud-003', timestamp: new Date(Date.now() - 86400000 * 2).toISOString(), autor: 'Jhonny', acao: 'SAÍDA SHOW', item: 'CAM-01', origem: 'C01', destino: 'Teatro Alfa', justificativa: 'Show show-001' },
  { id: 'aud-004', timestamp: new Date(Date.now() - 86400000 * 2 + 21600000).toISOString(), autor: 'Sistema', acao: 'RETORNO AUTO', item: 'CAM-01', origem: 'Teatro Alfa', destino: 'C01', justificativa: 'Buffer 3h — show-001' },
  { id: 'aud-005', timestamp: new Date(Date.now() - 86400000).toISOString(), autor: 'Miguel', acao: 'ATUALIZAÇÃO SAÚDE', item: 'ILU-01', origem: '🟢', destino: '🔴', justificativa: 'Controlador queimado durante transporte' },
];

// Grupos de inventário
export const GRUPOS_INVENTARIO = [
  { id: 'cameras', nome: 'Câmeras', icone: '🎥', categorias: ['Câmera'] },
  { id: 'lentes', nome: 'Lentes', icone: '🔭', categorias: ['Lente'] },
  { id: 'armazenamento', nome: 'Armazenamento & Energia', icone: '💾', categorias: ['Memória', 'Bateria'] },
  { id: 'suporte', nome: 'Suporte & Movimento', icone: '🎯', categorias: ['Tripé'] },
  { id: 'iluminacao', nome: 'Iluminação', icone: '💡', categorias: ['Iluminação'] },
  { id: 'audio_monitor', nome: 'Áudio & Monitor', icone: '🎙️', categorias: ['Áudio', 'Monitor'] },
  { id: 'outros', nome: 'Acessórios', icone: '📦', categorias: ['Cabo', 'Acessório'] },
];

// Abas do menu (editáveis)
export const ABAS_MENU_INICIAIS = [
  { id: 'inventario', label: 'Inventários', visivel: true, ordem: 0 },
  { id: 'agenda', label: 'Agenda', visivel: true, ordem: 1 },
  { id: 'teatros', label: 'Teatros', visivel: true, ordem: 2 },
  { id: 'profissionais', label: 'Profissionais', visivel: true, ordem: 3 },
  { id: 'auditoria', label: 'Auditoria', visivel: true, ordem: 4 },
];

`

`js
// File: src\hooks\useGoogleCalendar.js
import { useState } from 'react';
import useStore from '../store/useStore';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export function useGoogleCalendar() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { logoutGoogle } = useStore();

  async function criarEvento(accessToken, show, profissionaisNomes, kitsIds) {
    if (!accessToken) {
      console.warn('[Google] Sem token — evento não criado no Google Calendar.');
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${profissionaisNomes.join(', ')} | GEAR: ${kitsIds.join(', ')}`,
        start: { dateTime: show.data_inicio, timeZone: 'America/Sao_Paulo' },
        end: { dateTime: show.data_fim, timeZone: 'America/Sao_Paulo' },
      };
      const res = await fetch(CALENDAR_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        alert("Sessão do Google expirada. Por favor, faça login novamente.");
        logoutGoogle();
        throw new Error("Token expirado (401)");
      }
      if (!res.ok) throw new Error(`Google API: ${res.status} ${res.statusText}`);
      const data = await res.json();
      console.log('[Google] Evento criado:', data.id);
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function atualizarEvento(accessToken, googleEventId, show, profissionaisNomes, kitsIds) {
    if (!accessToken || !googleEventId) return null;
    setLoading(true);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${profissionaisNomes.join(', ')} | GEAR: ${kitsIds.join(', ')}`,
        start: { dateTime: show.data_inicio, timeZone: 'America/Sao_Paulo' },
        end: { dateTime: show.data_fim, timeZone: 'America/Sao_Paulo' },
      };
      const res = await fetch(`${CALENDAR_API}/${googleEventId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (res.status === 401) {
        alert("Sessão do Google expirada. Por favor, faça login novamente.");
        logoutGoogle();
        throw new Error("Token expirado (401)");
      }
      if (!res.ok) throw new Error(`Google API PATCH: ${res.status}`);
      const data = await res.json();
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro PATCH:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { criarEvento, atualizarEvento, loading, error };
}

`

`js
// File: src\hooks\useRouteInfo.js
import { useState, useEffect } from 'react';
import { UBER_CONFIG } from '../config/maps';

export function useRouteInfo(origin, destination) {
  const [routeData, setRouteData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!origin || !destination || !window.google) return;

    setLoading(true);
    setError(null);

    const service = new window.google.maps.DirectionsService();

    service.route(
      {
        origin,
        destination,
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: window.google.maps.TrafficModel.BEST_GUESS,
        },
        unitSystem: window.google.maps.UnitSystem.METRIC,
      },
      (result, status) => {
        if (status === 'OK') {
          const leg = result.routes[0].legs[0];
          const distKm = leg.distance.value / 1000;
          const durMin = Math.ceil((leg.duration_in_traffic?.value || leg.duration.value) / 60);

          // Cálculo estimado do Uber
          const { tarifaBase, porKm, porMinuto, taxaServico } = UBER_CONFIG;
          const subtotal = tarifaBase + distKm * porKm + durMin * porMinuto;
          const uberMin = Math.round(subtotal * (1 + taxaServico));
          const uberMax = Math.round(subtotal * 1.35 * (1 + taxaServico)); // surge máx ~35%

          setRouteData({
            distancia: leg.distance.text,
            duracao: leg.duration_in_traffic?.text || leg.duration.text,
            duracaoSemTrafico: leg.duration.text,
            uberMin,
            uberMax,
            polyline: result.routes[0].overview_polyline,
            steps: leg.steps,
          });
        } else {
          setError('Não foi possível calcular a rota.');
        }
        setLoading(false);
      }
    );
  }, [origin, destination]);

  return { routeData, loading, error };
}

`

`css
// File: src\index.css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');

:root {
  --pink: #FF007F; --yellow: #FFD700; --green: #39FF14; --blue: #007FFF;
  --bg: #000; --surface: rgba(255,255,255,0.04); --surface2: rgba(255,255,255,0.07);
  --border: rgba(255,255,255,0.08); --border2: rgba(255,255,255,0.15);
  --text: #fff; --text2: rgba(255,255,255,0.55); --text3: rgba(255,255,255,0.28);
  --blur: blur(40px);
  --r: 14px; --r2: 24px;
  --ease: cubic-bezier(.4,0,.2,1);
}

*,*::before,*::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body, #root { height: 100%; overflow: hidden; }
body { font-family: 'Inter', sans-serif; background: var(--bg); color: var(--text); -webkit-font-smoothing: antialiased; }
::-webkit-scrollbar { width: 4px; height: 4px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.14); border-radius: 4px; }

/* ── LAYOUT ROOT ── */
.layout-root { display: flex; height: 100%; width: 100%; overflow: hidden; background: var(--bg); }
.sidebar { width: 220px; flex-shrink: 0; border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 20px 10px; }
.layout-main { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
.layout-content { flex: 1; overflow-y: auto; padding: 20px; padding-bottom: 70px; } /* bottom padding for shelf */

/* ── SIDEBAR ── */
.sidebar-logo { display: flex; align-items: center; gap: 8px; padding: 0 10px 20px; margin-bottom: 10px; border-bottom: 1px solid var(--border); }
.sidebar-logo-icon { width: 26px; height: 26px; border-radius: 7px; background: linear-gradient(135deg, var(--pink), var(--blue)); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; }
.sidebar-item { display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 12px; cursor: pointer; color: var(--text2); font-size: 13.5px; font-weight: 500; transition: all .15s; margin-bottom: 4px; }
.sidebar-item:hover { background: var(--surface); color: var(--text); }
.sidebar-item.active { background: rgba(255,0,127,0.12); color: var(--pink); }

/* ── TOPBAR ── */
.topbar { height: 56px; border-bottom: 1px solid var(--border); display: flex; align-items: center; padding: 0 20px; justify-content: space-between; flex-shrink: 0; }
.topbar-tabs { display: flex; gap: 6px; }
.top-tab { padding: 6px 14px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--text2); cursor: pointer; border: 1px solid transparent; transition: all .1s; }
.top-tab:hover { background: var(--surface); color: var(--text); }
.top-tab.active { background: var(--surface2); color: var(--text); border-color: var(--border); }

/* ── GLASS COMPONENTS (Gavetas e Modais) ── */
.drawer { position: absolute; top: 0; right: 0; bottom: 0; width: 440px; background: rgba(10,10,10,0.85); backdrop-filter: var(--blur); border-left: 1px solid var(--border2); display: flex; flex-direction: column; animation: slideLeft .2s var(--ease); z-index: 500; }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.65); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 8000; padding: 16px; animation: fadeIn .15s; }
.modal { background: rgba(12,12,12,0.85); backdrop-filter: var(--blur); border: 1px solid var(--border2); border-radius: var(--r2); width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; animation: slideUp .18s var(--ease); }
.modal-lg { max-width: 740px; }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 22px 22px 0; }
.modal-body { padding: 20px 22px; }
.modal-footer { display: flex; gap: 8px; justify-content: flex-end; padding: 0 22px 22px; }

/* ── FORMS & BUTTONS ── */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 8px 16px; border-radius: 10px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; font-family: inherit; transition: all .15s; }
.btn-primary { background: var(--pink); color: #fff; box-shadow: 0 0 20px rgba(255,0,127,0.2); }
.btn-primary:hover { background: #e6006f; transform: translateY(-1px); }
.btn-secondary { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }
.btn-secondary:hover { background: rgba(255,255,255,0.1); border-color: var(--border2); }
.btn-ghost { background: transparent; color: var(--text2); }
.btn-ghost:hover { background: var(--surface); color: var(--text); }
.btn-green { background: rgba(57,255,20,0.1); color: var(--green); border: 1px solid rgba(57,255,20,0.22); }
.btn-danger { background: rgba(255,70,70,0.1); color: #ff5050; border: 1px solid rgba(255,70,70,0.25); }
.btn-sm { padding: 5px 11px; font-size: 12px; border-radius: 8px; }
.btn-icon { padding: 7px; border-radius: 8px; }

.form-group { margin-bottom: 14px; }
.form-label { display: block; font-size: 11px; font-weight: 600; color: var(--text3); text-transform: uppercase; letter-spacing: .9px; margin-bottom: 5px; }
.form-input { width: 100%; background: rgba(255,255,255,0.05); border: 1px solid var(--border); border-radius: 10px; padding: 9px 13px; color: var(--text); font-size: 13.5px; font-family: inherit; outline: none; transition: border-color .15s; }
.form-input:focus { border-color: var(--pink); box-shadow: 0 0 0 3px rgba(255,0,127,0.1); }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

/* ── MODULE SPECIFIC ── */
.conflict-shelf { position: fixed; bottom: 0; left: 220px; right: 0; height: 56px; z-index: 8500; background: rgba(5,5,5,0.92); backdrop-filter: blur(20px); border-top: 1px solid var(--border); display: flex; align-items: center; padding: 0 16px; gap: 12px; overflow: hidden; }

/* CHIPS */
.chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 16px; font-size: 12px; font-weight: 500; background: var(--surface2); border: 1px solid var(--border); }
.chip-remove { cursor: pointer; opacity: 0.6; }
.chip-remove:hover { opacity: 1; color: #ff5050; }

/* CARDS & GRIDS */
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r2); padding: 16px; }
.dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 16px; }

/* ALERTS & BADGES */
.badge { display: inline-flex; align-items: center; gap: 3px; padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }

/* UTILS & ANIMATIONS */
.flex-between { display: flex; align-items: center; justify-content: space-between; }
@keyframes slideLeft { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }

.flex-gap { display: flex; align-items: center; gap: 10px; }

.search-box {
  display: flex; align-items: center; gap: 8px;
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 10px; padding: 6px 12px;
}
.search-box input {
  background: transparent; border: none; outline: none;
  color: var(--text); font-size: 13px; width: 100%;
}

/* CALENDÁRIO — GRID CORRIGIDO */
.cal-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: minmax(90px, auto);
  border-left: 1px solid var(--border);
  border-top: 1px solid var(--border);
  border-radius: 14px;
  overflow: hidden;
}
.cal-head {
  padding: 8px 4px;
  text-align: center;
  font-size: 10px;
  font-weight: 700;
  color: var(--text3);
  text-transform: uppercase;
  letter-spacing: 0.8px;
  background: rgba(255,255,255,0.02);
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.cal-day {
  padding: 8px;
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  transition: background 0.1s;
  cursor: pointer;
  min-height: 90px;
  vertical-align: top;
  overflow: hidden;
}
.cal-day:hover { background: rgba(255,255,255,0.025); }
.cal-day.other {
  background: rgba(0,0,0,0.25);
  cursor: default;
  opacity: 0.45;
}
.cal-day.today {
  background: rgba(255,0,127,0.04);
  box-shadow: inset 0 0 0 1px rgba(255,0,127,0.2);
}
.cal-num {
  font-size: 12px;
  font-weight: 600;
  color: var(--text3);
  margin-bottom: 6px;
  display: block;
}
.cal-day.today .cal-num {
  color: var(--pink);
  background: rgba(255,0,127,0.15);
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
}

/* Barra de carregamento spin */
@keyframes spin {
  from { transform: rotate(0deg); }
  to   { transform: rotate(360deg); }
}

.drawer-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 20px 22px; border-bottom: 1px solid var(--border); flex-shrink: 0;
}
.drawer-body { flex: 1; overflow-y: auto; padding: 20px 22px; }

.badge-gray { background: rgba(255,255,255,0.06); color: var(--text2); }

/* INVENTÁRIO — CORREÇÕES */
.inventario-item {
  display: grid;
  grid-template-columns: 72px 1fr auto auto auto;
  gap: 12px;
  align-items: center;
  transition: background 0.15s;
}
.inventario-item:hover {
  background: rgba(255,255,255,0.035) !important;
}

/* GRADE BAÚ (Minecraft) — fundo texturizado */
.bau-grid-bg {
  background:
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 87px,
      rgba(255,255,255,0.03) 88px
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 87px,
      rgba(255,255,255,0.03) 88px
    );
}

/* Select styled */
select.form-input option { background: #1a1a1a; color: #fff; }

/* Modal large */
.modal-lg { max-width: 680px; }

/* Tooltip nos botões */
[title] { cursor: pointer; }

textarea.form-input {
  resize: vertical; min-height: 80px; line-height: 1.5;
}

`

`jsx
// File: src\main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleOAuthProvider } from '@react-oauth/google';
import ErrorBoundary from './components/ErrorBoundary';
import App from './App';
import './index.css';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Wrapper seguro para GoogleOAuthProvider
function AppWithProviders() {
  // Usa um client ID fake se não estiver configurado para não quebrar os Hooks
  const clientId = GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID !== 'SEU_CLIENT_ID.apps.googleusercontent.com' 
    ? GOOGLE_CLIENT_ID 
    : 'dummy-client-id-para-evitar-crash.apps.googleusercontent.com';

  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === 'SEU_CLIENT_ID.apps.googleusercontent.com') {
    console.warn('⚠️ Google Client ID não configurado no .env. Ações de login estarão desabilitadas.');
  }

  return (
    <GoogleOAuthProvider clientId={clientId}>
      <App />
    </GoogleOAuthProvider>
  );
}

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <AppWithProviders />
  </ErrorBoundary>
);

`

`jsx
// File: src\modules\AgendaApp.jsx
import React, { useState, useEffect } from 'react';
import useStore from '../store/useStore';
import { CASAS } from '../data/initialData';
import { ChevronLeft, ChevronRight, Plus, X, Zap, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { useGoogleCalendar } from '../hooks/useGoogleCalendar';

const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

export default function AgendaApp() {
  const { shows, equipamentos, teatros, profissionais, addShow, updateShow, liberarShow } = useStore();
  const [curDate, setCurDate] = useState(new Date());
  const [drawerShow, setDrawerShow] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newShowDate, setNewShowDate] = useState(null);

  const year = curDate.getFullYear();
  const month = curDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  function getShowsForDay(d) {
    return shows.filter(s => {
      const dt = new Date(s.data_inicio);
      return dt.getFullYear() === year && dt.getMonth() === month && dt.getDate() === d;
    });
  }

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  return (
    <div style={{ display: 'flex', height: '100%', position: 'relative' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div className="flex-between" style={{ paddingBottom: 20, flexShrink: 0 }}>
          <div className="flex-gap">
            <button className="btn btn-ghost btn-icon" onClick={() => setCurDate(new Date(year, month - 1, 1))}><ChevronLeft size={16}/></button>
            <h2 style={{ fontSize: 24, fontWeight: 800 }}>{curDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h2>
            <button className="btn btn-ghost btn-icon" onClick={() => setCurDate(new Date(year, month + 1, 1))}><ChevronRight size={16}/></button>
          </div>
          <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>
            <Plus size={14} /> Novo Show
          </button>
        </div>

        <div className="cal-grid" style={{ flex: 1, borderRadius: 'var(--r2)', overflow: 'hidden', border: '1px solid var(--border)' }}>
          {DIAS.map(d => <div key={d} className="cal-head">{d}</div>)}
          {cells.map((day, i) => {
            if (!day) return <div key={`e${i}`} className="cal-day other" />;
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
            const dayShows = getShowsForDay(day);
            return (
              <div key={day} className={`cal-day ${isToday ? 'today' : ''}`} style={{ minHeight: 120 }} onClick={() => {
                const clickedDate = new Date(year, month, day);
                setNewShowDate(clickedDate);
                setShowNewModal(true);
              }}>
                <div className="cal-num">{day}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {dayShows.map(s => (
                    <div key={s.id} onClick={(e) => { e.stopPropagation(); setDrawerShow(s); }} style={{ padding: '4px 8px', borderRadius: 6, fontSize: 11, fontWeight: 600, background: s.status === 'Agendado' ? 'rgba(255,215,0,0.15)' : 'rgba(57,255,20,0.15)', color: s.status === 'Agendado' ? 'var(--yellow)' : 'var(--green)', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {s.nome}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {drawerShow && (
        <ShowDrawer 
          show={drawerShow} 
          onClose={() => setDrawerShow(null)} 
        />
      )}
      {showNewModal && <ShowDrawer show={null} newShowDate={newShowDate} onClose={() => setShowNewModal(false)} />}
    </div>
  );
}

function ShowDrawer({ show, newShowDate, onClose }) {
  const { equipamentos, teatros, profissionais, addShow, updateShow, liberarShow, removeShow, googleUser } = useStore();
  const { criarEvento, atualizarEvento } = useGoogleCalendar();
  
  const initialDateStr = newShowDate ? new Date(newShowDate.setHours(12,0,0,0)).toISOString().slice(0,16) : '';

  const [f, setF] = useState({
    id: show?.id || '',
    nome: show?.nome || '',
    local_id: show?.local_id || '',
    data_inicio: show?.data_inicio ? new Date(show.data_inicio).toISOString().slice(0,16) : initialDateStr,
    data_fim: show?.data_fim ? new Date(show.data_fim).toISOString().slice(0,16) : initialDateStr,
    profissionais: show?.profissionais || [],
    equipamentos_sel: show?.equipamentos || [],
    link_backup: show?.link_backup || '',
    status: show?.status || 'Agendado',
    retorno_casa: show?.retorno_casa || 'C01'
  });

  const [profSearch, setProfSearch] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Fechar no ESC
  useEffect(() => {
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Calc auto retorno
  useEffect(() => {
    if (!f.profissionais.length) return;
    const casas = f.profissionais.map(pid => profissionais.find(p => p.id === pid)?.casa_base).filter(Boolean);
    const unique = [...new Set(casas)];
    if (unique.length === 1) setF(prev => ({ ...prev, retorno_casa: unique[0] }));
  }, [f.profissionais, profissionais]);

  async function save() {
    if (!f.nome || !f.local_id || !f.data_inicio || !f.data_fim || !f.profissionais.length) {
      alert('Preencha os campos obrigatórios.');
      return;
    }

    const profNomes = f.profissionais
      .map(pid => profissionais.find(p => p.id === pid)?.nome)
      .filter(Boolean);

    const payload = {
      ...f,
      equipamentos: f.equipamentos_sel,
      data_inicio: new Date(f.data_inicio).toISOString(),
      data_fim: new Date(f.data_fim).toISOString(),
    };

    if (show) {
      updateShow(payload);
      if (googleUser?.accessToken && show.google_event_id) {
        await atualizarEvento(
          googleUser.accessToken,
          show.google_event_id,
          payload,
          profNomes,
          f.equipamentos_sel
        );
      }
    } else {
      let googleEventId = null;
      if (googleUser?.accessToken) {
        googleEventId = await criarEvento(
          googleUser.accessToken,
          payload,
          profNomes,
          f.equipamentos_sel
        );
      }
      addShow({ ...payload, google_event_id: googleEventId }, 'Operador');
    }

    onClose();
  }

  // Active / Search logic
  const availableEqs = equipamentos.filter(e => e.status_saude !== '⚪');
  const profsFiltered = profissionais.filter(p => !f.profissionais.includes(p.id) && p.nome.toLowerCase().includes(profSearch.toLowerCase()));

  const agora = new Date();
  const showEncerrado = show &&
    show.status !== 'Finalizado' &&
    agora > new Date(new Date(show.data_fim).getTime() + 10800000);

  return (
    <div className="drawer">
      <div className="drawer-header">
        <h3>{show ? 'Editar Show' : 'Novo Show'}</h3>
        <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
      </div>
      <div className="drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        
        {showEncerrado && (
          <button className="btn btn-green" style={{ width: '100%', justifyContent: 'center', padding: 14 }} onClick={() => { liberarShow(show.id, 'Operador'); onClose(); }}>
            <Zap size={16}/> Liberar Show (Buffer Expirado)
          </button>
        )}

        <div className="form-group"><label className="form-label">Nome *</label><input className="form-input" value={f.nome} onChange={e=>setF(p=>({...p,nome:e.target.value}))}/></div>
        
        <div className="form-row">
          <div className="form-group"><label className="form-label">Local *</label>
            <select className="form-input" value={f.local_id} onChange={e=>setF(p=>({...p,local_id:e.target.value}))}>
              <option value="">Selecionar...</option>
              {teatros.map(t=><option key={t.id} value={t.id}>{t.apelido}</option>)}
            </select>
          </div>
          <div className="form-group"><label className="form-label">Retorno Auto</label>
            <div className="form-input" style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--green)' }}>{CASAS[f.retorno_casa]?.nome}</div>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group"><label className="form-label">Início *</label><input type="datetime-local" className="form-input" value={f.data_inicio} onChange={e=>setF(p=>({...p,data_inicio:e.target.value}))}/></div>
          <div className="form-group"><label className="form-label">Fim *</label><input type="datetime-local" className="form-input" value={f.data_fim} onChange={e=>setF(p=>({...p,data_fim:e.target.value}))}/></div>
        </div>

        {/* Profissionais Chips */}
        <div>
          <label className="form-label">Profissionais *</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {f.profissionais.map(pid => {
              const p = profissionais.find(x => x.id === pid);
              if (!p) return null;
              return (
                <div key={pid} className="chip">
                  <div style={{ width: 14, height: 14, borderRadius: '50%', background: p.cor }}></div>
                  {p.nome}
                  <X size={12} className="chip-remove" onClick={() => setF(prev => ({...prev, profissionais: prev.profissionais.filter(x=>x!==pid)}))} />
                </div>
              );
            })}
          </div>
          <input className="form-input" placeholder="Buscar profissional para adicionar..." value={profSearch} onChange={e=>setProfSearch(e.target.value)} />
          {profSearch && profsFiltered.length > 0 && (
            <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, marginTop: 4, maxHeight: 120, overflowY: 'auto' }}>
              {profsFiltered.map(p => (
                <div key={p.id} style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid var(--border)', fontSize: 13 }} onClick={() => { setF(prev => ({...prev, profissionais: [...prev.profissionais, p.id]})); setProfSearch(''); }}>
                  {p.nome} ({p.cargo})
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Equipamentos - Full List with checkboxes */}
        <div>
          <label className="form-label">Kit Técnico ({f.equipamentos_sel.length} selecionados)</label>
          <div style={{ border: '1px solid var(--border)', borderRadius: 10, maxHeight: 240, overflowY: 'auto', background: 'var(--bg)' }}>
            {availableEqs.map(eq => (
              <label key={eq.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: f.equipamentos_sel.includes(eq.id) ? 'rgba(255,0,127,0.05)' : 'transparent' }}>
                <input type="checkbox" checked={f.equipamentos_sel.includes(eq.id)} onChange={(e) => {
                  const on = e.target.checked;
                  setF(prev => ({ ...prev, equipamentos_sel: on ? [...prev.equipamentos_sel, eq.id] : prev.equipamentos_sel.filter(x => x !== eq.id) }));
                }} />
                <span style={{ fontSize: 14 }}>{eq.status_saude}</span>
                <code style={{ fontSize: 12, color: 'var(--text3)' }}>{eq.id}</code>
                <span style={{ fontSize: 13, flex: 1 }}>{eq.nome_modelo}</span>
                <span className="badge badge-gray">{eq.categoria}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="form-group"><label className="form-label">Link Backup</label><input className="form-input" value={f.link_backup} onChange={e=>setF(p=>({...p,link_backup:e.target.value}))}/></div>

      </div>
      <div style={{ padding: 20, borderTop: '1px solid var(--border)', background: 'rgba(10,10,10,0.95)' }}>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={save}>
          Salvar Show e Sincronizar (Google)
        </button>

        {show && (
          <>
            <button
              className="btn btn-danger btn-sm"
              style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={14}/> Excluir este Show
            </button>

            {confirmDelete && (
              <ConfirmModal
                message={`Excluir "${show.nome}"? Esta ação será registrada na auditoria.`}
                onConfirm={() => {
                  removeShow(show.id, 'Excluído pelo operador', 'Operador');
                  setConfirmDelete(false);
                  onClose();
                }}
                onCancel={() => setConfirmDelete(false)}
              />
            )}
          </>
        )}

        {toastMsg && <Toast message={toastMsg} type="success" onDone={() => setToastMsg(null)} />}
      </div>
    </div>
  );
}

`

`jsx
// File: src\modules\AuditoriaApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Search } from 'lucide-react';

const ACAO_STYLE = {
  'CADASTRO':           { bg:'rgba(0,127,255,0.12)',   color:'var(--blue)' },
  'SAÍDA SHOW':         { bg:'rgba(255,215,0,0.12)',    color:'var(--yellow)' },
  'RETORNO AUTO':       { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'LIBERAÇÃO MANUAL':   { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'MOVIMENTAÇÃO':       { bg:'rgba(255,0,127,0.12)',    color:'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE':  { bg:'rgba(255,70,70,0.1)',     color:'#ff5050' },
  'EXCLUSÃO':           { bg:'rgba(255,70,70,0.15)',    color:'#ff5050' },
};

export default function AuditoriaApp() {
  const { auditoria, updateAuditoriaJustificativa } = useStore();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');

  const acoes = [...new Set(auditoria.map(a => a.acao))];

  const filtered = [...auditoria].filter(a => {
    if (filterAcao && a.acao !== filterAcao) return false;
    if (search) {
      const s = search.toLowerCase();
      return [a.item, a.autor, a.acao, a.justificativa, a.origem, a.destino]
        .some(v => v?.toLowerCase().includes(s));
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Auditoria & Logs</h2>
        <div className="flex-gap">
          <div className="search-box" style={{ width: 250 }}>
            <Search size={14} color="var(--text3)" />
            <input placeholder="Buscar (item, autor, motivo)..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 170 }} value={filterAcao} onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum registro.</div>
        )}
        {filtered.map(entry => {
          const ac = ACAO_STYLE[entry.acao] || { bg: 'rgba(255,255,255,0.05)', color: 'var(--text2)' };
          return (
            <div key={entry.id} style={{ display: 'grid', gridTemplateColumns: '120px auto 1fr auto', gap: 16, padding: '12px 16px', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                {new Date(entry.timestamp).toLocaleDateString('pt-BR')}<br/>
                {new Date(entry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div>
                <span className="badge" style={{ background: ac.bg, color: ac.color }}>{entry.acao}</span>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>
                  {entry.item}
                  {entry.origem && entry.destino && <span style={{ color: 'var(--text3)', margin: '0 8px', fontWeight: 400 }}>{entry.origem} → {entry.destino}</span>}
                </div>
                <input
                  style={{ fontSize: 12, color: 'var(--text2)', background: 'transparent',
                    border: 'none', outline: 'none', width: '100%', padding: '2px 4px',
                    borderRadius: 4, cursor: 'text' }}
                  defaultValue={entry.justificativa}
                  onBlur={(e) => {
                    if (e.target.value !== entry.justificativa) {
                      updateAuditoriaJustificativa(entry.id, e.target.value);
                    }
                  }}
                  title="Clique para editar a justificativa"
                />
              </div>
              <div style={{ textAlign: 'right', fontSize: 11 }}>
                <div style={{ fontWeight: 600, color: 'var(--text)' }}>{entry.autor}</div>
                <div style={{ color: 'var(--text3)' }}>#{entry.id.slice(0,8)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

`

`jsx
// File: src\modules\InventarioApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { GRUPOS_INVENTARIO, CASAS, CATEGORIAS } from '../data/initialData';
import { Search, Plus, ChevronRight, ChevronDown, X, Trash2, Edit3, Package, FolderOpen, Folder, Image } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';

const SAUDE_CONFIG = {
  '🟢': { label: 'Operante', bg: 'rgba(57,255,20,0.1)', border: 'rgba(57,255,20,0.25)', color: '#39FF14', dot: '#39FF14' },
  '🟡': { label: 'Avariado', bg: 'rgba(255,215,0,0.1)', border: 'rgba(255,215,0,0.25)', color: '#FFD700', dot: '#FFD700' },
  '🔴': { label: 'Inoperante', bg: 'rgba(255,70,70,0.1)', border: 'rgba(255,70,70,0.25)', color: '#ff5050', dot: '#ff5050' },
  '⚪': { label: 'Inativo', bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.1)', color: 'var(--text3)', dot: '#555' },
};

export default function InventarioApp() {
  const { equipamentos, addEquipamento, updateEquipamento, updateSaude, moverEquipamento, removeEquipamento } = useStore();
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('cameras');
  const [viewMode, setViewMode] = useState('lista'); // 'lista' | 'icones' | 'detalhes'
  const [selectedItems, setSelectedItems] = useState([]);
  const [editingEq, setEditingEq] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [sortBy, setSortBy] = useState('nome'); // 'nome' | 'id' | 'categoria' | 'saude'

  const activeEqs = equipamentos.filter(e => e.status_saude !== '⚪');
  const folderData = GRUPOS_INVENTARIO.find(g => g.id === selectedFolder);
  const folderItems = activeEqs.filter(e => folderData?.categorias?.includes(e.categoria));

  const filtered = folderItems.filter(e => {
    if (!search) return true;
    const s = search.toLowerCase();
    return e.id.toLowerCase().includes(s) || e.nome_modelo.toLowerCase().includes(s);
  });

  // Ordenação
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'nome': return a.nome_modelo.localeCompare(b.nome_modelo);
      case 'id': return a.id.localeCompare(b.id);
      case 'categoria': return a.categoria.localeCompare(b.categoria);
      case 'saude': return a.status_saude.localeCompare(b.status_saude);
      default: return 0;
    }
  });

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const eq = equipamentos.find(e => e.id === confirmDeleteId);
    removeEquipamento(confirmDeleteId, 'Exclusão confirmada pelo operador', 'Operador');
    setConfirmDeleteId(null);
    setEditingEq(null);
    setToast({ message: `${eq?.nome_modelo} removido.`, type: 'success' });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 0 }}>

      {/* Barra de Ferramentas (estilo Explorer) */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: '12px 12px 0 0', flexShrink: 0,
      }}>
        <button className="btn btn-primary btn-sm" onClick={() => setEditingEq('new')}>
          <Plus size={14} /> Novo
        </button>

        <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

        {/* Visualização */}
        <div style={{
          display: 'flex', background: 'rgba(255,255,255,0.04)',
          border: '1px solid var(--border)', borderRadius: 8, padding: 2,
        }}>
          {[
            { id: 'lista', icon: '☰', title: 'Lista' },
            { id: 'icones', icon: '⊞', title: 'Ícones' },
            { id: 'detalhes', icon: '▤', title: 'Detalhes' },
          ].map(v => (
            <button
              key={v.id}
              title={v.title}
              onClick={() => setViewMode(v.id)}
              style={{
                width: 28, height: 28, borderRadius: 6, border: 'none',
                background: viewMode === v.id ? 'var(--surface2)' : 'transparent',
                color: viewMode === v.id ? 'var(--text)' : 'var(--text2)',
                cursor: 'pointer', fontSize: 13, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.15s',
              }}
            >
              {v.icon}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

        {/* Ordenação */}
        <select className="form-input" style={{ width: 140, fontSize: 12, padding: '4px 8px' }}
          value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="nome">Nome</option>
          <option value="id">ID</option>
          <option value="categoria">Categoria</option>
          <option value="saude">Status</option>
        </select>

        <div style={{ flex: 1 }} />

        {/* Busca */}
        <div className="search-box" style={{ width: 260 }}>
          <Search size={14} color="var(--text3)" />
          <input placeholder="Pesquisar nesta pasta..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 0 }}><X size={12}/></button>}
        </div>
      </div>

      {/* Container Explorer */}
      <div style={{ flex: 1, display: 'flex', gap: 0, overflow: 'hidden', minHeight: 0 }}>

        {/* Painel de Navegação (Árvore de Pastas) */}
        <div style={{
          width: 240, flexShrink: 0, background: 'var(--surface)',
          borderRight: '1px solid var(--border)', borderLeft: '1px solid var(--border)',
          overflowY: 'auto', padding: '12px 0',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '0 12px', marginBottom: 8 }}>
            Pastas
          </div>
          {GRUPOS_INVENTARIO.map(grupo => {
            const items = activeEqs.filter(e => grupo.categorias.includes(e.categoria));
            const isActive = selectedFolder === grupo.id;
            const hasAlert = items.some(e => e.status_saude === '🔴');

            return (
              <div
                key={grupo.id}
                onClick={() => setSelectedFolder(grupo.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 12px', cursor: 'pointer',
                  background: isActive ? 'rgba(255,0,127,0.1)' : 'transparent',
                  borderLeft: isActive ? '3px solid var(--pink)' : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                {isActive ? <FolderOpen size={16} color="var(--pink)" /> : <Folder size={16} color="var(--text3)" />}
                <span style={{
                  fontSize: 13, fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--pink)' : 'var(--text2)', flex: 1,
                }}>
                  {grupo.nome}
                </span>
                <span style={{
                  fontSize: 10, fontWeight: 600,
                  background: hasAlert ? 'rgba(255,70,70,0.2)' : 'rgba(255,255,255,0.06)',
                  color: hasAlert ? '#ff5050' : 'var(--text3)',
                  padding: '2px 6px', borderRadius: 10,
                }}>
                  {items.length}
                </span>
              </div>
            );
          })}
        </div>

        {/* Painel de Conteúdo */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg)' }}>

          {/* Breadcrumb */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px',
            background: 'var(--surface)', borderBottom: '1px solid var(--border)',
            fontSize: 12, color: 'var(--text2)',
          }}>
            <Package size={14} />
            <ChevronRight size={12} />
            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{folderData?.nome || 'Pasta'}</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text3)' }}>
              {sorted.length} {sorted.length === 1 ? 'item' : 'itens'}
            </span>
          </div>

          {/* Lista de Itens */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {sorted.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
                {search ? 'Nenhum item encontrado.' : 'Esta pasta está vazia.'}
              </div>
            ) : viewMode === 'lista' ? (
              // MODO LISTA
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '50px 1fr auto auto',
                        gap: 12, padding: '10px 12px', borderRadius: 8,
                        background: selectedItems.includes(eq.id) ? 'rgba(255,0,127,0.08)' : 'transparent',
                        cursor: 'pointer', alignItems: 'center',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={e => e.currentTarget.style.background = selectedItems.includes(eq.id) ? 'rgba(255,0,127,0.08)' : 'transparent'}
                    >
                      {/* ✅ Miniatura (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 40, height: 40, borderRadius: 6,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'var(--surface2)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: '1px solid var(--border)', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={16} color="var(--text3)" />}
                      </div>

                      {/* Nome e ID */}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{eq.nome_modelo}</div>
                        <code style={{ fontSize: 11, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>

                      {/* Casa */}
                      <span style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.1)' : 'rgba(0,127,255,0.1)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                        padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome}
                      </span>

                      {/* Status */}
                      <span style={{
                        background: sConf.bg, border: `1px solid ${sConf.border}`,
                        color: sConf.color, padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                        display: 'flex', alignItems: 'center', gap: 5,
                      }}>
                        <span style={{
                          width: 6, height: 6, borderRadius: '50%',
                          background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}`,
                        }} />
                        {sConf.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : viewMode === 'icones' ? (
              // MODO ÍCONES
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: 16,
              }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center',
                        gap: 8, padding: 12, borderRadius: 10,
                        background: 'var(--surface)', border: '1px solid var(--border)',
                        cursor: 'pointer', transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = 'var(--pink)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      {/* ✅ Ícone Grande (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 80, height: 80, borderRadius: 8,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'rgba(255,255,255,0.03)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: `2px solid ${sConf.border}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        position: 'relative', overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={32} color="var(--text3)" />}
                        {/* Status indicator */}
                        <div style={{
                          position: 'absolute', top: 4, right: 4,
                          width: 8, height: 8, borderRadius: '50%',
                          background: sConf.dot, boxShadow: `0 0 8px ${sConf.dot}`,
                        }} />
                      </div>

                      <div style={{ textAlign: 'center', width: '100%' }}>
                        <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {eq.nome_modelo}
                        </div>
                        <code style={{ fontSize: 9, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // MODO DETALHES
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '60px 200px 1fr 100px 100px 120px',
                        gap: 16, padding: '12px 14px', borderRadius: 8,
                        background: 'transparent', cursor: 'pointer',
                        alignItems: 'center', borderBottom: '1px solid var(--border)',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* ✅ Miniatura (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 50, height: 50, borderRadius: 6,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'var(--surface2)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: '1px solid var(--border)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={20} color="var(--text3)" />}
                      </div>

                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{eq.nome_modelo}</div>
                        <code style={{ fontSize: 11, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>

                      <span style={{ fontSize: 12, color: 'var(--text2)' }}>{eq.categoria}</span>

                      <span style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.1)' : 'rgba(0,127,255,0.1)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                        padding: '3px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, textAlign: 'center',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome}
                      </span>

                      <span style={{
                        background: sConf.bg, border: `1px solid ${sConf.border}`,
                        color: sConf.color, padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5,
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}` }} />
                        {sConf.label}
                      </span>

                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setEditingEq(eq); }}>
                          <Edit3 size={12} />
                        </button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setConfirmDeleteId(eq.id); }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modais */}
      {editingEq && editingEq !== 'new' && (
        <EditEqModal
          eq={editingEq}
          onClose={() => setEditingEq(null)}
          onSave={(updated, saudeChanged, locChanged) => {
            if (saudeChanged) updateSaude(updated.id, updated.status_saude, updated.descricao_dano, null, 'Operador');
            if (locChanged) moverEquipamento(updated.id, updated.localizacao_atual, updated.justificativa_mov, 'Operador');
            updateEquipamento(updated);
            setEditingEq(null);
            setToast({ message: `${updated.nome_modelo} atualizado.`, type: 'success' });
          }}
          onDelete={() => { setConfirmDeleteId(editingEq.id); setEditingEq(null); }}
        />
      )}

      {editingEq === 'new' && (
        <AddEqModal
          onClose={() => setEditingEq(null)}
          addEquipamento={(eq) => {
            addEquipamento(eq, 'Operador');
            setEditingEq(null);
            setToast({ message: `${eq.nome_modelo} adicionado!`, type: 'success' });
          }}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message={`Excluir "${equipamentos.find(x => x.id === confirmDeleteId)?.nome_modelo}" (${confirmDeleteId})? Ação registrada na auditoria.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// Modal de Adicionar (mesma estrutura anterior, sem mudanças)
function AddEqModal({ onClose, addEquipamento }) {
  const [f, setF] = useState({
    id: '', nome_modelo: '', categoria: '', localizacao_atual: 'C01',
    status_saude: '🟢', descricao_dano: '', foto_equipamento: '',
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  function save() {
    if (!f.id.trim() || !f.nome_modelo.trim() || !f.categoria) {
      alert('ID, Modelo e Categoria são obrigatórios.');
      return;
    }
    addEquipamento({ ...f, id: f.id.toUpperCase().replace(/\s/g, '-') });
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Novo Equipamento</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID *</label>
              <input className="form-input" value={f.id} placeholder="CAM-04"
                onChange={e => setF(p => ({ ...p, id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria *</label>
              <select className="form-input" value={f.categoria}
                onChange={e => setF(p => ({ ...p, categoria: e.target.value }))}>
                <option value="">Selecionar...</option>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Modelo / Nome *</label>
            <input className="form-input" value={f.nome_modelo} placeholder="Ex: Sony FX3"
              onChange={e => setF(p => ({ ...p, nome_modelo: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Casa Base</label>
              <select className="form-input" value={f.localizacao_atual}
                onChange={e => setF(p => ({ ...p, localizacao_atual: e.target.value }))}>
                {Object.keys(CASAS).map(k => <option key={k} value={k}>{CASAS[k].nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status Inicial</label>
              <select className="form-input" value={f.status_saude}
                onChange={e => setF(p => ({ ...p, status_saude: e.target.value }))}>
                <option value="🟢">🟢 Operante</option>
                <option value="🟡">🟡 Avariado</option>
                <option value="🔴">🔴 Inoperante</option>
              </select>
            </div>
          </div>
          {f.status_saude !== '🟢' && (
            <div className="form-group">
              <label className="form-label">Descrição do Problema</label>
              <textarea className="form-input" rows={3} value={f.descricao_dano}
                onChange={e => setF(p => ({ ...p, descricao_dano: e.target.value }))}
                placeholder="Descreva o problema..." />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Foto do Equipamento</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Upload de Foto
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto_equipamento && (
              <img src={f.foto_equipamento} alt="" style={{
                marginTop: 8, maxWidth: '100%', maxHeight: 140,
                borderRadius: 8, objectFit: 'cover', display: 'block',
              }} />
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={save}>
            <Package size={14}/> Adicionar
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal de Editar (sem mudanças estruturais, apenas garantir que foto não tem emoji)
function EditEqModal({ eq, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    ...eq,
    descricao_dano: eq.descricao_dano || '',
    justificativa_mov: '',
    foto_equipamento: eq.foto_equipamento || '',
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const saudeChanged = f.status_saude !== eq.status_saude || f.descricao_dano !== (eq.descricao_dano || '');
  const locChanged = f.localizacao_atual !== eq.localizacao_atual;

  function save() {
    if (!f.nome_modelo.trim()) { alert('Nome do modelo é obrigatório.'); return; }
    if (f.status_saude !== '🟢' && !f.descricao_dano.trim()) {
      alert('Descreva o problema para status avariado ou inoperante.');
      return;
    }
    if (locChanged && !f.justificativa_mov.trim()) {
      alert('Justificativa obrigatória para movimentação manual.');
      return;
    }
    onSave(f, saudeChanged, locChanged);
  }

  const sConf = SAUDE_CONFIG[f.status_saude] || SAUDE_CONFIG['⚪'];

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <code style={{
              background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)',
              padding: '3px 8px', borderRadius: 6, fontSize: 13, fontWeight: 700,
            }}>{eq.id}</code>
            <h3 style={{ fontSize: 15 }}>{eq.nome_modelo}</h3>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            background: sConf.bg, border: `1px solid ${sConf.border}`,
            borderRadius: 10, marginBottom: 20,
          }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: sConf.dot, boxShadow: `0 0 8px ${sConf.dot}`, flexShrink: 0 }} />
            <span style={{ color: sConf.color, fontWeight: 700, fontSize: 13 }}>Status: {sConf.label}</span>
            <span style={{ color: 'var(--text3)', fontSize: 12, marginLeft: 'auto' }}>
              Em: {CASAS[eq.localizacao_atual]?.nome || eq.localizacao_atual}
            </span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Modelo</label>
              <input className="form-input" value={f.nome_modelo}
                onChange={e => setF(p => ({...p, nome_modelo: e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={f.categoria}
                onChange={e => setF(p => ({...p, categoria: e.target.value}))}>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Status de Saúde</label>
            <select className="form-input" value={f.status_saude}
              onChange={e => setF(p => ({...p, status_saude: e.target.value}))}>
              <option value="🟢">🟢 Operante</option>
              <option value="🟡">🟡 Avariado</option>
              <option value="🔴">🔴 Inoperante</option>
            </select>
          </div>

          {f.status_saude !== '🟢' && (
            <div className="form-group">
              <label className="form-label">Descrição do Problema *</label>
              <textarea className="form-input" rows={3} value={f.descricao_dano}
                onChange={e => setF(p => ({...p, descricao_dano: e.target.value}))}
                placeholder="Descreva o problema..." />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Local Atual</label>
            <select className="form-input" value={f.localizacao_atual}
              onChange={e => setF(p => ({...p, localizacao_atual: e.target.value}))}>
              {Object.keys(CASAS).map(k => <option key={k} value={k}>{CASAS[k].nome}</option>)}
            </select>
          </div>

          {locChanged && (
            <div className="form-group">
              <label className="form-label">Justificativa da Movimentação *</label>
              <input className="form-input" value={f.justificativa_mov}
                onChange={e => setF(p => ({...p, justificativa_mov: e.target.value}))}
                placeholder="Ex: Empréstimo temporário" />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Foto do Equipamento</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Alterar Foto
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto_equipamento && (
              <div style={{ marginTop: 8, position: 'relative', display: 'inline-block' }}>
                <img src={f.foto_equipamento} alt="" style={{
                  maxWidth: '100%', maxHeight: 140, borderRadius: 8,
                  objectFit: 'cover', display: 'block',
                }} />
                <button onClick={() => setF(p => ({...p, foto_equipamento: ''}))}
                  className="btn btn-ghost btn-sm btn-icon"
                  style={{
                    position: 'absolute', top: 4, right: 4,
                    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                  }}>
                  <X size={12}/>
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button className="btn btn-danger" onClick={onDelete}>
            <Trash2 size={14}/> Excluir
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\modules\ProfissionaisApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { CASAS } from '../data/initialData';
import { Plus, X, Trash2, Camera } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';

export default function ProfissionaisApp() {
  const { profissionais, addProfissional, updateProfissional, removeProfissional } = useStore();
  const [editing, setEditing] = useState(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const p = profissionais.find(x => x.id === confirmDeleteId);
    removeProfissional(confirmDeleteId, 'Exclusão confirmada pelo operador', 'Operador');
    setConfirmDeleteId(null);
    setEditing(null);
    setToast({ message: `${p?.nome} foi removido do sistema.`, type: 'success' });
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Profissionais</h2>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={14} /> Novo
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
        {profissionais.map(p => (
          <div key={p.id} className="card" style={{ cursor: 'pointer', transition: 'all 0.2s', borderTop: `4px solid ${p.cor}` }} onClick={() => setEditing(p)}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: `${p.cor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 700, color: p.cor, overflow: 'hidden' }}>
                {p.foto_perfil ? <img src={p.foto_perfil} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : p.nome[0]}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>{p.nome}</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.cargo}</div>
              </div>
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <span className="badge" style={{ background: p.casa_base === 'C01' ? 'rgba(255,0,127,0.1)' : 'rgba(0,127,255,0.1)', color: p.casa_base === 'C01' ? 'var(--pink)' : 'var(--blue)' }}>
                {CASAS[p.casa_base]?.nome}
              </span>
              {p.idade && <span className="badge badge-gray">{p.idade} anos</span>}
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ProfModal
          prof={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(data) => {
            if (editing === 'new') addProfissional(data);
            else updateProfissional(data);
            setEditing(null);
          }}
          onDelete={() => setConfirmDeleteId(editing.id)}
        />
      )}
      {confirmDeleteId && (
        <ConfirmModal
          message={`Você tem certeza que deseja excluir ${profissionais.find(x=>x.id===confirmDeleteId)?.nome}? Esta ação ficará registrada na Auditoria.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}

function ProfModal({ prof, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    id:                 prof?.id || `prof-${Date.now()}`,
    nome:               prof?.nome || '',
    nome_completo:      prof?.nome_completo || '',
    cargo:              prof?.cargo || '',
    casa_base:          prof?.casa_base || 'C01',
    cor:                prof?.cor || '#FF007F',
    idade:              prof?.idade || '',
    local_onde_mora:    prof?.local_onde_mora || '',
    descricao_biografica: prof?.descricao_biografica || '',
    foto_perfil:        prof?.foto_perfil || null,
  });

  // Fechar no ESC
  React.useEffect(() => {
    const handleEsc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_perfil: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.nome || !f.cargo) { alert('Nome e Cargo são obrigatórios.'); return; }
    onSave(f);
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{prof ? 'Editar Profissional' : 'Novo Profissional'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
             <div style={{ width: 64, height: 64, borderRadius: '50%', background: `${f.cor}22`, border: `2px solid ${f.cor}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700, color: f.cor, overflow: 'hidden' }}>
              {f.foto_perfil ? <img src={f.foto_perfil} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : f.nome.charAt(0) || '?'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content' }}>
                <Camera size={14} /> Foto
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
              </label>
              <input type="color" value={f.cor} onChange={e => setF(p => ({ ...p, cor: e.target.value }))} style={{ border: 'none', background: 'none', width: 30, height: 30, cursor: 'pointer' }} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group"><label className="form-label">Nome *</label><input className="form-input" value={f.nome} onChange={e=>setF(p=>({...p,nome:e.target.value}))}/></div>
            <div className="form-group"><label className="form-label">Idade</label><input className="form-input" type="number" value={f.idade} onChange={e=>setF(p=>({...p,idade:e.target.value}))}/></div>
          </div>
          
          <div className="form-group"><label className="form-label">Nome Completo</label><input className="form-input" value={f.nome_completo} onChange={e=>setF(p=>({...p,nome_completo:e.target.value}))}/></div>

          <div className="form-row">
            <div className="form-group"><label className="form-label">Cargo *</label><input className="form-input" value={f.cargo} onChange={e=>setF(p=>({...p,cargo:e.target.value}))}/></div>
            <div className="form-group"><label className="form-label">Casa Base</label>
              <select className="form-input" value={f.casa_base} onChange={e=>setF(p=>({...p,casa_base:e.target.value}))}>
                <option value="C01">Casa 01</option><option value="C02">Casa 02</option>
              </select>
            </div>
          </div>

          <div className="form-group"><label className="form-label">Endereço</label><input className="form-input" value={f.local_onde_mora} onChange={e=>setF(p=>({...p,local_onde_mora:e.target.value}))}/></div>

          <div className="form-group"><label className="form-label">Biografa Técnica</label>
            <textarea className="form-input" rows={4} value={f.descricao_biografica} onChange={e=>setF(p=>({...p,descricao_biografica:e.target.value}))} />
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {prof ? (
            <button className="btn btn-danger" onClick={onDelete}><Trash2 size={14}/> Excluir</button>
          ) : <div/>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\modules\TeatrosApp.jsx
import React, { useState, useCallback, useRef } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
  DirectionsRenderer,
} from '@react-google-maps/api';
import useStore from '../store/useStore';
import { Plus, X, ExternalLink, Trash2, MapPin, Navigation, Car, Clock, Edit3, ChevronDown, Home } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { MAPS_API_KEY, CASAS_COORDS, PROFISSIONAIS_CASA2 } from '../config/maps';
import { useRouteInfo } from '../hooks/useRouteInfo';

const LIBRARIES = ['places'];
const MAP_STYLE_DARK = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8e8ea0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d3d5c' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d0d1a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

export default function TeatrosApp() {
  const { teatros, profissionais, addTeatro, updateTeatro, removeTeatro } = useStore();
  const [editing, setEditing] = useState(null);
  const [selectedTeatro, setSelectedTeatro] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('mapa'); // 'mapa' | 'lista'
  const [directions, setDirections] = useState(null);
  const [rotaAtiva, setRotaAtiva] = useState(null); // { casaId, teatro }
  const mapRef = useRef(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY,
    libraries: LIBRARIES,
  });

  function handleDeleteRequest(id) {
    setConfirmDeleteId(id);
    setEditing(null);
    setSelectedTeatro(null);
  }

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const t = teatros.find(x => x.id === confirmDeleteId);
    removeTeatro(confirmDeleteId, 'Exclusão confirmada', 'Operador');
    setConfirmDeleteId(null);
    setToast({ message: `${t?.apelido} removido.`, type: 'success' });
  }

  function calcularRota(casaId, teatro) {
    if (!window.google) return;
    const casa = CASAS_COORDS[casaId];
    const service = new window.google.maps.DirectionsService();
    service.route(
      {
        origin: casa.endereco,
        destination: teatro.endereco,
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: window.google.maps.TrafficModel.BEST_GUESS,
        },
      },
      (result, status) => {
        if (status === 'OK') {
          setDirections(result);
          setRotaAtiva({ casaId, teatro });
        }
      }
    );
  }

  function limparRota() {
    setDirections(null);
    setRotaAtiva(null);
  }

  function focusTeatro(t) {
    setSelectedTeatro(t);
    limparRota();
    setActiveTab('mapa');
    if (mapRef.current) {
      mapRef.current.panTo({ lat: t.lat, lng: t.lng });
      mapRef.current.setZoom(15);
    }
  }

  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  // Centro do mapa: SP
  const mapCenter = { lat: -23.5505, lng: -46.6333 };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Header */}
      <div className="flex-between" style={{ marginBottom: 16, flexShrink: 0 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Teatros & Locais</h2>
        <div className="flex-gap">
          {/* Tabs */}
          <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 3 }}>
            {[{ id: 'mapa', label: '🗺️ Mapa' }, { id: 'lista', label: '📋 Lista' }].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 14px', borderRadius: 8, border: 'none',
                  background: activeTab === tab.id ? 'var(--surface2)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--text)' : 'var(--text2)',
                  cursor: 'pointer', fontSize: 12, fontWeight: 600,
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={14}/> Novo Local
          </button>
        </div>
      </div>

      {/* TAB: MAPA */}
      {activeTab === 'mapa' && (
        <div style={{ flex: 1, display: 'flex', gap: 16, overflow: 'hidden', minHeight: 0 }}>

          {/* Painel lateral esquerdo */}
          <div style={{
            width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column',
            gap: 10, overflowY: 'auto',
          }}>

            {/* Casas (origens) */}
            <div style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 12, padding: 14,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10 }}>
                Bases de Saída
              </div>
              {Object.entries(CASAS_COORDS).map(([id, casa]) => (
                <div key={id} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 0',
                  borderBottom: id === 'C01' ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: casa.cor, boxShadow: `0 0 8px ${casa.cor}`, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{casa.nome}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', lineHeight: 1.4 }}>{casa.endereco}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Teatros */}
            {teatros.map(t => (
              <TeatroCard
                key={t.id}
                teatro={t}
                isSelected={selectedTeatro?.id === t.id}
                rotaAtiva={rotaAtiva}
                onSelect={() => focusTeatro(t)}
                onRota={(casaId) => calcularRota(casaId, t)}
                onLimparRota={limparRota}
                onEdit={() => setEditing(t)}
                onDelete={() => handleDeleteRequest(t.id)}
                profissionais={profissionais}
              />
            ))}

            {teatros.length === 0 && (
              <div style={{ textAlign: 'center', padding: 30, color: 'var(--text3)', fontSize: 13 }}>
                Nenhum teatro cadastrado.<br/>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => setEditing('new')}>
                  <Plus size={12}/> Adicionar
                </button>
              </div>
            )}
          </div>

          {/* Mapa */}
          <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', position: 'relative', minHeight: 0 }}>
            {loadError && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12, color: 'var(--text2)', padding: 20 }}>
                <span style={{ fontSize: 40 }}>🗺️</span>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Erro ao carregar o Google Maps.</span>
                <span style={{ fontSize: 13, color: 'var(--text3)', textAlign: 'center', maxWidth: 400, lineHeight: 1.5 }}>
                  Verifique se a chave de API é válida e se as APIs <b>Maps JavaScript, Places e Directions</b> estão ativadas no Google Cloud Console.<br/><br/>
                  Se estiver usando restrição de <b>HTTP referrer</b>, certifique-se de que a origem atual ({window.location.origin}) está permitida.
                </span>
              </div>
            )}

            {!isLoaded && !loadError && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', flexDirection: 'column', gap: 10 }}>
                <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--pink)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                Carregando mapa...
              </div>
            )}

            {isLoaded && !loadError && (
              <GoogleMap
                mapContainerStyle={{ width: '100%', height: '100%' }}
                center={mapCenter}
                zoom={12}
                onLoad={onMapLoad}
                options={{
                  styles: MAP_STYLE_DARK,
                  disableDefaultUI: false,
                  zoomControl: true,
                  streetViewControl: true,
                  fullscreenControl: true,
                  mapTypeControl: false,
                }}
              >
                {/* Marcadores das Casas */}
                {Object.entries(CASAS_COORDS).map(([id, casa]) => (
                  <Marker
                    key={id}
                    position={{ lat: casa.lat, lng: casa.lng }}
                    label={{ text: id === 'C01' ? 'C1' : 'C2', color: '#fff', fontWeight: 'bold', fontSize: '11px' }}
                    icon={{
                      path: window.google.maps.SymbolPath.CIRCLE,
                      scale: 14,
                      fillColor: casa.cor,
                      fillOpacity: 1,
                      strokeColor: '#fff',
                      strokeWeight: 2,
                    }}
                  />
                ))}

                {/* Marcadores dos Teatros */}
                {teatros.map(t => (
                  <Marker
                    key={t.id}
                    position={{ lat: t.lat, lng: t.lng }}
                    onClick={() => focusTeatro(t)}
                    icon={{
                      path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                      scale: 7,
                      fillColor: selectedTeatro?.id === t.id ? '#FFD700' : '#FF007F',
                      fillOpacity: 1,
                      strokeColor: '#fff',
                      strokeWeight: 1.5,
                    }}
                  />
                ))}

                {/* InfoWindow do teatro selecionado */}
                {selectedTeatro && !directions && (
                  <InfoWindow
                    position={{ lat: selectedTeatro.lat, lng: selectedTeatro.lng }}
                    onCloseClick={() => setSelectedTeatro(null)}
                  >
                    <div style={{ background: '#1a1a2e', padding: 12, minWidth: 200, color: '#fff', fontFamily: 'Inter, sans-serif' }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{selectedTeatro.apelido}</div>
                      <div style={{ fontSize: 11, color: '#aaa', marginBottom: 10 }}>{selectedTeatro.endereco}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => calcularRota('C01', selectedTeatro)}
                          style={{ flex: 1, padding: '6px 8px', background: 'rgba(255,0,127,0.2)', border: '1px solid rgba(255,0,127,0.4)', borderRadius: 6, color: '#FF007F', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                        >
                          📍 Casa 01
                        </button>
                        <button
                          onClick={() => calcularRota('C02', selectedTeatro)}
                          style={{ flex: 1, padding: '6px 8px', background: 'rgba(0,127,255,0.2)', border: '1px solid rgba(0,127,255,0.4)', borderRadius: 6, color: '#007FFF', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                        >
                          📍 Casa 02
                        </button>
                      </div>
                    </div>
                  </InfoWindow>
                )}

                {/* Rota */}
                {directions && (
                  <DirectionsRenderer
                    directions={directions}
                    options={{
                      suppressMarkers: false,
                      polylineOptions: {
                        strokeColor: rotaAtiva?.casaId === 'C01' ? '#FF007F' : '#007FFF',
                        strokeWeight: 4,
                        strokeOpacity: 0.85,
                      },
                    }}
                  />
                )}
              </GoogleMap>
            )}

            {/* Badge rota ativa */}
            {rotaAtiva && directions && (
              <div style={{
                position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)',
                border: `1px solid ${CASAS_COORDS[rotaAtiva.casaId].cor}40`,
                borderRadius: 20, padding: '6px 16px',
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 12, fontWeight: 600, color: CASAS_COORDS[rotaAtiva.casaId].cor,
              }}>
                <Navigation size={12}/>
                {CASAS_COORDS[rotaAtiva.casaId].nome} → {rotaAtiva.teatro.apelido}
                <button onClick={limparRota} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 0, marginLeft: 4 }}>
                  <X size={12}/>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LISTA */}
      {activeTab === 'lista' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {teatros.map(t => (
              <div key={t.id} style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 16, overflow: 'hidden', transition: 'border-color 0.2s',
              }}>
                <div style={{
                  width: '100%', height: 130,
                  background: t.foto ? 'transparent' : 'linear-gradient(135deg, rgba(255,0,127,0.08), rgba(0,127,255,0.08))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                }}>
                  {t.foto
                    ? <img src={t.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 48, opacity: 0.3 }}>🏛️</span>
                  }
                  <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700, color: 'var(--text2)' }}>
                    {t.id}
                  </div>
                  <button onClick={() => setEditing(t)} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}>
                    <Edit3 size={11}/> Editar
                  </button>
                </div>
                <div style={{ padding: 14 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{t.apelido}</h4>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5, marginBottom: 12 }}>
                    <MapPin size={11} color="var(--text3)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <p style={{ fontSize: 11, color: 'var(--text2)', lineHeight: 1.5, margin: 0 }}>{t.endereco}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.endereco)}`} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 11, color: 'var(--blue)', textDecoration: 'none', fontWeight: 600, padding: '7px 10px', borderRadius: 7, background: 'rgba(0,127,255,0.08)', border: '1px solid rgba(0,127,255,0.2)' }}>
                      <ExternalLink size={11}/> Maps
                    </a>
                    <button onClick={() => focusTeatro(t)} style={{ flex: 1, padding: '7px 10px', borderRadius: 7, background: 'rgba(255,0,127,0.08)', border: '1px solid rgba(255,0,127,0.2)', color: 'var(--pink)', cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <Navigation size={11}/> Ver no mapa
                    </button>
                    <button onClick={() => handleDeleteRequest(t.id)} style={{ padding: '7px 10px', borderRadius: 7, background: 'rgba(255,70,70,0.08)', border: '1px solid rgba(255,70,70,0.2)', color: '#ff5050', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <Trash2 size={12}/>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modais */}
      {editing && (
        <TeatroModal
          teatro={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={data => {
            editing === 'new' ? addTeatro(data) : updateTeatro(data);
            setEditing(null);
            setToast({ message: `${data.apelido} salvo!`, type: 'success' });
          }}
          onDelete={handleDeleteRequest}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message={`Excluir "${teatros.find(x => x.id === confirmDeleteId)?.apelido}"? Esta ação é registrada na auditoria.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// ── Card de teatro no painel lateral do mapa ──────────────────
function TeatroCard({ teatro, isSelected, rotaAtiva, onSelect, onRota, onLimparRota, onEdit, onDelete, profissionais }) {
  const [expanded, setExpanded] = useState(false);
  const { routeData: rotaC01, loading: loadC01 } = useRouteInfo(
    expanded ? CASAS_COORDS.C01.endereco : null,
    expanded ? teatro.endereco : null
  );
  const { routeData: rotaC02, loading: loadC02 } = useRouteInfo(
    expanded ? CASAS_COORDS.C02.endereco : null,
    expanded ? teatro.endereco : null
  );

  const profC01 = profissionais.filter(p => !PROFISSIONAIS_CASA2.includes(p.id));
  const profC02 = profissionais.filter(p => PROFISSIONAIS_CASA2.includes(p.id));

  const estaRotando = rotaAtiva?.teatro?.id === teatro.id;

  return (
    <div style={{
      background: isSelected ? 'rgba(255,0,127,0.06)' : 'var(--surface)',
      border: `1px solid ${isSelected ? 'rgba(255,0,127,0.3)' : 'var(--border)'}`,
      borderRadius: 12,
      overflow: 'hidden',
      transition: 'all 0.2s',
    }}>
      {/* Cabeçalho */}
      <div style={{ padding: '12px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }} onClick={onSelect}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{teatro.apelido}</div>
          <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{teatro.id}</div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); setExpanded(!expanded); }}
          style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 4, display: 'flex' }}
        >
          <ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
        </button>
      </div>

      {/* Detalhes expandidos */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Rota C01 */}
          <RouteInfoCard
            casaId="C01"
            casa={CASAS_COORDS.C01}
            routeData={rotaC01}
            loading={loadC01}
            profissionais={profC01}
            isActive={rotaAtiva?.casaId === 'C01' && estaRotando}
            onShowRoute={() => estaRotando && rotaAtiva?.casaId === 'C01' ? onLimparRota() : onRota('C01')}
          />

          {/* Rota C02 */}
          <RouteInfoCard
            casaId="C02"
            casa={CASAS_COORDS.C02}
            routeData={rotaC02}
            loading={loadC02}
            profissionais={profC02}
            isActive={rotaAtiva?.casaId === 'C02' && estaRotando}
            onShowRoute={() => estaRotando && rotaAtiva?.casaId === 'C02' ? onLimparRota() : onRota('C02')}
          />

          {/* Ações */}
          <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
            <button onClick={onEdit} style={{ flex: 1, padding: '7px 10px', borderRadius: 8, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text2)', cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Edit3 size={11}/> Editar
            </button>
            <button onClick={onDelete} style={{ padding: '7px 10px', borderRadius: 8, background: 'rgba(255,70,70,0.08)', border: '1px solid rgba(255,70,70,0.2)', color: '#ff5050', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <Trash2 size={12}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Card de rota (C01 ou C02) ─────────────────────────────────
function RouteInfoCard({ casaId, casa, routeData, loading, profissionais, isActive, onShowRoute }) {
  return (
    <div style={{
      background: isActive ? `${casa.cor}12` : 'rgba(255,255,255,0.02)',
      border: `1px solid ${isActive ? `${casa.cor}40` : 'var(--border)'}`,
      borderRadius: 10, padding: 10,
      transition: 'all 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: casa.cor, boxShadow: `0 0 6px ${casa.cor}` }} />
        <span style={{ fontSize: 12, fontWeight: 700, color: casa.cor }}>{casa.nome}</span>
      </div>

      {/* Profissionais desta casa */}
      {profissionais.length > 0 && (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
          {profissionais.map(p => (
            <span key={p.id} style={{
              fontSize: 10, fontWeight: 600,
              background: `${p.cor}18`, border: `1px solid ${p.cor}30`,
              color: p.cor, padding: '2px 7px', borderRadius: 10,
            }}>
              {p.nome}
            </span>
          ))}
        </div>
      )}

      {/* Dados da rota */}
      {loading && (
        <div style={{ fontSize: 11, color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, border: '2px solid var(--border)', borderTopColor: casa.cor, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Calculando com trânsito...
        </div>
      )}

      {routeData && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={11} color="var(--text3)" />
              <span style={{ fontSize: 12, fontWeight: 700 }}>{routeData.duracao}</span>
              {routeData.duracao !== routeData.duracaoSemTrafico && (
                <span style={{ fontSize: 10, color: '#FFD700' }}>com trânsito</span>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{routeData.distancia}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Car size={11} color="var(--text3)" />
            <span style={{ fontSize: 11, color: 'var(--text2)' }}>
              Uber estimado: <strong style={{ color: 'var(--green)' }}>R$ {routeData.uberMin}–{routeData.uberMax}</strong>
            </span>
          </div>
        </div>
      )}

      <button
        onClick={onShowRoute}
        style={{
          marginTop: 8, width: '100%', padding: '6px 10px',
          borderRadius: 7, border: `1px solid ${casa.cor}40`,
          background: isActive ? `${casa.cor}20` : 'transparent',
          color: casa.cor, cursor: 'pointer', fontSize: 11, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
          transition: 'all 0.15s',
        }}
      >
        <Navigation size={11}/>
        {isActive ? 'Limpar rota' : 'Ver rota no mapa'}
      </button>
    </div>
  );
}

// ── Modal de edição/criação de teatro ─────────────────────────
function TeatroModal({ teatro, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    id: teatro?.id || '',
    apelido: teatro?.apelido || '',
    endereco: teatro?.endereco || '',
    lat: teatro?.lat || -23.5505,
    lng: teatro?.lng || -46.6333,
    foto: teatro?.foto || null,
  });

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  function save() {
    if (!f.id.trim() || !f.apelido.trim() || !f.endereco.trim()) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }
    onSave({ ...f, id: f.id.toUpperCase().replace(/\s/g, '') });
  }

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto: ev.target.result }));
    reader.readAsDataURL(file);
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{teatro ? 'Editar Local' : 'Novo Local'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Sigla (ID) *</label>
              <input className="form-input" value={f.id} placeholder="Ex: TAL"
                onChange={e => setF(p => ({ ...p, id: e.target.value.toUpperCase() }))}
                disabled={!!teatro} style={teatro ? { opacity: 0.5 } : {}} />
            </div>
            <div className="form-group">
              <label className="form-label">Apelido *</label>
              <input className="form-input" value={f.apelido} placeholder="Ex: Teatro Alfa"
                onChange={e => setF(p => ({ ...p, apelido: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Endereço Completo * <span style={{ color: 'var(--text3)', fontSize: 10, textTransform: 'none' }}>(usado para calcular rotas)</span></label>
            <input className="form-input" value={f.endereco}
              placeholder="Rua, número - Bairro, São Paulo - SP"
              onChange={e => setF(p => ({ ...p, endereco: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input className="form-input" type="number" step="0.0001" value={f.lat}
                onChange={e => setF(p => ({ ...p, lat: parseFloat(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input className="form-input" type="number" step="0.0001" value={f.lng}
                onChange={e => setF(p => ({ ...p, lng: parseFloat(e.target.value) }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Foto da Fachada</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Upload
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto && <img src={f.foto} alt="" style={{ marginTop: 8, maxWidth: '100%', maxHeight: 140, borderRadius: 8, objectFit: 'cover', display: 'block' }} />}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {teatro ? (
            <button className="btn btn-danger" onClick={() => { onDelete(teatro.id); onClose(); }}>
              <Trash2 size={14}/> Excluir
            </button>
          ) : <div />}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>
              {teatro ? 'Salvar Alterações' : 'Adicionar Local'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\pages\Agenda.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import NovoShowModal from '../components/NovoShowModal';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function daysInMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export default function Agenda() {
  const { shows, teatros } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = startOfMonth(currentDate).getDay();
  const totalDays = daysInMonth(currentDate);
  const today = new Date();

  function prevMonth() { setCurrentDate(new Date(year, month - 1, 1)); }
  function nextMonth() { setCurrentDate(new Date(year, month + 1, 1)); }

  function getShowsForDay(day) {
    const d = new Date(year, month, day);
    return shows.filter(s => {
      const inicio = new Date(s.data_inicio);
      return inicio.getFullYear() === d.getFullYear() &&
        inicio.getMonth() === d.getMonth() &&
        inicio.getDate() === d.getDate();
    });
  }

  const statusColor = {
    'Agendado': { bg: 'rgba(255,215,0,0.2)', color: 'var(--yellow)' },
    'Em Show': { bg: 'rgba(57,255,20,0.2)', color: 'var(--green)' },
    'Finalizado': { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-2)' },
  };

  // Build grid
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const selectedShows = selectedDay ? getShowsForDay(selectedDay) : [];

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Agenda</h2>
            <p>Calendário de shows e filmagens</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Nova Filmagem
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Month Nav */}
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <button className="btn btn-ghost btn-icon" onClick={prevMonth}><ChevronLeft size={16} /></button>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            {currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={nextMonth}><ChevronRight size={16} /></button>
        </div>

        {/* Calendar */}
        <div className="calendar-grid">
          {DIAS.map(d => (
            <div key={d} className="calendar-day-header">{d}</div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} className="calendar-day other-month" />;
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
            const dayShows = getShowsForDay(day);
            return (
              <div
                key={day}
                className={`calendar-day ${isToday ? 'today' : ''} ${selectedDay === day ? 'selected' : ''}`}
                onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                style={selectedDay === day ? { background: 'rgba(255,0,127,0.08)' } : {}}
              >
                <div className="calendar-day-num">{day}</div>
                {dayShows.map(s => {
                  const sc = statusColor[s.status] || statusColor['Agendado'];
                  return (
                    <div
                      key={s.id}
                      className="calendar-event"
                      style={{ background: sc.bg, color: sc.color }}
                    >
                      {s.nome}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Day detail */}
        {selectedDay && (
          <div style={{ marginTop: 24 }}>
            <div className="section-title">
              {selectedDay} de {currentDate.toLocaleDateString('pt-BR', { month: 'long' })}
              {selectedShows.length === 0 && ' — Nenhum show'}
            </div>
            {selectedShows.map(s => {
              const teatro = teatros.find(t => t.id === s.local_id);
              const sc = statusColor[s.status] || statusColor['Agendado'];
              return (
                <div key={s.id} style={{
                  padding: '16px', borderRadius: 12,
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  marginBottom: 8,
                }}>
                  <div className="flex-between">
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{s.nome}</div>
                    <span className="badge" style={{ background: sc.bg, color: sc.color }}>{s.status}</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-2)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <span>📍 {teatro?.apelido || s.local_id}</span>
                    <span>🕐 {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {new Date(s.data_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    <span>🎒 {s.equipamentos.length} equipamentos</span>
                    <span>🏠 Retorno: {s.retorno_casa}</span>
                  </div>
                  {s.link_backup && (
                    <a href={s.link_backup} target="_blank" rel="noreferrer"
                      style={{ display: 'inline-block', marginTop: 8, fontSize: 12, color: 'var(--blue)' }}>
                      🔗 Link de Backup
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && <NovoShowModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

`

`jsx
// File: src\pages\Auditoria.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search } from 'lucide-react';

const ACAO_COLORS = {
  'CADASTRO':          { bg: 'rgba(0,127,255,0.12)',   color: 'var(--blue)' },
  'SAÍDA SHOW':        { bg: 'rgba(255,215,0,0.12)',    color: 'var(--yellow)' },
  'RETORNO AUTO':      { bg: 'rgba(57,255,20,0.1)',     color: 'var(--green)' },
  'LIBERAÇÃO MANUAL':  { bg: 'rgba(57,255,20,0.1)',     color: 'var(--green)' },
  'MOVIMENTAÇÃO':      { bg: 'rgba(255,0,127,0.12)',    color: 'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE': { bg: 'rgba(255,50,50,0.1)',     color: '#ff5050' },
};

export default function Auditoria() {
  const { auditoria } = useApp();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');

  const acoes = [...new Set(auditoria.map(a => a.acao))];

  const filtered = [...auditoria]
    .reverse()
    .filter(a => {
      if (filterAcao && a.acao !== filterAcao) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          a.item?.toLowerCase().includes(s) ||
          a.autor?.toLowerCase().includes(s) ||
          a.justificativa?.toLowerCase().includes(s) ||
          a.acao?.toLowerCase().includes(s)
        );
      }
      return true;
    });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Auditoria</h2>
          <p>Log imutável de todas as ações do sistema · {auditoria.length} registros</p>
        </div>
      </div>

      <div className="page-content">
        <div className="toolbar">
          <div className="search-input" style={{ flex: 2 }}>
            <Search size={14} color="var(--text-3)" />
            <input placeholder="Buscar por item, autor, ação..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 180 }} value={filterAcao}
            onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {filtered.map((entry, i) => {
            const ac = ACAO_COLORS[entry.acao] || { bg: 'rgba(255,255,255,0.04)', color: 'var(--text-2)' };
            return (
              <div key={entry.id} style={{
                display: 'grid',
                gridTemplateColumns: '160px auto 1fr auto',
                gap: 16,
                padding: '12px 16px',
                borderRadius: i === 0 ? '12px 12px 0 0' : i === filtered.length - 1 ? '0 0 12px 12px' : 0,
                background: 'var(--surface)',
                borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                alignItems: 'center',
              }}>
                {/* Timestamp */}
                <div style={{ fontSize: 11, color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
                  <div>{new Date(entry.timestamp).toLocaleDateString('pt-BR')}</div>
                  <div>{new Date(entry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
                </div>

                {/* Ação */}
                <span className="badge" style={{ background: ac.bg, color: ac.color, whiteSpace: 'nowrap' }}>
                  {entry.acao}
                </span>

                {/* Detalhes */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>
                    <code style={{ color: 'var(--text-2)', fontSize: 12 }}>{entry.item}</code>
                    {entry.origem && entry.destino && (
                      <span style={{ color: 'var(--text-3)', margin: '0 6px', fontSize: 12 }}>
                        {entry.origem} → {entry.destino}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                    {entry.justificativa}
                  </div>
                </div>

                {/* Autor */}
                <div style={{ fontSize: 11, color: 'var(--text-2)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ fontWeight: 600 }}>{entry.autor}</div>
                  <div style={{ color: 'var(--text-3)' }}>#{entry.id.slice(0, 8)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-3)', fontSize: 14 }}>
            Nenhum registro encontrado.
          </div>
        )}
      </div>
    </div>
  );
}

`

`jsx
// File: src\pages\Dashboard.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CASAS, PROFISSIONAIS } from '../data/initialData';
import { AlertTriangle, Zap, CheckCircle2, Clock, Package, Film, MapPin } from 'lucide-react';
import NovoShowModal from '../components/NovoShowModal';

export default function Dashboard() {
  const { equipamentos, shows, teatros, liberarShow } = useApp();
  const [showModal, setShowModal] = useState(false);

  const agora = new Date();

  // Stats
  const totalEqs = equipamentos.filter(e => e.status_saude !== '⚪').length;
  const emC01 = equipamentos.filter(e => e.localizacao_atual === 'C01' && e.status_saude !== '⚪').length;
  const emC02 = equipamentos.filter(e => e.localizacao_atual === 'C02' && e.status_saude !== '⚪').length;
  const danificados = equipamentos.filter(e => e.status_saude === '🔴').length;
  const showsAtivos = shows.filter(s => s.status === 'Em Show').length;
  const showsAgendados = shows.filter(s => s.status === 'Agendado').length;

  // Próximos shows (24h)
  const proximasShow = shows
    .filter(s => {
      const inicio = new Date(s.data_inicio);
      return inicio > agora && (inicio - agora) < 86400000 && s.status === 'Agendado';
    })
    .sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio));

  // Conflict detection
  const conflitos = [];
  proximasShow.forEach(show => {
    const profs = show.profissionais.map(pid => PROFISSIONAIS.find(p => p.id === pid));
    const casaRetorno = show.retorno_casa;
    show.equipamentos.forEach(eqId => {
      const eq = equipamentos.find(e => e.id === eqId);
      if (eq && eq.localizacao_atual !== casaRetorno) {
        conflitos.push({
          show: show.nome,
          eq: eq.id,
          eqNome: eq.nome_modelo,
          local_atual: eq.localizacao_atual,
          local_necessario: casaRetorno,
        });
      }
    });
  });

  // Shows em show com buffer expirado
  const showsLiberaveleis = shows.filter(s => {
    if (s.status !== 'Em Show') return false;
    const fimBuffer = new Date(new Date(s.data_fim).getTime() + 3 * 3600000);
    return agora >= fimBuffer;
  });

  const STATS = [
    { label: 'Total Ativos', value: totalEqs, accent: '#FF007F', icon: Package },
    { label: 'Casa 01', value: emC01, accent: '#FF007F', icon: Package },
    { label: 'Casa 02', value: emC02, accent: '#007FFF', icon: Package },
    { label: 'Em Show', value: showsAtivos, accent: '#39FF14', icon: Film },
    { label: 'Agendados', value: showsAgendados, accent: '#FFD700', icon: Clock },
    { label: 'Danificados 🔴', value: danificados, accent: '#ff5050', icon: AlertTriangle },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Dashboard</h2>
            <p>Visão geral do ecossistema Trombiny • {agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Film size={14} /> Nova Filmagem
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Stats */}
        <div className="stats-grid">
          {STATS.map(s => {
            const Icon = s.icon;
            return (
              <div className="stat-card" key={s.label} style={{ '--accent-color': s.accent }}>
                <div className="stat-value" style={{ color: s.accent }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            );
          })}
        </div>

        {/* Conflitos */}
        {conflitos.length > 0 && (
          <div className="section">
            <div className="section-title">⚠️ Conflitos de Localização (próximas 24h)</div>
            {conflitos.map((c, i) => (
              <div className="conflict-card" key={i}>
                <div className="conflict-icon">⚠️</div>
                <div>
                  <div className="conflict-title">{c.eq} — {c.eqNome}</div>
                  <div className="conflict-desc">
                    Está em <strong>{CASAS[c.local_atual]?.nome}</strong>, mas o show <em>"{c.show}"</em> exige saída de <strong>{CASAS[c.local_necessario]?.nome}</strong>.
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Shows liberáveis */}
        {showsLiberaveleis.length > 0 && (
          <div className="section">
            <div className="section-title">✅ Buffer 3h Expirado — Pronto p/ Liberar</div>
            {showsLiberaveleis.map(s => (
              <div key={s.id} className="flex-between" style={{
                padding: '14px 16px', borderRadius: 12,
                background: 'rgba(57,255,20,0.06)', border: '1px solid rgba(57,255,20,0.2)',
                marginBottom: 8,
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.nome}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>{s.equipamentos.length} itens</div>
                </div>
                <button className="btn btn-green btn-sm" onClick={() => liberarShow({ showId: s.id, autor: 'Operador' })}>
                  <Zap size={12} /> Liberar Agora
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Próximos Shows */}
        <div className="section">
          <div className="section-title">🗓 Próximas Filmagens (24h)</div>
          {proximasShow.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '20px 0' }}>Nenhuma filmagem nas próximas 24 horas.</div>
          ) : (
            proximasShow.map(s => {
              const teatro = teatros.find(t => t.id === s.local_id);
              const inicio = new Date(s.data_inicio);
              return (
                <div key={s.id} style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  marginBottom: 8,
                }}>
                  <div className="flex-between">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{s.nome}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4, display: 'flex', gap: 12 }}>
                        <span><MapPin size={11} style={{ marginRight: 3 }} />{teatro?.apelido || s.local_id}</span>
                        <span><Clock size={11} style={{ marginRight: 3 }} />{inicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span><Package size={11} style={{ marginRight: 3 }} />{s.equipamentos.length} itens</span>
                      </div>
                    </div>
                    <span className="badge badge-yellow">Em {Math.round((inicio - agora) / 3600000)}h</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Todos os Shows */}
        <div className="section-card">
          <div className="section-card-header">
            <span className="section-card-title">Todos os Shows</span>
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Show</th>
                  <th>Local</th>
                  <th>Data</th>
                  <th>Retorno</th>
                  <th>Status</th>
                  <th>Kit</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {shows.map(s => {
                  const teatro = teatros.find(t => t.id === s.local_id);
                  const statusBadge = {
                    'Agendado': 'badge-yellow',
                    'Em Show': 'badge-green',
                    'Finalizado': 'badge-gray',
                  }[s.status] || 'badge-gray';
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.nome}</td>
                      <td className="dim">{teatro?.apelido || s.local_id}</td>
                      <td className="dim">{new Date(s.data_inicio).toLocaleDateString('pt-BR')}</td>
                      <td><span className="badge badge-blue">{CASAS[s.retorno_casa]?.nome}</span></td>
                      <td><span className={`badge ${statusBadge}`}>{s.status}</span></td>
                      <td className="dim">{s.equipamentos.length} itens</td>
                      <td>
                        {s.status === 'Em Show' && (
                          <button className="btn btn-green btn-sm"
                            onClick={() => liberarShow({ showId: s.id, autor: 'Operador' })}>
                            <Zap size={11} /> Liberar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && <NovoShowModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

`

`jsx
// File: src\pages\Inventario.jsx
import React, { useState, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { CATEGORIAS, CASAS } from '../data/initialData';
import { Plus, Search, Move, Filter } from 'lucide-react';
import SaudeModal from '../components/SaudeModal';
import MoverModal from '../components/MoverModal';
import { v4 as uuidv4 } from 'uuid';

export default function Inventario() {
  const { equipamentos, addEquipamento } = useApp();

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterCasa, setFilterCasa] = useState('');
  const [mostrarAposentados, setMostrarAposentados] = useState(false);
  const [selected, setSelected] = useState([]);
  const [lastClicked, setLastClicked] = useState(null);
  const [saudeTarget, setSaudeTarget] = useState(null);
  const [moverTarget, setMoverTarget] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const filtered = equipamentos.filter(e => {
    if (!mostrarAposentados && e.status_saude === '⚪') return false;
    if (filterCat && e.categoria !== filterCat) return false;
    if (filterCasa && e.localizacao_atual !== filterCasa) return false;
    if (search) {
      const s = search.toLowerCase();
      return e.id.toLowerCase().includes(s) || e.nome_modelo.toLowerCase().includes(s) || e.categoria.toLowerCase().includes(s);
    }
    return true;
  });

  // Shift+click range selection
  function handleRowClick(e, eq) {
    const idx = filtered.findIndex(x => x.id === eq.id);
    if (e.shiftKey && lastClicked !== null) {
      const lastIdx = filtered.findIndex(x => x.id === lastClicked);
      const [lo, hi] = [Math.min(idx, lastIdx), Math.max(idx, lastIdx)];
      const range = filtered.slice(lo, hi + 1).map(x => x.id);
      setSelected(prev => [...new Set([...prev, ...range])]);
    } else {
      setSelected(prev =>
        prev.includes(eq.id) ? prev.filter(x => x !== eq.id) : [...prev, eq.id]
      );
      setLastClicked(eq.id);
    }
  }

  const saude_cor = { '🟢': 'var(--green)', '🟡': 'var(--yellow)', '🔴': '#ff5050', '⚪': 'var(--text-3)' };

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Inventário — O Baú</h2>
            <p>Gestão de todos os equipamentos audiovisuais · Shift+Click para seleção em lote</p>
          </div>
          <div className="flex-row">
            {selected.length > 0 && (
              <span className="badge badge-pink">{selected.length} selecionados</span>
            )}
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={14} /> Novo Item
            </button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-input" style={{ flex: 2 }}>
            <Search size={14} color="var(--text-3)" />
            <input placeholder="Buscar por ID, modelo ou categoria..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 160 }} value={filterCat}
            onChange={e => setFilterCat(e.target.value)}>
            <option value="">Todas categorias</option>
            {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="form-input" style={{ width: 130 }} value={filterCasa}
            onChange={e => setFilterCasa(e.target.value)}>
            <option value="">Todas casas</option>
            {Object.entries(CASAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
          </select>
          <button
            className={`btn ${mostrarAposentados ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setMostrarAposentados(p => !p)}
            style={{ fontSize: 12 }}
          >
            ⚪ {mostrarAposentados ? 'Ocultar' : 'Mostrar'} Aposentados
          </button>
        </div>

        {/* Table */}
        <div className="section-card">
          <div className="section-card-header">
            <span className="section-card-title">
              {filtered.length} equipamentos
            </span>
            {selected.length > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => setSelected([])}>
                Limpar seleção
              </button>
            )}
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 32 }}></th>
                  <th>ID</th>
                  <th>Modelo</th>
                  <th>Categoria</th>
                  <th>Localização</th>
                  <th>Saúde</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(eq => (
                  <tr
                    key={eq.id}
                    className={selected.includes(eq.id) ? 'selected' : ''}
                    onClick={e => handleRowClick(e, eq)}
                    style={{ opacity: eq.status_saude === '⚪' ? 0.4 : 1 }}
                  >
                    <td>
                      <input type="checkbox" checked={selected.includes(eq.id)} readOnly
                        style={{ accentColor: 'var(--pink)' }} />
                    </td>
                    <td><code style={{ fontSize: 12, color: 'var(--text-2)' }}>{eq.id}</code></td>
                    <td style={{ fontWeight: 500 }}>{eq.nome_modelo}</td>
                    <td><span className="badge badge-gray">{eq.categoria}</span></td>
                    <td>
                      <span className="badge" style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.12)' : 'rgba(0,127,255,0.12)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome || eq.localizacao_atual}
                      </span>
                    </td>
                    <td>
                      <button
                        className="semaforo-btn"
                        onClick={e => { e.stopPropagation(); setSaudeTarget(eq); }}
                        title="Alterar saúde"
                        style={{ color: saude_cor[eq.status_saude] }}
                      >
                        {eq.status_saude}
                      </button>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm btn-icon"
                        onClick={() => setMoverTarget(eq)} title="Mover equipamento">
                        <Move size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {saudeTarget && <SaudeModal equipamento={saudeTarget} onClose={() => setSaudeTarget(null)} />}
      {moverTarget && <MoverModal equipamento={moverTarget} onClose={() => setMoverTarget(null)} />}
      {showAddModal && <AddEquipamentoModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

function AddEquipamentoModal({ onClose }) {
  const { addEquipamento } = useApp();
  const [form, setForm] = useState({ id: '', nome_modelo: '', categoria: '', localizacao_atual: 'C01', status_saude: '🟢' });

  function handleSave() {
    if (!form.id || !form.nome_modelo || !form.categoria) { alert('Preencha todos os campos.'); return; }
    addEquipamento({ ...form, foto_real: null }, 'Operador');
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>📦 Novo Equipamento</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID / Apelido *</label>
              <input className="form-input" placeholder="CAM-03" value={form.id}
                onChange={e => setForm(f => ({ ...f, id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria *</label>
              <select className="form-input" value={form.categoria}
                onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
                <option value="">Selecionar...</option>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Modelo *</label>
            <input className="form-input" placeholder="Sony FX6" value={form.nome_modelo}
              onChange={e => setForm(f => ({ ...f, nome_modelo: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Casa Base</label>
              <select className="form-input" value={form.localizacao_atual}
                onChange={e => setForm(f => ({ ...f, localizacao_atual: e.target.value }))}>
                {Object.entries(CASAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Saúde Inicial</label>
              <select className="form-input" value={form.status_saude}
                onChange={e => setForm(f => ({ ...f, status_saude: e.target.value }))}>
                {['🟢', '🟡', '🔴'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}><Plus size={14} /> Adicionar</button>
        </div>
      </div>
    </div>
  );
}

`

`jsx
// File: src\pages\Teatros.jsx
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, X, MapPin, ExternalLink } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function Teatros() {
  const { teatros, addTeatro, updateTeatro } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editTarget, setEditTarget] = useState(null);

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Teatros & Locais</h2>
            <p>Locais de filmagem vinculados ao Google Maps</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={14} /> Novo Local
          </button>
        </div>
      </div>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {teatros.map(t => (
            <div key={t.id} className="section-card" style={{ cursor: 'pointer' }}
              onClick={() => setEditTarget(t)}>
              <div style={{ padding: 20 }}>
                <div className="flex-between" style={{ marginBottom: 12 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: 12,
                    background: 'rgba(255,0,127,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <MapPin size={20} color="var(--pink)" />
                  </div>
                  <code style={{ fontSize: 11, color: 'var(--text-3)', background: 'var(--surface)', padding: '2px 6px', borderRadius: 4 }}>
                    {t.id}
                  </code>
                </div>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>{t.apelido}</div>
                <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{t.endereco}</div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.endereco)}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={e => e.stopPropagation()}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 12, fontSize: 12, color: 'var(--blue)', textDecoration: 'none' }}
                >
                  <ExternalLink size={11} /> Abrir no Maps
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showAdd && <TeatroModal onClose={() => setShowAdd(false)} onSave={addTeatro} />}
      {editTarget && (
        <TeatroModal
          teatro={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={(data) => { updateTeatro({ ...editTarget, ...data }); setEditTarget(null); }}
        />
      )}
    </div>
  );
}

function TeatroModal({ teatro, onClose, onSave }) {
  const [form, setForm] = useState({
    id: teatro?.id || '',
    apelido: teatro?.apelido || '',
    endereco: teatro?.endereco || '',
  });

  function handleSave() {
    if (!form.id || !form.apelido || !form.endereco) { alert('Preencha todos os campos.'); return; }
    onSave({ ...form, id: form.id.toUpperCase() });
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{teatro ? '✏️ Editar Local' : '📍 Novo Local'}</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID / Sigla *</label>
              <input className="form-input" placeholder="TAL" value={form.id}
                onChange={e => setForm(f => ({ ...f, id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Apelido *</label>
              <input className="form-input" placeholder="Teatro Alfa" value={form.apelido}
                onChange={e => setForm(f => ({ ...f, apelido: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Endereço Completo *</label>
            <input className="form-input" placeholder="Rua, nº - Bairro, Cidade, UF" value={form.endereco}
              onChange={e => setForm(f => ({ ...f, endereco: e.target.value }))} />
            <p style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>
              💡 Google Maps Place Autocomplete (integração via API key nas configurações)
            </p>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}>
            {teatro ? 'Salvar' : <><Plus size={14} /> Adicionar</>}
          </button>
        </div>
      </div>
    </div>
  );
}

`

`js
// File: src\store\useStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  EQUIPAMENTOS_INICIAIS, PROFISSIONAIS_INICIAIS, TEATROS_INICIAIS,
  SHOWS_INICIAIS, AUDITORIA_INICIAL, ABAS_MENU_INICIAIS,
} from '../data/initialData';

const useStore = create(
  persist(
    (set, get) => ({
      equipamentos: EQUIPAMENTOS_INICIAIS,
      profissionais: PROFISSIONAIS_INICIAIS,
      teatros: TEATROS_INICIAIS,
      shows: SHOWS_INICIAIS,
      auditoria: AUDITORIA_INICIAL,
      abasMenu: ABAS_MENU_INICIAIS,
      googleUser: null,
      
      setGoogleUser: (user) => set({ googleUser: user }),
      logoutGoogle: () => set({ googleUser: null }),
      
      updateAbas: (abas) => set({ abasMenu: abas }),

      // ── EQUIPAMENTOS ──
      addEquipamento: (eq, autor = 'Sistema') => set((state) => {
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'CADASTRO', item: eq.id, origem: null, destino: eq.localizacao_atual, justificativa: `Cadastro: ${eq.nome_modelo}` };
        return { equipamentos: [...state.equipamentos, eq], auditoria: [log, ...state.auditoria] };
      }),
      updateEquipamento: (eq) => set((state) => ({
        equipamentos: state.equipamentos.map(e => e.id === eq.id ? { ...e, ...eq } : e)
      })),
      updateSaude: (id, status_saude, descricao_dano, foto_dano, autor = 'Operador') => set((state) => {
        const old = state.equipamentos.find(e => e.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'ATUALIZAÇÃO SAÚDE', item: id, origem: old?.status_saude, destino: status_saude, justificativa: descricao_dano || 'Saúde atualizada' };
        return {
          equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, status_saude, descricao_dano, foto_dano } : e),
          auditoria: [log, ...state.auditoria]
        };
      }),
      moverEquipamento: (id, destino, justificativa, autor = 'Operador') => set((state) => {
        const old = state.equipamentos.find(e => e.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'MOVIMENTAÇÃO', item: id, origem: old?.localizacao_atual, destino, justificativa };
        return {
          equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, localizacao_atual: destino } : e),
          auditoria: [log, ...state.auditoria]
        };
      }),

      // ── SHOWS ──
      addShow: (showData, autor = 'Sistema') => set((state) => {
        const show = { ...showData, id: showData.id || uuidv4(), snapshot_kit: [...showData.equipamentos] };
        const logs = show.equipamentos.map(eqId => ({
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'SAÍDA SHOW', item: eqId,
          origem: state.equipamentos.find(e => e.id === eqId)?.localizacao_atual || '?',
          destino: show.local_id, justificativa: `Show ${show.id}: ${show.nome}`,
        }));
        return { shows: [...state.shows, show], auditoria: [...logs, ...state.auditoria] };
      }),
      updateShow: (showData) => set((state) => ({
        shows: state.shows.map(s => s.id === showData.id ? { ...s, ...showData } : s)
      })),
      liberarShow: (showId, autor = 'Operador') => set((state) => {
        const show = state.shows.find(s => s.id === showId);
        if (!show) return {};
        const logs = show.equipamentos.map(eqId => ({
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'LIBERAÇÃO MANUAL', item: eqId, origem: show.local_id, destino: show.retorno_casa,
          justificativa: `Liberação show ${show.nome}`,
        }));
        const updEqs = state.equipamentos.map(e => show.equipamentos.includes(e.id) ? { ...e, localizacao_atual: show.retorno_casa } : e);
        return {
          equipamentos: updEqs,
          shows: state.shows.map(s => s.id === showId ? { ...s, status: 'Finalizado' } : s),
          auditoria: [...logs, ...state.auditoria]
        };
      }),
      removeShow: (id, justificativa, autor = 'Operador') => set((state) => {
        const s = state.shows.find(x => x.id === id);
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'EXCLUSÃO', item: id,
          origem: s?.nome || id, destino: 'Removido',
          justificativa: justificativa || `Show ${id} removido`
        };
        return {
          shows: state.shows.filter(x => x.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      // ── PROFISSIONAIS ──
      addProfissional: (p) => set((state) => ({ profissionais: [...state.profissionais, p] })),
      updateProfissional: (p) => set((state) => ({ profissionais: state.profissionais.map(x => x.id === p.id ? { ...x, ...p } : x) })),
      removeProfissional: (id, justificativa, autor = 'Sistema') => set((state) => {
        const p = state.profissionais.find(x => x.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'EXCLUSÃO', item: id, origem: '?', destino: 'Excluído', justificativa: `Remoção do profissional ${p?.nome} - ${justificativa}` };
        return { profissionais: state.profissionais.filter(x => x.id !== id), auditoria: [log, ...state.auditoria] };
      }),

      // ── TEATROS ──
      addTeatro: (t) => set((state) => ({ teatros: [...state.teatros, t] })),
      updateTeatro: (t) => set((state) => ({ teatros: state.teatros.map(x => x.id === t.id ? { ...x, ...t } : x) })),

      removeEquipamento: (id, justificativa, autor = 'Operador') => set((state) => {
        const eq = state.equipamentos.find(e => e.id === id);
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'EXCLUSÃO', item: id, origem: eq?.localizacao_atual,
          destino: 'Removido',
          justificativa: justificativa || `Equipamento ${id} removido`
        };
        return {
          equipamentos: state.equipamentos.filter(e => e.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      removeTeatro: (id, justificativa, autor = 'Operador') => set((state) => {
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'EXCLUSÃO', item: id, origem: 'Cadastro',
          destino: 'Removido', justificativa: justificativa || `Teatro ${id} removido`
        };
        return {
          teatros: state.teatros.filter(t => t.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      updateAuditoriaJustificativa: (id, novaJustificativa) => set((state) => ({
        auditoria: state.auditoria.map(a =>
          a.id === id ? { ...a, justificativa: novaJustificativa } : a
        )
      })),

      setShowStatus: (showId, status) => set((state) => ({
        shows: state.shows.map(s => s.id === showId ? { ...s, status } : s)
      })),
    }),
    {
      name: 'trombiny-storage',
    }
  )
);

export default useStore;

`

`css
// File: src\style.css
:root {
  --text: #6b6375;
  --text-h: #08060d;
  --bg: #fff;
  --border: #e5e4e7;
  --code-bg: #f4f3ec;
  --accent: #aa3bff;
  --accent-bg: rgba(170, 59, 255, 0.1);
  --accent-border: rgba(170, 59, 255, 0.5);
  --social-bg: rgba(244, 243, 236, 0.5);
  --shadow:
    rgba(0, 0, 0, 0.1) 0 10px 15px -3px, rgba(0, 0, 0, 0.05) 0 4px 6px -2px;

  --sans: system-ui, 'Segoe UI', Roboto, sans-serif;
  --heading: system-ui, 'Segoe UI', Roboto, sans-serif;
  --mono: ui-monospace, Consolas, monospace;

  font: 18px/145% var(--sans);
  letter-spacing: 0.18px;
  color-scheme: light dark;
  color: var(--text);
  background: var(--bg);
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;

  @media (max-width: 1024px) {
    font-size: 16px;
  }
}

@media (prefers-color-scheme: dark) {
  :root {
    --text: #9ca3af;
    --text-h: #f3f4f6;
    --bg: #16171d;
    --border: #2e303a;
    --code-bg: #1f2028;
    --accent: #c084fc;
    --accent-bg: rgba(192, 132, 252, 0.15);
    --accent-border: rgba(192, 132, 252, 0.5);
    --social-bg: rgba(47, 48, 58, 0.5);
    --shadow:
      rgba(0, 0, 0, 0.4) 0 10px 15px -3px, rgba(0, 0, 0, 0.25) 0 4px 6px -2px;
  }

  #social .button-icon {
    filter: invert(1) brightness(2);
  }
}

body {
  margin: 0;
}

h1,
h2 {
  font-family: var(--heading);
  font-weight: 500;
  color: var(--text-h);
}

h1 {
  font-size: 56px;
  letter-spacing: -1.68px;
  margin: 32px 0;
  @media (max-width: 1024px) {
    font-size: 36px;
    margin: 20px 0;
  }
}
h2 {
  font-size: 24px;
  line-height: 118%;
  letter-spacing: -0.24px;
  margin: 0 0 8px;
  @media (max-width: 1024px) {
    font-size: 20px;
  }
}
p {
  margin: 0;
}

code,
.counter {
  font-family: var(--mono);
  display: inline-flex;
  border-radius: 4px;
  color: var(--text-h);
}

code {
  font-size: 15px;
  line-height: 135%;
  padding: 4px 8px;
  background: var(--code-bg);
}

.counter {
  font-size: 16px;
  padding: 5px 10px;
  border-radius: 5px;
  color: var(--accent);
  background: var(--accent-bg);
  border: 2px solid transparent;
  transition: border-color 0.3s;
  margin-bottom: 24px;

  &:hover {
    border-color: var(--accent-border);
  }
  &:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
}

.hero {
  position: relative;

  .base,
  .framework,
  .vite {
    inset-inline: 0;
    margin: 0 auto;
  }

  .base {
    width: 170px;
    position: relative;
    z-index: 0;
  }

  .framework,
  .vite {
    position: absolute;
  }

  .framework {
    z-index: 1;
    top: 34px;
    height: 28px;
    transform: perspective(2000px) rotateZ(300deg) rotateX(44deg) rotateY(39deg)
      scale(1.4);
  }

  .vite {
    z-index: 0;
    top: 107px;
    height: 26px;
    width: auto;
    transform: perspective(2000px) rotateZ(300deg) rotateX(40deg) rotateY(39deg)
      scale(0.8);
  }
}

#app {
  width: 1126px;
  max-width: 100%;
  margin: 0 auto;
  text-align: center;
  border-inline: 1px solid var(--border);
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

#center {
  display: flex;
  flex-direction: column;
  gap: 25px;
  place-content: center;
  place-items: center;
  flex-grow: 1;

  @media (max-width: 1024px) {
    padding: 32px 20px 24px;
    gap: 18px;
  }
}

#next-steps {
  display: flex;
  border-top: 1px solid var(--border);
  text-align: left;

  & > div {
    flex: 1 1 0;
    padding: 32px;
    @media (max-width: 1024px) {
      padding: 24px 20px;
    }
  }

  .icon {
    margin-bottom: 16px;
    width: 22px;
    height: 22px;
  }

  @media (max-width: 1024px) {
    flex-direction: column;
    text-align: center;
  }
}

#docs {
  border-right: 1px solid var(--border);

  @media (max-width: 1024px) {
    border-right: none;
    border-bottom: 1px solid var(--border);
  }
}

#next-steps ul {
  list-style: none;
  padding: 0;
  display: flex;
  gap: 8px;
  margin: 32px 0 0;

  .logo {
    height: 18px;
  }

  a {
    color: var(--text-h);
    font-size: 16px;
    border-radius: 6px;
    background: var(--social-bg);
    display: flex;
    padding: 6px 12px;
    align-items: center;
    gap: 8px;
    text-decoration: none;
    transition: box-shadow 0.3s;

    &:hover {
      box-shadow: var(--shadow);
    }
    .button-icon {
      height: 18px;
      width: 18px;
    }
  }

  @media (max-width: 1024px) {
    margin-top: 20px;
    flex-wrap: wrap;
    justify-content: center;

    li {
      flex: 1 1 calc(50% - 8px);
    }

    a {
      width: 100%;
      justify-content: center;
      box-sizing: border-box;
    }
  }
}

#spacer {
  height: 88px;
  border-top: 1px solid var(--border);
  @media (max-width: 1024px) {
    height: 48px;
  }
}

.ticks {
  position: relative;
  width: 100%;

  &::before,
  &::after {
    content: '';
    position: absolute;
    top: -4.5px;
    border: 5px solid transparent;
  }

  &::before {
    left: 0;
    border-left-color: var(--border);
  }
  &::after {
    right: 0;
    border-right-color: var(--border);
  }
}

`

`js
// File: src\config\maps.js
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

`

`html
// File: index.html
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Trombiny ERP - Sistema de Custódia Logística de Ativos Audiovisuais" />
    <title>Trombiny ERP | Custódia Logística</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>

`

`json
// File: package.json
{
  "name": "trombiny-erp",
  "private": true,
  "version": "29.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@dnd-kit/core": "^6.3.1",
    "@dnd-kit/sortable": "^10.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "@react-google-maps/api": "^2.20.8",
    "@react-oauth/google": "^0.13.5",
    "date-fns": "^4.1.0",
    "lucide-react": "^1.12.0",
    "react": "^19.2.5",
    "react-dom": "^19.2.5",
    "uuid": "^14.0.0",
    "zustand": "^5.0.12"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "vite": "^8.0.10"
  }
}

`
