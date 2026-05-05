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
