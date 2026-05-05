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
