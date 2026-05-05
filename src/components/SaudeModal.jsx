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
