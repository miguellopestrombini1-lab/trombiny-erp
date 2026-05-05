import React, { useState, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { CATEGORIAS, CASAS } from '../data/initialData';
import { Plus, Search, Move, Filter } from 'lucide-react';
import SaudeModal from '../components/SaudeModal';
import MoverModal from '../components/MoverModal';
import { v4 as uuidv4 } from 'uuid';

export default function Inventario() {
  const { equipamentos, addEquipamento } = useApp();

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterCasa, setFilterCasa] = useState('');
  const [mostrarAposentados, setMostrarAposentados] = useState(false);
  const [selected, setSelected] = useState([]);
  const [lastClicked, setLastClicked] = useState(null);
  const [saudeTarget, setSaudeTarget] = useState(null);
  const [moverTarget, setMoverTarget] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const filtered = equipamentos.filter(e => {
    if (!mostrarAposentados && e.status_saude === '⚪') return false;
    if (filterCat && e.categoria !== filterCat) return false;
    if (filterCasa && e.localizacao_atual !== filterCasa) return false;
    if (search) {
      const s = search.toLowerCase();
      return e.id.toLowerCase().includes(s) || e.nome_modelo.toLowerCase().includes(s) || e.categoria.toLowerCase().includes(s);
    }
    return true;
  });

  // Shift+click range selection
  function handleRowClick(e, eq) {
    const idx = filtered.findIndex(x => x.id === eq.id);
    if (e.shiftKey && lastClicked !== null) {
      const lastIdx = filtered.findIndex(x => x.id === lastClicked);
      const [lo, hi] = [Math.min(idx, lastIdx), Math.max(idx, lastIdx)];
      const range = filtered.slice(lo, hi + 1).map(x => x.id);
      setSelected(prev => [...new Set([...prev, ...range])]);
    } else {
      setSelected(prev =>
        prev.includes(eq.id) ? prev.filter(x => x !== eq.id) : [...prev, eq.id]
      );
      setLastClicked(eq.id);
    }
  }

  const saude_cor = { '🟢': 'var(--green)', '🟡': 'var(--yellow)', '🔴': '#ff5050', '⚪': 'var(--text-3)' };

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Inventário — O Baú</h2>
            <p>Gestão de todos os equipamentos audiovisuais · Shift+Click para seleção em lote</p>
          </div>
          <div className="flex-row">
            {selected.length > 0 && (
              <span className="badge badge-pink">{selected.length} selecionados</span>
            )}
            <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={14} /> Novo Item
            </button>
          </div>
        </div>
      </div>

      <div className="page-content">
        {/* Toolbar */}
        <div className="toolbar">
          <div className="search-input" style={{ flex: 2 }}>
            <Search size={14} color="var(--text-3)" />
            <input placeholder="Buscar por ID, modelo ou categoria..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 160 }} value={filterCat}
            onChange={e => setFilterCat(e.target.value)}>
            <option value="">Todas categorias</option>
            {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="form-input" style={{ width: 130 }} value={filterCasa}
            onChange={e => setFilterCasa(e.target.value)}>
            <option value="">Todas casas</option>
            {Object.entries(CASAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
          </select>
          <button
            className={`btn ${mostrarAposentados ? 'btn-secondary' : 'btn-ghost'}`}
            onClick={() => setMostrarAposentados(p => !p)}
            style={{ fontSize: 12 }}
          >
            ⚪ {mostrarAposentados ? 'Ocultar' : 'Mostrar'} Aposentados
          </button>
        </div>

        {/* Table */}
        <div className="section-card">
          <div className="section-card-header">
            <span className="section-card-title">
              {filtered.length} equipamentos
            </span>
            {selected.length > 0 && (
              <button className="btn btn-secondary btn-sm" onClick={() => setSelected([])}>
                Limpar seleção
              </button>
            )}
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 32 }}></th>
                  <th>ID</th>
                  <th>Modelo</th>
                  <th>Categoria</th>
                  <th>Localização</th>
                  <th>Saúde</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(eq => (
                  <tr
                    key={eq.id}
                    className={selected.includes(eq.id) ? 'selected' : ''}
                    onClick={e => handleRowClick(e, eq)}
                    style={{ opacity: eq.status_saude === '⚪' ? 0.4 : 1 }}
                  >
                    <td>
                      <input type="checkbox" checked={selected.includes(eq.id)} readOnly
                        style={{ accentColor: 'var(--pink)' }} />
                    </td>
                    <td><code style={{ fontSize: 12, color: 'var(--text-2)' }}>{eq.id}</code></td>
                    <td style={{ fontWeight: 500 }}>{eq.nome_modelo}</td>
                    <td><span className="badge badge-gray">{eq.categoria}</span></td>
                    <td>
                      <span className="badge" style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.12)' : 'rgba(0,127,255,0.12)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome || eq.localizacao_atual}
                      </span>
                    </td>
                    <td>
                      <button
                        className="semaforo-btn"
                        onClick={e => { e.stopPropagation(); setSaudeTarget(eq); }}
                        title="Alterar saúde"
                        style={{ color: saude_cor[eq.status_saude] }}
                      >
                        {eq.status_saude}
                      </button>
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <button className="btn btn-ghost btn-sm btn-icon"
                        onClick={() => setMoverTarget(eq)} title="Mover equipamento">
                        <Move size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {saudeTarget && <SaudeModal equipamento={saudeTarget} onClose={() => setSaudeTarget(null)} />}
      {moverTarget && <MoverModal equipamento={moverTarget} onClose={() => setMoverTarget(null)} />}
      {showAddModal && <AddEquipamentoModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

function AddEquipamentoModal({ onClose }) {
  const { addEquipamento } = useApp();
  const [form, setForm] = useState({ id: '', nome_modelo: '', categoria: '', localizacao_atual: 'C01', status_saude: '🟢' });

  function handleSave() {
    if (!form.id || !form.nome_modelo || !form.categoria) { alert('Preencha todos os campos.'); return; }
    addEquipamento({ ...form, foto_real: null }, 'Operador');
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>📦 Novo Equipamento</h3>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID / Apelido *</label>
              <input className="form-input" placeholder="CAM-03" value={form.id}
                onChange={e => setForm(f => ({ ...f, id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria *</label>
              <select className="form-input" value={form.categoria}
                onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}>
                <option value="">Selecionar...</option>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Modelo *</label>
            <input className="form-input" placeholder="Sony FX6" value={form.nome_modelo}
              onChange={e => setForm(f => ({ ...f, nome_modelo: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Casa Base</label>
              <select className="form-input" value={form.localizacao_atual}
                onChange={e => setForm(f => ({ ...f, localizacao_atual: e.target.value }))}>
                {Object.entries(CASAS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Saúde Inicial</label>
              <select className="form-input" value={form.status_saude}
                onChange={e => setForm(f => ({ ...f, status_saude: e.target.value }))}>
                {['🟢', '🟡', '🔴'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={handleSave}><Plus size={14} /> Adicionar</button>
        </div>
      </div>
    </div>
  );
}
