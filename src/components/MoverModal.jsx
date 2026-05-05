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
