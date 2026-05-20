
```jsx
// File: src\App.jsx
import React, { useState, useEffect } from 'react';
import useStore from './store/useStore';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ConflictShelf from './components/ConflictShelf';
import ZoomControl from './components/ZoomControl';
import DashboardApp from './modules/DashboardApp';
import AgendaApp from './modules/AgendaApp';
import InventarioApp from './modules/InventarioApp';
import ProfissionaisApp from './modules/ProfissionaisApp';
import TeatrosApp from './modules/TeatrosApp';
import AuditoriaApp from './modules/AuditoriaApp';
import LogisticaApp from './modules/LogisticaApp';
import CompatibilidadeApp from './modules/CompatibilidadeApp';
import GoogleMapsApp from './modules/GoogleMapsApp';
import ProfessionalSelector from './components/ProfessionalSelector';
import { useJsApiLoader } from '@react-google-maps/api';
import { MAPS_API_KEY } from './config/maps';
import './index.css';

const LIBRARIES = ['places'];


export default function App() {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY,
    libraries: LIBRARIES,
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const { currentProfessional, setCurrentProfessional, limparAuditoria } = useStore();

  // Força o reset do profissional e a limpeza da auditoria na montagem inicial
  useEffect(() => {
    setCurrentProfessional(null);
    limparAuditoria();
  }, [setCurrentProfessional, limparAuditoria]);

  // Tela de seleção de profissional antes de entrar no sistema
  if (!currentProfessional) {
    return <ProfessionalSelector onSelect={setCurrentProfessional} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardApp />;
      case 'agenda': return <AgendaApp isMapsLoaded={isLoaded} />;
      case 'inventario': return <InventarioApp editMode={editMode} />;
      case 'profissionais': return <ProfissionaisApp />;
      case 'teatros': return <TeatrosApp isMapsLoaded={isLoaded} />;
      case 'google-maps': return <GoogleMapsApp isMapsLoaded={isLoaded} />;
      case 'auditoria': return <AuditoriaApp />;
      case 'logistica': return <LogisticaApp />;
      case 'compatibilidade': return <CompatibilidadeApp />;
      default: return <DashboardApp />;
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

```

```jsx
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

```

```jsx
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
    if (!over) return; // ✅ Guard: over é null quando solto fora de área válida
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

```

```jsx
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

```

```jsx
// File: src\components\ProfessionalSelector.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { LogOut } from 'lucide-react';

const PROF_CONFIG = {
  'jhonny': { emoji: '💛', cor: '#FFD700', cabo: 'CABOS2' },  // Cinza -> Amarelo (conforme dados)
  'bia':    { emoji: '🩷', cor: '#FF69B4', cabo: 'CABOS4' },  // Rosa
  'diogo':  { emoji: '🤓', cor: '#39FF14', cabo: 'CABOS3' },  // Verde
  'miguel': { emoji: '🦾', cor: '#007FFF', cabo: 'CABOS1' },  // Azul
};

export default function ProfessionalSelector({ onSelect }) {
  const { profissionais } = useStore();
  const [hovered, setHovered] = useState(null);

  const profs = profissionais.filter(p => ['jhonny','bia','diogo','miguel'].includes(p.id));

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'radial-gradient(ellipse at 30% 30%, #05161c 0%, #050508 70%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 99999, padding: 20,
    }}>
      {/* Glow bg ciano-neon */}
      <div style={{ position: 'absolute', top: '20%', left: '25%', width: 400, height: 400, borderRadius: '50%', background: 'rgba(0,229,255,0.06)', filter: 'blur(80px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '20%', right: '25%', width: 300, height: 300, borderRadius: '50%', background: 'rgba(0,127,255,0.06)', filter: 'blur(60px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 560, width: '100%', textAlign: 'center', position: 'relative' }}>
        {/* Logo claquete com brilho */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ 
            fontSize: 56, 
            marginBottom: 12,
            filter: 'drop-shadow(0 0 15px rgba(0, 255, 255, 0.6))',
            animation: 'pulse 2s infinite alternate'
          }}>🎬</div>
          <h1 style={{ 
            fontSize: 36, 
            fontWeight: 900, 
            margin: 0, 
            color: '#00FFFF',
            textShadow: '0 0 10px rgba(0, 255, 255, 0.8), 0 0 20px rgba(0, 255, 255, 0.4), 0 0 30px rgba(0, 255, 255, 0.2)',
            letterSpacing: '1px'
          }}>
            Trombiny OS
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(0, 255, 255, 0.6)', marginTop: 8, fontWeight: 500, letterSpacing: '0.5px' }}>
            Quem é você hoje?
          </p>
        </div>

        {/* Grid de profissionais */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 32 }}>
          {profs.map(prof => {
            const cfg = PROF_CONFIG[prof.id] || { emoji: '👤', cor: '#fff', cabo: null };
            const isHov = hovered === prof.id;
            return (
              <button
                key={prof.id}
                onMouseEnter={() => setHovered(prof.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect({ ...prof, cabo_padrao: cfg.cabo })}
                style={{
                  padding: '28px 20px',
                  border: `2px solid ${isHov ? cfg.cor : 'rgba(255,255,255,0.08)'}`,
                  background: isHov ? `${cfg.cor}15` : 'rgba(255,255,255,0.02)',
                  borderRadius: 20,
                  cursor: 'pointer',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isHov ? 'translateY(-6px)' : 'none',
                  boxShadow: isHov ? `0 12px 32px ${cfg.cor}40, 0 0 15px ${cfg.cor}20` : 'none',
                  textAlign: 'center',
                  color: '#fff',
                  backdropFilter: 'blur(10px)'
                }}
              >
                <div style={{ 
                  fontSize: 52, 
                  marginBottom: 12, 
                  lineHeight: 1,
                  filter: isHov ? `drop-shadow(0 0 12px ${cfg.cor})` : 'none',
                  transition: 'all 0.2s'
                }}>{cfg.emoji}</div>
                <div style={{ 
                  fontSize: 18, 
                  fontWeight: 800, 
                  marginBottom: 4,
                  textShadow: isHov ? `0 0 8px ${cfg.cor}99` : 'none'
                }}>
                  {prof.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim()}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginBottom: 8 }}>{prof.cargo}</div>
                <div style={{ 
                  fontSize: 11, 
                  color: cfg.cor, 
                  fontWeight: 700, 
                  letterSpacing: 1,
                  textShadow: `0 0 4px ${cfg.cor}33`
                }}>
                  {prof.casa_base}
                </div>
              </button>
            );
          })}
        </div>

        <p style={{ fontSize: 11, color: 'rgba(0, 255, 255, 0.4)' }}>
          Suas ações serão registradas com seu nome na auditoria.
        </p>
      </div>
    </div>
  );
}

// Botão flutuante para trocar de profissional
export function ProfessionalBadge() {
  const { currentProfessional, clearCurrentProfessional } = useStore();
  if (!currentProfessional) return null;

  const cfg = PROF_CONFIG[currentProfessional.id] || { emoji: '👤', cor: '#fff' };
  const nomeSimples = currentProfessional.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim();

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 6, 
        padding: '4px 10px', 
        background: `${cfg.cor}18`, 
        border: `1px solid ${cfg.cor}55`, 
        borderRadius: 20,
        boxShadow: `0 0 10px ${cfg.cor}15`
      }}>
        <span style={{ fontSize: 14 }}>{cfg.emoji}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: cfg.cor }}>{nomeSimples}</span>
      </div>
      <button onClick={clearCurrentProfessional} title="Trocar profissional"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: 4, display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
        onMouseEnter={e => e.currentTarget.style.color = '#fff'}
        onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}
      >
        <LogOut size={13} />
      </button>
    </div>
  );
}

export { PROF_CONFIG };

```

```jsx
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

```

```jsx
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

```

```jsx
// File: src\components\Sidebar.jsx
import { LayoutDashboard, Calendar, Package, MapPin, Users, FileText, Zap, Layers, Map } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'agenda', label: 'Agenda', icon: <Calendar size={16} /> },
    { id: 'inventario', label: 'Inventário', icon: <Package size={16} /> },
    { id: 'profissionais', label: 'Profissionais', icon: <Users size={16} /> },
    { id: 'teatros', label: 'Teatros', icon: <MapPin size={16} /> },
    { id: 'google-maps', label: 'Google Maps', icon: <Map size={16} style={{ color: '#00FFFF' }} />, isSpecial: true },
    { id: 'compatibilidade', label: 'Compatibilidade', icon: <Layers size={16} /> },
    { id: 'auditoria', label: 'Auditoria', icon: <FileText size={16} /> },
    { id: 'logistica', label: 'Logística', icon: <Zap size={16} /> },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px 20px', borderBottom: '1px solid var(--border)', marginBottom: 10 }}>
        <span style={{ 
          fontSize: 24, 
          filter: 'drop-shadow(0 0 8px rgba(0, 255, 255, 0.7))',
          animation: 'pulse 2s infinite alternate' 
        }}>🎬</span>
        <span style={{ 
          fontSize: 16, 
          fontWeight: 900, 
          color: '#00FFFF', 
          letterSpacing: '-0.5px',
          textShadow: '0 0 10px rgba(0, 255, 255, 0.6), 0 0 20px rgba(0, 255, 255, 0.3)'
        }}>Trombiny OS</span>
      </div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => {
          const isActive = activeTab === item.id;
          const specialGlow = item.isSpecial && isActive ? {
            background: 'rgba(0, 255, 255, 0.12)',
            color: '#00FFFF',
            boxShadow: '0 0 15px rgba(0, 255, 255, 0.35), inset 0 0 8px rgba(0, 255, 255, 0.15)',
            border: '1px solid rgba(0, 255, 255, 0.45)'
          } : {};
          
          return (
            <div 
              key={item.id} 
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              style={specialGlow}
            >
              {item.icon}
              {item.label}
            </div>
          );
        })}
      </div>

      <div style={{ padding: '10px', fontSize: 10, color: 'var(--text3)', textAlign: 'center' }}>
        v31.0 - Operations
      </div>
    </div>
  );
}

```

```jsx
// File: src\components\TopBar.jsx
import React, { useState, useEffect } from 'react';
import useStore from '../store/useStore';
import { Settings, Lock, LogOut, AlertCircle } from 'lucide-react';
import { useGoogleLogin, googleLogout } from '@react-oauth/google';
import { GOOGLE_CONFIGURED } from '../config/maps';
import Toast from './shared/Toast';
import { ProfessionalBadge } from './ProfessionalSelector';

function HeaderClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  
  const diasStr = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const diaSemana = diasStr[now.getDay()];
  const dia = String(now.getDate()).padStart(2, '0');
  const mes = String(now.getMonth() + 1).padStart(2, '0');
  const ano = now.getFullYear();
  const horas = String(now.getHours()).padStart(2, '0');
  const minutos = String(now.getMinutes()).padStart(2, '0');
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', letterSpacing: 1 }}>{horas}:{minutos}</div>
      <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }}>{diaSemana} · {dia}/{mes}/{ano}</div>
    </div>
  );
}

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
    <div className="topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <ProfessionalBadge />
      </div>

      <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <HeaderClock />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, justifyContent: 'flex-end' }}>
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

```

```jsx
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

```

```js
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

```

```js
// File: src\data\initialData.js
export const CASAS = {
  C01: { nome: 'Casa 01', cor: '#FF007F' },
  C02: { nome: 'Casa 02', cor: '#007FFF' },
};

export const CATEGORIAS = ['Câmera', 'Lente', 'Tripé', 'Memória', 'Bateria', 'Iluminação', 'Áudio', 'Monitor', 'Cabo', 'Acessório'];

export const PROFISSIONAIS_INICIAIS = [
  {
    id: 'jhonny',
    nome: '💛 Jhonny',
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
    nome: '🩷 Bia',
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
    nome: '🤓 Diogo',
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
    nome: '🦾 Miguel',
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
  { id: 'TT01', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT02', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT03', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT04', nome_modelo: 'TRIPÉ VT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT05', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT06', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT07', nome_modelo: 'TRIPÉ NT-777', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'TT08', nome_modelo: 'TRIPÉ WT-3710', categoria: 'Tripé', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LPT03', nome_modelo: 'Lark M2', categoria: 'Microfone', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LPT04', nome_modelo: 'Lark Max 1', categoria: 'Microfone', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LPT05', nome_modelo: 'Lark Max 2', categoria: 'Microfone', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LPT01', nome_modelo: 'Lark A1', categoria: 'Microfone', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LPT02', nome_modelo: 'Lark A1', categoria: 'Microfone', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT03', nome_modelo: 'H4n', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT05', nome_modelo: 'H5', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT01', nome_modelo: 'H1n', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT02', nome_modelo: 'F1', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT06', nome_modelo: 'H6', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'GT04', nome_modelo: 'H4n Pro', categoria: 'Gravador', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT11', nome_modelo: '55-250mm 1:4-5.6 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT03', nome_modelo: '50mm 1.8 CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT04', nome_modelo: '50mm 1.8 CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT14', nome_modelo: '18-45mm 4.5-6.3 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT01', nome_modelo: '24mm 2.8 ULTRASONIC', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT02', nome_modelo: '50mm 1.4 CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT10', nome_modelo: '55-250mm 4.5-5.6 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT09', nome_modelo: '24-105mm 4L IS USM CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT12', nome_modelo: '75-300mm 4-5.6 CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT13', nome_modelo: '75-300mm 4-5.6 CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT06', nome_modelo: '18-55mm 3.5-5.6 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT08', nome_modelo: '24-105mm 4L IS USM CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT05', nome_modelo: '18-55mm 3.5-5.6 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'LT07', nome_modelo: '18-135mm 3.5-5.6 IS CANON', categoria: 'Lente', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT01', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT02', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT03', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT04', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT05', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT06', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT07', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT08', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT09', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT10', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT11', nome_modelo: 'ORIGINAL LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT12', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT13', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT14', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT15', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT16', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT17', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT18', nome_modelo: 'PARALELA LP-E6N', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT19', nome_modelo: 'MAVIC AIR 2', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT20', nome_modelo: 'HERO 6', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'BT21', nome_modelo: 'HERO 6', categoria: 'Bateria', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS1', nome_modelo: 'XLR-XLR P10-P10 (Azul)', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS2', nome_modelo: 'XLR-XLR P10-P10 (Amarelo)', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS3', nome_modelo: 'XLR-XLR P10-P10 (Verde)', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS4', nome_modelo: 'XLR-XLR P10-P10 (Rosa)', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS5', nome_modelo: 'P2-P2', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS6', nome_modelo: 'P2-P10', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS7', nome_modelo: 'P2-P10', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CABOS8', nome_modelo: 'P2-P10', categoria: 'Cabo', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE1', nome_modelo: 'FONE DE OUVIDO P2 (Item 1)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE2', nome_modelo: 'FONE DE OUVIDO P2 (Item 2)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE3', nome_modelo: 'FONE DE OUVIDO P2 (Item 3)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE4', nome_modelo: 'FONE DE OUVIDO P2 (Item 4)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE5', nome_modelo: 'FONE DE OUVIDO P2 (Item 5)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE6', nome_modelo: 'FONE DE OUVIDO P2 (Item 6)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE7', nome_modelo: 'FONE DE OUVIDO P2 (Item 7)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'FONE8', nome_modelo: 'FONE DE OUVIDO P2 (Item 8)', categoria: 'Áudio', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST46', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST41', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST42', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST11', nome_modelo: 'SD CARD 32GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST22', nome_modelo: 'SD CARD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST64', nome_modelo: 'SD CARD 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST40', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST43', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST63', nome_modelo: 'SD CARD 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST13', nome_modelo: 'SD CARD 32GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST20', nome_modelo: 'SD CARD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST30', nome_modelo: 'SD CARD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST44', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST45', nome_modelo: 'SD CARD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST10', nome_modelo: 'SD CARD 32GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST62', nome_modelo: 'SD CARD 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST60', nome_modelo: 'SD CARD 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST61', nome_modelo: 'SD CARD 256GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST12', nome_modelo: 'SD CARD 32GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST21', nome_modelo: 'SD CARD 32GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'ST01', nome_modelo: 'SD CARD 2GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT20', nome_modelo: 'MICRO SD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT42', nome_modelo: 'MICRO SD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT41', nome_modelo: 'MICRO SD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT40', nome_modelo: 'MICRO SD 128GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT31', nome_modelo: 'MICRO SD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'MT30', nome_modelo: 'MICRO SD 64GB', categoria: 'Memória', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT07', nome_modelo: 'CANON EOS 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT02', nome_modelo: 'CANON EOS 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT09', nome_modelo: 'OSMO POCKET 3', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT01', nome_modelo: 'CANON 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT08', nome_modelo: 'CANON EOS 80D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT06', nome_modelo: 'CANON 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT04', nome_modelo: 'CANON 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT03', nome_modelo: 'CANON 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
  { id: 'CT05', nome_modelo: 'CANON 90D', categoria: 'Câmera', status_saude: '🟢', localizacao_atual: 'C01', foto_real: null },
];

export const TEATROS_INICIAIS = [
  { id: 'TAL', apelido: 'Teatro Alfa', endereco: 'R. Bento Freitas, 306 - República, São Paulo, SP', lat: -23.5421, lng: -46.6440, foto: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=600&q=80' },
  { id: 'TMU', apelido: 'Teatro Municipal SP', endereco: 'Praça Ramos de Azevedo, s/n - República, São Paulo, SP', lat: -23.5452, lng: -46.6394, foto: 'https://images.unsplash.com/photo-1580809361436-42a7ec20488f?auto=format&fit=crop&w=600&q=80' },
  { id: 'TSB', apelido: 'Teatro Sérgio Cardoso', endereco: 'R. Rui Barbosa, 153 - Bela Vista, São Paulo, SP', lat: -23.5607, lng: -46.6466, foto: 'https://images.unsplash.com/photo-1460881680858-30d872d5b530?auto=format&fit=crop&w=600&q=80' },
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

export const AUDITORIA_INICIAL = [];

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

export const LOCAIS_SAIDA_INICIAIS = [
  { id: 'C01', nome: 'Casa 01', cor: '#FF007F', endereco: 'Av. Paulista, 1000', lat: -23.561, lng: -46.656 },
  { id: 'C02', nome: 'Casa 02', cor: '#007FFF', endereco: 'Vila Madalena', lat: -23.553, lng: -46.690 },
];

```

