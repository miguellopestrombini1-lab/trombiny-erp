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
