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
