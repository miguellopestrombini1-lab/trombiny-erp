import React, { useState } from 'react';
import useStore from '../store/useStore';
import { GRUPOS_INVENTARIO, CASAS, CATEGORIAS } from '../data/initialData';
import { Search, Plus, ChevronRight, ChevronDown, X, Trash2, Edit3, Package, FolderOpen, Folder, Image } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';

const SAUDE_CONFIG = {
  '🟢': { label: 'Operante', bg: 'rgba(57,255,20,0.1)', border: 'rgba(57,255,20,0.25)', color: '#39FF14', dot: '#39FF14' },
  '🟡': { label: 'Avariado', bg: 'rgba(255,215,0,0.1)', border: 'rgba(255,215,0,0.25)', color: '#FFD700', dot: '#FFD700' },
  '🔴': { label: 'Inoperante', bg: 'rgba(255,70,70,0.1)', border: 'rgba(255,70,70,0.25)', color: '#ff5050', dot: '#ff5050' },
  '⚪': { label: 'Inativo', bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.1)', color: 'var(--text3)', dot: '#555' },
};

export default function InventarioApp() {
  const { equipamentos, addEquipamento, updateEquipamento, updateSaude, moverEquipamento, removeEquipamento } = useStore();
  const [search, setSearch] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('cameras');
  const [viewMode, setViewMode] = useState('lista'); // 'lista' | 'icones' | 'detalhes'
  const [selectedItems, setSelectedItems] = useState([]);
  const [editingEq, setEditingEq] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [sortBy, setSortBy] = useState('nome'); // 'nome' | 'id' | 'categoria' | 'saude'

  const activeEqs = equipamentos.filter(e => e.status_saude !== '⚪');
  const folderData = GRUPOS_INVENTARIO.find(g => g.id === selectedFolder);
  const folderItems = activeEqs.filter(e => folderData?.categorias?.includes(e.categoria));

  const filtered = folderItems.filter(e => {
    if (!search) return true;
    const s = search.toLowerCase();
    return e.id.toLowerCase().includes(s) || e.nome_modelo.toLowerCase().includes(s);
  });

  // Ordenação
  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'nome': return a.nome_modelo.localeCompare(b.nome_modelo);
      case 'id': return a.id.localeCompare(b.id);
      case 'categoria': return a.categoria.localeCompare(b.categoria);
      case 'saude': return a.status_saude.localeCompare(b.status_saude);
      default: return 0;
    }
  });

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const eq = equipamentos.find(e => e.id === confirmDeleteId);
    removeEquipamento(confirmDeleteId, 'Exclusão confirmada pelo operador', 'Operador');
    setConfirmDeleteId(null);
    setEditingEq(null);
    setToast({ message: `${eq?.nome_modelo} removido.`, type: 'success' });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 0 }}>

      {/* Barra de Ferramentas (estilo Explorer) */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px',
        background: 'var(--surface)', border: '1px solid var(--border)',
        borderRadius: '12px 12px 0 0', flexShrink: 0,
      }}>
        <button className="btn btn-primary btn-sm" onClick={() => setEditingEq('new')}>
          <Plus size={14} /> Novo
        </button>

        <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

        {/* Visualização */}
        <div style={{
          display: 'flex', background: 'rgba(255,255,255,0.04)',
          border: '1px solid var(--border)', borderRadius: 8, padding: 2,
        }}>
          {[
            { id: 'lista', icon: '☰', title: 'Lista' },
            { id: 'icones', icon: '⊞', title: 'Ícones' },
            { id: 'detalhes', icon: '▤', title: 'Detalhes' },
          ].map(v => (
            <button
              key={v.id}
              title={v.title}
              onClick={() => setViewMode(v.id)}
              style={{
                width: 28, height: 28, borderRadius: 6, border: 'none',
                background: viewMode === v.id ? 'var(--surface2)' : 'transparent',
                color: viewMode === v.id ? 'var(--text)' : 'var(--text2)',
                cursor: 'pointer', fontSize: 13, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.15s',
              }}
            >
              {v.icon}
            </button>
          ))}
        </div>

        <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

        {/* Ordenação */}
        <select className="form-input" style={{ width: 140, fontSize: 12, padding: '4px 8px' }}
          value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="nome">Nome</option>
          <option value="id">ID</option>
          <option value="categoria">Categoria</option>
          <option value="saude">Status</option>
        </select>

        <div style={{ flex: 1 }} />

        {/* Busca */}
        <div className="search-box" style={{ width: 260 }}>
          <Search size={14} color="var(--text3)" />
          <input placeholder="Pesquisar nesta pasta..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 0 }}><X size={12}/></button>}
        </div>
      </div>

      {/* Container Explorer */}
      <div style={{ flex: 1, display: 'flex', gap: 0, overflow: 'hidden', minHeight: 0 }}>

        {/* Painel de Navegação (Árvore de Pastas) */}
        <div style={{
          width: 240, flexShrink: 0, background: 'var(--surface)',
          borderRight: '1px solid var(--border)', borderLeft: '1px solid var(--border)',
          overflowY: 'auto', padding: '12px 0',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', padding: '0 12px', marginBottom: 8 }}>
            Pastas
          </div>
          {GRUPOS_INVENTARIO.map(grupo => {
            const items = activeEqs.filter(e => grupo.categorias.includes(e.categoria));
            const isActive = selectedFolder === grupo.id;
            const hasAlert = items.some(e => e.status_saude === '🔴');

            return (
              <div
                key={grupo.id}
                onClick={() => setSelectedFolder(grupo.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 12px', cursor: 'pointer',
                  background: isActive ? 'rgba(255,0,127,0.1)' : 'transparent',
                  borderLeft: isActive ? '3px solid var(--pink)' : '3px solid transparent',
                  transition: 'all 0.15s',
                }}
              >
                {isActive ? <FolderOpen size={16} color="var(--pink)" /> : <Folder size={16} color="var(--text3)" />}
                <span style={{
                  fontSize: 13, fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--pink)' : 'var(--text2)', flex: 1,
                }}>
                  {grupo.nome}
                </span>
                <span style={{
                  fontSize: 10, fontWeight: 600,
                  background: hasAlert ? 'rgba(255,70,70,0.2)' : 'rgba(255,255,255,0.06)',
                  color: hasAlert ? '#ff5050' : 'var(--text3)',
                  padding: '2px 6px', borderRadius: 10,
                }}>
                  {items.length}
                </span>
              </div>
            );
          })}
        </div>

        {/* Painel de Conteúdo */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'var(--bg)' }}>

          {/* Breadcrumb */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '10px 16px',
            background: 'var(--surface)', borderBottom: '1px solid var(--border)',
            fontSize: 12, color: 'var(--text2)',
          }}>
            <Package size={14} />
            <ChevronRight size={12} />
            <span style={{ fontWeight: 600, color: 'var(--text)' }}>{folderData?.nome || 'Pasta'}</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text3)' }}>
              {sorted.length} {sorted.length === 1 ? 'item' : 'itens'}
            </span>
          </div>

          {/* Lista de Itens */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            {sorted.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 60, color: 'var(--text3)' }}>
                {search ? 'Nenhum item encontrado.' : 'Esta pasta está vazia.'}
              </div>
            ) : viewMode === 'lista' ? (
              // MODO LISTA
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '50px 1fr auto auto',
                        gap: 12, padding: '10px 12px', borderRadius: 8,
                        background: selectedItems.includes(eq.id) ? 'rgba(255,0,127,0.08)' : 'transparent',
                        cursor: 'pointer', alignItems: 'center',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={e => e.currentTarget.style.background = selectedItems.includes(eq.id) ? 'rgba(255,0,127,0.08)' : 'transparent'}
                    >
                      {/* ✅ Miniatura (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 40, height: 40, borderRadius: 6,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'var(--surface2)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: '1px solid var(--border)', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={16} color="var(--text3)" />}
                      </div>

                      {/* Nome e ID */}
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{eq.nome_modelo}</div>
                        <code style={{ fontSize: 11, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>

                      {/* Casa */}
                      <span style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.1)' : 'rgba(0,127,255,0.1)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                        padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome}
                      </span>

                      {/* Status */}
                      <span style={{
                        background: sConf.bg, border: `1px solid ${sConf.border}`,
                        color: sConf.color, padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap',
                        display: 'flex', alignItems: 'center', gap: 5,
                      }}>
                        <span style={{
                          width: 6, height: 6, borderRadius: '50%',
                          background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}`,
                        }} />
                        {sConf.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : viewMode === 'icones' ? (
              // MODO ÍCONES
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                gap: 16,
              }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center',
                        gap: 8, padding: 12, borderRadius: 10,
                        background: 'var(--surface)', border: '1px solid var(--border)',
                        cursor: 'pointer', transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = 'var(--pink)';
                        e.currentTarget.style.transform = 'translateY(-2px)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border)';
                        e.currentTarget.style.transform = 'translateY(0)';
                      }}
                    >
                      {/* ✅ Ícone Grande (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 80, height: 80, borderRadius: 8,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'rgba(255,255,255,0.03)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: `2px solid ${sConf.border}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        position: 'relative', overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={32} color="var(--text3)" />}
                        {/* Status indicator */}
                        <div style={{
                          position: 'absolute', top: 4, right: 4,
                          width: 8, height: 8, borderRadius: '50%',
                          background: sConf.dot, boxShadow: `0 0 8px ${sConf.dot}`,
                        }} />
                      </div>

                      <div style={{ textAlign: 'center', width: '100%' }}>
                        <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {eq.nome_modelo}
                        </div>
                        <code style={{ fontSize: 9, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              // MODO DETALHES
              <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {sorted.map(eq => {
                  const sConf = SAUDE_CONFIG[eq.status_saude];
                  return (
                    <div
                      key={eq.id}
                      onClick={() => setEditingEq(eq)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '60px 200px 1fr 100px 100px 120px',
                        gap: 16, padding: '12px 14px', borderRadius: 8,
                        background: 'transparent', cursor: 'pointer',
                        alignItems: 'center', borderBottom: '1px solid var(--border)',
                        transition: 'background 0.15s',
                      }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {/* ✅ Miniatura (FOTO SEM EMOJI) */}
                      <div style={{
                        width: 50, height: 50, borderRadius: 6,
                        background: eq.foto_equipamento ? `url(${eq.foto_equipamento})` : 'var(--surface2)',
                        backgroundSize: 'cover', backgroundPosition: 'center',
                        border: '1px solid var(--border)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        overflow: 'hidden',
                      }}>
                        {!eq.foto_equipamento && <Image size={20} color="var(--text3)" />}
                      </div>

                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{eq.nome_modelo}</div>
                        <code style={{ fontSize: 11, color: 'var(--text3)' }}>{eq.id}</code>
                      </div>

                      <span style={{ fontSize: 12, color: 'var(--text2)' }}>{eq.categoria}</span>

                      <span style={{
                        background: eq.localizacao_atual === 'C01' ? 'rgba(255,0,127,0.1)' : 'rgba(0,127,255,0.1)',
                        color: eq.localizacao_atual === 'C01' ? 'var(--pink)' : 'var(--blue)',
                        padding: '3px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, textAlign: 'center',
                      }}>
                        {CASAS[eq.localizacao_atual]?.nome}
                      </span>

                      <span style={{
                        background: sConf.bg, border: `1px solid ${sConf.border}`,
                        color: sConf.color, padding: '3px 10px', borderRadius: 8,
                        fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5,
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: sConf.dot, boxShadow: `0 0 6px ${sConf.dot}` }} />
                        {sConf.label}
                      </span>

                      <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setEditingEq(eq); }}>
                          <Edit3 size={12} />
                        </button>
                        <button className="btn btn-ghost btn-icon btn-sm" onClick={e => { e.stopPropagation(); setConfirmDeleteId(eq.id); }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modais */}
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
          addEquipamento={(eq) => {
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

// Modal de Adicionar (mesma estrutura anterior, sem mudanças)
function AddEqModal({ onClose, addEquipamento }) {
  const [f, setF] = useState({
    id: '', nome_modelo: '', categoria: '', localizacao_atual: 'C01',
    status_saude: '🟢', descricao_dano: '', foto_equipamento: '',
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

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
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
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
          <button className="btn btn-primary" onClick={save}>
            <Package size={14}/> Adicionar
          </button>
        </div>
      </div>
    </div>
  );
}

// Modal de Editar (sem mudanças estruturais, apenas garantir que foto não tem emoji)
function EditEqModal({ eq, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    ...eq,
    descricao_dano: eq.descricao_dano || '',
    justificativa_mov: '',
    foto_equipamento: eq.foto_equipamento || '',
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_equipamento: ev.target.result }));
    reader.readAsDataURL(file);
  }

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  const saudeChanged = f.status_saude !== eq.status_saude || f.descricao_dano !== (eq.descricao_dano || '');
  const locChanged = f.localizacao_atual !== eq.localizacao_atual;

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
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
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
                onChange={e => setF(p => ({...p, nome_modelo: e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={f.categoria}
                onChange={e => setF(p => ({...p, categoria: e.target.value}))}>
                {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Status de Saúde</label>
            <select className="form-input" value={f.status_saude}
              onChange={e => setF(p => ({...p, status_saude: e.target.value}))}>
              <option value="🟢">🟢 Operante</option>
              <option value="🟡">🟡 Avariado</option>
              <option value="🔴">🔴 Inoperante</option>
            </select>
          </div>

          {f.status_saude !== '🟢' && (
            <div className="form-group">
              <label className="form-label">Descrição do Problema *</label>
              <textarea className="form-input" rows={3} value={f.descricao_dano}
                onChange={e => setF(p => ({...p, descricao_dano: e.target.value}))}
                placeholder="Descreva o problema..." />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Local Atual</label>
            <select className="form-input" value={f.localizacao_atual}
              onChange={e => setF(p => ({...p, localizacao_atual: e.target.value}))}>
              {Object.keys(CASAS).map(k => <option key={k} value={k}>{CASAS[k].nome}</option>)}
            </select>
          </div>

          {locChanged && (
            <div className="form-group">
              <label className="form-label">Justificativa da Movimentação *</label>
              <input className="form-input" value={f.justificativa_mov}
                onChange={e => setF(p => ({...p, justificativa_mov: e.target.value}))}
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
                <button onClick={() => setF(p => ({...p, foto_equipamento: ''}))}
                  className="btn btn-ghost btn-sm btn-icon"
                  style={{
                    position: 'absolute', top: 4, right: 4,
                    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                  }}>
                  <X size={12}/>
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button className="btn btn-danger" onClick={onDelete}>
            <Trash2 size={14}/> Excluir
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
