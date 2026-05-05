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
