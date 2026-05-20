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

const ORDEM_CATEGORIAS = ['Câmera','Lente','Tripé','Bateria','Memória','Áudio','Gravador','Fone','Cabo','Acessório'];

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
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 800 }}>
        {toast && <Toast message={toast} type="info" onDone={() => setToast('')} />}
        <div className="modal-header">
          <h3>{show ? 'Editar Show' : 'Novo Show'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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

      <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={save}>
          {show ? '💾 Salvar e Sincronizar' : '➕ Criar Show'}
        </button>
        {show && (
          <button className="btn btn-danger btn-sm" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setConfirmDelete(true)}>
            <Trash2 size={12}/> Excluir {show.google_event_id ? '+ Google Calendar' : ''}
          </button>
        )}
      </div>

      {confirmDelete && <ConfirmModal title="Excluir Show" message="Excluir o show e remover os equipamentos?" onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)} />}
      {showNovoTeatro && <QuickTeatroModal isLoaded={isLoaded} onClose={() => setShowNovoTeatro(false)} onSaved={id => { setF(p => ({ ...p, local_id: id })); setShowNovoTeatro(false); }} />}
      </div>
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