```js
// File: src\hooks\useGoogleCalendar.js
import { useState, useCallback } from 'react';
import useStore from '../store/useStore';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

// Mapeamento das cores padrão do Google Calendar
export const GOOGLE_COLORS = {
  '1': '#7986cb', // Lavanda
  '2': '#33b679', // Sálvia
  '3': '#8e24aa', // Uva
  '4': '#e67c73', // Flamingo
  '5': '#f6bf26', // Banana
  '6': '#f4511e', // Tangerina
  '7': '#039be5', // Pavão
  '8': '#616161', // Grafite
  '9': '#3f51b5', // Mirtilo
  '10': '#0b8043', // Manjericão
  '11': '#d50000', // Tomate
};

export function useGoogleCalendar() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { logoutGoogle } = useStore();

  // ── Tratamento centralizado de erros de auth ──
  function handleAuthError(status, operation) {
    if (status === 401) {
      console.error(`[Google Calendar] Token expirado ao ${operation}`);
      logoutGoogle();
      return true;
    }
    return false;
  }

  // ── CRIAR EVENTO ──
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
        description: `EQUIPE: ${(profissionaisNomes || []).join(', ')} | GEAR: ${(kitsIds || []).join(', ')}`,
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
      if (handleAuthError(res.status, 'criar evento')) return null;
      if (!res.ok) throw new Error(`Google API: ${res.status} ${res.statusText}`);
      const data = await res.json();
      console.log('[Google] Evento criado:', data.id);
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro criar:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  // ── ATUALIZAR EVENTO ──
  async function atualizarEvento(accessToken, googleEventId, show, profissionaisNomes, kitsIds) {
    if (!accessToken || !googleEventId) return null;
    setLoading(true);
    setError(null);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${(profissionaisNomes || []).join(', ')} | GEAR: ${(kitsIds || []).join(', ')}`,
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
      if (handleAuthError(res.status, 'atualizar evento')) return null;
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

  // ── DELETAR EVENTO ──
  async function deletarEvento(accessToken, googleEventId) {
    if (!accessToken || !googleEventId) return false;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${CALENDAR_API}/${googleEventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (handleAuthError(res.status, 'deletar evento')) return false;
      // 204 = sucesso, 404 = já não existe (considerar sucesso)
      if (res.status === 204 || res.status === 404) {
        console.log('[Google] Evento deletado/ausente:', googleEventId);
        return true;
      }
      throw new Error(`Erro ao deletar: ${res.status}`);
    } catch (e) {
      console.error('[Google Calendar] Erro DELETE:', e.message);
      setError(e.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  // ── LISTAR / BUSCAR EVENTOS ──
  const listarEventos = useCallback(async (accessToken, timeMin, timeMax) => {
    if (!accessToken) return [];
    setLoading(true);
    setError(null);
    try {
      const queryMin = timeMin || new Date(Date.now() - 30 * 86400000).toISOString();
      const queryMax = timeMax || new Date(Date.now() + 90 * 86400000).toISOString();
      const params = new URLSearchParams({
        timeMin: queryMin,
        timeMax: queryMax,
        maxResults: '500',
        singleEvents: 'true',
        orderBy: 'startTime',
      });
      const res = await fetch(`${CALENDAR_API}?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (handleAuthError(res.status, 'listar eventos')) return [];
      if (!res.ok) throw new Error(`Google API GET: ${res.status}`);
      const data = await res.json();
      return data.items || [];
    } catch (e) {
      console.error('[Google Calendar] Erro GET:', e.message);
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { criarEvento, atualizarEvento, deletarEvento, listarEventos, loading, error };
}

```

```js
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

```

```css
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
.layout-content { flex: 1; overflow-y: auto; min-height: 0; padding: 20px; padding-bottom: 70px; } /* min-height: 0 FIX CRÍTICO de scroll */

/* ── SIDEBAR ── */
.sidebar-logo { display: flex; align-items: center; gap: 8px; padding: 0 10px 20px; margin-bottom: 10px; border-bottom: 1px solid var(--border); }
.sidebar-logo-icon { width: 26px; height: 26px; border-radius: 7px; background: linear-gradient(135deg, var(--pink), var(--blue)); display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 800; }
.sidebar-item { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 12px; cursor: pointer; color: var(--text2); font-size: 13.5px; font-weight: 500; transition: all .15s; margin-bottom: 4px; border: 1px solid transparent; }
.sidebar-item:hover { background: var(--surface); color: var(--text); }
.sidebar-item.active { 
  background: rgba(255, 0, 127, 0.08); 
  color: var(--pink); 
  border-color: rgba(255, 0, 127, 0.35);
  box-shadow: 0 0 15px rgba(255, 0, 127, 0.22), inset 0 0 8px rgba(255, 0, 127, 0.1);
}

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

/* FIX GOOGLE MAPS AUTOCOMPLETE Z-INDEX BEHIND MODALS */
.pac-container {
  z-index: 100000 !important;
  background-color: #0c0c12 !important;
  border: 1px solid rgba(255, 255, 255, 0.15) !important;
  color: #fff !important;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.5);
  margin-top: 4px;
}
.pac-item {
  color: rgba(255, 255, 255, 0.7) !important;
  border-top: 1px solid rgba(255, 255, 255, 0.08) !important;
  padding: 8px 12px !important;
  cursor: pointer;
}
.pac-item:hover {
  background-color: rgba(255, 255, 255, 0.05) !important;
}
.pac-item-query {
  color: #fff !important;
}

```

```jsx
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

```

```jsx
// File: src\modules\AgendaApp.jsx
import React, { useState, useEffect, useRef } from 'react';
import useStore from '../store/useStore';
import { CASAS } from '../data/initialData';
import { ChevronLeft, ChevronRight, Plus, X, Zap, Trash2, RefreshCw, ExternalLink, ChevronDown, CheckCircle2, Calendar } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { useGoogleCalendar, GOOGLE_COLORS } from '../hooks/useGoogleCalendar';
import { PROF_CONFIG } from '../components/ProfessionalSelector';
import { useJsApiLoader } from '@react-google-maps/api';
import { MAPS_API_KEY } from '../config/maps';

const LIBRARIES = ['places'];

const DIAS = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MESES_CURTO = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

const ORDEM_CATEGORIAS = ['Câmera','Lente','Tripé','Bateria','Memória','Gravador','Microfone','Cabo','Acessório'];

// Equipamentos fixos por profissional (IDs reais dos cabos)
const EQUIP_FIXO_PROF = {
  'miguel': ['CABOS1'],  // Cabo Azul
  'bia':    ['CABOS4'],  // Cabo Rosa
  'diogo':  ['CABOS3'],  // Cabo Verde
  'jhonny': ['CABOS2'],  // Cabo Amarelo
};

// ── Seletor de equipamentos agrupado por categoria ──
function EquipSeletor({ equipamentos, selecionados, onChange }) {
  const [abertos, setAbertos] = useState({});

  const grupos = ORDEM_CATEGORIAS.reduce((acc, cat) => {
    const eqs = equipamentos.filter(e => e.categoria === cat);
    if (eqs.length > 0) acc[cat] = eqs;
    return acc;
  }, {});
  // Categorias não mapeadas
  equipamentos.forEach(e => {
    if (!ORDEM_CATEGORIAS.includes(e.categoria)) {
      if (!grupos[e.categoria]) grupos[e.categoria] = [];
      if (!grupos[e.categoria].find(x => x.id === e.id)) grupos[e.categoria].push(e);
    }
  });

  const toggle = (cat) => setAbertos(prev => ({ ...prev, [cat]: !prev[cat] }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {Object.entries(grupos).map(([cat, eqs]) => {
        const qtdSel = eqs.filter(e => selecionados.includes(e.id)).length;
        const isOpen = abertos[cat];
        const cor = qtdSel > 0 ? 'var(--green)' : 'var(--border)';
        return (
          <div key={cat} style={{ border: `2px solid ${cor}`, borderRadius: 10, overflow: 'hidden', background: qtdSel > 0 ? 'rgba(57,255,20,0.03)' : 'var(--surface)' }}>
            <div onClick={() => toggle(cat)} style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{cat}</div>
                  <div style={{ fontSize: 10, color: 'var(--text3)' }}>{eqs.length} item(ns){qtdSel > 0 ? ` · ${qtdSel} sel.` : ''}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {qtdSel > 0 && <span style={{ background: 'var(--green)', color: '#000', fontSize: 10, fontWeight: 800, padding: '2px 7px', borderRadius: 12 }}>{qtdSel}/{eqs.length}</span>}
                <ChevronDown size={13} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              </div>
            </div>
            {isOpen && (
              <div style={{ borderTop: '1px solid var(--border)', padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: 3 }}>
                {eqs.map(eq => {
                  const sel = selecionados.includes(eq.id);
                  const corSaude = eq.status_saude === '🟢' ? '#39FF14' : eq.status_saude === '🟡' ? '#FFD700' : '#FF4444';
                  return (
                    <label key={eq.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 8px', borderRadius: 7, cursor: 'pointer', background: sel ? 'rgba(57,255,20,0.08)' : 'transparent', border: sel ? '1px solid rgba(57,255,20,0.3)' : '1px solid transparent' }}>
                      <input type="checkbox" checked={sel} onChange={e => onChange(e.target.checked ? [...selecionados, eq.id] : selecionados.filter(id => id !== eq.id))} style={{ width: 14, height: 14 }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 12, fontWeight: 600 }}>{eq.nome_modelo}</div>
                        <div style={{ fontSize: 10, color: 'var(--text3)' }}>{eq.id}</div>
                      </div>
                      <div style={{ width: 7, height: 7, borderRadius: '50%', background: corSaude, boxShadow: `0 0 5px ${corSaude}` }} />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Modal de lista de shows do dia ──
function DayShowsModal({ day, month, year, shows, teatros, onClose, onNewShow, onSelectShow }) {
  const dateLabel = new Date(year, month, day).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3>📅 {dateLabel}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          {shows.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 30, color: 'var(--text3)' }}>Nenhum show neste dia.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {shows.map(s => {
                const bg = s.colorId ? GOOGLE_COLORS[s.colorId] : (s.status === 'Agendado' ? '#FFD700' : '#39FF14');
                return (
                  <div key={s.id} onClick={() => { onSelectShow(s); onClose(); }}
                    style={{ padding: '12px 16px', borderRadius: 10, background: bg+'18', border: `2px solid ${bg}44`, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{s.nome}</div>
                    <div style={{ fontSize: 12, color: 'var(--text3)' }}>
                      {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} → {new Date(s.data_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    {s.local_id && <div style={{ fontSize: 11, color: 'var(--text3)' }}>📍 {teatros.find(t => t.id === s.local_id)?.apelido || s.local_id}</div>}
                    <div style={{ fontSize: 11, padding: '2px 8px', borderRadius: 8, background: bg+'30', color: bg, display: 'inline-block', width: 'fit-content', fontWeight: 600 }}>{s.status}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Fechar</button>
          <button className="btn btn-primary" onClick={onNewShow}><Plus size={14}/> Novo Show neste Dia</button>
        </div>
      </div>
    </div>
  );
}

// ── Views de Agenda ──
function MonthView({ year, month, shows, teatros, onDayClick }) {
  const today = new Date();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  return (
    <div className="cal-grid" style={{ height: '100%', borderRadius: 'var(--r2)', border: '1px solid var(--border)' }}>
      {DIAS.map(d => <div key={d} className="cal-head">{d}</div>)}
      {cells.map((day, i) => {
        if (!day) return <div key={`e${i}`} className="cal-day other" />;
        const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
        const dayShows = shows.filter(s => {
          const dt = new Date(s.data_inicio);
          return dt.getFullYear() === year && dt.getMonth() === month && dt.getDate() === day;
        });
        return (
          <div key={day} className={`cal-day ${isToday ? 'today' : ''}`} style={{ minHeight: 90, cursor: 'pointer' }} onClick={() => onDayClick(day, dayShows)}>
            <div className="cal-num">{day}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {dayShows.map(s => {
                const bg = s.colorId ? GOOGLE_COLORS[s.colorId] : (s.status === 'Agendado' ? '#FFD700' : '#39FF14');
                return (
                  <div key={s.id} style={{ padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600, background: bg+'22', color: bg, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', border: `1px solid ${bg}44` }}>
                    {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} {s.nome}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekView({ date, shows, teatros, onShowClick, onDayClick }) {
  const start = new Date(date);
  start.setDate(start.getDate() - start.getDay());
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
  const today = new Date();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, height: '100%', overflow: 'auto' }}>
      {days.map(d => {
        const isToday = d.toDateString() === today.toDateString();
        const dayShows = shows.filter(s => new Date(s.data_inicio).toDateString() === d.toDateString());
        return (
          <div key={d.toISOString()} onClick={() => onDayClick(d.getDate(), dayShows)}
            style={{ background: isToday ? 'rgba(255,0,127,0.06)' : 'var(--surface)', border: `1px solid ${isToday ? 'var(--pink)' : 'var(--border)'}`, borderRadius: 10, padding: 10, cursor: 'pointer', minHeight: 200 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: isToday ? 'var(--pink)' : 'var(--text2)', marginBottom: 8, textAlign: 'center' }}>
              {DIAS[d.getDay()]} <br />
              <span style={{ fontSize: 20, fontWeight: 800, color: isToday ? 'var(--pink)' : 'var(--text)' }}>{d.getDate()}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {dayShows.map(s => {
                const bg = s.colorId ? GOOGLE_COLORS[s.colorId] : '#FFD700';
                return (
                  <div key={s.id} onClick={e => { e.stopPropagation(); onShowClick(s); }}
                    style={{ padding: '6px 8px', borderRadius: 6, background: bg+'22', border: `1px solid ${bg}55`, fontSize: 10, fontWeight: 600, cursor: 'pointer' }}>
                    {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}<br/>{s.nome}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function DayView({ date, shows, teatros, onShowClick, onNewShow }) {
  const dayShows = shows.filter(s => new Date(s.data_inicio).toDateString() === date.toDateString()).sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio));
  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ paddingBottom: 12, borderBottom: '1px solid var(--border)', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontWeight: 700 }}>{date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3>
        <button className="btn btn-primary btn-sm" onClick={onNewShow}><Plus size={12}/> Novo Show</button>
      </div>
      {dayShows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
          <Calendar size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
          <div>Nenhum show agendado para este dia.</div>
        </div>
      ) : (
        dayShows.map(s => {
          const bg = s.colorId ? GOOGLE_COLORS[s.colorId] : '#FFD700';
          return (
            <div key={s.id} onClick={() => onShowClick(s)}
              style={{ padding: '16px 20px', borderRadius: 12, background: bg+'18', border: `2px solid ${bg}44`, cursor: 'pointer', marginBottom: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{s.nome}</div>
              <div style={{ color: 'var(--text2)', fontSize: 13, marginTop: 4 }}>
                {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} → {new Date(s.data_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </div>
              {s.local_id && <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>📍 {teatros.find(t => t.id === s.local_id)?.apelido}</div>}
            </div>
          );
        })
      )}
    </div>
  );
}

function YearView({ year, shows, onMonthClick }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, height: '100%', overflowY: 'auto' }}>
      {MESES.map((mes, mi) => {
        const showsDoMes = shows.filter(s => { const d = new Date(s.data_inicio); return d.getFullYear() === year && d.getMonth() === mi; });
        return (
          <div key={mi} onClick={() => onMonthClick(mi)}
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 14, cursor: 'pointer', transition: '0.15s' }}>
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8, color: showsDoMes.length ? 'var(--pink)' : 'var(--text2)' }}>{mes}</div>
            {showsDoMes.length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Sem shows</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {showsDoMes.slice(0, 4).map(s => (
                  <div key={s.id} style={{ fontSize: 10, color: 'var(--text2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {new Date(s.data_inicio).getDate()}/{mi+1} · {s.nome}
                  </div>
                ))}
                {showsDoMes.length > 4 && <div style={{ fontSize: 10, color: 'var(--text3)' }}>+{showsDoMes.length - 4} mais...</div>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Gerar descrição formatada por categoria para o Google Calendar (Conforme requisitos estritos de v33)
export function gerarDescricao(profNomes, equipIds, equipamentos) {
  const porCat = {};
  equipIds.forEach(id => {
    const eq = equipamentos.find(e => e.id === id);
    if (!eq) return;
    let cat = eq.categoria || 'Outros';
    if (cat.toLowerCase().startsWith('câmera')) cat = 'Câmera';
    else if (cat.toLowerCase().startsWith('lente')) cat = 'Lente';
    else if (cat.toLowerCase().startsWith('tripé')) cat = 'Tripé';
    else if (cat.toLowerCase().startsWith('bateria')) cat = 'Bateria';
    else if (cat.toLowerCase().startsWith('memória')) cat = 'Memória';
    else if (cat.toLowerCase().startsWith('gravador')) cat = 'Gravador';
    else if (cat.toLowerCase().startsWith('microfone')) cat = 'Microfone';
    else if (cat.toLowerCase().startsWith('cabo')) cat = 'Cabo';
    else if (cat.toLowerCase().startsWith('acessório')) cat = 'Acessório';

    if (!porCat[cat]) porCat[cat] = [];
    porCat[cat].push(eq.nome_modelo || eq.id);
  });

  let desc = `👥 EQUIPE: ${profNomes.join(', ')}\n\n📦 EQUIPAMENTOS:\n`;

  // 1. Câmera
  if (porCat['Câmera'] && porCat['Câmera'].length > 0) {
    desc += `\nCâmera:\n`;
    porCat['Câmera'].forEach(c => {
      desc += `  - ${c}\n`;
    });
  }

  // 2. Lente
  if (porCat['Lente'] && porCat['Lente'].length > 0) {
    desc += `\nLente:\n`;
    porCat['Lente'].forEach(l => {
      desc += `  - ${l}\n`;
    });
  }

  // 3. Tripé
  if (porCat['Tripé'] && porCat['Tripé'].length > 0) {
    desc += `\nTripé:\n`;
    porCat['Tripé'].forEach(t => {
      desc += `  - ${t}\n`;
    });
  }

  // 4. Bateria
  if (porCat['Bateria'] && porCat['Bateria'].length > 0) {
    desc += `\nBateria:\n`;
    porCat['Bateria'].forEach(b => {
      desc += `  - ${b}\n`;
    });
  }

  // 5. Memória
  if (porCat['Memória'] && porCat['Memória'].length > 0) {
    desc += `\nMemória:\n`;
    porCat['Memória'].forEach(m => {
      desc += `  - ${m}\n`;
    });
  }

  // 6. Gravador & Cabos
  const gravadores = porCat['Gravador'] || [];
  const cabos = porCat['Cabo'] || [];
  if (gravadores.length > 0 || cabos.length > 0) {
    desc += `\nGravador:\n`;
    gravadores.forEach(g => {
      desc += `  - ${g}\n`;
    });
    cabos.forEach(c => {
      desc += `  - ${c}\n`;
    });
  }

  // Outros itens
  const outros = [];
  if (porCat['Microfone']) porCat['Microfone'].forEach(m => outros.push(m));
  if (porCat['Acessório']) porCat['Acessório'].forEach(a => outros.push(a));
  
  const mapped = ['Câmera', 'Lente', 'Tripé', 'Bateria', 'Memória', 'Gravador', 'Microfone', 'Cabo', 'Acessório'];
  Object.entries(porCat).forEach(([cat, itens]) => {
    if (!mapped.includes(cat)) {
      itens.forEach(it => outros.push(`${cat}: ${it}`));
    }
  });

  if (outros.length > 0) {
    desc += `\nOutros:\n`;
    outros.forEach(o => {
      desc += `  - ${o}\n`;
    });
  }

  return desc;
}

// ── App Principal ──
export default function AgendaApp({ isMapsLoaded }) {
  const { shows, equipamentos, teatros, profissionais, addShow, updateShow, googleUser } = useStore();
  const { listarEventos, criarEvento, atualizarEvento } = useGoogleCalendar();
  const isLoaded = isMapsLoaded;
  const [curDate, setCurDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month');
  const [drawerShow, setDrawerShow] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newShowDate, setNewShowDate] = useState(null);
  const [dayModal, setDayModal] = useState(null);
  const [activeTab, setActiveTab] = useState('local');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [showBulkDelete, setShowBulkDelete] = useState(false);

  const year = curDate.getFullYear();
  const month = curDate.getMonth();

  function navPrev() {
    if (viewMode === 'month') setCurDate(new Date(year, month - 1, 1));
    else if (viewMode === 'week') { const d = new Date(curDate); d.setDate(d.getDate() - 7); setCurDate(d); }
    else if (viewMode === 'day') { const d = new Date(curDate); d.setDate(d.getDate() - 1); setCurDate(d); }
    else if (viewMode === 'year') setCurDate(new Date(year - 1, 0, 1));
  }
  function navNext() {
    if (viewMode === 'month') setCurDate(new Date(year, month + 1, 1));
    else if (viewMode === 'week') { const d = new Date(curDate); d.setDate(d.getDate() + 7); setCurDate(d); }
    else if (viewMode === 'day') { const d = new Date(curDate); d.setDate(d.getDate() + 1); setCurDate(d); }
    else if (viewMode === 'year') setCurDate(new Date(year + 1, 0, 1));
  }

  function getNavLabel() {
    if (viewMode === 'month') return curDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    if (viewMode === 'week') {
      const start = new Date(curDate); start.setDate(curDate.getDate() - curDate.getDay());
      const end = new Date(start); end.setDate(start.getDate() + 6);
      return `${start.getDate()} ${MESES_CURTO[start.getMonth()]} – ${end.getDate()} ${MESES_CURTO[end.getMonth()]}`;
    }
    if (viewMode === 'day') return curDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    if (viewMode === 'year') return `${year}`;
    return '';
  }

  function handleDayClick(day, dayShows) {
    const clickedDate = new Date(year, month, day);
    if (dayShows.length > 0) {
      setDayModal({ day, shows: dayShows, date: clickedDate });
    } else {
      setNewShowDate(clickedDate);
      setShowNewModal(true);
    }
  }

  async function handleRefresh(isManual = false) {
    if (!googleUser?.accessToken) {
      if (isManual) setToastMsg('Faça login com o Google para sincronizar.');
      return;
    }
    setIsRefreshing(true);
    try {
      // 1. Sincronização Bidirecional: Envia shows locais sem google_event_id para o Google Calendar
      // e atualiza os shows já vinculados para manter consistência
      let exportados = 0;
      const showsLocaisSemGoogle = shows.filter(s => !s.google_event_id && s.status !== 'Finalizado');
      for (const showLocal of showsLocaisSemGoogle) {
        const profNomes = (showLocal.profissionais || []).map(pid => profissionais.find(p => p.id === pid)?.nome).filter(Boolean);
        const desc = gerarDescricao(profNomes, showLocal.equipamentos || [], equipamentos);
        const gid = await criarEvento(googleUser.accessToken, { ...showLocal, descricao: desc }, profNomes, showLocal.equipamentos || []);
        if (gid) {
          updateShow({ ...showLocal, google_event_id: gid });
          exportados++;
        }
      }

      const showsLocaisComGoogle = shows.filter(s => s.google_event_id && s.status !== 'Finalizado');
      for (const showLocal of showsLocaisComGoogle) {
        const profNomes = (showLocal.profissionais || []).map(pid => profissionais.find(p => p.id === pid)?.nome).filter(Boolean);
        const desc = gerarDescricao(profNomes, showLocal.equipamentos || [], equipamentos);
        await atualizarEvento(googleUser.accessToken, showLocal.google_event_id, { ...showLocal, descricao: desc }, profNomes, showLocal.equipamentos || []);
      }

      // 2. Importar do Google Calendar para o Site
      const evs = await listarEventos(googleUser.accessToken);
      let novos = 0, atualizados = 0;
      for (const ev of (evs || [])) {
        if (!ev.start) continue;
        const evStart = ev.start.dateTime || ev.start.date;
        const evEnd = ev.end?.dateTime || ev.end?.date;
        const showEx = shows.find(s => s.google_event_id === ev.id);
        if (showEx) { 
          updateShow({ 
            ...showEx, 
            data_inicio: new Date(evStart).toISOString(), 
            data_fim: new Date(evEnd).toISOString(), 
            nome: ev.summary || showEx.nome, 
            colorId: ev.colorId 
          }); 
          atualizados++; 
        } else { 
          addShow({ 
            id: 'gc-'+ev.id, 
            nome: ev.summary||'Show Importado', 
            local_id: teatros[0]?.id||'', 
            data_inicio: new Date(evStart).toISOString(), 
            data_fim: new Date(evEnd).toISOString(), 
            profissionais: [], 
            equipamentos: [], 
            status: 'Agendado', 
            retorno_casa: 'C01', 
            snapshot_kit: [], 
            google_event_id: ev.id, 
            colorId: ev.colorId 
          }, 'Importação Google'); 
          novos++; 
        }
      }
      if (isManual) {
        setToastMsg(`✅ Sincronizado: ${novos} importados, ${atualizados} atualizados, ${exportados} enviados para o Google Calendar.`);
      }
    } catch (err) {
      console.warn("Erro de sincronização automática silenciosa:", err);
      if (isManual) {
        setToastMsg('❌ Erro na sincronização.');
      }
    }
    setIsRefreshing(false);
  }

  // Auto-sync na inicialização se logado ou ao trocar pra aba google
  useEffect(() => {
    if (googleUser?.accessToken && (activeTab === 'google' || activeTab === 'local')) {
      handleRefresh(false);
    }
  }, [googleUser?.accessToken]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', position: 'relative' }}>
      {toastMsg && <Toast message={toastMsg} type="success" onDone={() => setToastMsg('')} />}

      {/* Tabs Local / Google */}
      <div className="flex-between" style={{ paddingBottom: 14, flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: 3, borderRadius: 8 }}>
            <button className={`btn ${activeTab === 'local' ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '5px 12px', minHeight: 30, fontSize: 12 }} onClick={() => setActiveTab('local')}>📅 Agenda do Site</button>
            <button className={`btn ${activeTab === 'google' ? 'btn-primary' : 'btn-ghost'}`} style={{ padding: '5px 12px', minHeight: 30, fontSize: 12 }} onClick={() => setActiveTab('google')}>🗓️ Google Calendar</button>
          </div>

          {/* Seletor de view (só na aba local) */}
          {activeTab === 'local' && (
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', padding: 3, borderRadius: 8 }}>
              {[['day','Dia'],['week','Semana'],['month','Mês'],['year','Ano']].map(([v, l]) => (
                <button key={v} className={`btn ${viewMode === v ? 'btn-secondary' : 'btn-ghost'}`} style={{ padding: '5px 10px', minHeight: 30, fontSize: 11 }} onClick={() => setViewMode(v)}>{l}</button>
              ))}
            </div>
          )}
        </div>

        {activeTab === 'local' && (
          <div className="flex-gap">
            <button className="btn btn-ghost btn-icon" onClick={navPrev}><ChevronLeft size={16}/></button>
            <span style={{ fontSize: 14, fontWeight: 700, minWidth: 160, textAlign: 'center' }}>{getNavLabel()}</span>
            <button className="btn btn-ghost btn-icon" onClick={navNext}><ChevronRight size={16}/></button>
            {googleUser?.accessToken && (
              <button className="btn btn-secondary btn-sm" onClick={() => handleRefresh(true)} disabled={isRefreshing}>
                <RefreshCw size={12} className={isRefreshing ? 'spin' : ''} /> Sync
              </button>
            )}
            <button className="btn btn-danger btn-sm" onClick={() => setShowBulkDelete(true)}>
              <Trash2 size={12}/> Excluir Múltiplos
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => { setNewShowDate(curDate); setShowNewModal(true); }}>
              <Plus size={12}/> Novo Show
            </button>
          </div>
        )}
      </div>

      {/* Conteúdo */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {activeTab === 'google' ? (
          <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--surface)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
            <div style={{ padding: '10px 16px', background: 'var(--surface2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: googleUser ? '#39FF14' : '#FF4444' }} />
                <span style={{ fontSize: 12, color: 'var(--text2)' }}>{googleUser ? `Conectado: ${googleUser.email}` : 'Não conectado ao Google'}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {googleUser && <button className="btn btn-secondary btn-sm" onClick={() => handleRefresh(true)} disabled={isRefreshing}><RefreshCw size={11}/> Sincronizar</button>}
                <button className="btn btn-secondary btn-sm" onClick={() => window.open('https://calendar.google.com/calendar/r', '_blank')}><ExternalLink size={11}/> Abrir</button>
                <button className="btn btn-primary btn-sm" onClick={() => { setNewShowDate(new Date()); setShowNewModal(true); }}><Plus size={11}/> Novo Show</button>
              </div>
            </div>
            {googleUser?.email ? (
              <iframe
                src={`https://calendar.google.com/calendar/embed?src=${encodeURIComponent(googleUser.email)}&color=%23039BE5&mode=MONTH&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=0&showCalendars=0&showTz=0&hl=pt_BR`}
                style={{ border: 0, width: '100%', flex: 1 }} frameBorder="0" title="Google Calendar"
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
              />
            ) : (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                <div style={{ fontSize: 40 }}>🗓️</div>
                <div style={{ fontWeight: 700 }}>Conecte sua conta Google</div>
                <div style={{ color: 'var(--text3)', fontSize: 13, textAlign: 'center' }}>Use o botão "Conectar Google" na barra superior.</div>
                <button className="btn btn-secondary btn-sm" onClick={() => window.open('https://calendar.google.com', '_blank')}><ExternalLink size={12}/> Abrir Google Calendar</button>
              </div>
            )}
          </div>
        ) : (
          <>
            {viewMode === 'month' && <MonthView year={year} month={month} shows={shows} teatros={teatros} onDayClick={handleDayClick} />}
            {viewMode === 'week' && <WeekView date={curDate} shows={shows} teatros={teatros} onShowClick={s => setDrawerShow(s)} onDayClick={(d, dayShows) => { const dt = new Date(curDate); dt.setDate(dt.getDate() - dt.getDay() + d); handleDayClick(dt.getDate(), dayShows); }} />}
            {viewMode === 'day' && <DayView date={curDate} shows={shows} teatros={teatros} onShowClick={s => setDrawerShow(s)} onNewShow={() => { setNewShowDate(curDate); setShowNewModal(true); }} />}
            {viewMode === 'year' && <YearView year={year} shows={shows} onMonthClick={mi => { setCurDate(new Date(year, mi, 1)); setViewMode('month'); }} />}
          </>
        )}
      </div>

      {/* Modals */}
      {dayModal && (
        <DayShowsModal
          day={dayModal.day} month={month} year={year}
          shows={dayModal.shows} teatros={teatros}
          onClose={() => setDayModal(null)}
          onNewShow={() => { setNewShowDate(dayModal.date); setShowNewModal(true); setDayModal(null); }}
          onSelectShow={s => { setDrawerShow(s); setDayModal(null); }}
        />
      )}
      {drawerShow && <ShowDrawer show={drawerShow} onClose={() => setDrawerShow(null)} />}
      {showNewModal && <ShowDrawer show={null} newShowDate={newShowDate} onClose={() => { setShowNewModal(false); setNewShowDate(null); }} />}
      {showBulkDelete && <BulkDeleteModal onClose={() => setShowBulkDelete(false)} />}
    </div>
  );
}

// ── Drawer de criação/edição de show ──
function ShowDrawer({ show, newShowDate, onClose }) {
  const { shows, equipamentos, teatros, profissionais, addShow, updateShow, liberarShow, removeShow, googleUser, currentProfessional } = useStore();
  const { criarEvento, atualizarEvento, deletarEvento } = useGoogleCalendar();
  const [showNovoTeatro, setShowNovoTeatro] = useState(false);

  const initialDateStr = newShowDate ? new Date(new Date(newShowDate).setHours(12,0,0,0)).toISOString().slice(0,16) : '';

  const [f, setF] = useState({
    id: show?.id || '',
    nome: show?.nome || '',
    local_id: show?.local_id || '',
    data_inicio: show?.data_inicio ? new Date(show.data_inicio).toISOString().slice(0,16) : initialDateStr,
    data_fim: show?.data_fim ? new Date(show.data_fim).toISOString().slice(0,16) : initialDateStr,
    profissionais: show?.profissionais || [],
    equipamentos_sel: show?.equipamentos || [],
    status: show?.status || 'Agendado',
    retorno_casa: show?.retorno_casa || 'C01',
  });

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  // Auto-retorno por base
  useEffect(() => {
    if (!f.profissionais.length) return;
    const casas = f.profissionais.map(pid => profissionais.find(p => p.id === pid)?.casa_base).filter(Boolean);
    const unique = [...new Set(casas)];
    if (unique.length === 1) setF(prev => ({ ...prev, retorno_casa: unique[0] }));
  }, [f.profissionais, profissionais]);

  // Auto-kit padrão do teatro
  useEffect(() => {
    if (!f.local_id || show) return;
    const teatro = teatros.find(t => t.id === f.local_id);
    if (teatro?.kit_padrao?.length > 0) {
      setF(prev => ({ ...prev, equipamentos_sel: teatro.kit_padrao }));
      setToast(`Kit padrão "${teatro.apelido}" aplicado`);
    }
  }, [f.local_id, teatros, show]);

  // Auto-cabos ao adicionar profissional
  useEffect(() => {
    if (!f.profissionais.length || show) return;
    const novosEquips = [...f.equipamentos_sel];
    let adicionou = false;
    f.profissionais.forEach(pid => {
      const cabos = EQUIP_FIXO_PROF[pid] || [];
      cabos.forEach(cabId => {
        if (!novosEquips.includes(cabId) && equipamentos.find(e => e.id === cabId)) {
          novosEquips.push(cabId);
          adicionou = true;
        }
      });
    });
    if (adicionou) {
      setF(prev => ({ ...prev, equipamentos_sel: novosEquips }));
    }
  }, [f.profissionais]);

  async function save() {
    if (!f.nome || !f.local_id || !f.data_inicio || !f.data_fim) { alert('Preencha Nome, Local e Datas.'); return; }
    const profNomes = f.profissionais.map(pid => profissionais.find(p => p.id === pid)?.nome).filter(Boolean);
    
    // Emojis mapeados para profissionais
    const emojiMap = {
      'jhonny': '💛',
      'bia': '🩷',
      'diogo': '🤓',
      'miguel': '🦾'
    };
    
    // Limpar emojis conhecidos do título original para evitar duplicações
    let nomeLimpo = f.nome;
    Object.values(emojiMap).forEach(emj => {
      nomeLimpo = nomeLimpo.replace(emj, '');
    });
    nomeLimpo = nomeLimpo.trim();
    
    // Prefixar os emojis na ordem correta
    const emojisStr = f.profissionais
      .map(pid => emojiMap[pid])
      .filter(Boolean)
      .join('');
      
    let finalName = emojisStr ? `${emojisStr} ${nomeLimpo}` : nomeLimpo;
    
    let mudouProf = false;
    if (show) {
      const pA = [...(show.profissionais||[])].sort().join(',');
      const pD = [...f.profissionais].sort().join(',');
      if (pA !== pD) { mudouProf = true; finalName += ' (TY)'; }
    }
    const payload = { ...f, nome: finalName, equipamentos: f.equipamentos_sel, data_inicio: new Date(f.data_inicio).toISOString(), data_fim: new Date(f.data_fim).toISOString() };
    const descricao = gerarDescricao(profNomes, f.equipamentos_sel, equipamentos);
    
    if (show) {
      if (googleUser?.accessToken) {
        if (!show.google_event_id) {
          // Não tinha evento no Google ainda (criado offline ou sem login), cria agora!
          const gid = await criarEvento(googleUser.accessToken, { ...payload, descricao }, profNomes, f.equipamentos_sel);
          if (gid) {
            payload.google_event_id = gid;
          }
        } else {
          // Já tinha, então atualiza!
          await atualizarEvento(googleUser.accessToken, show.google_event_id, { ...payload, descricao }, profNomes, f.equipamentos_sel);
        }
      }
      updateShow(payload);
    } else {
      let gid = null;
      if (googleUser?.accessToken) {
        gid = await criarEvento(googleUser.accessToken, { ...payload, descricao }, profNomes, f.equipamentos_sel);
      }
      addShow({ ...payload, google_event_id: gid }, currentProfessional?.nome || 'Operador');
    }
    onClose();
  }

  async function handleDelete() {
    if (show?.google_event_id && googleUser?.accessToken) await deletarEvento(googleUser.accessToken, show.google_event_id);
    removeShow(show.id, 'Excluído pelo operador', currentProfessional?.nome || 'Operador');
    setConfirmDelete(false); onClose();
  }

  let availableEqs = equipamentos.filter(e => e.status_saude !== '⚪');
  if (f.data_inicio) {
    const dataRef = new Date(f.data_inicio);
    const anoRef = dataRef.getFullYear();
    const mesRef = dataRef.getMonth();
    const diaRef = dataRef.getDate();
    
    const eqsEmUsoNoDia = shows
      .filter(s => {
        if (s.id === show?.id || s.status === 'Finalizado') return false;
        const d = new Date(s.data_inicio);
        return d.getFullYear() === anoRef && d.getMonth() === mesRef && d.getDate() === diaRef;
      })
      .flatMap(s => s.equipamentos || []);
      
    availableEqs = equipamentos.filter(e => {
      if (e.status_saude === '⚪') return false;
      if (e.categoria === 'Câmera') {
        return !eqsEmUsoNoDia.includes(e.id);
      }
      return true;
    });
  }
  const showEncerrado = show && show.status !== 'Finalizado' && new Date() > new Date(new Date(show.data_fim).getTime() + 10800000);

  return (
    <div className="drawer">
      {toast && <Toast message={toast} type="info" onDone={() => setToast('')} />}
      <div className="drawer-header">
        <h3>{show ? 'Editar Show' : 'Novo Show'}</h3>
        <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
      </div>
      <div className="drawer-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {showEncerrado && (
          <button className="btn btn-green" style={{ width: '100%', justifyContent: 'center', padding: 12 }} onClick={() => { liberarShow(show.id, currentProfessional?.nome || 'Operador'); onClose(); }}>
            <Zap size={14}/> Liberar Show (Buffer Expirado)
          </button>
        )}
        <div className="form-group"><label className="form-label">Nome do Show *</label><input className="form-input" value={f.nome} onChange={e => setF(p => ({ ...p, nome: e.target.value }))}/></div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Local/Teatro *</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <select className="form-input" value={f.local_id} onChange={e => setF(p => ({ ...p, local_id: e.target.value }))} style={{ flex: 1 }}>
                <option value="">Selecionar...</option>
                {teatros.map(t => <option key={t.id} value={t.id}>{t.apelido}</option>)}
              </select>
              <button className="btn btn-ghost btn-icon" title="Cadastrar novo teatro" onClick={() => setShowNovoTeatro(true)} style={{ flexShrink: 0 }}><Plus size={14}/></button>
            </div>
          </div>
          <div className="form-group"><label className="form-label">Retorno Base</label>
            <div className="form-input" style={{ background: 'rgba(255,255,255,0.02)', color: 'var(--green)' }}>{CASAS[f.retorno_casa]?.nome || f.retorno_casa}</div>
          </div>
        </div>
        <div className="form-row">
          <div className="form-group"><label className="form-label">Início *</label><input type="datetime-local" className="form-input" value={f.data_inicio} onChange={e => setF(p => ({ ...p, data_inicio: e.target.value }))}/></div>
          <div className="form-group"><label className="form-label">Fim *</label><input type="datetime-local" className="form-input" value={f.data_fim} onChange={e => setF(p => ({ ...p, data_fim: e.target.value }))}/></div>
        </div>

        {/* Equipe */}
        <div>
          <label className="form-label">Equipe ({f.profissionais.length} sel.)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {profissionais.map(p => {
              const isSel = f.profissionais.includes(p.id);
              const cfg = PROF_CONFIG[p.id] || { cor: p.cor || '#fff' };
              return (
                <div key={p.id} onClick={() => setF(prev => ({ ...prev, profissionais: isSel ? prev.profissionais.filter(x => x !== p.id) : [...prev.profissionais, p.id] }))}
                  style={{ cursor: 'pointer', padding: '6px 12px', borderRadius: 20, fontSize: 12, fontWeight: isSel ? 700 : 400, background: isSel ? cfg.cor : 'rgba(255,255,255,0.06)', color: isSel ? '#000' : '#fff', border: `2px solid ${isSel ? cfg.cor : 'transparent'}`, display: 'flex', alignItems: 'center', gap: 5, transition: 'all 0.15s' }}>
                  {isSel && <CheckCircle2 size={11}/>}
                  {p.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim()}
                </div>
              );
            })}
          </div>
        </div>

        {/* Kit Técnico */}
        <div>
          <label className="form-label">Kit Técnico ({f.equipamentos_sel.length} sel.)</label>
          <EquipSeletor equipamentos={availableEqs} selecionados={f.equipamentos_sel} onChange={ids => setF(prev => ({ ...prev, equipamentos_sel: ids }))} />
        </div>
      </div>

      <div style={{ padding: 16, borderTop: '1px solid var(--border)', background: 'rgba(10,10,10,0.95)', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={save}>
          {show ? '💾 Salvar e Sincronizar' : '➕ Criar Show'}
        </button>
        {show && (
          <button className="btn btn-danger btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setConfirmDelete(true)}>
            <Trash2 size={12}/> Excluir {show.google_event_id ? '+ Google Calendar' : ''}
          </button>
        )}
      </div>

      {confirmDelete && <ConfirmModal message={`Excluir "${show.nome}"?${show.google_event_id ? '\nRemoverá do Google Calendar também.' : ''}`} onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />}
      {showNovoTeatro && <QuickTeatroModal isLoaded={isLoaded} onClose={() => setShowNovoTeatro(false)} onSaved={id => { setF(p => ({ ...p, local_id: id })); setShowNovoTeatro(false); }} />}
    </div>
  );
}

// ── Modal rápido de cadastro de teatro ──
function QuickTeatroModal({ isLoaded, onClose, onSaved }) {
  const { addTeatro, currentProfessional } = useStore();
  const [f, setF] = useState({ apelido: '', endereco: '', lat: null, lng: null, foto: null });
  const autocompleteRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isLoaded || !window.google || !inputRef.current) return;
    const node = inputRef.current;

    if (autocompleteRef.current) return;

    const auto = new window.google.maps.places.Autocomplete(node, {
      componentRestrictions: { country: 'br' },
      fields: ['address_components', 'geometry', 'name', 'formatted_address', 'photos']
    });

    auto.addListener('place_changed', () => {
      const place = auto.getPlace();
      if (!place.geometry) return;
      let foto = null;
      try { if (place.photos?.length) foto = place.photos[0].getUrl({ maxWidth: 800 }); } catch {}
      
      setF(prev => ({
        ...prev,
        apelido: prev.apelido || place.name || '',
        endereco: place.formatted_address || '',
        lat: place.geometry.location.lat(),
        lng: place.geometry.location.lng(),
        foto: prev.foto || foto,
      }));
    });

    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    };
    node.addEventListener('keydown', handleKeyDown);

    autocompleteRef.current = {
      autocomplete: auto,
      node,
      listener: handleKeyDown
    };

    return () => {
      if (autocompleteRef.current) {
        const { autocomplete, node, listener } = autocompleteRef.current;
        if (window.google && window.google.maps && window.google.maps.event) {
          window.google.maps.event.clearInstanceListeners(autocomplete);
        }
        if (node) {
          node.removeEventListener('keydown', listener);
        }
        autocompleteRef.current = null;
      }
    };
  }, [isLoaded]);

  function save() {
    if (!f.apelido) { alert('Informe um nome para o teatro.'); return; }
    const id = 'T' + Date.now();
    const fotoFinal = f.foto || (f.lat && f.lng ? `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}` : null);
    addTeatro({ id, apelido: f.apelido, endereco: f.endereco, lat: f.lat || -23.55, lng: f.lng || -46.63, foto: fotoFinal, tamanho: 'medio', kit_padrao: [] }, currentProfessional?.nome || 'Operador');
    onSaved(id);
  }

  const previewFoto = f.foto || (f.lat && f.lng ? `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}` : null);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ 
        maxWidth: 460, 
        border: '1px solid rgba(255, 215, 0, 0.3)',
        borderTop: '4px solid var(--yellow)',
        boxShadow: '0 0 35px rgba(255, 215, 0, 0.15)',
        background: 'rgba(12, 12, 16, 0.95)',
        backdropFilter: 'blur(25px)',
        borderRadius: '20px',
        overflow: 'hidden'
      }}>
        <div className="modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 15 }}>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--yellow)', textShadow: '0 0 10px rgba(255, 215, 0, 0.2)' }}>🎭 Cadastrar Teatro Rápido</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} style={{ color: 'var(--text2)' }}><X size={16}/></button>
        </div>
        
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 22px' }}>
          
          <div className="form-group">
            <label className="form-label" style={{ color: 'var(--yellow)', fontWeight: 700 }}>🔍 Buscar no Google Maps</label>
            <input 
              ref={inputRef} 
              className="form-input" 
              placeholder={isLoaded ? "Digite o nome (Ex: Teatro Alfa)..." : "Carregando Google Maps..."} 
              disabled={!isLoaded}
              style={{ 
                borderColor: f.lat ? 'var(--green)' : 'rgba(255,255,255,0.15)',
                boxShadow: f.lat ? '0 0 10px rgba(57, 255, 20, 0.15)' : 'none',
                background: 'rgba(255,255,255,0.03)',
                transition: 'all 0.3s'
              }} 
            />
            {f.lat ? (
              <div style={{ fontSize: 11, color: 'var(--green)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                <CheckCircle2 size={13} /> Localização e Fachada Vinculadas
              </div>
            ) : (
              <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>Busque o local para preencher endereço e coordenadas automaticamente.</div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Nome / Apelido do Teatro *</label>
            <input 
              className="form-input" 
              value={f.apelido} 
              onChange={e => setF(p => ({ ...p, apelido: e.target.value }))} 
              placeholder="Ex: Teatro Alfa"
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />
          </div>

          {previewFoto && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label className="form-label" style={{ color: 'var(--text2)' }}>Fachada Dinâmica (Street View / Maps)</label>
              <div style={{ 
                width: '100%', 
                height: 160, 
                borderRadius: 12, 
                overflow: 'hidden', 
                border: '1px solid rgba(255, 215, 0, 0.2)',
                boxShadow: '0 4px 15px rgba(0,0,0,0.5)',
                position: 'relative'
              }}>
                <img src={previewFoto} alt="Fachada" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div style={{ 
                  position: 'absolute', 
                  bottom: 0, 
                  left: 0, 
                  right: 0, 
                  background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)', 
                  padding: '8px 12px',
                  fontSize: 10,
                  color: 'rgba(255,255,255,0.7)',
                  fontWeight: 500
                }}>
                  {f.endereco || 'Endereço não definido'}
                </div>
              </div>
            </div>
          )}
        </div>
        
        <div className="modal-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 15, paddingBottom: 20 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button 
            className="btn btn-primary" 
            onClick={save}
            style={{ 
              background: 'var(--yellow)', 
              color: '#000', 
              boxShadow: '0 0 15px rgba(255, 215, 0, 0.35)',
              fontWeight: 800
            }}
          >
            ✔️ Cadastrar e Selecionar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal de Exclusão de Shows em Lote ──
function BulkDeleteModal({ onClose }) {
  const { shows, removeShow, currentProfessional } = useStore();
  const [selecionados, setSelecionados] = useState([]);
  const [confirmar, setConfirmar] = useState(false);
  const [justificativa, setJustificativa] = useState('');

  const handleToggle = (id) => {
    setSelecionados(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selecionados.length === shows.length) {
      setSelecionados([]);
    } else {
      setSelecionados(shows.map(s => s.id));
    }
  };

  const handleConfirmarExclusao = () => {
    const autor = currentProfessional?.nome || 'Operador';
    selecionados.forEach(id => {
      removeShow(id, justificativa || 'Exclusão em lote', autor);
    });
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 500, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h3>🗑️ Excluir Shows em Lote</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        
        {!confirmar ? (
          <>
            <div className="modal-body" style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--text2)' }}>{selecionados.length} selecionado(s) de {shows.length} shows</span>
                <button className="btn btn-ghost btn-sm" onClick={handleSelectAll} style={{ fontSize: 11 }}>
                  {selecionados.length === shows.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {shows.map(s => {
                  const sel = selecionados.includes(s.id);
                  const dataShow = new Date(s.data_inicio).toLocaleDateString('pt-BR');
                  return (
                    <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8, background: sel ? 'rgba(255,68,68,0.06)' : 'var(--surface2)', border: `1px solid ${sel ? 'var(--red)' : 'var(--border)'}`, cursor: 'pointer' }}>
                      <input type="checkbox" checked={sel} onChange={() => handleToggle(s.id)} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.nome}</div>
                        <div style={{ fontSize: 11, color: 'var(--text3)' }}>{dataShow} · {s.status}</div>
                      </div>
                    </label>
                  );
                })}
                {shows.length === 0 && (
                  <div style={{ textAlign: 'center', padding: 20, color: 'var(--text3)' }}>Nenhum show cadastrado.</div>
                )}
              </div>
            </div>
            <div className="modal-footer" style={{ flexShrink: 0 }}>
              <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
              <button className="btn btn-danger" disabled={selecionados.length === 0} onClick={() => setConfirmar(true)}>
                🗑️ Excluir Selecionados ({selecionados.length})
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ color: 'var(--red)', fontWeight: 800, fontSize: 16 }}>⚠️ Tem certeza?</div>
              <div style={{ fontSize: 14, color: 'var(--text2)' }}>
                Você está prestes a excluir permanentemente <strong>{selecionados.length}</strong> show(s). Esta ação não poderá ser desfeita.
              </div>
              <div className="form-group">
                <label className="form-label">Justificativa da Exclusão</label>
                <input className="form-input" value={justificativa} onChange={e => setJustificativa(e.target.value)} placeholder="Ex: Cancelamento de turnê, erro de cadastro..." />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setConfirmar(false)}>Voltar</button>
              <button className="btn btn-danger" onClick={handleConfirmarExclusao}>✔️ Confirmar Exclusão</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\AuditoriaApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Search, ChevronDown, CheckCircle2, AlertCircle, Package, Trash2 } from 'lucide-react';
