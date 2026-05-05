import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Search } from 'lucide-react';

const ACAO_STYLE = {
  'CADASTRO':           { bg:'rgba(0,127,255,0.12)',   color:'var(--blue)' },
  'SAÍDA SHOW':         { bg:'rgba(255,215,0,0.12)',    color:'var(--yellow)' },
  'RETORNO AUTO':       { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'LIBERAÇÃO MANUAL':   { bg:'rgba(57,255,20,0.1)',     color:'var(--green)' },
  'MOVIMENTAÇÃO':       { bg:'rgba(255,0,127,0.12)',    color:'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE':  { bg:'rgba(255,70,70,0.1)',     color:'#ff5050' },
  'EXCLUSÃO':           { bg:'rgba(255,70,70,0.15)',    color:'#ff5050' },
};

export default function AuditoriaApp() {
  const { auditoria, updateAuditoriaJustificativa } = useStore();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');

  const acoes = [...new Set(auditoria.map(a => a.acao))];

  const filtered = [...auditoria].filter(a => {
    if (filterAcao && a.acao !== filterAcao) return false;
    if (search) {
      const s = search.toLowerCase();
      return [a.item, a.autor, a.acao, a.justificativa, a.origem, a.destino]
        .some(v => v?.toLowerCase().includes(s));
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="flex-between" style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Auditoria & Logs</h2>
        <div className="flex-gap">
          <div className="search-box" style={{ width: 250 }}>
            <Search size={14} color="var(--text3)" />
            <input placeholder="Buscar (item, autor, motivo)..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 170 }} value={filterAcao} onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
        {filtered.length === 0 && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum registro.</div>
        )}
        {filtered.map(entry => {
          const ac = ACAO_STYLE[entry.acao] || { bg: 'rgba(255,255,255,0.05)', color: 'var(--text2)' };
          return (
            <div key={entry.id} style={{ display: 'grid', gridTemplateColumns: '120px auto 1fr auto', gap: 16, padding: '12px 16px', borderBottom: '1px solid var(--border)', alignItems: 'center' }}>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>
                {new Date(entry.timestamp).toLocaleDateString('pt-BR')}<br/>
                {new Date(entry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div>
                <span className="badge" style={{ background: ac.bg, color: ac.color }}>{entry.acao}</span>
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>
                  {entry.item}
                  {entry.origem && entry.destino && <span style={{ color: 'var(--text3)', margin: '0 8px', fontWeight: 400 }}>{entry.origem} → {entry.destino}</span>}
                </div>
                <input
                  style={{ fontSize: 12, color: 'var(--text2)', background: 'transparent',
                    border: 'none', outline: 'none', width: '100%', padding: '2px 4px',
                    borderRadius: 4, cursor: 'text' }}
                  defaultValue={entry.justificativa}
                  onBlur={(e) => {
                    if (e.target.value !== entry.justificativa) {
                      updateAuditoriaJustificativa(entry.id, e.target.value);
                    }
                  }}
                  title="Clique para editar a justificativa"
                />
              </div>
              <div style={{ textAlign: 'right', fontSize: 11 }}>
                <div style={{ fontWeight: 600, color: 'var(--text)' }}>{entry.autor}</div>
                <div style={{ color: 'var(--text3)' }}>#{entry.id.slice(0,8)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
