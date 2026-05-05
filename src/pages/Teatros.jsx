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