import { PROF_CONFIG } from '../components/ProfessionalSelector';

const ACAO_STYLE = {
  'CADASTRO':           { bg:'rgba(0,127,255,0.12)',   color:'var(--blue)' },
  'SAÍDA SHOW':         { bg:'rgba(255,215,0,0.12)',    color:'var(--yellow)' },
  'RETORNO AUTO':       { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'LIBERAÇÃO MANUAL':   { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'MOVIMENTAÇÃO':       { bg:'rgba(255,0,127,0.12)',    color:'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE':  { bg:'rgba(255,70,70,0.1)',     color:'#ff5050' },
  'EXCLUSÃO':           { bg:'rgba(255,70,70,0.15)',    color:'#ff5050' },
};

function formatTimeSafe(timestamp) {
  if (!timestamp) return '--:--';
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '--:--';
  }
}

function formatDateSafe(timestamp) {
  if (!timestamp) return '--/--/----';
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '--/--/----';
    return d.toLocaleDateString('pt-BR');
  } catch (e) {
    return '--/--/----';
  }
}

export default function AuditoriaApp() {
  const { auditoria = [], shows = [], equipamentos = [], updateAuditoriaJustificativa, limparAuditoria } = useStore();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');
  const [groupBy, setGroupBy] = useState('show'); // 'show', 'data', 'nenhum'
  const [expandedShows, setExpandedShows] = useState({});

  const toggleShow = (id) => setExpandedShows(p => ({ ...p, [id]: !p[id] }));

  // Coleta ações de forma segura
  const acoes = [...new Set(auditoria.filter(Boolean).map(a => a.acao).filter(Boolean))];

  const filtered = [...auditoria].filter(Boolean).filter(a => {
    if (filterAcao && a.acao !== filterAcao) return false;
    if (search) {
      const s = search.toLowerCase();
      return [a.item, a.autor, a.acao, a.justificativa, a.origem, a.destino, a.show_nome]
        .some(v => v != null && String(v).toLowerCase().includes(s));
    }
    return true;
  });

  // Agrupamento por Show
  const renderGroupByShow = () => {
    const porShow = {};
    const outros = [];
    
    filtered.forEach(log => {
      if (log.show_id) {
        if (!porShow[log.show_id]) porShow[log.show_id] = [];
        porShow[log.show_id].push(log);
      } else {
        outros.push(log);
      }
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 16 }}>
        {Object.entries(porShow).map(([showId, logs]) => {
          if (!logs || logs.length === 0) return null;
          
          const showObj = shows.find(s => s.id === showId);
          const showNome = showObj ? showObj.nome : logs[0]?.show_nome || 'Show Desconhecido';
          const autor = logs[0]?.autor || 'Desconhecido';
          const dataShow = showObj ? formatDateSafe(showObj.data_inicio) : formatDateSafe(logs[0]?.timestamp);
          const isExp = expandedShows[showId];
          
          return (
            <div key={showId} style={{ background: 'var(--surface2)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div onClick={() => toggleShow(showId)} style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isExp ? 'rgba(255,255,255,0.03)' : 'transparent' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--yellow)', marginBottom: 4 }}>🎭 {showNome}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 12 }}>
                    <span>📅 {dataShow}</span>
                    <span>👤 Por: {autor}</span>
                    <span>📝 {logs.length} movimentações</span>
                  </div>
                </div>
                <ChevronDown size={20} style={{ transform: isExp ? 'rotate(180deg)' : 'none', transition: '0.2s', color: 'var(--text3)' }} />
              </div>
              
              {isExp && (
                <div style={{ padding: 16, borderTop: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {showObj && (
                    <div style={{ marginBottom: 12, padding: 12, background: 'rgba(255,255,255,0.02)', borderRadius: 8, fontSize: 13 }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Informações do Show</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Início:</strong> {new Date(showObj.data_inicio).toLocaleString('pt-BR')}</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Fim:</strong> {new Date(showObj.data_fim).toLocaleString('pt-BR')}</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Status:</strong> {showObj.status}</div>
                    </div>
                  )}
                  {logs.map(entry => {
                    if (!entry) return null;
                    const eqObj = equipamentos.find(e => e.id === entry.item);
                    return <AuditItem key={entry.id} entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                  })}
                </div>
              )}
            </div>
          );
        })}

        {outros.length > 0 && (
          <div style={{ background: 'var(--surface2)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
             <div style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.02)', fontWeight: 800, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>
               🔄 Operações Gerais ({outros.length} registros)
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', padding: 16, gap: 10 }}>
               {outros.map(entry => {
                 if (!entry) return null;
                 const eqObj = equipamentos.find(e => e.id === entry.item);
                 return <AuditItem key={entry.id} entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
               })}
             </div>
          </div>
        )}
      </div>
    );
  };

  // Agrupamento por Data
  const renderGroupByData = () => {
    const porData = filtered.reduce((acc, entry) => {
      if (!entry) return acc;
      const d = formatDateSafe(entry.timestamp);
      acc[d] = acc[d] || [];
      acc[d].push(entry);
      return acc;
    }, {});
    
    return (
      <div>
        {Object.entries(porData).map(([date, entries]) => (
          <div key={date}>
            <div style={{ padding: '8px 16px', background: 'var(--surface2)', fontSize: 12, fontWeight: 700, color: 'var(--text3)', position: 'sticky', top: 0, borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', zIndex: 10 }}>
              {date} ({entries.length} logs)
            </div>
            {entries.map(entry => {
               if (!entry) return null;
               const eqObj = equipamentos.find(e => e.id === entry.item);
               return (
                 <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }} key={entry.id}>
                   <AuditItem entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                 </div>
               );
            })}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Auditoria de Movimentações</h2>
        <div className="flex-gap">
          <div className="search-box" style={{ width: 250 }}>
            <Search size={14} color="var(--text3)" />
            <input placeholder="Buscar (item, autor, motivo)..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 170 }} value={filterAcao} onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="form-input" style={{ width: 150 }} value={groupBy} onChange={e => setGroupBy(e.target.value)}>
            <option value="show">Agrupar por Show</option>
            <option value="data">Agrupar por Data</option>
            <option value="nenhum">Lista Contínua</option>
          </select>
          <button 
            className="btn btn-secondary" 
            style={{ 
              background: 'rgba(255, 70, 70, 0.15)', 
              color: '#ff5050', 
              border: '1px solid rgba(255, 70, 70, 0.3)',
              boxShadow: '0 0 10px rgba(255, 70, 70, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
            onClick={() => {
              if (window.confirm("Tem certeza que deseja limpar todo o histórico de auditoria? Esta ação é irreversível e apagará todas as notas de movimentação.")) {
                limparAuditoria();
              }
            }}
          >
            <Trash2 size={14} /> Limpar Histórico
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum registro encontrado.</div>
        )}
        
        {groupBy === 'show' && renderGroupByShow()}
        {groupBy === 'data' && renderGroupByData()}
        {groupBy === 'nenhum' && (
          <div style={{ padding: '12px 16px' }}>
            {filtered.map(entry => {
              if (!entry) return null;
              const eqObj = equipamentos.find(e => e.id === entry.item);
              return (
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }} key={entry.id}>
                  <AuditItem entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AuditItem({ entry, eqObj, updateAuditoriaJustificativa }) {
  if (!entry) return null;
  const ac = ACAO_STYLE[entry.acao] || { bg: 'rgba(255,255,255,0.05)', color: 'var(--text2)' };
  const nomeEquip = eqObj ? eqObj.nome_modelo : entry.item;
  const isEquip = entry.acao !== 'EXCLUSÃO' && entry.acao !== 'CADASTRO';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '100px 140px 1fr auto', gap: 16, alignItems: 'center' }}>
      <div style={{ fontSize: 11, color: 'var(--text3)' }}>
        {formatTimeSafe(entry.timestamp)}
      </div>
      <div>
        <span className="badge" style={{ background: ac.bg, color: ac.color, padding: '4px 8px', fontSize: 10 }}>{entry.acao}</span>
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
          {isEquip && <Package size={12} color="var(--text3)"/>}
          <span style={{ color: 'var(--text)' }}>{nomeEquip}</span>
          {isEquip && <span style={{ fontSize: 10, color: 'var(--text3)' }}>({entry.item})</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          {entry.origem && entry.destino && (
            <span style={{ fontSize: 11, color: 'var(--text3)', background: 'rgba(255,255,255,0.03)', padding: '2px 8px', borderRadius: 6 }}>
              {entry.origem} → {entry.destino}
            </span>
          )}
          <input
            style={{ fontSize: 12, color: 'var(--text2)', background: 'transparent',
              border: 'none', outline: 'none', width: '100%', padding: '2px 4px',
              borderRadius: 4, cursor: 'text', borderBottom: '1px dashed transparent', transition: '0.2s' }}
            defaultValue={entry.justificativa}
            placeholder="Adicionar nota..."
            onFocus={e => e.target.style.borderBottom = '1px dashed var(--text3)'}
            onBlur={(e) => {
              e.target.style.borderBottom = '1px dashed transparent';
              if (e.target.value !== entry.justificativa) {
                updateAuditoriaJustificativa(entry.id, e.target.value);
              }
            }}
          />
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'right' }}>
        Por: <strong style={{ color: 'var(--text2)' }}>{entry.autor}</strong>
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\CompatibilidadeApp.jsx
import React, { useMemo, useState } from 'react';
import useStore from '../store/useStore';
import { Package, Search, Zap, Layers, RefreshCw, X, Check } from 'lucide-react';

export default function CompatibilidadeApp() {
  const { equipamentos, updateEquipamento, compatibilidades = {}, updateCompatibilidade } = useStore();
  const [search, setSearch] = useState('');
  const [editingModelo, setEditingModelo] = useState(null);

  function handleMudarFamilia(eq) {
    const novoModelo = prompt(`Deseja mover o equipamento ${eq.id} para qual família/modelo?`, eq.nome_modelo);
    if (novoModelo && novoModelo.trim() !== '' && novoModelo.trim() !== eq.nome_modelo) {
      updateEquipamento({ ...eq, nome_modelo: novoModelo.trim() });
    }
  }

  // Agrupa os equipamentos pelo "nome_modelo"
  const familias = useMemo(() => {
    const grupos = {};
    equipamentos.forEach(eq => {
      const modelo = eq.nome_modelo.trim().toUpperCase();
      if (!grupos[modelo]) grupos[modelo] = [];
      grupos[modelo].push(eq);
    });
    return Object.entries(grupos)
      .filter(([_, eqs]) => eqs.length > 0)
      .sort((a, b) => b[1].length - a[1].length); // Ordena por quem tem mais equipamentos
  }, [equipamentos]);

  const filtradas = familias.filter(([modelo]) => modelo.toLowerCase().includes(search.toLowerCase()));
  const todosModelos = familias.map(([mod]) => mod);

  return (
    <div style={{ padding: 20, maxWidth: 1000, margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Layers size={28} color="var(--blue)" />
          <div>
            <h2 style={{ margin: 0 }}>Compatibilidade e Famílias</h2>
            <p style={{ margin: 0, color: 'var(--text3)', fontSize: 13 }}>Equipamentos do mesmo modelo são tratados como "Pools" intercambiáveis na Otimização Logística.</p>
          </div>
        </div>
        <div className="form-group" style={{ margin: 0, width: 250 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color="var(--text3)" style={{ position: 'absolute', left: 10, top: 11 }} />
            <input className="form-input" placeholder="Buscar modelo..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filtradas.map(([modelo, eqs]) => {
          const compativeis = compatibilidades[modelo] || [];
          return (
            <div key={modelo} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Package size={18} color="var(--text2)" />
                  <h4 style={{ margin: 0 }}>{modelo}</h4>
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.1)' }}>{eqs.length} unidades</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {eqs.length > 1 && (
                    <div style={{ fontSize: 11, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <RefreshCw size={12} /> Intercambiáveis
                    </div>
                  )}
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setEditingModelo(modelo)}
                  >
                    ⚙️ Compatibilidades ({compativeis.length})
                  </button>
                </div>
              </div>

              {/* Exibe modelos compatíveis mapeados */}
              {compativeis.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase' }}>Substitutos Aceitáveis:</span>
                  {compativeis.map(c => (
                    <span key={c} className="badge" style={{ background: 'rgba(0, 127, 255, 0.1)', color: 'var(--blue)', border: '1px solid rgba(0, 127, 255, 0.2)' }}>
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {eqs.map(eq => (
                  <div 
                    key={eq.id} 
                    className="chip" 
                    style={{ background: 'rgba(255,255,255,0.05)', cursor: 'pointer', transition: '0.2s' }}
                    onClick={() => handleMudarFamilia(eq)}
                    title="Clique para mudar este item de família"
                  >
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: eq.status_saude === '🟢' ? 'var(--green)' : eq.status_saude === '🟡' ? 'var(--yellow)' : 'var(--red)' }} />
                    {eq.id}
                    <span style={{ opacity: 0.4, fontSize: 10, marginLeft: 4 }}>({eq.localizacao_atual})</span>
                  </div>
                ))}
              </div>

              {eqs.length === 1 && compativeis.length === 0 && (
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                  * Este item é único no inventário e não possui compatibilidades definidas. Adicione compatibilidades para evitar gargalos logísticos.
                </div>
              )}
            </div>
          );
        })}
        {filtradas.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Nenhuma família encontrada.</div>
        )}
      </div>

      {editingModelo && (
        <ModalCompatibilidade
          modelo={editingModelo}
          todosModelos={todosModelos}
          compativosAtuais={compatibilidades[editingModelo] || []}
          onClose={() => setEditingModelo(null)}
          onSave={(selecionados) => {
            updateCompatibilidade(editingModelo, selecionados);
            setEditingModelo(null);
          }}
        />
      )}
    </div>
  );
}

// ── Modal para gerenciar compatibilidade da família ──
function ModalCompatibilidade({ modelo, todosModelos, compativosAtuais, onClose, onSave }) {
  const [selecionados, setSelecionados] = useState(compativosAtuais);
  const outrosModelos = todosModelos.filter(m => m !== modelo);

  const toggle = (mod) => {
    setSelecionados(prev => prev.includes(mod) ? prev.filter(x => x !== mod) : [...prev, mod]);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 460, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0 }}>Substitutos de {modelo}</h3>
            <p style={{ margin: 0, color: 'var(--text3)', fontSize: 11, marginTop: 2 }}>Selecione quais outros modelos podem substituir o {modelo} em shows.</p>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>

        <div className="modal-body" style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {outrosModelos.map(mod => {
            const isSel = selecionados.includes(mod);
            return (
              <label 
                key={mod} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '10px 14px', 
                  borderRadius: 10, 
                  background: isSel ? 'rgba(0,127,255,0.08)' : 'rgba(255,255,255,0.02)', 
                  border: `1px solid ${isSel ? 'var(--blue)' : 'var(--border)'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Package size={16} color={isSel ? 'var(--blue)' : 'var(--text3)'} />
                  <span style={{ fontWeight: 600, fontSize: 13, color: isSel ? '#fff' : 'var(--text2)' }}>{mod}</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={isSel} 
                  onChange={() => toggle(mod)} 
                  style={{ width: 15, height: 15, accentColor: 'var(--blue)' }} 
                />
              </label>
            );
          })}
          {outrosModelos.length === 0 && (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--text3)' }}>Nenhum outro modelo cadastrado no inventário.</div>
          )}
        </div>

        <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={() => onSave(selecionados)}>
            <Check size={14} /> Salvar Compatibilidade
          </button>
        </div>
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\DashboardApp.jsx
import React from 'react';
import useStore from '../store/useStore';
import { Calendar, Package, Clock, Navigation, CheckCircle2, AlertCircle } from 'lucide-react';
import { PROF_CONFIG } from '../components/ProfessionalSelector';

export default function DashboardApp() {
  const { shows, equipamentos, auditoria, teatros, currentProfessional, paradasLogistica = [], removeParadaLogistica } = useStore();

  if (!currentProfessional) return <div style={{ padding: 40 }}>Carregando...</div>;

  const cfg = PROF_CONFIG[currentProfessional.id] || { emoji: '👤', cor: 'var(--blue)' };
  const nomeSimples = currentProfessional.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim();

  // Shows futuros APENAS do profissional logado
  const showsProf = shows
    .filter(s => new Date(s.data_inicio) > new Date() && s.profissionais.includes(currentProfessional.id))
    .sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio));
    
  const proxShow = showsProf[0];
  const teatroProx = proxShow ? teatros.find(t => t.id === proxShow.local_id) : null;

  // Cálculos de tempo para o próximo show
  let tempoSaida = null;
  let tempoChegada = null;
  if (proxShow) {
    const dInicio = new Date(proxShow.data_inicio);
    const dChegada = new Date(dInicio.getTime() - 90 * 60000); // 1h30 antes
    const dSaida = new Date(dChegada.getTime() - 60 * 60000); // 1h de trajeto
    tempoChegada = dChegada.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    tempoSaida = dSaida.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  // Agrupar shows por data para "Inventário a Preparar"
  const showsPendentes = showsProf.filter(s => new Date(s.data_inicio) < new Date(Date.now() + 7 * 86400000));
  const showsPorDia = {};
  showsPendentes.forEach(show => {
    const dia = new Date(show.data_inicio).toLocaleDateString('pt-BR');
    if (!showsPorDia[dia]) showsPorDia[dia] = [];
    showsPorDia[dia].push(show);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 20 }}>
      
      {/* Header do Dashboard focado no profissional */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 40 }}>{cfg.emoji}</div>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: cfg.cor }}>{nomeSimples}</h2>
          <div style={{ fontSize: 13, color: 'var(--text3)' }}>{currentProfessional.cargo} · {currentProfessional.casa_base}</div>
        </div>
      </div>

      {/* Alertas de paradas de logística destinadas a este profissional */}
      {(() => {
        const minhasParadas = paradasLogistica.filter(p => p.profissionais.includes(currentProfessional.id));
        if (minhasParadas.length === 0) return null;
        
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', flexShrink: 0 }}>
            {minhasParadas.map(p => (
              <div 
                key={p.id} 
                className="card" 
                style={{ 
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.05) 0%, rgba(255, 68, 68, 0.03) 100%)', 
                  border: '2px solid var(--yellow)', 
                  padding: 16, 
                  borderRadius: 12,
                  boxShadow: '0 0 15px rgba(255, 215, 0, 0.05)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 24, filter: 'drop-shadow(0 0 4px var(--yellow))' }}>⚠️</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 15, color: 'var(--yellow)', fontWeight: 800 }}>PARADA DE LOGÍSTICA REQUERIDA!</h4>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text2)', lineHeight: 1.4 }}>
                        Você precisa levar os equipamentos abaixo da base <strong>{p.origemNome}</strong> para a base <strong>{p.destinoNome}</strong> para o show <strong>{p.showNome}</strong>.
                      </p>
                      
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {(p.equipamentos || []).map(eq => (
                          <span key={eq.id} className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text2)', border: '1px solid var(--border)', fontSize: 10 }}>
                            📦 {eq.nome_modelo} ({eq.id})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    className="btn btn-secondary btn-sm"
                    style={{ 
                      borderColor: 'var(--yellow)', 
                      color: 'var(--yellow)', 
                      background: 'rgba(255, 215, 0, 0.05)', 
                      fontWeight: 700 
                    }}
                    onClick={() => {
                      removeParadaLogistica(p.id);
                      alert("Parada de logística marcada como concluída!");
                    }}
                  >
                    Parada Realizada
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, flex: 1, minHeight: 0 }}>
        
        {/* Coluna Esquerda: Agenda e Logística */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, overflowY: 'auto', paddingRight: 8 }}>
          
          <div className="card" style={{ padding: 20, background: `linear-gradient(145deg, ${cfg.cor}15 0%, rgba(0,0,0,0) 100%)`, border: `1px solid ${cfg.cor}30` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${cfg.cor}22`, color: cfg.cor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar size={18} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: cfg.cor }}>Seu Próximo Show</h3>
            </div>
            {proxShow ? (
              <div>
                <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>{proxShow.nome}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 10 }}>
                  <div style={{ color: 'var(--text2)', display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                    <Clock size={16} color="var(--pink)"/> Início: {new Date(proxShow.data_inicio).toLocaleString('pt-BR')}
                  </div>
                  <div style={{ color: 'var(--text2)', display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                    <Navigation size={16} color="var(--blue)"/> Local: {teatroProx?.apelido || proxShow.local_id}
                  </div>
                </div>
                
                <div style={{ marginTop: 16, display: 'flex', gap: 20, background: 'var(--surface2)', padding: 16, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Sair da Base às</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#FFD700' }}>{tempoSaida}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>Trajeto est. 1h</div>
                  </div>
                  <div style={{ width: 1, background: 'var(--border)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Chegar no Teatro</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#39FF14' }}>{tempoChegada}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>Antecedência de 1h30</div>
                  </div>
                </div>
              </div>
            ) : (
               <div style={{ color: 'var(--text3)', padding: 20, textAlign: 'center' }}>Sem shows futuros. Você está livre! 🎉</div>
            )}
          </div>

          {/* Outros Shows da Semana */}
          {showsProf.length > 1 && (
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--text3)' }}>Próximos Shows (Você)</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {showsProf.slice(1, 4).map(show => (
                  <div key={show.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{show.nome}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>{teatros.find(t => t.id === show.local_id)?.apelido}</div>
                    </div>
                    <div style={{ fontSize: 11, background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: 6 }}>
                      {new Date(show.data_inicio).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Coluna Direita: Inventário a Preparar */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 20, borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
             <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(57,255,20,0.1)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)' }}>Seu Inventário a Preparar</h3>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Próximos 7 dias</div>
            </div>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
            {Object.keys(showsPorDia).length > 0 ? (
              Object.entries(showsPorDia).map(([dia, shows]) => (
                <div key={dia} style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', marginBottom: 12, padding: '6px 12px', background: 'var(--surface2)', borderRadius: 6, display: 'inline-block' }}>
                    📅 {dia}
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {shows.map(show => {
                      const eqsShow = equipamentos.filter(e => show.equipamentos.includes(e.id));
                      if (eqsShow.length === 0) return null;

                      // Agrupa por categoria
                      const porCategoria = eqsShow.reduce((acc, eq) => {
                        const cat = eq.categoria || 'Outros';
                        acc[cat] = acc[cat] || [];
                        acc[cat].push(eq);
                        return acc;
                      }, {});

                      return (
                        <div key={show.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: 14 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: 'var(--yellow)' }}>🎭 {show.nome}</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {Object.entries(porCategoria).map(([cat, eqs]) => (
                              <div key={cat}>
                                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 6 }}>{cat} ({eqs.length})</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                  {eqs.map(e => (
                                    <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, background: 'var(--surface)', padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}>
                                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: e.status_saude === '🟢' ? 'var(--green)' : 'var(--red)' }} />
                                      {e.apelido || e.nome_modelo} <span style={{ color: 'var(--text3)', fontSize: 9 }}>({e.id})</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text3)', textAlign: 'center', padding: 40, background: 'var(--surface2)', borderRadius: 12 }}>
                <CheckCircle2 size={32} color="var(--green)" style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                Nenhum equipamento pendente para os seus shows nos próximos 7 dias.
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\GoogleMapsApp.jsx
import React, { useState, useRef, useEffect } from 'react';
import { GoogleMap, Marker, InfoWindow, Autocomplete } from '@react-google-maps/api';
import { Search, MapPin, Globe, Phone, Star, ImageIcon, CheckCircle, Navigation } from 'lucide-react';
import useStore from '../store/useStore';
import { MAPS_API_KEY } from '../config/maps';

// Imagens reais e belas de teatros do Unsplash para fallbacks inteligentes e inabaláveis
const UNSPLASH_THEATERS = [
  'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1580809361436-42a7ec20488f?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1460881680858-30d872d5b530?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&q=80&w=600'
];

const getTheaterFallback = (id) => {
  if (!id) return UNSPLASH_THEATERS[0];
  let hash = 0;
  const str = String(id);
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % UNSPLASH_THEATERS.length;
  return UNSPLASH_THEATERS[index];
};

// Estilo de mapa cyberpunk ciano-escuro ultra-premium
const MAP_STYLE_DARK = [
  { elementType: "geometry", stylers: [{ color: "#0a0a0f" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0a0a0f" }, { weight: 2 }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#00e5ff" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#1c1c24" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }] },
  { featureType: "poi", stylers: [{ visibility: "on" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }, { opacity: 0.7 }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#161622" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8e8e9c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#222230" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#020205" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#00a2ff" }] }
];

export default function GoogleMapsApp({ isMapsLoaded }) {
  const { teatros, addTeatro, currentProfessional } = useStore();
  const [map, setMap] = useState(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [markerPosition, setMarkerPosition] = useState({ lat: -23.55052, lng: -46.633308 }); // SP Centro
  const [zoom, setZoom] = useState(13);

  const inputRef = useRef(null);

  // Efeito para carregar as fotos e detalhes do local pelo PlacesService se o autocomplete for acionado
  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      if (!place.geometry) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      const newPos = { lat, lng };

      setMarkerPosition(newPos);
      setZoom(16);
      if (map) {
        map.panTo(newPos);
      }

      // Extraindo as fotos reais do Google Places
      let photoUrls = [];
      if (place.photos && place.photos.length > 0) {
        photoUrls = place.photos.map(p => p.getUrl({ maxWidth: 800 }));
      } else {
        // Fallback do Street View se a Places API não fornecer fotos
        photoUrls = [`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`];
      }

      setSelectedPlace({
        id: place.place_id || 'G' + Date.now(),
        nome: place.name || 'Local Selecionado',
        endereco: place.formatted_address || '',
        lat,
        lng,
        telefone: place.formatted_phone_number || '',
        site: place.website || '',
        nota: place.rating || null,
        fotos: photoUrls,
        fotoAtiva: photoUrls[0] || null
      });
    }
  };

  const onLoad = (autocompleteInstance) => {
    setAutocomplete(autocompleteInstance);
  };

  // Cadastro rápido do local como teatro
  const handleCadastrarComoTeatro = () => {
    if (!selectedPlace) return;
    
    // Verifica se já está cadastrado
    const jaCadastrado = teatros.find(t => t.lat === selectedPlace.lat && t.lng === selectedPlace.lng);
    if (jaCadastrado) {
      alert('Este teatro já está cadastrado!');
      return;
    }

    const autor = currentProfessional?.nome || 'Operador';
    const payload = {
      id: 'T' + Date.now(),
      apelido: selectedPlace.nome,
      endereco: selectedPlace.endereco,
      lat: selectedPlace.lat,
      lng: selectedPlace.lng,
      foto: selectedPlace.fotoAtiva
    };

    addTeatro(payload, autor);
    alert(`Teatro "${selectedPlace.nome}" cadastrado com sucesso!`);
  };

  return (
    <div style={{ display: 'flex', height: '100%', gap: 20, background: 'var(--bg)' }}>
      {/* PAINEL ESQUERDO: DETALHES DO LOCAL E FOTOS GENÉRICAS */}
      <div style={{
        width: 380,
        background: 'rgba(12, 12, 16, 0.95)',
        border: '1px solid rgba(0, 255, 255, 0.15)',
        borderRadius: 20,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        overflowY: 'auto',
        boxShadow: '0 0 30px rgba(0, 255, 255, 0.05)',
        flexShrink: 0
      }}>
        <div>
          <h2 style={{
            fontSize: 20,
            fontWeight: 800,
            color: '#00FFFF',
            textShadow: '0 0 10px rgba(0, 255, 255, 0.4)',
            marginBottom: 4,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <Globe size={20} /> Explorador de Locais
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text2)' }}>
            Navegue pelo mapa, busque locais e verifique o carregamento de fotos do Google Maps.
          </p>
        </div>

        {/* BUSCA COM AUTOCOMPLETE */}
        <div style={{ position: 'relative' }}>
          {isMapsLoaded && window.google ? (
            <Autocomplete onLoad={onLoad} onPlaceChanged={onPlaceChanged} restrictions={{ country: 'br' }}>
              <div className="search-box" style={{ 
                width: '100%', 
                border: '1px solid rgba(0, 255, 255, 0.3)', 
                background: 'rgba(0, 255, 255, 0.02)',
                boxShadow: '0 0 10px rgba(0, 255, 255, 0.05)'
              }}>
                <Search size={16} color="#00FFFF" />
                <input
                  ref={inputRef}
                  placeholder="Pesquisar teatros ou pontos no Google..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ color: '#fff', fontSize: 13 }}
                />
              </div>
            </Autocomplete>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>Carregando biblioteca do Google Maps...</div>
          )}
        </div>

        {/* EXIBIÇÃO DO LOCAL SELECIONADO */}
        {selectedPlace ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Foto Ativa com Carregamento Seguro */}
            {selectedPlace.fotoAtiva ? (
              <div style={{ position: 'relative', width: '100%', height: 180, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <img 
                  src={selectedPlace.fotoAtiva} 
                  alt={selectedPlace.nome}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    const currentSrc = e.target.src;
                    e.target.onerror = null;
                    if (currentSrc.includes('streetview')) {
                      e.target.src = getTheaterFallback(selectedPlace.id);
                    } else {
                      // Tenta carregar do Street View, e se der erro no Street View de novo, chama o getTheaterFallback
                      e.target.src = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${selectedPlace.lat},${selectedPlace.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
                      e.target.onerror = () => {
                        e.target.src = getTheaterFallback(selectedPlace.id);
                      };
                    }
                  }}
                />
                <div style={{
                  position: 'absolute',
                  bottom: 0, left: 0, right: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <CheckCircle size={14} color="#00FFFF" />
                  <span style={{ fontSize: 10, color: '#00FFFF', fontWeight: 700 }}>Google Places Media</span>
                </div>
              </div>
            ) : (
              <div style={{
                height: 180,
                background: 'rgba(255,255,255,0.02)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px dashed var(--border)'
              }}>
                <ImageIcon size={32} opacity={0.3} />
              </div>
            )}

            {/* Carrossel de fotos miniaturas se houver mais de uma */}
            {selectedPlace.fotos && selectedPlace.fotos.length > 1 && (
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
                {selectedPlace.fotos.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPlace(prev => ({ ...prev, fotoAtiva: imgUrl }))}
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 6,
                      border: selectedPlace.fotoAtiva === imgUrl ? '2px solid #00FFFF' : '1px solid rgba(255,255,255,0.1)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      background: 'none',
                      transition: 'all 0.2s',
                      boxShadow: selectedPlace.fotoAtiva === imgUrl ? '0 0 10px rgba(0,255,255,0.4)' : 'none'
                    }}
                  >
                    <img src={imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}

            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', marginBottom: 4 }}>{selectedPlace.nome}</h3>
              {selectedPlace.nota && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--yellow)', fontSize: 13, fontWeight: 700 }}>
                  <Star size={14} fill="var(--yellow)" /> {selectedPlace.nota.toFixed(1)} / 5.0
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--text2)' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <MapPin size={15} color="#00FFFF" style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{selectedPlace.endereco}</span>
              </div>
              {selectedPlace.telefone && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Phone size={15} color="#00FFFF" style={{ flexShrink: 0 }} />
                  <span>{selectedPlace.telefone}</span>
                </div>
              )}
            </div>

            <button 
              className="btn btn-primary"
              onClick={handleCadastrarComoTeatro}
              style={{
                width: '100%',
                background: '#00FFFF',
                color: '#000',
                fontWeight: 800,
                boxShadow: '0 0 15px rgba(0, 255, 255, 0.3)',
                border: 'none',
                marginTop: 8
              }}
            >
              <CheckCircle size={15} /> Cadastrar como Teatro
            </button>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--text3)', textAlign: 'center' }}>
            <MapPin size={40} strokeWidth={1} style={{ color: 'rgba(0, 255, 255, 0.2)' }} />
            <span style={{ fontSize: 13 }}>Nenhum local selecionado. Busque acima ou clique em algum marcador no mapa.</span>
          </div>
        )}
      </div>

      {/* MAPA INTERATIVO GENÉRICO */}
      <div style={{ flex: 1, border: '1px solid rgba(0, 255, 255, 0.15)', borderRadius: 20, overflow: 'hidden', position: 'relative' }}>
        {!isMapsLoaded ? (
          <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', background: '#09090d', color: '#00FFFF' }}>Carregando Maps...</div>
        ) : (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            zoom={zoom}
            center={markerPosition}
            options={{
              styles: MAP_STYLE_DARK,
              disableDefaultUI: false,
              zoomControl: true,
              streetViewControl: true,
              mapTypeControl: false
            }}
            onLoad={m => setMap(m)}
          >
            {/* Marcador da Busca Atual */}
            {selectedPlace && (
              <Marker
                position={markerPosition}
                icon={{
                  url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="%2300FFFF" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
                  scaledSize: new window.google.maps.Size(40, 40)
                }}
                onClick={() => setSelectedPlace(prev => prev)}
              />
            )}

            {/* Marcadores dos Teatros já cadastrados */}
            {teatros.map(t => (
              <Marker
                key={t.id}
                position={{ lat: t.lat, lng: t.lng }}
                icon={{
                  url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="%23FFD700" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
                  scaledSize: new window.google.maps.Size(32, 32)
                }}
                onClick={() => {
                  setSelectedPlace({
                    id: t.id,
                    nome: t.apelido,
                    endereco: t.endereco,
                    lat: t.lat,
                    lng: t.lng,
                    fotos: t.foto ? [t.foto] : [],
                    fotoAtiva: t.foto || null
                  });
                  setMarkerPosition({ lat: t.lat, lng: t.lng });
                  setZoom(16);
                }}
              />
            ))}
          </GoogleMap>
        )}
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\InventarioApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { 
  Folder, FolderOpen, Package, Plus, Search, Grid, List, MapPin, Edit3, X, AlertCircle, Camera, CheckCircle2, ChevronRight,
  Aperture, Layers, Disc, Battery, Sun, Mic, Tv, Zap, HardDrive
} from 'lucide-react';
import { DndContext, useDraggable, useDroppable, DragOverlay, closestCenter, useSensors, useSensor, MouseSensor, TouchSensor } from '@dnd-kit/core';
import ConfirmModal from '../components/shared/ConfirmModal';

export function getEquipCategoryIcon(categoria, size = 24) {
  const normCat = (categoria || '').trim().toLowerCase();
  switch (normCat) {
    case 'câmera':
    case 'camera':
      return <Camera size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 255, 255, 0.7))' }} color="#00FFFF" />;
    case 'lente':
      return <Aperture size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 0, 127, 0.7))' }} color="#FF007F" />;
    case 'tripé':
    case 'tripe':
      return <Layers size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(57, 255, 20, 0.7))' }} color="#39FF14" />;
    case 'memória':
    case 'memoria':
      return <HardDrive size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 127, 255, 0.7))' }} color="#007FFF" />;
    case 'bateria':
      return <Battery size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 215, 0, 0.7))' }} color="#FFD700" />;
    case 'iluminação':
    case 'iluminacao':
      return <Sun size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 136, 0, 0.7))' }} color="#FF8800" />;
    case 'gravador':
    case 'microfone':
    case 'áudio':
    case 'audio':
      return <Mic size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(153, 0, 255, 0.7))' }} color="#9900FF" />;
    case 'monitor':
      return <Tv size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 168, 255, 0.7))' }} color="#00A8FF" />;
    case 'cabo':
      return <Zap size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 0, 0.7))' }} color="#FFFF00" />;
    default:
      return <Package size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(168, 128, 255, 0.7))' }} color="#A880FF" />;
  }
}

// Badge de Saúde dos Equipamentos
function HealthBadge({ status, compact = false }) {
  const colors = {
    '🟢': 'var(--green)',
    '🟡': 'var(--yellow)',
    '🔴': 'var(--red)',
  };
  const labels = {
    '🟢': 'Excelente',
    '🟡': 'Avaria Leve',
    '🔴': 'Manutenção',
  };
  
  if (compact) {
    return <span style={{ color: colors[status] || 'var(--text)' }}>{status}</span>;
  }
  
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ color: colors[status] || 'var(--text)' }}>{status}</span>
      <span style={{ fontSize: 12, fontWeight: 600 }}>{labels[status] || status}</span>
    </span>
  );
}

// Componente do Item do Equipamento (Draggable com clique prolongado / long press e clique simples para editar)
function DraggableEquip({ equip, viewMode, onClick, onEdit }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: equip.id,
    data: equip
  });

  const style = {
    opacity: isDragging ? 0.4 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
    border: isDragging ? '2px dashed var(--pink)' : '1px solid var(--border)',
    boxShadow: isDragging ? '0 0 15px rgba(255, 61, 139, 0.4)' : 'none',
    borderRadius: 8,
    background: 'var(--surface)',
    padding: viewMode === 'list' || viewMode === 'details' ? 8 : 12,
    display: 'flex',
    flexDirection: viewMode === 'list' || viewMode === 'details' ? 'row' : 'column',
    alignItems: viewMode === 'list' || viewMode === 'details' ? 'center' : 'flex-start',
    gap: 8,
    position: 'relative',
    minWidth: 0,
    userSelect: 'none',
    transition: 'border 0.2s, box-shadow 0.2s'
  };

  if (viewMode === 'list') {
    return (
      <div 
        ref={setNodeRef} 
        style={style} 
        {...listeners} 
        {...attributes} 
        onClick={(e) => {
          if (!isDragging) {
            e.stopPropagation();
            onClick();
          }
        }}
        title="Clique e segure por um momento para arrastar, ou clique rápido para editar"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22 }}>
          {getEquipCategoryIcon(equip.categoria, 16)}
        </div>
        <div style={{ fontSize: 14 }}>{equip.status_saude}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{equip.nome_modelo}</div>
        </div>
        <div style={{ fontSize: 10, color: 'var(--text3)' }}>{equip.id}</div>
        {isDragging && (
          <span style={{ fontSize: 10, color: 'var(--pink)', fontWeight: 700, marginLeft: 8 }}>ARRASANDO...</span>
        )}
      </div>
    );
  }

  let iconSize = 24;
  let fontSize = 12;
  if (viewMode === 'grid-md') { iconSize = 36; fontSize = 13; }
  if (viewMode === 'grid-lg') { iconSize = 48; fontSize = 14; }

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes} 
      onClick={(e) => {
        if (!isDragging) {
          e.stopPropagation();
          onClick();
        }
      }}
      className="equip-card"
      title="Clique e segure por um momento para arrastar, ou clique rápido para editar"
    >
       <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
         <span style={{ fontSize: 14 }}>{equip.status_saude}</span>
         {equip.status_saude !== '🟢' && <AlertCircle size={14} color="var(--yellow)" />}
       </div>
       <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '10px 0' }}>
         {equip.foto_real ? (
           <img src={equip.foto_real} style={{ width: iconSize*2, height: iconSize*2, objectFit: 'cover', borderRadius: 8 }} />
         ) : (
           getEquipCategoryIcon(equip.categoria, iconSize)
         )}
       </div>
       <div style={{ width: '100%' }}>
         <div style={{ fontWeight: 600, fontSize, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' }}>{equip.nome_modelo}</div>
         <div style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center', marginTop: 4 }}>{equip.id}</div>
       </div>
       <button 
         className="btn btn-ghost btn-icon" 
         style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, opacity: 1, background: 'rgba(0,0,0,0.4)', borderRadius: '50%' }} 
         onClick={(e) => { 
           e.stopPropagation(); 
           onEdit(equip.id); 
         }}
         title="Editar Equipamento"
       >
         <Edit3 size={12} color="#fff"/>
       </button>
    </div>
  );
}

// Pasta lateral Droppable para Locais
function DroppableFolder({ local, activeCategory, setCategory }) {
  const { isOver, setNodeRef } = useDroppable({
    id: local.id,
    data: local
  });

  const isActive = activeCategory === local.id;

  return (
    <div 
      ref={setNodeRef}
      onClick={() => setCategory(local.id)}
      style={{
        padding: '8px 12px', borderRadius: 6, cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 8,
        background: isOver ? 'rgba(255,255,255,0.1)' : (isActive ? `${local.cor}18` : 'transparent'),
        color: isActive ? '#fff' : 'var(--text2)',
        fontWeight: isActive ? 700 : 400,
        border: isOver ? `1px solid ${local.cor}` : (isActive ? `1px solid ${local.cor}66` : '1px solid transparent'),
        boxShadow: isActive ? `0 0 10px ${local.cor}25` : 'none',
        transition: 'all 0.15s'
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: local.cor, boxShadow: `0 0 8px ${local.cor}` }}></div>
      <span style={{ flex: 1 }}>{local.nome}</span>
    </div>
  );
}

export default function InventarioApp({ editMode }) {
  const { equipamentos, locaisSaida, moverEquipamento, shows } = useStore();
  const [viewMode, setViewMode] = useState('grid-md'); // list, grid-sm, grid-md, grid-lg, details
  const [activeCategory, setActiveCategory] = useState('todos'); // categorias, locais ou 'show'
  const [search, setSearch] = useState('');
  const [activeDragItem, setActiveDragItem] = useState(null);
  const [editingEq, setEditingEq] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Derivando shows futuros
  const futuros = shows.filter(s => new Date(s.data_inicio) > new Date(Date.now() - 86400000));
  const showsComEqs = futuros.filter(s => s.equipamentos && s.equipamentos.length > 0);

  // Sensores para não bloquear cliques puros (segurar por 250ms ativa o drag, clique simples apenas abre o editor)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  function handleDragStart(e) {
    setActiveDragItem(e.active.data.current);
  }

  function handleDragEnd(e) {
    setActiveDragItem(null);
    const { active, over } = e;
    if (!over) return;
    
    // Verifica se over é um local de saída
    const destinoId = over.id;
    const destinoLocal = locaisSaida.find(l => l.id === destinoId);
    
    if (destinoLocal) {
      if (active.data.current.localizacao_atual !== destinoId) {
        moverEquipamento(active.id, destinoId, 'Movido via Drag and Drop');
      }
    }
  }

  // Filtragem
  let filtered = equipamentos;
  if (search) {
    filtered = filtered.filter(e => e.nome_modelo.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase()));
  }

  if (activeCategory !== 'todos') {
    if (activeCategory === 'show') {
       // Aba "Em Show" - Equipamentos associados a shows futuros (será renderizada por dia/show abaixo)
    } else {
       // Pode ser um local de saída ou uma categoria (Áudio, Câmera, etc)
       const isLocal = locaisSaida.find(l => l.id === activeCategory);
       if (isLocal) {
         filtered = filtered.filter(e => e.localizacao_atual === activeCategory);
       } else {
         filtered = filtered.filter(e => e.categoria === activeCategory || activeCategory.includes(e.categoria)); // Simplificação
       }
    }
  }

  // Categorias fixas
  const catFixas = [
    { id: 'Câmera', label: 'Câmeras', icon: getEquipCategoryIcon('Câmera', 16) },
    { id: 'Lente', label: 'Lentes', icon: getEquipCategoryIcon('Lente', 16) },
    { id: 'Tripé', label: 'Tripés', icon: getEquipCategoryIcon('Tripé', 16) },
    { id: 'Gravador', label: 'Gravadores', icon: getEquipCategoryIcon('Gravador', 16) },
    { id: 'Microfone', label: 'Microfones', icon: getEquipCategoryIcon('Microfone', 16) },
    { id: 'Memória', label: 'Energia & Memória', icon: getEquipCategoryIcon('Memória', 16) },
    { id: 'Cabo', label: 'Acessórios e Cabos', icon: getEquipCategoryIcon('Cabo', 16) },
  ];

  // Map viewMode to grid style
  const gridStyle = {
    display: 'grid',
    gap: 16,
    padding: 10,
    gridTemplateColumns: 
      viewMode === 'list' ? '1fr' :
      viewMode === 'grid-sm' ? 'repeat(auto-fill, minmax(100px, 1fr))' :
      viewMode === 'grid-md' ? 'repeat(auto-fill, minmax(140px, 1fr))' :
      'repeat(auto-fill, minmax(200px, 1fr))'
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd} collisionDetection={closestCenter} sensors={sensors}>
      <div style={{ display: 'flex', height: '100%', background: 'var(--bg)' }}>
        
        {/* SIDEBAR ESQUERDA - PASTAS E LOCAIS */}
        <div style={{ width: 240, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)' }}>
           <div style={{ padding: 20, borderBottom: '1px solid var(--border)' }}>
             <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text3)' }}>EXPLORADOR</h3>
           </div>
           <div style={{ padding: 10, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
             
             <div 
               onClick={() => setActiveCategory('todos')}
               style={{ 
                 padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                 background: activeCategory === 'todos' ? 'rgba(0, 255, 255, 0.08)' : 'transparent', 
                 color: activeCategory === 'todos' ? '#00FFFF' : 'var(--text2)', 
                 fontWeight: activeCategory === 'todos' ? 700 : 400,
                 border: activeCategory === 'todos' ? '1px solid rgba(0, 255, 255, 0.3)' : '1px solid transparent',
                 boxShadow: activeCategory === 'todos' ? '0 0 10px rgba(0, 255, 255, 0.15)' : 'none',
                 transition: 'all 0.15s'
               }}
             >
               <Package size={16} color={activeCategory === 'todos' ? '#00FFFF' : 'var(--text3)'} /> Todos os Equipamentos
             </div>

             <div 
               onClick={() => setActiveCategory('show')}
               style={{ 
                 padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                 background: activeCategory === 'show' ? 'rgba(255, 0, 127, 0.08)' : 'transparent', 
                 color: activeCategory === 'show' ? 'var(--pink)' : 'var(--text2)', 
                 fontWeight: activeCategory === 'show' ? 700 : 400,
                 border: activeCategory === 'show' ? '1px solid rgba(255, 0, 127, 0.3)' : '1px solid transparent',
                 boxShadow: activeCategory === 'show' ? '0 0 10px rgba(255, 0, 127, 0.15)' : 'none',
                 transition: 'all 0.15s'
               }}
             >
               <CheckCircle2 size={16} color="var(--pink)"/> 
               <span style={{ color: activeCategory === 'show' ? 'var(--pink)' : 'var(--text2)' }}>Em Show (Reservados)</span>
             </div>

             <div style={{ marginTop: 16, marginBottom: 8, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase' }}>Locais (Arraste para Mover)</div>
             {locaisSaida.map(l => (
               <DroppableFolder key={l.id} local={l} activeCategory={activeCategory} setCategory={setActiveCategory} />
             ))}

             <div style={{ marginTop: 16, marginBottom: 8, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase' }}>Categorias</div>
             {catFixas.map(c => {
               const isActive = activeCategory === c.id;
               const glowColor = c.id === 'Câmera' ? '#00FFFF' :
                                 c.id === 'Lente' ? '#FF007F' :
                                 c.id === 'Tripé' ? '#39FF14' :
                                 c.id === 'Memória' ? '#007FFF' :
                                 c.id === 'Gravador' || c.id === 'Microfone' ? '#9900FF' :
                                 c.id === 'Cabo' ? '#FFFF00' : '#A880FF';
               return (
                 <div 
                   key={c.id}
                   onClick={() => setActiveCategory(c.id)}
                   style={{ 
                     padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                     background: isActive ? `${glowColor}15` : 'transparent', 
                     color: isActive ? '#fff' : 'var(--text2)', 
                     fontWeight: isActive ? 700 : 400,
                     border: isActive ? `1px solid ${glowColor}50` : '1px solid transparent',
                     boxShadow: isActive ? `0 0 10px ${glowColor}30` : 'none',
                     transition: 'all 0.15s'
                   }}
                 >
                   {c.icon} {c.label}
                 </div>
               );
             })}

           </div>
        </div>

        {/* PAINEL PRINCIPAL */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
           
           {/* TOOLBAR */}
           <div style={{ display: 'flex', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--border)', gap: 16 }}>
             
             <div className="search-box" style={{ width: 300 }}>
                <Search size={14} color="var(--text3)" />
                <input placeholder="Pesquisar ID, nome..." value={search} onChange={e => setSearch(e.target.value)} />
                {search && <X size={12} style={{cursor:'pointer'}} onClick={() => setSearch('')}/>}
             </div>

             <div style={{ flex: 1 }}></div>

             <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 4 }}>
               {[
                 { id: 'list', icon: <List size={14}/>, title: 'Lista' },
                 { id: 'grid-sm', icon: <Grid size={12}/>, title: 'Ícones Pequenos' },
                 { id: 'grid-md', icon: <Grid size={16}/>, title: 'Ícones Médios' },
                 { id: 'grid-lg', icon: <Grid size={20}/>, title: 'Ícones Grandes' },
               ].map(m => (
                 <button 
                   key={m.id}
                   className={`btn btn-icon ${viewMode === m.id ? 'btn-secondary' : 'btn-ghost'}`}
                   style={{ width: 32, height: 32, borderRadius: 6 }}
                   onClick={() => setViewMode(m.id)}
                   title={m.title}
                 >
                   {m.icon}
                 </button>
               ))}
             </div>

             <button className="btn btn-primary" onClick={() => setEditingEq('new')}>
               <Plus size={14} /> Cadastrar Equipamento
             </button>

           </div>

           {/* LISTA */}
           <div style={{ flex: 1, overflowY: 'auto' }}>
              {activeCategory === 'show' ? (
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 20 }}>
                    <div style={{ color: 'var(--text2)', fontSize: 13, marginBottom: -10 }}>
                      Exibindo equipamentos reservados em shows (por dia).
                    </div>
                    {(() => {
                      const hojeZero = new Date();
                      hojeZero.setHours(0,0,0,0);
                      const showsDoDiaEmDiante = shows.filter(s => new Date(s.data_inicio) >= hojeZero && s.equipamentos && s.equipamentos.length > 0);
                      
                      const diasMap = {};
                      showsDoDiaEmDiante.forEach(s => {
                        const dataStr = new Date(s.data_inicio).toLocaleDateString('pt-BR');
                        if (!diasMap[dataStr]) diasMap[dataStr] = [];
                        diasMap[dataStr].push(s);
                      });
                      
                      const diasOrdenados = Object.keys(diasMap).sort((a, b) => {
                        const [da, ma, aa] = a.split('/').map(Number);
                        const [db, mb, ab] = b.split('/').map(Number);
                        return new Date(aa, ma - 1, da) - new Date(ab, mb - 1, db);
                      });
                      
                      if (diasOrdenados.length === 0) {
                        return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum equipamento em show reservado para hoje ou datas futuras.</div>;
                      }
                      
                      return diasOrdenados.map(diaStr => {
                        const showsDoDia = diasMap[diaStr];
                        const eqIdsNoDia = [...new Set(showsDoDia.flatMap(s => s.equipamentos))];
                        const eqsNoDia = eqIdsNoDia.map(eid => equipamentos.find(e => e.id === eid)).filter(Boolean);
                        
                        const porCategoria = eqsNoDia.reduce((acc, eq) => {
                          const cat = eq.categoria || 'Outros';
                          acc[cat] = acc[cat] || [];
                          acc[cat].push(eq);
                          return acc;
                        }, {});
                        
                        return (
                          <div key={diaStr} className="card" style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'var(--border)' }}>
                            <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--pink)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                              <CheckCircle2 size={16} /> 📅 {diaStr}
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                              {Object.entries(porCategoria).map(([cat, eqs]) => (
                                <div key={cat}>
                                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 8 }}>
                                    {cat} ({eqs.length})
                                  </div>
                                  <div style={gridStyle}>
                                    {eqs.map(eq => (
                                      <DraggableEquip 
                                        key={eq.id} 
                                        equip={eq} 
                                        viewMode={viewMode} 
                                        onClick={() => setEditingEq(eq.id)} 
                                        onEdit={(id) => setEditingEq(id)} 
                                      />
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      });
                    })()}
                 </div>
              ) : filtered.length === 0 ? (
                 <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum equipamento encontrado.</div>
              ) : (
                 <div style={gridStyle}>
                   {filtered.map(eq => (
                      <DraggableEquip key={eq.id} equip={eq} viewMode={viewMode} onClick={() => setEditingEq(eq.id)} onEdit={(id) => setEditingEq(id)} />
                   ))}
                 </div>
              )}
           </div>

        </div>
      </div>
      
      {/* DRAG OVERLAY */}
      <DragOverlay dropAnimation={null}>
        {activeDragItem ? (
          <div style={{ background: 'var(--blue)', color: '#fff', padding: '8px 16px', borderRadius: 8, fontWeight: 700, boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
            Mover {activeDragItem.id}
          </div>
        ) : null}
      </DragOverlay>

      {/* MODALS */}
      {editingEq && (
        <EquipModal
          equipId={editingEq === 'new' ? null : editingEq}
          onClose={() => setEditingEq(null)}
          onDelete={(id) => setConfirmDeleteId(id)}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message="Tem certeza que deseja excluir este equipamento?"
          onConfirm={() => {
            useStore.getState().removeEquipamento?.(confirmDeleteId, 'Removido pelo operador', 'Operador');
            setConfirmDeleteId(null);
            setEditingEq(null);
          }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

    </DndContext>
  );
}

// ── Modal de Cadastro/Edição ──
function EquipModal({ equipId, onClose, onDelete }) {
  const { equipamentos, addEquipamento, updateEquipamento, locaisSaida } = useStore();
  const eq = equipId ? equipamentos.find(e => e.id === equipId) : null;

  const [f, setF] = useState({
    id: eq?.id || '',
    nome_modelo: eq?.nome_modelo || '',
    categoria: eq?.categoria || 'Câmera',
    status_saude: eq?.status_saude || '🟢',
    localizacao_atual: eq?.localizacao_atual || (locaisSaida[0]?.id || 'C01'),
    descricao_dano: eq?.descricao_dano || '',
    foto_real: eq?.foto_real || null,
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_real: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.id.trim() || !f.nome_modelo.trim()) return alert('Preencha ID e Nome');
    if (eq) {
      if (f.id !== eq.id && equipamentos.find(x => x.id === f.id)) return alert('Este ID já existe!');
      updateEquipamento({ ...eq, ...f }, eq.id);
    } else {
      if (equipamentos.find(x => x.id === f.id)) return alert('ID já existe!');
      addEquipamento({ ...f });
    }
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{eq ? 'Editar Equipamento' : 'Novo Equipamento'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
             <div style={{ width: 64, height: 64, borderRadius: 8, background: 'var(--surface2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {f.foto_real ? <img src={f.foto_real} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : getEquipCategoryIcon(f.categoria, 32)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content' }}>
                <Camera size={14} /> Foto
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
              </label>
              {f.foto_real && (
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)', width: 'fit-content', padding: 0 }} onClick={() => setF(p => ({...p, foto_real: null}))}>
                  Remover Foto
                </button>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Código (ID) *</label>
              <input className="form-input" value={f.id} onChange={e=>setF(p=>({...p,id:e.target.value.toUpperCase()}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Modelo *</label>
              <input className="form-input" value={f.nome_modelo} onChange={e=>setF(p=>({...p,nome_modelo:e.target.value}))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={f.categoria} onChange={e=>setF(p=>({...p,categoria:e.target.value}))}>
                <option value="Câmera">Câmera</option>
                <option value="Lente">Lente</option>
                <option value="Tripé">Tripé</option>
                <option value="Gravador">Gravador</option>
                <option value="Microfone">Microfone</option>
                <option value="Memória">Memória</option>
                <option value="Bateria">Bateria</option>
                <option value="Cabo">Cabo</option>
                <option value="Iluminação">Iluminação</option>
                <option value="Monitor">Monitor</option>
                <option value="Acessório">Acessório</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Local Inicial</label>
              <select className="form-input" value={f.localizacao_atual} disabled={!!eq} onChange={e=>setF(p=>({...p,localizacao_atual:e.target.value}))}>
                {locaisSaida.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
             <label className="form-label">Saúde</label>
             <div style={{ display: 'flex', gap: 10 }}>
               {['🟢','🟡','🔴'].map(s => (
                  <button key={s} className={`btn ${f.status_saude === s ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setF(p => ({...p, status_saude: s}))}>
                    <HealthBadge status={s} />
                  </button>
               ))}
             </div>
          </div>
          <div className="form-group">
            <label className="form-label">Observações / Avarias</label>
            <textarea className="form-input" style={{ minHeight: 60, resize: 'vertical' }} value={f.descricao_dano || ''} onChange={e=>setF(p=>({...p,descricao_dano:e.target.value}))} placeholder="Anotações sobre riscos, botões frouxos, itens ausentes..." />
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: eq ? 'space-between' : 'flex-end' }}>
          {eq && <button className="btn btn-ghost" style={{color:'var(--red)'}} onClick={()=>onDelete(eq.id)}>Excluir</button>}
          <div className="flex-gap">
            <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\LogisticaApp.jsx
import React, { useMemo, useState } from 'react';
import useStore from '../store/useStore';
import { Package, MapPin, Zap, AlertCircle, ArrowRight, CheckCircle2, RefreshCw, Layers, Plus } from 'lucide-react';

export default function LogisticaApp() {
  const { 
    shows, 
    equipamentos, 
    locaisSaida, 
    profissionais, 
    compatibilidades = {}, 
    updateShow, 
    paradasLogistica = [], 
    addParadaLogistica 
  } = useStore();

  const [toastMessage, setToastMessage] = useState(null);

  const analiseLogistica = useMemo(() => {
    // Apenas shows futuros que não estejam finalizados
    const futuros = shows.filter(s => s.status !== 'Finalizado' && new Date(s.data_inicio) > new Date());
    
    const transferencias = [];
    const trocasPossiveis = [];

    futuros.forEach(show => {
      const dataShowStr = new Date(show.data_inicio).toLocaleDateString('pt-BR');
      
      // Equipamentos alocados para o show
      const eqsDoShow = (show.equipamentos || []).map(id => equipamentos.find(e => e.id === id)).filter(Boolean);
      
      // Equipamentos que estão em uma base diferente do retorno_casa do show
      const eqsFora = eqsDoShow.filter(eq => eq.localizacao_atual !== show.retorno_casa && eq.localizacao_atual !== 'Em Show');

      eqsFora.forEach(eq => {
        const modeloEq = eq.nome_modelo.trim().toUpperCase();
        
        // Modelos equivalentes: o próprio modelo + compatibilidades cadastradas para ele
        const modelosCompativeis = [
          modeloEq, 
          ...(compatibilidades[modeloEq] || []).map(m => m.trim().toUpperCase())
        ];

        // Procurar por equipamentos na base de destino (retorno_casa) que sejam compatíveis
        const equivalentesNaBase = equipamentos.filter(e => {
          const mod = e.nome_modelo.trim().toUpperCase();
          return modelosCompativeis.includes(mod) && 
                 e.localizacao_atual === show.retorno_casa && 
                 e.status_saude !== '🔴';
        });

        // Filtrar apenas aqueles que estão LIVRES no dia do show
        const equivalentesLivres = equivalentesNaBase.filter(eqBase => {
          const alocadoNoMesmoDia = shows.some(s => {
            if (s.status === 'Finalizado') return false;
            const dataSStr = new Date(s.data_inicio).toLocaleDateString('pt-BR');
            if (dataSStr !== dataShowStr) return false;
            return (s.equipamentos || []).includes(eqBase.id);
          });
          return !alocadoNoMesmoDia;
        });

        if (equivalentesLivres.length > 0) {
          // Sugerir troca inteligente na agenda!
          trocasPossiveis.push({
            show,
            equipamentoOriginal: eq,
            equivalentesDisponiveis: equivalentesLivres
          });
        } else {
          // Precisa de transferência física inevitável
          transferencias.push({
            show,
            equipamento: eq,
            origem: eq.localizacao_atual,
            destino: show.retorno_casa
          });
        }
      });
    });

    // Agrupar as transferências físicas por show e origem
    const transferenciasAgrupadas = [];
    const grupos = {};

    transferencias.forEach(t => {
      const chave = `${t.show.id}-${t.origem}`;
      if (!grupos[chave]) {
        const origemLocal = locaisSaida.find(l => l.id === t.origem);
        const destinoLocal = locaisSaida.find(l => l.id === t.destino) || { nome: t.destino };
        
        grupos[chave] = {
          id: chave,
          show: t.show,
          origemId: t.origem,
          destinoId: t.destino,
          origemNome: origemLocal?.nome || t.origem,
          destinoNome: destinoLocal?.nome || t.destino,
          equipamentos: [],
          nivel: 'medium'
        };
        transferenciasAgrupadas.push(grupos[chave]);
      }
      grupos[chave].equipamentos.push(t.equipamento);
    });

    // Se o grupo de transferências tem mais de 3 itens, marca como nível crítico (high)
    transferenciasAgrupadas.forEach(g => {
      if (g.equipamentos.length > 3) {
        g.nivel = 'high';
      }
    });

    return { trocasPossiveis, transferenciasAgrupadas };
  }, [shows, equipamentos, compatibilidades, locaisSaida]);

  const handleTrocarEquipamento = (show, eqOriginalId, eqSubstitutoId) => {
    const novosEquipamentos = show.equipamentos.map(id => id === eqOriginalId ? eqSubstitutoId : id);
    const novoSnapshot = (show.snapshot_kit || []).map(id => id === eqOriginalId ? eqSubstitutoId : id);
    
    updateShow({
      ...show,
      equipamentos: novosEquipamentos,
      snapshot_kit: novoSnapshot
    });

    showToast(`Sucesso! Equipamento da agenda trocado de ${eqOriginalId} para ${eqSubstitutoId}. Isso elimina a necessidade de traslados!`);
  };

  const handleAdicionarParada = (grupo) => {
    const jaExiste = paradasLogistica.some(
      p => p.showId === grupo.show.id && p.origem === grupo.origemId && p.destino === grupo.destinoId
    );

    if (jaExiste) {
      showToast("Esta parada de logística já foi adicionada ao dashboard!", "warning");
      return;
    }

    addParadaLogistica({
      showId: grupo.show.id,
      showNome: grupo.show.nome,
      origem: grupo.origemId,
      origemNome: grupo.origemNome,
      destino: grupo.destinoId,
      destinoNome: grupo.destinoNome,
      profissionais: grupo.show.profissionais, // profissionais do show que vão realizar a parada
      equipamentos: grupo.equipamentos.map(e => ({ id: e.id, nome_modelo: e.nome_modelo })),
      resolvido: false
    });

    showToast("Parada adicionada! Um lembrete com emoji de alerta ⚠️ foi gerado no dashboard do profissional.");
  };

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }

  const { trocasPossiveis, transferenciasAgrupadas } = analiseLogistica;

  return (
    <div style={{ padding: 20, maxWidth: 1000, margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      
      {/* Toast flutuante */}
      {toastMessage && (
        <div style={{
          position: 'fixed', bottom: 20, right: 20, background: 'var(--blue)', color: '#fff',
          padding: '12px 24px', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          zIndex: 9999, fontWeight: 700, fontSize: 13, border: '1px solid rgba(255,255,255,0.1)',
          animation: 'fadeIn 0.3s ease-out'
        }}>
          ✨ {toastMessage}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <Zap size={32} color="var(--pink)" style={{ filter: 'drop-shadow(0 0 8px var(--pink))' }} />
        <div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Otimização & Logística de Equipamentos</h2>
          <p style={{ margin: 0, color: 'var(--text3)', fontSize: 13 }}>Análise automática de compatibilidade e equivalência de equipamentos livres para a melhor resolução logística.</p>
        </div>
      </div>

      {/* SEÇÃO 1: TROCAS DE COMPATIBILIDADE INTELIGENTES */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Layers size={18} color="var(--blue)" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--blue)' }}>Oportunidades de Troca Inteligente</h3>
        </div>

        {trocasPossiveis.length === 0 ? (
          <div className="card" style={{ padding: 20, background: 'rgba(255,255,255,0.01)', border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--text3)' }}>
            Nenhum equipamento equivalente livre detectado nas bases de destino. Nenhuma substituição recomendada no momento.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {trocasPossiveis.map((troca, idx) => (
              <div key={idx} className="card" style={{ padding: 18, borderLeft: '4px solid var(--blue)', background: 'linear-gradient(90deg, rgba(0, 127, 255, 0.03) 0%, rgba(0,0,0,0) 100%)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <span className="badge" style={{ background: 'rgba(0,127,255,0.1)', color: 'var(--blue)', border: '1px solid rgba(0,127,255,0.2)', marginBottom: 8, display: 'inline-block' }}>
                      <RefreshCw size={10} style={{ marginRight: 4 }} /> Substituição Equivalente Livre
                    </span>
                    <h4 style={{ margin: '4px 0', fontSize: 15 }}>{troca.show.nome}</h4>
                    <p style={{ margin: '4px 0', fontSize: 12, color: 'var(--text3)' }}>
                      A base do show requer <strong>{troca.show.retorno_casa}</strong>. O item alocado <strong>{troca.equipamentoOriginal.id}</strong> ({troca.equipamentoOriginal.nome_modelo}) está na base <strong>{troca.equipamentoOriginal.localizacao_atual}</strong>.
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Equivalentes livres na base {troca.show.retorno_casa} para este dia:</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {troca.equivalentesDisponiveis.map(eq => (
                      <div key={eq.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--surface)', padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <Package size={14} color="var(--green)" />
                          <span>{eq.nome_modelo} <span style={{ color: 'var(--text3)' }}>({eq.id})</span></span>
                          <span style={{ fontSize: 10, background: 'rgba(57,255,20,0.1)', color: 'var(--green)', padding: '2px 6px', borderRadius: 4 }}>LIVRE</span>
                        </div>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          style={{ padding: '4px 10px', fontSize: 11 }}
                          onClick={() => handleTrocarEquipamento(troca.show, troca.equipamentoOriginal.id, eq.id)}
                        >
                          <RefreshCw size={12} style={{ marginRight: 4 }} /> Trocar na Agenda
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: TRANSFERÊNCIAS FÍSICAS REAIS */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <MapPin size={18} color="var(--pink)" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--pink)' }}>Traslados Físicos Necessários</h3>
        </div>

        {transferenciasAgrupadas.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <CheckCircle2 size={42} color="var(--green)" style={{ marginBottom: 16, filter: 'drop-shadow(0 0 6px var(--green))' }} />
            <h3>Logística 100% Otimizada!</h3>
            <p style={{ color: 'var(--text3)', fontSize: 13, marginTop: 4 }}>Não há necessidade de transporte físico de equipamentos entre as bases para os próximos shows agendados.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {transferenciasAgrupadas.map(grupo => (
              <div 
                key={grupo.id} 
                className="card" 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: 14, 
                  borderLeft: grupo.nivel === 'high' ? '4px solid var(--red)' : '4px solid var(--yellow)',
                  background: 'var(--surface)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <AlertCircle size={14} color={grupo.nivel === 'high' ? 'var(--red)' : 'var(--yellow)'} />
                      <span style={{ fontWeight: 700, fontSize: 12, color: grupo.nivel === 'high' ? 'var(--red)' : 'var(--yellow)' }}>
                        {grupo.nivel === 'high' ? 'Traslado Crítico' : 'Traslado Recomendado'}
                      </span>
                    </div>
                    <h4 style={{ margin: 0, fontSize: 16 }}>Para o show: {grupo.show.nome}</h4>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                      🗓️ {new Date(grupo.show.data_inicio).toLocaleDateString('pt-BR')} · Encarregado(s): {grupo.show.profissionais.map(pId => profissionais.find(p => p.id === pId)?.nome || pId).join(', ')}
                    </div>
                  </div>
                  <button 
                    className="btn btn-primary btn-sm"
                    style={{ background: 'var(--pink)', borderColor: 'var(--pink)', color: '#fff' }}
                    onClick={() => handleAdicionarParada(grupo)}
                  >
                    <Plus size={14} style={{ marginRight: 4 }} /> Adicionar Parada
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Base Origem</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{grupo.origemNome}</div>
                  </div>
                  <ArrowRight size={18} color="var(--text3)" />
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Base Destino (Show)</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{grupo.destinoNome}</div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text2)' }}>Transportar {grupo.equipamentos.length} item(ns):</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {grupo.equipamentos.map(eq => (
                      <div key={eq.id} className="chip" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                        <Package size={12} color="var(--text3)" style={{ marginRight: 4 }} />
                        <span>{eq.nome_modelo} <span style={{ opacity: 0.5, fontSize: 10 }}>({eq.id})</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\ProfissionaisApp.jsx
import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Plus, X, Trash2, Camera, Calendar, Clock, MapPin, Package } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';

export default function ProfissionaisApp() {
  const { profissionais, locaisSaida, shows, teatros, equipamentos, addProfissional, updateProfissional, removeProfissional } = useStore();
  const [editing, setEditing] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('equipe'); // 'equipe' | 'historico'
  const [selectedShowInfo, setSelectedShowInfo] = useState(null); // Para o mini modal

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const p = profissionais.find(x => x.id === confirmDeleteId);
    removeProfissional(confirmDeleteId, 'Exclusão confirmada pelo operador', 'Operador');
    setConfirmDeleteId(null);
    setEditing(null);
    setToast({ message: `${p?.nome} foi removido do sistema.`, type: 'success' });
  }

  // Filtrar shows passados para o histórico (status !== 'Agendado' ou data no passado)
  const showsPassados = shows.filter(s => new Date(s.data_fim) < new Date() || s.status === 'Finalizado').sort((a,b) => new Date(b.data_inicio) - new Date(a.data_inicio));

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Profissionais</h2>
        
        <div className="flex-gap">
          <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 3 }}>
            {[
              { id: 'equipe', label: '👥 Equipe' }, 
              { id: 'historico', label: '📜 Histórico de Atuação' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 14px', borderRadius: 8, border: 'none',
                  background: activeTab === tab.id ? 'var(--surface2)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--text)' : 'var(--text2)',
                  cursor: 'pointer', fontSize: 12, fontWeight: 600
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {activeTab === 'equipe' && (
            <button className="btn btn-primary" onClick={() => setEditing('new')}>
              <Plus size={14} /> Novo Profissional
            </button>
          )}
        </div>
      </div>

      {activeTab === 'equipe' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, overflowY: 'auto' }}>
          {profissionais.map(p => {
             const base = locaisSaida.find(l => l.id === p.casa_base);
             return (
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
                  {base && (
                    <span className="badge" style={{ background: `${base.cor}22`, color: base.cor }}>
                      {base.nome}
                    </span>
                  )}
                  {p.idade && <span className="badge badge-gray">{p.idade} anos</span>}
                </div>
              </div>
             );
          })}
        </div>
      )}

      {activeTab === 'historico' && (
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {profissionais.map(p => {
             const meusShows = showsPassados.filter(s => s.profissionais.includes(p.id));
             if (meusShows.length === 0) return null;
             
             return (
               <div key={p.id} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: `${p.cor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: p.cor }}>
                      {p.nome[0]}
                    </div>
                    <h3 style={{ fontSize: 18, fontWeight: 700 }}>{p.nome}</h3>
                    <span style={{ fontSize: 12, color: 'var(--text3)' }}>{meusShows.length} participações</span>
                 </div>

                 <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                   {meusShows.map(s => (
                     <div key={s.id} onClick={() => setSelectedShowInfo(s)} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', borderRadius: 8, padding: 12, cursor: 'pointer', transition: 'background 0.2s' }} onMouseOver={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'} onMouseOut={e => e.currentTarget.style.background='rgba(255,255,255,0.03)'}>
                       <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6, color: 'var(--blue)' }}>{s.nome}</div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}><Calendar size={12}/> {new Date(s.data_inicio).toLocaleDateString('pt-BR')}</div>
                       <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text2)' }}><Clock size={12}/> {new Date(s.data_inicio).toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'})} - {new Date(s.data_fim).toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'})}</div>
                     </div>
                   ))}
                 </div>
               </div>
             );
          })}
          {showsPassados.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum show passado encontrado.</div>}
        </div>
      )}

      {/* Mini Janela de Informação do Show */}
      {selectedShowInfo && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setSelectedShowInfo(null)}>
          <div className="modal" style={{ maxWidth: 500 }}>
             <div className="modal-header">
               <h3>Detalhes do Show Histórico</h3>
               <button className="btn btn-ghost btn-icon" onClick={() => setSelectedShowInfo(null)}><X size={16}/></button>
             </div>
             <div className="modal-body">
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--pink)', marginBottom: 16 }}>{selectedShowInfo.nome}</div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, background: 'var(--surface2)', padding: 16, borderRadius: 8, marginBottom: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Calendar size={16} color="var(--text3)" /> <span style={{ fontWeight: 600 }}>{new Date(selectedShowInfo.data_inicio).toLocaleDateString('pt-BR')}</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Clock size={16} color="var(--text3)" /> <span>{new Date(selectedShowInfo.data_inicio).toLocaleTimeString('pt-BR')} até {new Date(selectedShowInfo.data_fim).toLocaleTimeString('pt-BR')}</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><MapPin size={16} color="var(--text3)" /> <span>{teatros.find(t=>t.id===selectedShowInfo.local_id)?.apelido || selectedShowInfo.local_id}</span></div>
                </div>

                <div style={{ fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}><Package size={16}/> Equipamento Utilizado</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {selectedShowInfo.equipamentos.map(eid => {
                     const eq = equipamentos.find(e => e.id === eid);
                     return (
                       <div key={eid} style={{ fontSize: 12, background: 'var(--bg)', padding: '6px 10px', borderRadius: 6, border: '1px solid var(--border)' }}>
                         <span style={{ color: 'var(--text3)', marginRight: 6 }}>{eid}</span>
                         {eq ? eq.nome_modelo : 'Equipamento Removido'}
                       </div>
                     );
                  })}
                  {selectedShowInfo.equipamentos.length === 0 && <div style={{ fontSize: 12, color: 'var(--text3)' }}>Nenhum equipamento registrado.</div>}
                </div>
             </div>
          </div>
        </div>
      )}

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
  const { locaisSaida } = useStore();
  const [f, setF] = useState({
    id:                 prof?.id || `prof-${Date.now()}`,
    nome:               prof?.nome || '',
    nome_completo:      prof?.nome_completo || '',
    cargo:              prof?.cargo || '',
    casa_base:          prof?.casa_base || (locaisSaida[0]?.id || 'C01'),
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
            <div className="form-group"><label className="form-label">Nome (com emoji ex: 🦾 Miguel) *</label><input className="form-input" value={f.nome} onChange={e=>setF(p=>({...p,nome:e.target.value}))}/></div>
            <div className="form-group"><label className="form-label">Idade</label><input className="form-input" type="number" value={f.idade} onChange={e=>setF(p=>({...p,idade:e.target.value}))}/></div>
          </div>
          
          <div className="form-group"><label className="form-label">Nome Completo</label><input className="form-input" value={f.nome_completo} onChange={e=>setF(p=>({...p,nome_completo:e.target.value}))}/></div>

          <div className="form-row">
            <div className="form-group"><label className="form-label">Cargo *</label><input className="form-input" value={f.cargo} onChange={e=>setF(p=>({...p,cargo:e.target.value}))}/></div>
            <div className="form-group"><label className="form-label">Base de Saída</label>
              <select className="form-input" value={f.casa_base} onChange={e=>setF(p=>({...p,casa_base:e.target.value}))}>
                {locaisSaida.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group"><label className="form-label">Endereço (Mora em)</label><input className="form-input" value={f.local_onde_mora} onChange={e=>setF(p=>({...p,local_onde_mora:e.target.value}))}/></div>

          <div className="form-group"><label className="form-label">Biografia Técnica</label>
            <textarea className="form-input" rows={4} value={f.descricao_biografica} onChange={e=>setF(p=>({...p,descricao_biografica:e.target.value}))} />
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {prof ? (
            <button className="btn btn-danger" onClick={onDelete}><Trash2 size={14}/> Excluir</button>
          ) : <div/>}
          <div style={{ display: 'flex', gap: 8 }}>
             <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
             <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

```

```jsx
// File: src\modules\TeatrosApp.jsx
import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
  DirectionsRenderer,
  Autocomplete,
} from '@react-google-maps/api';
import useStore from '../store/useStore';
import { MapPin, Edit3, Plus, X, Search, Clock, Car, Trash2, Navigation, Map as MapIcon, Image as ImageIcon, Camera, CheckCircle2 } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { MAPS_API_KEY } from '../config/maps';
import GoogleMapsApp from './GoogleMapsApp';

const LIBRARIES = ['places'];

// Imagens reais e belas de teatros do Unsplash para fallbacks inteligentes e inabaláveis
const UNSPLASH_THEATERS = [
  'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1580809361436-42a7ec20488f?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1460881680858-30d872d5b530?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&q=80&w=600'
];

const getTheaterFallback = (id) => {
  if (!id) return UNSPLASH_THEATERS[0];
  let hash = 0;
  const str = String(id);
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % UNSPLASH_THEATERS.length;
  return UNSPLASH_THEATERS[index];
};

// Estilo de mapa escuro cyberpunk premium
const MAP_STYLE_DARK = [
  { elementType: "geometry", stylers: [{ color: "#0d0d12" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0d0d12" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#747480" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#2d2d3a" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#a0a0b0" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1c1c24" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8e8e9c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2d2d3d" }] },
  { featureType: "road.highway.controlled_access", elementType: "geometry", stylers: [{ color: "#3a3a50" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#050508" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4d4d5e" }] }
];

export default function TeatrosApp({ isMapsLoaded }) {
  const isLoaded = isMapsLoaded;
  const { teatros, locaisSaida, currentProfessional, addTeatro, updateTeatro, removeTeatro, addLocalSaida, updateLocalSaida, removeLocalSaida } = useStore();
  
  const [editingMode, setEditingMode] = useState(null); // 'teatro' | 'local' | null
  const [editingItem, setEditingItem] = useState(null);
  
  const [selectedItem, setSelectedItem] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState(null);
  
  const [activeTab, setActiveTab] = useState('mapa'); // mapa, teatros, bases
  
  const [directions, setDirections] = useState(null);
  const [rotaAtiva, setRotaAtiva] = useState(null);
  const mapRef = useRef(null);


  // Efeito para autovinculação dinâmica de foto do teatro via Google Places API / Street View ao selecioná-lo
  useEffect(() => {
    if (!isLoaded || !window.google || !selectedItem || !selectedItem.apelido || selectedItem.foto) return;

    const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${selectedItem.lat},${selectedItem.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;

    try {
      const container = document.createElement('div');
      const service = new window.google.maps.places.PlacesService(mapRef.current || container);
      
      const request = {
        query: `${selectedItem.apelido} ${selectedItem.endereco || ''}`,
        fields: ['photos', 'name', 'place_id']
      };

      service.findPlaceFromQuery(request, (results, status) => {
        let photoUrl = getTheaterFallback(selectedItem.id); // Fallback inteligente Unsplash caso o Google dê erro de faturamento ou sem fotos

        if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results[0]) {
          const place = results[0];
          if (place.photos && place.photos.length > 0) {
            photoUrl = place.photos[0].getUrl({ maxWidth: 600 });
          } else {
            photoUrl = streetViewFallback;
          }
        }
        
        // Atualiza no estado selecionado atual para o InfoWindow exibir a foto em tempo real
        setSelectedItem(prev => prev && prev.id === selectedItem.id ? { ...prev, foto: photoUrl } : prev);
        
        // Persiste a foto na store para que fique registrada definitivamente no teatro
        updateTeatro({
          ...selectedItem,
          foto: photoUrl
        });
      });
    } catch (err) {
      console.error("Erro ao buscar a foto do teatro automaticamente via Google Places:", err);
      // Fallback imediato em caso de falha de exceção
      const fallbackUrl = getTheaterFallback(selectedItem.id);
      setSelectedItem(prev => prev && prev.id === selectedItem.id ? { ...prev, foto: fallbackUrl } : prev);
      updateTeatro({
        ...selectedItem,
        foto: fallbackUrl
      });
    }
  }, [selectedItem, isLoaded, updateTeatro]);


  // Efeito de segundo plano para buscar e salvar fotos de teatros que ainda não têm foto
  useEffect(() => {
    if (!isLoaded || !window.google || !teatros.length) return;

    const teatrosSemFoto = teatros.filter(t => !t.foto);
    if (teatrosSemFoto.length === 0) return;

    if (!window.fetchedPhotosMap) {
      window.fetchedPhotosMap = {};
    }

    const container = document.createElement('div');
    const service = new window.google.maps.places.PlacesService(mapRef.current || container);

    teatrosSemFoto.forEach(teatro => {
      if (window.fetchedPhotosMap[teatro.id]) return;
      window.fetchedPhotosMap[teatro.id] = true;

      const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${teatro.lat},${teatro.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      
      const request = {
        query: `${teatro.apelido} ${teatro.endereco || ''}`,
        fields: ['photos', 'name', 'place_id']
      };

      try {
        service.findPlaceFromQuery(request, (results, status) => {
          let photoUrl = getTheaterFallback(teatro.id);

          if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results[0]) {
            const place = results[0];
            if (place.photos && place.photos.length > 0) {
              photoUrl = place.photos[0].getUrl({ maxWidth: 600 });
            } else {
              photoUrl = streetViewFallback;
            }
          }
          
          updateTeatro({
            ...teatro,
            foto: photoUrl
          });
        });
      } catch (err) {
        console.error(`Erro ao buscar foto em lote para ${teatro.apelido}:`, err);
        updateTeatro({
          ...teatro,
          foto: getTheaterFallback(teatro.id)
        });
      }
    });
  }, [isLoaded, teatros, updateTeatro]);


  function handleDeleteConfirm() {
    const autor = currentProfessional?.nome || 'Operador';
    if (confirmDelete.type === 'teatro') {
      removeTeatro(confirmDelete.id, 'Exclusão confirmada', autor);
      setToast({ message: `Teatro removido.`, type: 'success' });
    } else {
      removeLocalSaida(confirmDelete.id);
      setToast({ message: `Base removida.`, type: 'success' });
    }
    setConfirmDelete(null);
    setEditingMode(null);
    setSelectedItem(null);
  }

  function calcularRota(localId, teatro) {
    if (!window.google) return;
    const local = locaisSaida.find(l => l.id === localId);
    if (!local || !teatro) return;
    
    const service = new window.google.maps.DirectionsService();
    service.route(
      {
        origin: { lat: local.lat, lng: local.lng },
        destination: { lat: teatro.lat, lng: teatro.lng },
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: { departureTime: new Date(), trafficModel: window.google.maps.TrafficModel.BEST_GUESS },
      },
      (result, status) => {
        if (status === 'OK') {
          setDirections(result);
          setRotaAtiva({ localId, teatro });
        }
      }
    );
  }

  function limparRota() {
    setDirections(null);
    setRotaAtiva(null);
  }

  function focusItem(item) {
    setSelectedItem(item);
    limparRota();
    setActiveTab('mapa');
    if (mapRef.current) {
      mapRef.current.panTo({ lat: item.lat, lng: item.lng });
      mapRef.current.setZoom(16);
    }
  }

  const handleDragEnd = (e, item, type) => {
    const newLat = e.latLng.lat();
    const newLng = e.latLng.lng();
    
    if (!window.google) return;
    
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat: newLat, lng: newLng } }, (results, status) => {
      let address = item.endereco;
      if (status === 'OK' && results[0]) {
        address = results[0].formatted_address;
      }
      
      if (type === 'teatro') {
        const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${newLat},${newLng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
        const fotoFinal = (!item.foto || item.foto.includes('streetview')) 
          ? streetViewFallback 
          : item.foto;

        updateTeatro({ 
          ...item, 
          lat: newLat, 
          lng: newLng, 
          endereco: address,
          foto: fotoFinal
        });
        setToast({ message: `Posição e endereço do teatro "${item.apelido}" atualizados.`, type: 'success' });
      } else {
        updateLocalSaida({ 
          ...item, 
          lat: newLat, 
          lng: newLng, 
          endereco: address 
        });
        setToast({ message: `Posição e endereço da base "${item.nome}" atualizados.`, type: 'success' });
      }
    });
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: 20, flexShrink: 0 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Geolocalização & Bases</h2>
        <div className="flex-gap">
          <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
            {[
              { id: 'mapa', label: '🗺️ Mapa' }, 
              { id: 'teatros', label: '🎭 Teatros' },
              { id: 'bases', label: '🏠 Bases de Saída' },
              { id: 'teste-google-maps', label: '🗺️ Testar Google Maps' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid transparent',
                  background: activeTab === tab.id ? 'rgba(0, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === tab.id ? '#00FFFF' : 'var(--text2)',
                  borderColor: activeTab === tab.id ? 'rgba(0, 255, 255, 0.45)' : 'transparent',
                  boxShadow: activeTab === tab.id ? '0 0 15px rgba(0, 255, 255, 0.35), inset 0 0 8px rgba(0, 255, 255, 0.15)' : 'none',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button className="btn btn-secondary" onClick={() => { setEditingMode('local'); setEditingItem(null); }}>
            <Plus size={14}/> Nova Base
          </button>
          <button className="btn btn-primary" onClick={() => { setEditingMode('teatro'); setEditingItem(null); }}>
            <Plus size={14}/> Novo Teatro
          </button>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', gap: 20 }}>
        
        {/* MAPA */}
        {activeTab === 'mapa' && (
          <div style={{ flex: 1, display: 'flex', gap: 16, overflow: 'hidden' }}>
            <div style={{ width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', paddingRight: 4 }}>
              
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 12 }}>Bases de Saída</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {locaisSaida.map(l => (
                    <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: l.cor, flexShrink: 0, boxShadow: `0 0 8px ${l.cor}` }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.nome}</div>
                      </div>
                      <button className="btn btn-ghost btn-icon" onClick={() => focusItem(l)}><MapPin size={14}/></button>
                      <button className="btn btn-ghost btn-icon" onClick={() => { setEditingMode('local'); setEditingItem(l); }}><Edit3 size={14}/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                 <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 12 }}>Teatros Cadastrados</div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {teatros.map(t => (
                     <div key={t.id} onClick={() => focusItem(t)} style={{ padding: 12, background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center' }}>
                       <div style={{ width: 40, height: 40, borderRadius: 6, background: '#1a1a24', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                         <img src={t.foto || `https://maps.googleapis.com/maps/api/streetview?size=100x100&location=${t.lat},${t.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} />
                       </div>
                       <div style={{ flex: 1, minWidth: 0 }}>
                         <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.apelido}</div>
                         <div style={{ fontSize: 11, color: 'var(--text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.endereco}</div>
                       </div>
                     </div>
                   ))}
                 </div>
              </div>
            </div>

            <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', position: 'relative' }}>
              {!isLoaded ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', background: '#09090d', color: 'var(--text2)' }}>Carregando Maps...</div>
              ) : (
                <GoogleMap mapContainerStyle={{ width: '100%', height: '100%' }} zoom={12} center={{ lat: -23.55, lng: -46.63 }} options={{ styles: MAP_STYLE_DARK, disableDefaultUI: true, zoomControl: true }} onLoad={m => mapRef.current = m}>
                  {locaisSaida.map(l => (
                     <Marker key={l.id} position={{ lat: l.lat, lng: l.lng }} draggable={true} onDragEnd={(e) => handleDragEnd(e, l, 'local')}
                       icon={{ path: window.google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: l.cor, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 }}
                       onClick={() => setSelectedItem(l)}
                     />
                  ))}
                  {teatros.map(t => (
                     <Marker key={t.id} position={{ lat: t.lat, lng: t.lng }} draggable={true} onDragEnd={(e) => handleDragEnd(e, t, 'teatro')}
                       icon={{ url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="%23FFD700" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>', scaledSize: new window.google.maps.Size(36, 36) }}
                       onClick={() => setSelectedItem(t)}
                     />
                  ))}
                  {directions && <DirectionsRenderer directions={directions} options={{ polylineOptions: { strokeColor: locaisSaida.find(l=>l.id===rotaAtiva?.localId)?.cor || '#007FFF', strokeWeight: 5, strokeOpacity: 0.8 }, suppressMarkers: true }} />}

                  {selectedItem && (
                    <InfoWindow position={{ lat: selectedItem.lat, lng: selectedItem.lng }} onCloseClick={() => setSelectedItem(null)} options={{ pixelOffset: new window.google.maps.Size(0, -35) }}>
                      <div style={{ color: '#fff', minWidth: 240, maxWidth: 300, padding: '10px 12px', background: '#0a0a0f', borderRadius: 12, fontFamily: 'Inter, sans-serif', border: '1px solid rgba(255,255,255,0.08)' }}>
                        {selectedItem.foto && <img src={selectedItem.foto} alt="" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8, marginBottom: 12, border: '1px solid rgba(255,255,255,0.08)' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(selectedItem.id); }} />}
                        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4, color: '#fff', textShadow: '0 0 10px rgba(255,255,255,0.1)' }}>{selectedItem.apelido || selectedItem.nome}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', marginBottom: 12, lineHeight: 1.4 }}>{selectedItem.endereco}</div>
                        
                        {selectedItem.apelido && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Traçar Rota a partir de:</div>
                            <div style={{ display: 'flex', gap: 6 }}>
                               {locaisSaida.map(l => (
                                 <button key={l.id} onClick={() => calcularRota(l.id, selectedItem)} style={{ padding: '6px 10px', borderRadius: 6, border: 'none', background: l.cor, color: '#000', fontSize: 11, cursor: 'pointer', fontWeight: 800, flex: 1, transition: 'all 0.2s', boxShadow: `0 0 10px ${l.cor}33` }}>{l.nome}</button>
                               ))}
                            </div>
                            {rotaAtiva?.teatro?.id === selectedItem.id && directions && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', fontSize: 12, fontWeight: 600 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fff', marginBottom: 8 }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Car size={13} color="var(--blue)"/> {directions.routes[0].legs[0].distance.text}</span>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={13} color="var(--pink)"/> {directions.routes[0].legs[0].duration.text}</span>
                                </div>
                                <button style={{ width: '100%', padding: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.8)', borderRadius: 6, cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }} onClick={limparRota}>Limpar Rota</button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              )}
            </div>

          </div>
        )}

        {/* TAB: TEATROS CARDS */}
        {activeTab === 'teatros' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {teatros.length === 0 ? (
               <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum teatro cadastrado.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                {teatros.map(t => (
                  <div 
                    key={t.id} 
                    className="card" 
                    style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      overflow: 'hidden', 
                      border: '1px solid var(--border)', 
                      background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.01) 0%, rgba(255, 255, 255, 0.03) 100%)',
                      padding: 0,
                      borderRadius: 16,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      position: 'relative'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.35)';
                      e.currentTarget.style.boxShadow = '0 12px 30px rgba(255, 215, 0, 0.1)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ width: '100%', height: 160, background: 'var(--surface2)', position: 'relative', overflow: 'hidden' }}>
                      {t.foto || (t.lat && t.lng) ? (
                        <img 
                          src={t.foto || `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${t.lat},${t.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`} 
                          alt="" 
                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }} 
                          onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} 
                        />
                      ) : (
                        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)' }}><MapIcon size={36} opacity={0.2}/></div>
                      )}
                      <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 6, zIndex: 10 }}>
                        <button className="btn btn-icon btn-sm" style={{ background: 'rgba(10,10,15,0.75)', backdropFilter: 'blur(8px)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => { e.stopPropagation(); setEditingMode('teatro'); setEditingItem(t); }}><Edit3 size={13}/></button>
                        <button className="btn btn-icon btn-sm" style={{ background: 'rgba(255,70,70,0.2)', backdropFilter: 'blur(8px)', color: '#ff5050', border: '1px solid rgba(255,70,70,0.3)' }} onClick={(e) => { e.stopPropagation(); setConfirmDelete({ id: t.id, type: 'teatro' }); }}><Trash2 size={13}/></button>
                      </div>
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)' }} />
                    </div>
                    <div style={{ padding: 20 }}>
                      <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 8, color: '#fff', letterSpacing: 0.3 }}>{t.apelido}</div>
                      <div style={{ fontSize: 12, color: 'var(--text2)', display: 'flex', alignItems: 'flex-start', gap: 6, lineHeight: 1.4 }}>
                        <Navigation size={14} style={{ flexShrink: 0, marginTop: 2 }} color="var(--yellow)" />
                        {t.endereco}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            )}
          </div>
        )}

        {/* TAB: TESTE GOOGLE MAPS */}
        {activeTab === 'teste-google-maps' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <GoogleMapsApp isMapsLoaded={isLoaded} />
          </div>
        )}

        {/* TAB: BASES CARDS */}
        {activeTab === 'bases' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {locaisSaida.length === 0 ? (
               <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhuma base cadastrada.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                {locaisSaida.map(l => (
                  <div key={l.id} className="card" style={{ padding: 20, border: `2px solid ${l.cor}33`, background: `linear-gradient(145deg, ${l.cor}11 0%, rgba(0,0,0,0) 100%)` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', background: l.cor, boxShadow: `0 0 12px ${l.cor}` }} />
                        <h3 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: l.cor }}>{l.nome}</h3>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-icon" onClick={() => { setEditingMode('local'); setEditingItem(l); }}><Edit3 size={16}/></button>
                        <button className="btn btn-ghost btn-icon" style={{ color: 'var(--red)' }} onClick={() => setConfirmDelete({ id: l.id, type: 'local' })}><Trash2 size={16}/></button>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text2)', display: 'flex', alignItems: 'flex-start', gap: 8, background: 'var(--surface2)', padding: 12, borderRadius: 8 }}>
                      <Navigation size={16} color="var(--text3)" /> {l.endereco}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {editingMode && (
        <ModalEdicao 
          mode={editingMode} 
          item={editingItem} 
          onClose={() => setEditingMode(null)} 
          isLoaded={isLoaded}
        />
      )}

      {confirmDelete && (
        <ConfirmModal 
          message={`Tem certeza que deseja excluir? Esta ação não pode ser desfeita.`} 
          onConfirm={handleDeleteConfirm} 
          onCancel={() => setConfirmDelete(null)} 
        />
      )}
    </div>
  );
}

// ── MODAL UNIFICADO COM AUTOCOMPLETE DO GOOGLE (NATIVO E ROBUSTO) ──
function ModalEdicao({ mode, item, onClose, isLoaded }) {
  const { addTeatro, updateTeatro, addLocalSaida, updateLocalSaida, currentProfessional } = useStore();
  const autocompleteRef = useRef(null);
  const inputRef = useRef(null);

  const [f, setF] = useState({
    nome: item?.apelido || item?.nome || '',
    endereco: item?.endereco || '',
    lat: item?.lat || null,
    lng: item?.lng || null,
    foto: item?.foto || null,
    cor: item?.cor || '#007FFF',
  });

  const corTema = mode === 'teatro' ? 'var(--yellow)' : f.cor;

  useEffect(() => {
    if (!isLoaded || !window.google || !inputRef.current) return;
    const node = inputRef.current;
    
    // Evita duplicar a inicialização caso o useEffect execute de novo
    if (autocompleteRef.current) return;

    const auto = new window.google.maps.places.Autocomplete(node, {
      componentRestrictions: { country: 'br' },
      fields: ['address_components', 'geometry', 'name', 'formatted_address', 'photos']
    });

    auto.addListener('place_changed', () => {
      const place = auto.getPlace();
      if (!place.geometry) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      let photoUrl = null;
      if (place.photos && place.photos.length > 0) {
        photoUrl = place.photos[0].getUrl({ maxWidth: 800 });
      } else {
        photoUrl = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      }

      setF(prev => ({
        ...prev,
        nome: prev.nome || place.name || '',
        endereco: place.formatted_address || '',
        lat,
        lng,
        foto: prev.foto || photoUrl,
      }));
    });


    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    };
    node.addEventListener('keydown', handleKeyDown);

    autocompleteRef.current = {
      autocomplete: auto,
      node,
      listener: handleKeyDown
    };

    return () => {
      if (autocompleteRef.current) {
        const { autocomplete, node, listener } = autocompleteRef.current;
        if (window.google && window.google.maps && window.google.maps.event) {
          window.google.maps.event.clearInstanceListeners(autocomplete);
        }
        if (node) {
          node.removeEventListener('keydown', listener);
        }
        autocompleteRef.current = null;
      }
    };
  }, [isLoaded]);

  function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Redimensiona mantendo proporção (largura máxima 450px)
        const MAX_WIDTH = 450;
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Exporta como JPEG compacto (qualidade 0.7)
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        setF(p => ({ ...p, foto: compressedBase64 }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.nome || !f.endereco || !f.lat) {
      alert('Por favor, busque um local válido no mapa ou preencha nome, endereço e coordenadas.');
      return;
    }

    const id = item?.id || (mode === 'teatro' ? 'T' + Date.now() : 'L' + Date.now());
    const autor = currentProfessional?.nome || 'Operador';

    if (mode === 'teatro') {
      const fotoFinal = f.foto || `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      const payload = { id, apelido: f.nome, endereco: f.endereco, lat: f.lat, lng: f.lng, foto: fotoFinal };
      if (item) updateTeatro(payload); else addTeatro(payload, autor);
    } else {
      const payload = { id, nome: f.nome, endereco: f.endereco, lat: f.lat, lng: f.lng, cor: f.cor };
      if (item) updateLocalSaida(payload); else addLocalSaida(payload);
    }

    onClose();
  }

  const previewFoto = f.foto || (f.lat && f.lng ? `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}` : null);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ 
        maxWidth: 480,
        border: `1px solid rgba(255, 255, 255, 0.08)`,
        borderTop: `4px solid ${corTema}`,
        boxShadow: `0 0 35px ${corTema}22`,
        background: 'rgba(12, 12, 16, 0.96)',
        backdropFilter: 'blur(25px)',
        borderRadius: '20px',
        overflow: 'hidden',
        transition: 'all 0.3s ease'
      }}>
        <div className="modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 16 }}>
          <h3 style={{ 
            fontSize: 18, 
            fontWeight: 800, 
            color: corTema, 
            textShadow: `0 0 10px ${corTema}33`,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            {mode === 'teatro' ? '🎭' : '🏠'} {item ? 'Editar' : 'Cadastrar'} {mode === 'teatro' ? 'Teatro' : 'Base de Saída'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} style={{ color: 'var(--text2)' }}><X size={16}/></button>
        </div>
        
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 22px' }}>
          
          <div className="form-group">
            <label className="form-label" style={{ color: corTema, fontWeight: 700 }}>🔍 Buscar Local (Google Maps)</label>
            <input 
              ref={inputRef}
              className="form-input" 
              defaultValue={f.endereco}
              placeholder={isLoaded ? "Digite o nome ou endereço do local..." : "Google Maps Carregando..."} 
              disabled={!isLoaded}
              style={{ 
                borderColor: f.lat ? 'var(--green)' : 'rgba(255,255,255,0.15)',
                boxShadow: f.lat ? '0 0 10px rgba(57, 255, 20, 0.15)' : 'none',
                background: 'rgba(255,255,255,0.03)',
                transition: 'all 0.3s'
              }} 
            />
            {f.lat ? (
              <div style={{ fontSize: 11, color: 'var(--green)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                <CheckCircle2 size={13} /> Localização e Fachada Sincronizadas
              </div>
            ) : (
              <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>Busque para preencher endereço, coordenadas e fachada automaticamente.</div>
            )}
          </div>

          {mode === 'teatro' && (
            <div style={{ 
              display: 'flex', 
              gap: 16, 
              alignItems: 'center', 
              background: 'rgba(255,255,255,0.02)', 
              padding: 14, 
              borderRadius: 12, 
              border: '1px solid rgba(255,255,255,0.06)' 
            }}>
              <div style={{ 
                width: 72, 
                height: 72, 
                borderRadius: 10, 
                background: 'rgba(255,255,255,0.03)', 
                border: '1px solid rgba(255,255,255,0.08)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                overflow: 'hidden', 
                flexShrink: 0 
              }}>
                {f.foto ? <img src={f.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} /> : <ImageIcon size={22} color="var(--text3)"/>}
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content', padding: '6px 12px', fontSize: 11 }}>
                  <Camera size={13} /> Upload Foto Manual
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                </label>
                {f.foto && (
                  <button 
                    className="btn btn-ghost btn-sm" 
                    style={{ color: 'var(--red)', width: 'fit-content', padding: 0, fontSize: 11, fontWeight: 600 }} 
                    onClick={() => setF(p => ({...p, foto: null}))}
                  >
                    Remover Foto
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Nome do Local *</label>
            <input 
              className="form-input" 
              value={f.nome} 
              onChange={e => setF(p => ({ ...p, nome: e.target.value }))} 
              placeholder="Ex: Teatro Renault" 
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Endereço *</label>
            <input 
              className="form-input" 
              value={f.endereco} 
              onChange={e => setF(p => ({ ...p, endereco: e.target.value }))} 
              placeholder="Rua, Número, Bairro, Cidade" 
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />
          </div>

          {mode === 'local' && (
            <div className="form-group">
              <label className="form-label">Cor de Identificação (Neon)</label>
              <div style={{ display: 'flex', gap: 12 }}>
                {['#FF007F', '#007FFF', '#39FF14', '#FFD700', '#9D00FF'].map(c => (
                  <button 
                    key={c} 
                    type="button"
                    onClick={() => setF(p => ({ ...p, cor: c }))} 
                    style={{ 
                      width: 32, 
                      height: 32, 
                      borderRadius: '50%', 
                      border: f.cor === c ? '2.5px solid #fff' : '2px solid transparent', 
                      background: c, 
                      cursor: 'pointer',
                      boxShadow: f.cor === c ? `0 0 12px ${c}` : 'none',
                      transition: 'all 0.2s',
                      transform: f.cor === c ? 'scale(1.15)' : 'none'
                    }} 
                  />
                ))}
              </div>
            </div>
          )}

          {previewFoto && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
              <label className="form-label">Fachada Dinâmica (Street View / Maps)</label>
              <div style={{ 
                width: '100%', 
                height: 160, 
                borderRadius: 12, 
                overflow: 'hidden', 
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
                position: 'relative'
              }}>
                <img src={previewFoto} alt="Fachada do Teatro" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} />
                <div style={{ 
                  position: 'absolute', 
                  bottom: 0, 
                  left: 0, 
                  right: 0, 
                  background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)', 
                  padding: '10px 14px',
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.75)',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {f.endereco || 'Sem endereço definido'}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'none', gap: 10, background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', flex: 1 }}><strong>Lat:</strong> {f.lat || '---'}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', flex: 1 }}><strong>Lng:</strong> {f.lng || '---'}</div>
          </div>
          
          <div style={{ fontSize: 10, color: 'var(--text3)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 10 }}>
            💡 Busque sempre pela barra do Google Maps no topo do modal para obter a fachada Street View em tempo real de forma automática.
          </div>
        </div>
        
        <div className="modal-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16, paddingBottom: 22 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button 
            className="btn btn-primary" 
            onClick={save}
            style={{
              background: corTema,
              color: '#000',
              fontWeight: 800,
              boxShadow: `0 0 15px ${corTema}44`
            }}
          >
            💾 Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}

```

```js
// File: src\store\useStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  EQUIPAMENTOS_INICIAIS, PROFISSIONAIS_INICIAIS, TEATROS_INICIAIS, LOCAIS_SAIDA_INICIAIS,
  SHOWS_INICIAIS, AUDITORIA_INICIAL, ABAS_MENU_INICIAIS,
} from '../data/initialData';

const useStore = create(
  persist(
    (set, get) => ({
      equipamentos: EQUIPAMENTOS_INICIAIS,
      profissionais: PROFISSIONAIS_INICIAIS,
      teatros: TEATROS_INICIAIS,
      locaisSaida: LOCAIS_SAIDA_INICIAIS,
      shows: SHOWS_INICIAIS,
      auditoria: AUDITORIA_INICIAL,
      abasMenu: ABAS_MENU_INICIAIS,
      googleUser: null,
      currentProfessional: null,
      compatibilidades: {},
      paradasLogistica: [],

      setGoogleUser: (user) => set({ googleUser: user }),
      logoutGoogle: () => set({ googleUser: null }),
      setCurrentProfessional: (prof) => set({ currentProfessional: prof }),
      clearCurrentProfessional: () => set({ currentProfessional: null }),

      updateAbas: (abas) => set({ abasMenu: abas }),
      updateCompatibilidade: (modelo, listaCompativeis) => set((state) => ({
        compatibilidades: {
          ...state.compatibilidades,
          [modelo.trim().toUpperCase()]: listaCompativeis
        }
      })),

      // ── EQUIPAMENTOS ──
      addEquipamento: (eq, autor = 'Sistema') => set((state) => {
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'CADASTRO', item: eq.id, origem: null, destino: eq.localizacao_atual, justificativa: `Cadastro: ${eq.nome_modelo}` };
        return { equipamentos: [...state.equipamentos, eq], auditoria: [log, ...state.auditoria] };
      }),
      updateEquipamento: (eq, idAntigo = null) => set((state) => {
        const idToMatch = idAntigo || eq.id;
        let showsUpd = state.shows;
        if (idAntigo && idAntigo !== eq.id) {
           showsUpd = state.shows.map(s => ({
             ...s, 
             equipamentos: (s.equipamentos||[]).map(x => x === idAntigo ? eq.id : x),
             snapshot_kit: (s.snapshot_kit||[]).map(x => x === idAntigo ? eq.id : x)
           }));
        }
        return {
          equipamentos: state.equipamentos.map(e => e.id === idToMatch ? { ...e, ...eq } : e),
          shows: showsUpd
        };
      }),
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

      
      addLocalSaida: (local) => set((state) => ({ locaisSaida: [...state.locaisSaida, local] })),
      updateLocalSaida: (local) => set((state) => ({ locaisSaida: state.locaisSaida.map(l => l.id === local.id ? { ...l, ...local } : l) })),
      removeLocalSaida: (id) => set((state) => ({ locaisSaida: state.locaisSaida.filter(l => l.id !== id) })),

      // ── SHOWS ──
      addShow: (showData, autor = 'Sistema') => set((state) => {
        const prof = state.currentProfessional;
        const autorFinal = prof?.nome || autor;
        const show = {
          ...showData,
          id: showData.id || uuidv4(),
          snapshot_kit: [...(showData.equipamentos || [])],
          criado_por: autorFinal,
          criado_por_id: prof?.id || null,
          criado_em: new Date().toISOString(),
        };
        const logs = (show.equipamentos || []).map(eqId => ({
          id: uuidv4(), timestamp: new Date().toISOString(), autor: autorFinal,
          acao: 'SAÍDA SHOW', item: eqId,
          origem: state.equipamentos.find(e => e.id === eqId)?.localizacao_atual || '?',
          destino: show.local_id,
          show_nome: show.nome,
          show_id: show.id,
          justificativa: `Saiu para: ${show.nome}`,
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
        const prof = state.currentProfessional;
        const autorFinal = prof?.nome || autor;
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor: autorFinal,
          acao: 'EXCLUSÃO', item: id,
          show_nome: s?.nome, show_id: id,
          origem: s?.nome || 'Sem nome', destino: 'Removido',
          justificativa: justificativa || `Show "${s?.nome || id}" removido`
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

      addParadaLogistica: (parada) => set((state) => ({
        paradasLogistica: [...(state.paradasLogistica || []), { id: uuidv4(), timestamp: new Date().toISOString(), ...parada }]
      })),
      removeParadaLogistica: (id) => set((state) => ({
        paradasLogistica: (state.paradasLogistica || []).filter(p => p.id !== id)
      })),
      limparAuditoria: () => set({ auditoria: [] }),
    }),
    {
      name: 'trombiny-storage-v2',
      partialize: (state) => {
        const { currentProfessional, ...rest } = state;
        return rest;
      }
    }
  )
);

export default useStore;

```

```css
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

```

```html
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

```

```json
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
    "vite": "^5.4.11"
  }
}

```
