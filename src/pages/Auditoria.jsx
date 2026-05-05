import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search } from 'lucide-react';

const ACAO_COLORS = {
  'CADASTRO':          { bg: 'rgba(0,127,255,0.12)',   color: 'var(--blue)' },
  'SAÍDA SHOW':        { bg: 'rgba(255,215,0,0.12)',    color: 'var(--yellow)' },
  'RETORNO AUTO':      { bg: 'rgba(57,255,20,0.1)',     color: 'var(--green)' },
  'LIBERAÇÃO MANUAL':  { bg: 'rgba(57,255,20,0.1)',     color: 'var(--green)' },
  'MOVIMENTAÇÃO':      { bg: 'rgba(255,0,127,0.12)',    color: 'var(--pink)' },
  'ATUALIZAÇÃO SAÚDE': { bg: 'rgba(255,50,50,0.1)',     color: '#ff5050' },
};

export default function Auditoria() {
  const { auditoria } = useApp();
  const [search, setSearch] = useState('');
  const [filterAcao, setFilterAcao] = useState('');

  const acoes = [...new Set(auditoria.map(a => a.acao))];

  const filtered = [...auditoria]
    .reverse()
    .filter(a => {
      if (filterAcao && a.acao !== filterAcao) return false;
      if (search) {
        const s = search.toLowerCase();
        return (
          a.item?.toLowerCase().includes(s) ||
          a.autor?.toLowerCase().includes(s) ||
          a.justificativa?.toLowerCase().includes(s) ||
          a.acao?.toLowerCase().includes(s)
        );
      }
      return true;
    });

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Auditoria</h2>
          <p>Log imutável de todas as ações do sistema · {auditoria.length} registros</p>
        </div>
      </div>

      <div className="page-content">
        <div className="toolbar">
          <div className="search-input" style={{ flex: 2 }}>
            <Search size={14} color="var(--text-3)" />
            <input placeholder="Buscar por item, autor, ação..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="form-input" style={{ width: 180 }} value={filterAcao}
            onChange={e => setFilterAcao(e.target.value)}>
            <option value="">Todas as ações</option>
            {acoes.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {filtered.map((entry, i) => {
            const ac = ACAO_COLORS[entry.acao] || { bg: 'rgba(255,255,255,0.04)', color: 'var(--text-2)' };
            return (
              <div key={entry.id} style={{
                display: 'grid',
                gridTemplateColumns: '160px auto 1fr auto',
                gap: 16,
                padding: '12px 16px',
                borderRadius: i === 0 ? '12px 12px 0 0' : i === filtered.length - 1 ? '0 0 12px 12px' : 0,
                background: 'var(--surface)',
                borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                alignItems: 'center',
              }}>
                {/* Timestamp */}
                <div style={{ fontSize: 11, color: 'var(--text-3)', fontVariantNumeric: 'tabular-nums' }}>
                  <div>{new Date(entry.timestamp).toLocaleDateString('pt-BR')}</div>
                  <div>{new Date(entry.timestamp).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
                </div>

                {/* Ação */}
                <span className="badge" style={{ background: ac.bg, color: ac.color, whiteSpace: 'nowrap' }}>
                  {entry.acao}
                </span>

                {/* Detalhes */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>
                    <code style={{ color: 'var(--text-2)', fontSize: 12 }}>{entry.item}</code>
                    {entry.origem && entry.destino && (
                      <span style={{ color: 'var(--text-3)', margin: '0 6px', fontSize: 12 }}>
                        {entry.origem} → {entry.destino}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>
                    {entry.justificativa}
                  </div>
                </div>

                {/* Autor */}
                <div style={{ fontSize: 11, color: 'var(--text-2)', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <div style={{ fontWeight: 600 }}>{entry.autor}</div>
                  <div style={{ color: 'var(--text-3)' }}>#{entry.id.slice(0, 8)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-3)', fontSize: 14 }}>
            Nenhum registro encontrado.
          </div>
        )}
      </div>
    </div>
  );
}
