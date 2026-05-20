import React from 'react';
import useStore from '../store/useStore';
import { Calendar, Package, Clock, Navigation, CheckCircle2, AlertCircle } from 'lucide-react';
import { PROF_CONFIG } from '../components/ProfessionalSelector';

export default function DashboardApp() {
  const { shows, equipamentos, auditoria, teatros, currentProfessional, paradasLogistica = [], removeParadaLogistica } = useStore();

  if (!currentProfessional) return <div style={{ padding: 40 }}>Carregando...</div>;

  const cfg = PROF_CONFIG[currentProfessional.id] || { emoji: '👤', cor: 'var(--blue)' };
  const nomeSimples = currentProfessional.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim();

  // Shows futuros APENAS do profissional logado
  const showsProf = shows
    .filter(s => new Date(s.data_inicio) > new Date() && s.profissionais.includes(currentProfessional.id))
    .sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio));
    
  const proxShow = showsProf[0];
  const teatroProx = proxShow ? teatros.find(t => t.id === proxShow.local_id) : null;

  // Cálculos de tempo para o próximo show
  let tempoSaida = null;
  let tempoChegada = null;
  if (proxShow) {
    const dInicio = new Date(proxShow.data_inicio);
    const dChegada = new Date(dInicio.getTime() - 90 * 60000); // 1h30 antes
    const dSaida = new Date(dChegada.getTime() - 60 * 60000); // 1h de trajeto
    tempoChegada = dChegada.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    tempoSaida = dSaida.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  // Agrupar shows por data para "Inventário a Preparar"
  const showsPendentes = showsProf.filter(s => new Date(s.data_inicio) < new Date(Date.now() + 7 * 86400000));
  const showsPorDia = {};
  showsPendentes.forEach(show => {
    const dia = new Date(show.data_inicio).toLocaleDateString('pt-BR');
    if (!showsPorDia[dia]) showsPorDia[dia] = [];
    showsPorDia[dia].push(show);
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 20 }}>
      
      {/* Header do Dashboard focado no profissional */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <div style={{ fontSize: 40 }}>{cfg.emoji}</div>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: cfg.cor }}>{nomeSimples}</h2>
          <div style={{ fontSize: 13, color: 'var(--text3)' }}>{currentProfessional.cargo} · {currentProfessional.casa_base}</div>
        </div>
      </div>

      {/* Alertas de paradas de logística destinadas a este profissional */}
      {(() => {
        const minhasParadas = paradasLogistica.filter(p => p.profissionais.includes(currentProfessional.id));
        if (minhasParadas.length === 0) return null;
        
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', flexShrink: 0 }}>
            {minhasParadas.map(p => (
              <div 
                key={p.id} 
                className="card" 
                style={{ 
                  background: 'linear-gradient(135deg, rgba(255, 215, 0, 0.05) 0%, rgba(255, 68, 68, 0.03) 100%)', 
                  border: '2px solid var(--yellow)', 
                  padding: 16, 
                  borderRadius: 12,
                  boxShadow: '0 0 15px rgba(255, 215, 0, 0.05)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    <span style={{ fontSize: 24, filter: 'drop-shadow(0 0 4px var(--yellow))' }}>⚠️</span>
                    <div>
                      <h4 style={{ margin: 0, fontSize: 15, color: 'var(--yellow)', fontWeight: 800 }}>PARADA DE LOGÍSTICA REQUERIDA!</h4>
                      <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text2)', lineHeight: 1.4 }}>
                        Você precisa levar os equipamentos abaixo da base <strong>{p.origemNome}</strong> para a base <strong>{p.destinoNome}</strong> para o show <strong>{p.showNome}</strong>.
                      </p>
                      
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                        {(p.equipamentos || []).map(eq => (
                          <span key={eq.id} className="badge" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--text2)', border: '1px solid var(--border)', fontSize: 10 }}>
                            📦 {eq.nome_modelo} ({eq.id})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <button 
                    className="btn btn-secondary btn-sm"
                    style={{ 
                      borderColor: 'var(--yellow)', 
                      color: 'var(--yellow)', 
                      background: 'rgba(255, 215, 0, 0.05)', 
                      fontWeight: 700 
                    }}
                    onClick={() => {
                      removeParadaLogistica(p.id);
                      alert("Parada de logística marcada como concluída!");
                    }}
                  >
                    Parada Realizada
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, flex: 1, minHeight: 0 }}>
        
        {/* Coluna Esquerda: Agenda e Logística */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, overflowY: 'auto', paddingRight: 8 }}>
          
          <div className="card" style={{ padding: 20, background: `linear-gradient(145deg, ${cfg.cor}15 0%, rgba(0,0,0,0) 100%)`, border: `1px solid ${cfg.cor}30` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `${cfg.cor}22`, color: cfg.cor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Calendar size={18} />
              </div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: cfg.cor }}>Seu Próximo Show</h3>
            </div>
            {proxShow ? (
              <div>
                <div style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>{proxShow.nome}</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 10 }}>
                  <div style={{ color: 'var(--text2)', display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                    <Clock size={16} color="var(--pink)"/> Início: {new Date(proxShow.data_inicio).toLocaleString('pt-BR')}
                  </div>
                  <div style={{ color: 'var(--text2)', display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
                    <Navigation size={16} color="var(--blue)"/> Local: {teatroProx?.apelido || proxShow.local_id}
                  </div>
                </div>
                
                <div style={{ marginTop: 16, display: 'flex', gap: 20, background: 'var(--surface2)', padding: 16, borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Sair da Base às</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#FFD700' }}>{tempoSaida}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>Trajeto est. 1h</div>
                  </div>
                  <div style={{ width: 1, background: 'var(--border)' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Chegar no Teatro</div>
                    <div style={{ fontSize: 24, fontWeight: 900, color: '#39FF14' }}>{tempoChegada}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>Antecedência de 1h30</div>
                  </div>
                </div>
              </div>
            ) : (
               <div style={{ color: 'var(--text3)', padding: 20, textAlign: 'center' }}>Sem shows futuros. Você está livre! 🎉</div>
            )}
          </div>

          {/* Outros Shows da Semana */}
          {showsProf.length > 1 && (
            <div className="card" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, color: 'var(--text3)' }}>Próximos Shows (Você)</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {showsProf.slice(1, 4).map(show => (
                  <div key={show.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{show.nome}</div>
                      <div style={{ fontSize: 11, color: 'var(--text3)' }}>{teatros.find(t => t.id === show.local_id)?.apelido}</div>
                    </div>
                    <div style={{ fontSize: 11, background: 'rgba(255,255,255,0.05)', padding: '4px 8px', borderRadius: 6 }}>
                      {new Date(show.data_inicio).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Coluna Direita: Inventário a Preparar */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 20, borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
             <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(57,255,20,0.1)', color: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Package size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--green)' }}>Seu Inventário a Preparar</h3>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Próximos 7 dias</div>
            </div>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
            {Object.keys(showsPorDia).length > 0 ? (
              Object.entries(showsPorDia).map(([dia, shows]) => (
                <div key={dia} style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--text)', marginBottom: 12, padding: '6px 12px', background: 'var(--surface2)', borderRadius: 6, display: 'inline-block' }}>
                    📅 {dia}
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {shows.map(show => {
                      const eqsShow = equipamentos.filter(e => show.equipamentos.includes(e.id));
                      if (eqsShow.length === 0) return null;

                      // Agrupa por categoria
                      const porCategoria = eqsShow.reduce((acc, eq) => {
                        const cat = eq.categoria || 'Outros';
                        acc[cat] = acc[cat] || [];
                        acc[cat].push(eq);
                        return acc;
                      }, {});

                      return (
                        <div key={show.id} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: 10, padding: 14 }}>
                          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: 'var(--yellow)' }}>🎭 {show.nome}</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {Object.entries(porCategoria).map(([cat, eqs]) => (
                              <div key={cat}>
                                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 6 }}>{cat} ({eqs.length})</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                  {eqs.map(e => (
                                    <div key={e.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, background: 'var(--surface)', padding: '4px 8px', borderRadius: 6, border: '1px solid var(--border)' }}>
                                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: e.status_saude === '🟢' ? 'var(--green)' : 'var(--red)' }} />
                                      {e.apelido || e.nome_modelo} <span style={{ color: 'var(--text3)', fontSize: 9 }}>({e.id})</span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text3)', textAlign: 'center', padding: 40, background: 'var(--surface2)', borderRadius: 12 }}>
                <CheckCircle2 size={32} color="var(--green)" style={{ margin: '0 auto 12px', opacity: 0.5 }} />
                Nenhum equipamento pendente para os seus shows nos próximos 7 dias.
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}
