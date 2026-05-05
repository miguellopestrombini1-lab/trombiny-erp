import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CASAS, PROFISSIONAIS } from '../data/initialData';
import { AlertTriangle, Zap, CheckCircle2, Clock, Package, Film, MapPin } from 'lucide-react';
import NovoShowModal from '../components/NovoShowModal';

export default function Dashboard() {
  const { equipamentos, shows, teatros, liberarShow } = useApp();
  const [showModal, setShowModal] = useState(false);

  const agora = new Date();

  // Stats
  const totalEqs = equipamentos.filter(e => e.status_saude !== '⚪').length;
  const emC01 = equipamentos.filter(e => e.localizacao_atual === 'C01' && e.status_saude !== '⚪').length;
  const emC02 = equipamentos.filter(e => e.localizacao_atual === 'C02' && e.status_saude !== '⚪').length;
  const danificados = equipamentos.filter(e => e.status_saude === '🔴').length;
  const showsAtivos = shows.filter(s => s.status === 'Em Show').length;
  const showsAgendados = shows.filter(s => s.status === 'Agendado').length;

  // Próximos shows (24h)
  const proximasShow = shows
    .filter(s => {
      const inicio = new Date(s.data_inicio);
      return inicio > agora && (inicio - agora) < 86400000 && s.status === 'Agendado';
    })
    .sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio));

  // Conflict detection
  const conflitos = [];
  proximasShow.forEach(show => {
    const profs = show.profissionais.map(pid => PROFISSIONAIS.find(p => p.id === pid));
    const casaRetorno = show.retorno_casa;
    show.equipamentos.forEach(eqId => {
      const eq = equipamentos.find(e => e.id === eqId);
      if (eq && eq.localizacao_atual !== casaRetorno) {
        conflitos.push({
          show: show.nome,
          eq: eq.id,
          eqNome: eq.nome_modelo,
          local_atual: eq.localizacao_atual,
          local_necessario: casaRetorno,
        });
      }
    });
  });

  // Shows em show com buffer expirado
  const showsLiberaveleis = shows.filter(s => {
    if (s.status !== 'Em Show') return false;
    const fimBuffer = new Date(new Date(s.data_fim).getTime() + 3 * 3600000);
    return agora >= fimBuffer;
  });

  const STATS = [
    { label: 'Total Ativos', value: totalEqs, accent: '#FF007F', icon: Package },
    { label: 'Casa 01', value: emC01, accent: '#FF007F', icon: Package },
    { label: 'Casa 02', value: emC02, accent: '#007FFF', icon: Package },
    { label: 'Em Show', value: showsAtivos, accent: '#39FF14', icon: Film },
    { label: 'Agendados', value: showsAgendados, accent: '#FFD700', icon: Clock },
    { label: 'Danificados 🔴', value: danificados, accent: '#ff5050', icon: AlertTriangle },
  ];

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Dashboard</h2>
            <p>Visão geral do ecossistema Trombiny • {agora.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Film size={14} /> Nova Filmagem
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Stats */}
        <div className="stats-grid">
          {STATS.map(s => {
            const Icon = s.icon;
            return (
              <div className="stat-card" key={s.label} style={{ '--accent-color': s.accent }}>
                <div className="stat-value" style={{ color: s.accent }}>{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            );
          })}
        </div>

        {/* Conflitos */}
        {conflitos.length > 0 && (
          <div className="section">
            <div className="section-title">⚠️ Conflitos de Localização (próximas 24h)</div>
            {conflitos.map((c, i) => (
              <div className="conflict-card" key={i}>
                <div className="conflict-icon">⚠️</div>
                <div>
                  <div className="conflict-title">{c.eq} — {c.eqNome}</div>
                  <div className="conflict-desc">
                    Está em <strong>{CASAS[c.local_atual]?.nome}</strong>, mas o show <em>"{c.show}"</em> exige saída de <strong>{CASAS[c.local_necessario]?.nome}</strong>.
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Shows liberáveis */}
        {showsLiberaveleis.length > 0 && (
          <div className="section">
            <div className="section-title">✅ Buffer 3h Expirado — Pronto p/ Liberar</div>
            {showsLiberaveleis.map(s => (
              <div key={s.id} className="flex-between" style={{
                padding: '14px 16px', borderRadius: 12,
                background: 'rgba(57,255,20,0.06)', border: '1px solid rgba(57,255,20,0.2)',
                marginBottom: 8,
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.nome}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>{s.equipamentos.length} itens</div>
                </div>
                <button className="btn btn-green btn-sm" onClick={() => liberarShow({ showId: s.id, autor: 'Operador' })}>
                  <Zap size={12} /> Liberar Agora
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Próximos Shows */}
        <div className="section">
          <div className="section-title">🗓 Próximas Filmagens (24h)</div>
          {proximasShow.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '20px 0' }}>Nenhuma filmagem nas próximas 24 horas.</div>
          ) : (
            proximasShow.map(s => {
              const teatro = teatros.find(t => t.id === s.local_id);
              const inicio = new Date(s.data_inicio);
              return (
                <div key={s.id} style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  marginBottom: 8,
                }}>
                  <div className="flex-between">
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{s.nome}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4, display: 'flex', gap: 12 }}>
                        <span><MapPin size={11} style={{ marginRight: 3 }} />{teatro?.apelido || s.local_id}</span>
                        <span><Clock size={11} style={{ marginRight: 3 }} />{inicio.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                        <span><Package size={11} style={{ marginRight: 3 }} />{s.equipamentos.length} itens</span>
                      </div>
                    </div>
                    <span className="badge badge-yellow">Em {Math.round((inicio - agora) / 3600000)}h</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Todos os Shows */}
        <div className="section-card">
          <div className="section-card-header">
            <span className="section-card-title">Todos os Shows</span>
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Show</th>
                  <th>Local</th>
                  <th>Data</th>
                  <th>Retorno</th>
                  <th>Status</th>
                  <th>Kit</th>
                  <th>Ação</th>
                </tr>
              </thead>
              <tbody>
                {shows.map(s => {
                  const teatro = teatros.find(t => t.id === s.local_id);
                  const statusBadge = {
                    'Agendado': 'badge-yellow',
                    'Em Show': 'badge-green',
                    'Finalizado': 'badge-gray',
                  }[s.status] || 'badge-gray';
                  return (
                    <tr key={s.id}>
                      <td style={{ fontWeight: 500 }}>{s.nome}</td>
                      <td className="dim">{teatro?.apelido || s.local_id}</td>
                      <td className="dim">{new Date(s.data_inicio).toLocaleDateString('pt-BR')}</td>
                      <td><span className="badge badge-blue">{CASAS[s.retorno_casa]?.nome}</span></td>
                      <td><span className={`badge ${statusBadge}`}>{s.status}</span></td>
                      <td className="dim">{s.equipamentos.length} itens</td>
                      <td>
                        {s.status === 'Em Show' && (
                          <button className="btn btn-green btn-sm"
                            onClick={() => liberarShow({ showId: s.id, autor: 'Operador' })}>
                            <Zap size={11} /> Liberar
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && <NovoShowModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
