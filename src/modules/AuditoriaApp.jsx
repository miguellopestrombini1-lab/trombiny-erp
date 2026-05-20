import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Search, ChevronDown, CheckCircle2, AlertCircle, Package, Trash2 } from 'lucide-react';
import { PROF_CONFIG } from '../components/ProfessionalSelector';

const ACAO_STYLE = {
  'CADASTRO':           { bg:'rgba(0,127,255,0.12)',   color:'var(--blue)' },
  'SAÍDA SHOW':         { bg:'rgba(255,215,0,0.12)',    color:'var(--yellow)' },
  'RETORNO AUTO':       { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'LIBERAÇÃO MANUAL':   { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'MOVIMENTAÇÃO':       { bg:'rgba(255,0,127,0.12)',    color:'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE':  { bg:'rgba(255,70,70,0.1)',     color:'#ff5050' },
  'EXCLUSÃO':           { bg:'rgba(255,70,70,0.15)',    color:'#ff5050' },
};

function formatTimeSafe(timestamp) {
  if (!timestamp) return '--:--';
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '--:--';
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '--:--';
  }
}

function formatDateSafe(timestamp) {
  if (!timestamp) return '--/--/----';
  try {
    const d = new Date(timestamp);
    if (isNaN(d.getTime())) return '--/--/----';
    return d.toLocaleDateString('pt-BR');
  } catch (e) {
    return '--/--/----';
  }
}

export default function AuditoriaApp() {
  const { auditoria = [], shows = [], equipamentos = [], updateAuditoriaJustificativa, limparAuditoria } = useStore();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');
  const [groupBy, setGroupBy] = useState('show'); // 'show', 'data', 'nenhum'
  const [expandedShows, setExpandedShows] = useState({});

  const toggleShow = (id) => setExpandedShows(p => ({ ...p, [id]: !p[id] }));

  // Coleta ações de forma segura
  const acoes = [...new Set(auditoria.filter(Boolean).map(a => a.acao).filter(Boolean))];

  const filtered = [...auditoria].filter(Boolean).filter(a => {
    if (filterAcao && a.acao !== filterAcao) return false;
    if (search) {
      const s = search.toLowerCase();
      return [a.item, a.autor, a.acao, a.justificativa, a.origem, a.destino, a.show_nome]
        .some(v => v != null && String(v).toLowerCase().includes(s));
    }
    return true;
  });

  // Agrupamento por Show
  const renderGroupByShow = () => {
    const porShow = {};
    const outros = [];
    
    filtered.forEach(log => {
      if (log.show_id) {
        if (!porShow[log.show_id]) porShow[log.show_id] = [];
        porShow[log.show_id].push(log);
      } else {
        outros.push(log);
      }
    });

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: 16 }}>
        {Object.entries(porShow).map(([showId, logs]) => {
          if (!logs || logs.length === 0) return null;
          
          const showObj = shows.find(s => s.id === showId);
          const showNome = showObj ? showObj.nome : logs[0]?.show_nome || 'Show Desconhecido';
          const autor = logs[0]?.autor || 'Desconhecido';
          const dataShow = showObj ? formatDateSafe(showObj.data_inicio) : formatDateSafe(logs[0]?.timestamp);
          const isExp = expandedShows[showId];
          
          return (
            <div key={showId} style={{ background: 'var(--surface2)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div onClick={() => toggleShow(showId)} style={{ padding: '16px 20px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isExp ? 'rgba(255,255,255,0.03)' : 'transparent' }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--yellow)', marginBottom: 4 }}>🎭 {showNome}</div>
                  <div style={{ fontSize: 12, color: 'var(--text3)', display: 'flex', gap: 12 }}>
                    <span>📅 {dataShow}</span>
                    <span>👤 Por: {autor}</span>
                    <span>📝 {logs.length} movimentações</span>
                  </div>
                </div>
                <ChevronDown size={20} style={{ transform: isExp ? 'rotate(180deg)' : 'none', transition: '0.2s', color: 'var(--text3)' }} />
              </div>
              
              {isExp && (
                <div style={{ padding: 16, borderTop: '1px solid var(--border)', background: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {showObj && (
                    <div style={{ marginBottom: 12, padding: 12, background: 'rgba(255,255,255,0.02)', borderRadius: 8, fontSize: 13 }}>
                      <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>Informações do Show</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Início:</strong> {new Date(showObj.data_inicio).toLocaleString('pt-BR')}</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Fim:</strong> {new Date(showObj.data_fim).toLocaleString('pt-BR')}</div>
                      <div style={{ color: 'var(--text2)' }}><strong>Status:</strong> {showObj.status}</div>
                    </div>
                  )}
                  {logs.map(entry => {
                    if (!entry) return null;
                    const eqObj = equipamentos.find(e => e.id === entry.item);
                    return <AuditItem key={entry.id} entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                  })}
                </div>
              )}
            </div>
          );
        })}

        {outros.length > 0 && (
          <div style={{ background: 'var(--surface2)', borderRadius: 12, border: '1px solid var(--border)', overflow: 'hidden' }}>
             <div style={{ padding: '16px 20px', background: 'rgba(255,255,255,0.02)', fontWeight: 800, color: 'var(--text2)', borderBottom: '1px solid var(--border)' }}>
               🔄 Operações Gerais ({outros.length} registros)
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', padding: 16, gap: 10 }}>
               {outros.map(entry => {
                 if (!entry) return null;
                 const eqObj = equipamentos.find(e => e.id === entry.item);
                 return <AuditItem key={entry.id} entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
               })}
             </div>
          </div>
        )}
      </div>
    );
  };

  // Agrupamento por Data
  const renderGroupByData = () => {
    const porData = filtered.reduce((acc, entry) => {
      if (!entry) return acc;
      const d = formatDateSafe(entry.timestamp);
      acc[d] = acc[d] || [];
      acc[d].push(entry);
      return acc;
    }, {});
    
    return (
      <div>
        {Object.entries(porData).map(([date, entries]) => (
          <div key={date}>
            <div style={{ padding: '8px 16px', background: 'var(--surface2)', fontSize: 12, fontWeight: 700, color: 'var(--text3)', position: 'sticky', top: 0, borderBottom: '1px solid var(--border)', borderTop: '1px solid var(--border)', zIndex: 10 }}>
              {date} ({entries.length} logs)
            </div>
            {entries.map(entry => {
               if (!entry) return null;
               const eqObj = equipamentos.find(e => e.id === entry.item);
               return (
                 <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }} key={entry.id}>
                   <AuditItem entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                 </div>
               );
            })}
          </div>
        ))}
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Auditoria de Movimentações</h2>
        <div className="flex-gap">
          <div className="search-box" style={{ width: 250 }}>
            <Search size={14} color="var(--text3)" />
            <input placeholder="Buscar (item, autor, motivo)..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 170 }} value={filterAcao} onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="form-input" style={{ width: 150 }} value={groupBy} onChange={e => setGroupBy(e.target.value)}>
            <option value="show">Agrupar por Show</option>
            <option value="data">Agrupar por Data</option>
            <option value="nenhum">Lista Contínua</option>
          </select>
          <button 
            className="btn btn-secondary" 
            style={{ 
              background: 'rgba(255, 70, 70, 0.15)', 
              color: '#ff5050', 
              border: '1px solid rgba(255, 70, 70, 0.3)',
              boxShadow: '0 0 10px rgba(255, 70, 70, 0.1)',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
            onClick={() => {
              if (window.confirm("Tem certeza que deseja limpar todo o histórico de auditoria? Esta ação é irreversível e apagará todas as notas de movimentação.")) {
                limparAuditoria();
              }
            }}
          >
            <Trash2 size={14} /> Limpar Histórico
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum registro encontrado.</div>
        )}
        
        {groupBy === 'show' && renderGroupByShow()}
        {groupBy === 'data' && renderGroupByData()}
        {groupBy === 'nenhum' && (
          <div style={{ padding: '12px 16px' }}>
            {filtered.map(entry => {
              if (!entry) return null;
              const eqObj = equipamentos.find(e => e.id === entry.item);
              return (
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }} key={entry.id}>
                  <AuditItem entry={entry} eqObj={eqObj} updateAuditoriaJustificativa={updateAuditoriaJustificativa} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AuditItem({ entry, eqObj, updateAuditoriaJustificativa }) {
  if (!entry) return null;
  const ac = ACAO_STYLE[entry.acao] || { bg: 'rgba(255,255,255,0.05)', color: 'var(--text2)' };
  const nomeEquip = eqObj ? eqObj.nome_modelo : entry.item;
  const isEquip = entry.acao !== 'EXCLUSÃO' && entry.acao !== 'CADASTRO';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '100px 140px 1fr auto', gap: 16, alignItems: 'center' }}>
      <div style={{ fontSize: 11, color: 'var(--text3)' }}>
        {formatTimeSafe(entry.timestamp)}
      </div>
      <div>
        <span className="badge" style={{ background: ac.bg, color: ac.color, padding: '4px 8px', fontSize: 10 }}>{entry.acao}</span>
      </div>
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
          {isEquip && <Package size={12} color="var(--text3)"/>}
          <span style={{ color: 'var(--text)' }}>{nomeEquip}</span>
          {isEquip && <span style={{ fontSize: 10, color: 'var(--text3)' }}>({entry.item})</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4 }}>
          {entry.origem && entry.destino && (
            <span style={{ fontSize: 11, color: 'var(--text3)', background: 'rgba(255,255,255,0.03)', padding: '2px 8px', borderRadius: 6 }}>
              {entry.origem} → {entry.destino}
            </span>
          )}
          <input
            style={{ fontSize: 12, color: 'var(--text2)', background: 'transparent',
              border: 'none', outline: 'none', width: '100%', padding: '2px 4px',
              borderRadius: 4, cursor: 'text', borderBottom: '1px dashed transparent', transition: '0.2s' }}
            defaultValue={entry.justificativa}
            placeholder="Adicionar nota..."
            onFocus={e => e.target.style.borderBottom = '1px dashed var(--text3)'}
            onBlur={(e) => {
              e.target.style.borderBottom = '1px dashed transparent';
              if (e.target.value !== entry.justificativa) {
                updateAuditoriaJustificativa(entry.id, e.target.value);
              }
            }}
          />
        </div>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'right' }}>
        Por: <strong style={{ color: 'var(--text2)' }}>{entry.autor}</strong>
      </div>
    </div>
  );
}
