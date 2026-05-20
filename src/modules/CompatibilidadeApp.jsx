import React, { useMemo, useState } from 'react';
import useStore from '../store/useStore';
import { Package, Search, Zap, Layers, RefreshCw, X, Check } from 'lucide-react';

export default function CompatibilidadeApp() {
  const { equipamentos, updateEquipamento, compatibilidades = {}, updateCompatibilidade } = useStore();
  const [search, setSearch] = useState('');
  const [editingModelo, setEditingModelo] = useState(null);

  function handleMudarFamilia(eq) {
    const novoModelo = prompt(`Deseja mover o equipamento ${eq.id} para qual família/modelo?`, eq.nome_modelo);
    if (novoModelo && novoModelo.trim() !== '' && novoModelo.trim() !== eq.nome_modelo) {
      updateEquipamento({ ...eq, nome_modelo: novoModelo.trim() });
    }
  }

  // Agrupa os equipamentos pelo "nome_modelo"
  const familias = useMemo(() => {
    const grupos = {};
    equipamentos.forEach(eq => {
      const modelo = eq.nome_modelo.trim().toUpperCase();
      if (!grupos[modelo]) grupos[modelo] = [];
      grupos[modelo].push(eq);
    });
    return Object.entries(grupos)
      .filter(([_, eqs]) => eqs.length > 0)
      .sort((a, b) => b[1].length - a[1].length); // Ordena por quem tem mais equipamentos
  }, [equipamentos]);

  const filtradas = familias.filter(([modelo]) => modelo.toLowerCase().includes(search.toLowerCase()));
  const todosModelos = familias.map(([mod]) => mod);

  return (
    <div style={{ padding: 20, maxWidth: 1000, margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Layers size={28} color="var(--blue)" />
          <div>
            <h2 style={{ margin: 0 }}>Compatibilidade e Famílias</h2>
            <p style={{ margin: 0, color: 'var(--text3)', fontSize: 13 }}>Equipamentos do mesmo modelo são tratados como "Pools" intercambiáveis na Otimização Logística.</p>
          </div>
        </div>
        <div className="form-group" style={{ margin: 0, width: 250 }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} color="var(--text3)" style={{ position: 'absolute', left: 10, top: 11 }} />
            <input className="form-input" placeholder="Buscar modelo..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {filtradas.map(([modelo, eqs]) => {
          const compativeis = compatibilidades[modelo] || [];
          return (
            <div key={modelo} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Package size={18} color="var(--text2)" />
                  <h4 style={{ margin: 0 }}>{modelo}</h4>
                  <span className="badge" style={{ background: 'rgba(255,255,255,0.1)' }}>{eqs.length} unidades</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {eqs.length > 1 && (
                    <div style={{ fontSize: 11, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <RefreshCw size={12} /> Intercambiáveis
                    </div>
                  )}
                  <button 
                    className="btn btn-secondary btn-sm" 
                    onClick={() => setEditingModelo(modelo)}
                  >
                    ⚙️ Compatibilidades ({compativeis.length})
                  </button>
                </div>
              </div>

              {/* Exibe modelos compatíveis mapeados */}
              {compativeis.length > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', background: 'rgba(255,255,255,0.02)', padding: '6px 12px', borderRadius: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 700, textTransform: 'uppercase' }}>Substitutos Aceitáveis:</span>
                  {compativeis.map(c => (
                    <span key={c} className="badge" style={{ background: 'rgba(0, 127, 255, 0.1)', color: 'var(--blue)', border: '1px solid rgba(0, 127, 255, 0.2)' }}>
                      {c}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {eqs.map(eq => (
                  <div 
                    key={eq.id} 
                    className="chip" 
                    style={{ background: 'rgba(255,255,255,0.05)', cursor: 'pointer', transition: '0.2s' }}
                    onClick={() => handleMudarFamilia(eq)}
                    title="Clique para mudar este item de família"
                  >
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: eq.status_saude === '🟢' ? 'var(--green)' : eq.status_saude === '🟡' ? 'var(--yellow)' : 'var(--red)' }} />
                    {eq.id}
                    <span style={{ opacity: 0.4, fontSize: 10, marginLeft: 4 }}>({eq.localizacao_atual})</span>
                  </div>
                ))}
              </div>

              {eqs.length === 1 && compativeis.length === 0 && (
                <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                  * Este item é único no inventário e não possui compatibilidades definidas. Adicione compatibilidades para evitar gargalos logísticos.
                </div>
              )}
            </div>
          );
        })}
        {filtradas.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text3)' }}>Nenhuma família encontrada.</div>
        )}
      </div>

      {editingModelo && (
        <ModalCompatibilidade
          modelo={editingModelo}
          todosModelos={todosModelos}
          compativosAtuais={compatibilidades[editingModelo] || []}
          onClose={() => setEditingModelo(null)}
          onSave={(selecionados) => {
            updateCompatibilidade(editingModelo, selecionados);
            setEditingModelo(null);
          }}
        />
      )}
    </div>
  );
}

// ── Modal para gerenciar compatibilidade da família ──
function ModalCompatibilidade({ modelo, todosModelos, compativosAtuais, onClose, onSave }) {
  const [selecionados, setSelecionados] = useState(compativosAtuais);
  const outrosModelos = todosModelos.filter(m => m !== modelo);

  const toggle = (mod) => {
    setSelecionados(prev => prev.includes(mod) ? prev.filter(x => x !== mod) : [...prev, mod]);
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 460, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <div>
            <h3 style={{ margin: 0 }}>Substitutos de {modelo}</h3>
            <p style={{ margin: 0, color: 'var(--text3)', fontSize: 11, marginTop: 2 }}>Selecione quais outros modelos podem substituir o {modelo} em shows.</p>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>

        <div className="modal-body" style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {outrosModelos.map(mod => {
            const isSel = selecionados.includes(mod);
            return (
              <label 
                key={mod} 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'space-between', 
                  padding: '10px 14px', 
                  borderRadius: 10, 
                  background: isSel ? 'rgba(0,127,255,0.08)' : 'rgba(255,255,255,0.02)', 
                  border: `1px solid ${isSel ? 'var(--blue)' : 'var(--border)'}`,
                  cursor: 'pointer',
                  transition: 'all 0.15s'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Package size={16} color={isSel ? 'var(--blue)' : 'var(--text3)'} />
                  <span style={{ fontWeight: 600, fontSize: 13, color: isSel ? '#fff' : 'var(--text2)' }}>{mod}</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={isSel} 
                  onChange={() => toggle(mod)} 
                  style={{ width: 15, height: 15, accentColor: 'var(--blue)' }} 
                />
              </label>
            );
          })}
          {outrosModelos.length === 0 && (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--text3)' }}>Nenhum outro modelo cadastrado no inventário.</div>
          )}
        </div>

        <div className="modal-footer" style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={() => onSave(selecionados)}>
            <Check size={14} /> Salvar Compatibilidade
          </button>
        </div>
      </div>
    </div>
  );
}
