import React, { useState } from 'react';
import useStore from '../store/useStore';
import { GRUPOS_INVENTARIO, CASAS, CATEGORIAS } from '../data/initialData';
import { Search, Plus, X, Trash2, Image, Eye, EyeOff, GripVertical } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import {
  DndContext, closestCenter, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy, arrayMove, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SAUDE_CONFIG = {
  '🟢': { label: 'Operante',   bg: 'rgba(57,255,20,0.1)',  border: 'rgba(57,255,20,0.25)',  color: '#39FF14', dot: '#39FF14' },
  '🟡': { label: 'Avariado',   bg: 'rgba(255,215,0,0.1)', border: 'rgba(255,215,0,0.25)', color: '#FFD700', dot: '#FFD700' },
  '🔴': { label: 'Inoperante', bg: 'rgba(255,70,70,0.1)',  border: 'rgba(255,70,70,0.25)',  color: '#ff5050', dot: '#ff5050' },
  '⚪': { label: 'Inativo',    bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.1)', color: 'var(--text3)', dot: '#555' },
};

const CASAS_CONFIG = {
  C01: { nome: 'Casa 01', cor: '#FF007F', bg: 'rgba(255,0,127,0.08)', border: 'rgba(255,0,127,0.25)' },
  C02: { nome: 'Casa 02', cor: '#007FFF', bg: 'rgba(0,127,255,0.08)',  border: 'rgba(0,127,255,0.25)' },
};

// Componente sortável de item individual
function SortableEqItem({ eq, editMode, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: eq.id });
  const sConf = SAUDE_CONFIG[eq.status_saude] || SAUDE_CONFIG['⚪'];
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        display: 'grid',
        gridTemplateColumns: editMode ? '20px 36px 1fr auto' : '36px 1fr auto',
        gap: 10, padding: '8px 16px',
        cursor: editMode ? 'grab' : 'pointer',
        alignItems: 'center',
        transition: 'background 0.15s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      onClick={editMode ? undefined : () => onClick(eq)}
    >
      {editMode && (
        <div {...attributes} {...listeners} style={{ color: 'var(--text3)', display: 'flex', cursor: 'grab' }}>
          <GripVertical size={14} />
        </div>
      )}
      {/* Thumbnail */}
      <div style={{
        width: 36, height: 36, borderRadius: 6, flexShrink: 0,
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        overflow: 'hidden',
      }}>
        {eq.foto_equipamento
          ? <img src={eq.foto_equipamento} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <Image size={14} color="var(--text3)" />
        }
      </div>
      {/* Nome + ID */}
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {eq.nome_modelo}
        </div>
        <code style={{ fontSize: 10, color: 'var(--text3)' }}>{eq.id}</code>
      </div>
      {/* Status badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0,
        background: sConf.bg, border: `1px solid ${sConf.border}`,
        color: sConf.color, padding: '3px 8px', borderRadius: 8,
        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
      }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}`, flexShrink: 0 }} />
        {sConf.label}
      </div>
    </div>
  );
}

export default function InventarioApp({ editMode = false }) {
  const { equipamentos, addEquipamento, updateEquipamento, updateSaude, moverEquipamento, removeEquipamento } = useStore();
  const [search, setSearch]           = useState('');
  const [sortBy, setSortBy]           = useState('nome');
  const [editingEq, setEditingEq]     = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast]             = useState(null);
  const [showInativo, setShowInativo] = useState(false);
  // Ordem local por coluna (DnD visual apenas — não persiste no store)
  const [ordemLocal, setOrdemLocal]   = useState({});

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragEnd(casaId, event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrdemLocal(prev => {
      const casaEqs = getItemsByCasa(casaId);
      const ids = casaEqs.map(e => e.id);
      const prevOrder = prev[casaId] || ids;
      const oldIdx = prevOrder.indexOf(active.id);
      const newIdx = prevOrder.indexOf(over.id);
      return { ...prev, [casaId]: arrayMove(prevOrder, oldIdx, newIdx) };
    });
  }

  const allEqs = showInativo ? equipamentos : equipamentos.filter(e => e.status_saude !== '⚪');

  const filtered = allEqs.filter(e => {
    if (!search) return true;
    const s = search.toLowerCase();
    return e.id.toLowerCase().includes(s) || e.nome_modelo.toLowerCase().includes(s);
  });

  function sortItems(items) {
    return [...items].sort((a, b) => {
      switch (sortBy) {
        case 'nome': return a.nome_modelo.localeCompare(b.nome_modelo);
        case 'id':   return a.id.localeCompare(b.id);
        case 'saude': return a.status_saude.localeCompare(b.status_saude);
        default: return 0;
      }
    });
  }

  function getItemsByCasa(casaId) {
    return filtered.filter(e => e.localizacao_atual === casaId);
  }

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const eq = equipamentos.find(e => e.id === confirmDeleteId);
    removeEquipamento(confirmDeleteId, 'Exclusão confirmada', 'Operador');
    setConfirmDeleteId(null);
    setEditingEq(null);
    setToast({ message: `${eq?.nome_modelo} removido.`, type: 'success' });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

      {/* ── TOOLBAR ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 16px', flexShrink: 0,
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: '12px 12px 0 0',
      }}>
        <button className="btn btn-primary btn-sm" onClick={() => setEditingEq('new')}>
          <Plus size={14} /> Novo
        </button>

        <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

        <select className="form-input" style={{ width: 130, fontSize: 12, padding: '4px 8px' }}
          value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="nome">Ordenar: Nome</option>
          <option value="id">Ordenar: ID</option>
          <option value="saude">Ordenar: Status</option>
        </select>

        <button
          className={`btn btn-sm ${showInativo ? 'btn-secondary' : 'btn-ghost'}`}
          onClick={() => setShowInativo(v => !v)}
          title={showInativo ? 'Ocultar inativos' : 'Mostrar inativos'}
          style={{ gap: 5 }}
        >
          {showInativo ? <EyeOff size={13} /> : <Eye size={13} />}
          Inativos
        </button>

        <div style={{ flex: 1 }} />

        <div className="search-box" style={{ width: 260 }}>
          <Search size={14} color="var(--text3)" />
          <input
            placeholder="Pesquisar equipamentos..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 0 }}>
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* ── DUAS COLUNAS ── */}
      <div style={{
        flex: 1, minHeight: 0,
        display: 'grid', gridTemplateColumns: '1fr 1fr',
        border: '1px solid var(--border)', borderTop: 'none',
        borderRadius: '0 0 12px 12px',
        overflow: 'hidden',
        background: 'var(--surface)',
      }}>
        {['C01', 'C02'].map((casaId, idx) => {
          const casa = CASAS_CONFIG[casaId];
          const casaItems = getItemsByCasa(casaId);
          const totalCasa = casaItems.length;
          const temAlerta = casaItems.some(e => e.status_saude === '🔴');

          return (
            <div key={casaId} style={{
              display: 'flex', flexDirection: 'column', height: '100%',
              borderRight: idx === 0 ? '1px solid var(--border)' : 'none',
              overflow: 'hidden',
            }}>
              {/* Header da casa — fixo */}
              <div style={{
                flexShrink: 0, padding: '12px 16px',
                background: casa.bg,
                borderBottom: `1px solid ${casa.border}`,
                display: 'flex', alignItems: 'center', gap: 10,
              }}>
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: casa.cor, boxShadow: `0 0 8px ${casa.cor}`,
                }} />
                <span style={{ fontWeight: 700, fontSize: 14, color: casa.cor }}>{casa.nome}</span>
                <span style={{
                  marginLeft: 'auto', fontSize: 11, fontWeight: 600,
                  background: temAlerta ? 'rgba(255,70,70,0.15)' : 'rgba(255,255,255,0.06)',
                  color: temAlerta ? '#ff5050' : 'var(--text3)',
                  padding: '2px 8px', borderRadius: 10,
                }}>
                  {totalCasa} {totalCasa === 1 ? 'item' : 'itens'}
                </span>
              </div>

              {/* Conteúdo rolável */}
              <div style={{ flex: 1, overflowY: 'auto', padding: '0 0 12px 0' }}>
                {totalCasa === 0 ? (
                  <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>
                    {search ? 'Nenhum resultado.' : 'Nenhum item aqui.'}
                  </div>
                ) : (
                  GRUPOS_INVENTARIO.map(grupo => {
                    // Aplica ordem local do DnD se existir
                    const rawItems = sortItems(casaItems.filter(e => grupo.categorias.includes(e.categoria)));
                    const ordemCasa = ordemLocal[casaId];
                    const grupoItems = ordemCasa
                      ? [...rawItems].sort((a, b) => {
                          const ai = ordemCasa.indexOf(a.id);
                          const bi = ordemCasa.indexOf(b.id);
                          if (ai === -1 && bi === -1) return 0;
                          if (ai === -1) return 1;
                          if (bi === -1) return -1;
                          return ai - bi;
                        })
                      : rawItems;
                    if (grupoItems.length === 0) return null;
                    return (
                      <div key={grupo.id}>
                        {/* Separador de categoria */}
                        <div style={{
                          fontSize: 10, fontWeight: 700, color: 'var(--text3)',
                          textTransform: 'uppercase', letterSpacing: '0.8px',
                          padding: '10px 16px 4px 16px',
                          borderBottom: '1px solid var(--border)',
                          marginTop: 8,
                        }}>
                          {grupo.nome}
                          {editMode && <span style={{ color: 'var(--pink)', marginLeft: 6, fontSize: 9 }}>arraste para reordenar</span>}
                        </div>

                        {/* Itens com DnD */}
                        <DndContext
                          sensors={sensors}
                          collisionDetection={closestCenter}
                          onDragEnd={(e) => handleDragEnd(casaId, e)}
                        >
                          <SortableContext items={grupoItems.map(e => e.id)} strategy={verticalListSortingStrategy}>
                            {grupoItems.map(eq => (
                              <SortableEqItem
                                key={eq.id}
                                eq={eq}
                                editMode={editMode}
                                onClick={setEditingEq}
                              />
                            ))}
                          </SortableContext>
                        </DndContext>

                        {/* Bloco antigo removido — agora substituído por SortableEqItem */}
                        {false && grupoItems.map(eq => {
                          const sConf = SAUDE_CONFIG[eq.status_saude] || SAUDE_CONFIG['⚪'];
                          return (
                            <div
                              key={eq.id}
                              onClick={() => setEditingEq(eq)}
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '36px 1fr auto',
                                gap: 10, padding: '8px 16px',
                                cursor: 'pointer', alignItems: 'center',
                                transition: 'background 0.15s',
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            >
                              {/* Thumbnail */}
                              <div style={{
                                width: 36, height: 36, borderRadius: 6, flexShrink: 0,
                                background: eq.foto_equipamento ? 'transparent' : 'rgba(255,255,255,0.05)',
                                border: '1px solid var(--border)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                overflow: 'hidden',
                              }}>
                                {eq.foto_equipamento
                                  ? <img src={eq.foto_equipamento} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  : <Image size={14} color="var(--text3)" />
                                }
                              </div>

                              {/* Nome + ID */}
                              <div style={{ minWidth: 0 }}>
                                <div style={{
                                  fontSize: 13, fontWeight: 600,
                                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                }}>
                                  {eq.nome_modelo}
                                </div>
                                <code style={{ fontSize: 10, color: 'var(--text3)' }}>{eq.id}</code>
                              </div>

                              {/* Status badge */}
                              <div style={{
                                display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0,
                                background: sConf.bg, border: `1px solid ${sConf.border}`,
                                color: sConf.color, padding: '3px 8px', borderRadius: 8,
                                fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                              }}>
                                <span style={{
                                  width: 6, height: 6, borderRadius: '50%',
                                  background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}`,
                                  flexShrink: 0,
                                }} />
                                {sConf.label}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── MODAIS ── */}
      {editingEq && editingEq !== 'new' && (
        <EditEqModal
          eq={editingEq}
          onClose={() => setEditingEq(null)}
          onSave={(updated, saudeChanged, locChanged) => {
            if (saudeChanged) updateSaude(updated.id, updated.status_saude, updated.descricao_dano, null, 'Operador');
            if (locChanged) moverEquipamento(updated.id, updated.localizacao_atual, updated.justificativa_mov, 'Operador');
            updateEquipamento(updated);
            setEditingEq(null);
            setToast({ message: `${updated.nome_modelo} atualizado.`, type: 'success' });
          }}
          onDelete={() => { setConfirmDeleteId(editingEq.id); setEditingEq(null); }}
        />
      )}

      {editingEq === 'new' && (
        <AddEqModal
          onClose={() => setEditingEq(null)}
          addEquipamento={eq => {
            addEquipamento(eq, 'Operador');
            setEditingEq(null);
            setToast({ message: `${eq.nome_modelo} adicionado!`, type: 'success' });
          }}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message={`Excluir "${equipamentos.find(x => x.id === confirmDeleteId)?.nome_modelo}" (${confirmDeleteId})? Ação registrada na auditoria.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// ── Modal Adicionar ───────────────────────────────────────────────
function AddEqModal({ onClose, addEquipamento }) {
  const [f, setF] = useState({
    id: '', nome_modelo: '', categoria: '', localizacao_atual: 'C01',
    status_saude: '🟢', descricao_dano: '', foto_equipamento: '',
  });

  React.useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.id.trim() || !f.nome_modelo.trim() || !f.categoria) {
      alert('ID, Modelo e Categoria são obrigatórios.');
      return;
    }
    addEquipamento({ ...f, id: f.id.toUpperCase().replace(/\s/g, '-') });
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Novo Equipamento</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ID *</label>
              <input className="form-input" value={f.id} placeholder="CAM-04"
                onChange={e => setF(p => ({ ...p, id: e.target.value.toUpperCase() }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria *</label>
              <select className="form-input" value={f.categoria}
                onChange={e => setF(p => ({ ...p, categoria: e.target.value }))}>
                <option value="">Selecionar...</option>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Modelo / Nome *</label>
            <input className="form-input" value={f.nome_modelo} placeholder="Ex: Sony FX3"
              onChange={e => setF(p => ({ ...p, nome_modelo: e.target.value }))} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Casa Base</label>
              <select className="form-input" value={f.localizacao_atual}
                onChange={e => setF(p => ({ ...p, localizacao_atual: e.target.value }))}>
                {Object.keys(CASAS).map(k => <option key={k} value={k}>{CASAS[k].nome}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status Inicial</label>
              <select className="form-input" value={f.status_saude}
                onChange={e => setF(p => ({ ...p, status_saude: e.target.value }))}>
                <option value="🟢">🟢 Operante</option>
                <option value="🟡">🟡 Avariado</option>
                <option value="🔴">🔴 Inoperante</option>
              </select>
            </div>
          </div>
          {f.status_saude !== '🟢' && (
            <div className="form-group">
              <label className="form-label">Descrição do Problema</label>
              <textarea className="form-input" rows={3} value={f.descricao_dano}
                onChange={e => setF(p => ({ ...p, descricao_dano: e.target.value }))}
                placeholder="Descreva o problema..." />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Foto do Equipamento</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Upload de Foto
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto_equipamento && (
              <img src={f.foto_equipamento} alt="" style={{
                marginTop: 8, maxWidth: '100%', maxHeight: 140,
                borderRadius: 8, objectFit: 'cover', display: 'block',
              }} />
            )}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={save}>Adicionar</button>
        </div>
      </div>
    </div>
  );
}

// ── Modal Editar ─────────────────────────────────────────────────
function EditEqModal({ eq, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    ...eq,
    descricao_dano: eq.descricao_dano || '',
    justificativa_mov: '',
    foto_equipamento: eq.foto_equipamento || '',
  });

  React.useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  const saudeChanged = f.status_saude !== eq.status_saude || f.descricao_dano !== (eq.descricao_dano || '');
  const locChanged   = f.localizacao_atual !== eq.localizacao_atual;

  function save() {
    if (!f.nome_modelo.trim()) { alert('Nome do modelo é obrigatório.'); return; }
    if (f.status_saude !== '🟢' && !f.descricao_dano.trim()) {
      alert('Descreva o problema para status avariado ou inoperante.');
      return;
    }
    if (locChanged && !f.justificativa_mov.trim()) {
      alert('Justificativa obrigatória para movimentação manual.');
      return;
    }
    onSave(f, saudeChanged, locChanged);
  }

  const sConf = SAUDE_CONFIG[f.status_saude] || SAUDE_CONFIG['⚪'];

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <code style={{
              background: 'rgba(255,255,255,0.06)', border: '1px solid var(--border)',
              padding: '3px 8px', borderRadius: 6, fontSize: 13, fontWeight: 700,
            }}>{eq.id}</code>
            <h3 style={{ fontSize: 15 }}>{eq.nome_modelo}</h3>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px',
            background: sConf.bg, border: `1px solid ${sConf.border}`,
            borderRadius: 10, marginBottom: 20,
          }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: sConf.dot, boxShadow: `0 0 8px ${sConf.dot}`, flexShrink: 0 }} />
            <span style={{ color: sConf.color, fontWeight: 700, fontSize: 13 }}>Status: {sConf.label}</span>
            <span style={{ color: 'var(--text3)', fontSize: 12, marginLeft: 'auto' }}>
              Em: {CASAS[eq.localizacao_atual]?.nome || eq.localizacao_atual}
            </span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Modelo</label>
              <input className="form-input" value={f.nome_modelo}
                onChange={e => setF(p => ({ ...p, nome_modelo: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={f.categoria}
                onChange={e => setF(p => ({ ...p, categoria: e.target.value }))}>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Status de Saúde</label>
            <select className="form-input" value={f.status_saude}
              onChange={e => setF(p => ({ ...p, status_saude: e.target.value }))}>
              <option value="🟢">🟢 Operante</option>
              <option value="🟡">🟡 Avariado</option>
              <option value="🔴">🔴 Inoperante</option>
            </select>
          </div>

          {f.status_saude !== '🟢' && (
            <div className="form-group">
              <label className="form-label">Descrição do Problema *</label>
              <textarea className="form-input" rows={3} value={f.descricao_dano}
                onChange={e => setF(p => ({ ...p, descricao_dano: e.target.value }))}
                placeholder="Descreva o problema..." />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Local Atual</label>
            <select className="form-input" value={f.localizacao_atual}
              onChange={e => setF(p => ({ ...p, localizacao_atual: e.target.value }))}>
              {Object.keys(CASAS).map(k => <option key={k} value={k}>{CASAS[k].nome}</option>)}
            </select>
          </div>

          {locChanged && (
            <div className="form-group">
              <label className="form-label">Justificativa da Movimentação *</label>
              <input className="form-input" value={f.justificativa_mov}
                onChange={e => setF(p => ({ ...p, justificativa_mov: e.target.value }))}
                placeholder="Ex: Empréstimo temporário" />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Foto do Equipamento</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Alterar Foto
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto_equipamento && (
              <div style={{ marginTop: 8, position: 'relative', display: 'inline-block' }}>
                <img src={f.foto_equipamento} alt="" style={{
                  maxWidth: '100%', maxHeight: 140, borderRadius: 8,
                  objectFit: 'cover', display: 'block',
                }} />
                <button onClick={() => setF(p => ({ ...p, foto_equipamento: '' }))}
                  className="btn btn-ghost btn-sm btn-icon"
                  style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button className="btn btn-danger" onClick={onDelete}>
            <Trash2 size={14} /> Excluir
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
