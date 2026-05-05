import React from 'react';
import useStore from '../store/useStore';
import { CASAS } from '../data/initialData';

export default function ConflictShelf() {
  const { equipamentos, shows } = useStore();
  const agora = new Date();

  // Próximos shows em 48h
  const proxShows = shows.filter(s => {
    const i = new Date(s.data_inicio);
    return i > agora && (i - agora) < 172800000 && s.status === 'Agendado';
  });

  // Detectar conflitos de localização
  const conflitos = [];
  proxShows.forEach(show => {
    show.equipamentos.forEach(eqId => {
      const eq = equipamentos.find(e => e.id === eqId);
      if (eq && eq.localizacao_atual !== show.retorno_casa) {
        conflitos.push({ eq, show, retorno: show.retorno_casa });
      }
    });
  });

  const total = conflitos.length;

  if (total === 0) return null;

  return (
    <div className="conflict-shelf">
      <span style={{ fontSize: 11, fontWeight: 700, color: '#ff5050', textTransform: 'uppercase' }}>
        ⚠️ {total} Conflitos
      </span>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1 }}>
        {conflitos.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'rgba(255,70,70,0.1)', border: '1px solid rgba(255,70,70,0.2)', whiteSpace: 'nowrap', flexShrink: 0 }}>
            <span style={{ fontSize: 11.5, color: '#ff5050', fontWeight: 500 }}>
              <strong>{c.eq.id}</strong> em {CASAS[c.eq.localizacao_atual]?.nome} → show <em>"{c.show.nome}"</em> exige {CASAS[c.retorno]?.nome}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
