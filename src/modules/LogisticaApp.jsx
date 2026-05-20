import React, { useMemo, useState } from 'react';
import useStore from '../store/useStore';
import { Package, MapPin, Zap, AlertCircle, ArrowRight, CheckCircle2, RefreshCw, Layers, Plus } from 'lucide-react';

export default function LogisticaApp() {
  const { 
    shows, 
    equipamentos, 
    locaisSaida, 
    profissionais, 
    compatibilidades = {}, 
    updateShow, 
    paradasLogistica = [], 
    addParadaLogistica 
  } = useStore();

  const [toastMessage, setToastMessage] = useState(null);

  const analiseLogistica = useMemo(() => {
    // Apenas shows futuros que não estejam finalizados
    const futuros = shows.filter(s => s.status !== 'Finalizado' && new Date(s.data_inicio) > new Date());
    
    const transferencias = [];
    const trocasPossiveis = [];

    futuros.forEach(show => {
      const dataShowStr = new Date(show.data_inicio).toLocaleDateString('pt-BR');
      
      // Equipamentos alocados para o show
      const eqsDoShow = (show.equipamentos || []).map(id => equipamentos.find(e => e.id === id)).filter(Boolean);
      
      // Equipamentos que estão em uma base diferente do retorno_casa do show
      const eqsFora = eqsDoShow.filter(eq => eq.localizacao_atual !== show.retorno_casa && eq.localizacao_atual !== 'Em Show');

      eqsFora.forEach(eq => {
        const modeloEq = eq.nome_modelo.trim().toUpperCase();
        
        // Modelos equivalentes: o próprio modelo + compatibilidades cadastradas para ele
        const modelosCompativeis = [
          modeloEq, 
          ...(compatibilidades[modeloEq] || []).map(m => m.trim().toUpperCase())
        ];

        // Procurar por equipamentos na base de destino (retorno_casa) que sejam compatíveis
        const equivalentesNaBase = equipamentos.filter(e => {
          const mod = e.nome_modelo.trim().toUpperCase();
          return modelosCompativeis.includes(mod) && 
                 e.localizacao_atual === show.retorno_casa && 
                 e.status_saude !== '🔴';
        });

        // Filtrar apenas aqueles que estão LIVRES no dia do show
        const equivalentesLivres = equivalentesNaBase.filter(eqBase => {
          const alocadoNoMesmoDia = shows.some(s => {
            if (s.status === 'Finalizado') return false;
            const dataSStr = new Date(s.data_inicio).toLocaleDateString('pt-BR');
            if (dataSStr !== dataShowStr) return false;
            return (s.equipamentos || []).includes(eqBase.id);
          });
          return !alocadoNoMesmoDia;
        });

        if (equivalentesLivres.length > 0) {
          // Sugerir troca inteligente na agenda!
          trocasPossiveis.push({
            show,
            equipamentoOriginal: eq,
            equivalentesDisponiveis: equivalentesLivres
          });
        } else {
          // Precisa de transferência física inevitável
          transferencias.push({
            show,
            equipamento: eq,
            origem: eq.localizacao_atual,
            destino: show.retorno_casa
          });
        }
      });
    });

    // Agrupar as transferências físicas por show e origem
    const transferenciasAgrupadas = [];
    const grupos = {};

    transferencias.forEach(t => {
      const chave = `${t.show.id}-${t.origem}`;
      if (!grupos[chave]) {
        const origemLocal = locaisSaida.find(l => l.id === t.origem);
        const destinoLocal = locaisSaida.find(l => l.id === t.destino) || { nome: t.destino };
        
        grupos[chave] = {
          id: chave,
          show: t.show,
          origemId: t.origem,
          destinoId: t.destino,
          origemNome: origemLocal?.nome || t.origem,
          destinoNome: destinoLocal?.nome || t.destino,
          equipamentos: [],
          nivel: 'medium'
        };
        transferenciasAgrupadas.push(grupos[chave]);
      }
      grupos[chave].equipamentos.push(t.equipamento);
    });

    // Se o grupo de transferências tem mais de 3 itens, marca como nível crítico (high)
    transferenciasAgrupadas.forEach(g => {
      if (g.equipamentos.length > 3) {
        g.nivel = 'high';
      }
    });

    return { trocasPossiveis, transferenciasAgrupadas };
  }, [shows, equipamentos, compatibilidades, locaisSaida]);

  const handleTrocarEquipamento = (show, eqOriginalId, eqSubstitutoId) => {
    const novosEquipamentos = show.equipamentos.map(id => id === eqOriginalId ? eqSubstitutoId : id);
    const novoSnapshot = (show.snapshot_kit || []).map(id => id === eqOriginalId ? eqSubstitutoId : id);
    
    updateShow({
      ...show,
      equipamentos: novosEquipamentos,
      snapshot_kit: novoSnapshot
    });

    showToast(`Sucesso! Equipamento da agenda trocado de ${eqOriginalId} para ${eqSubstitutoId}. Isso elimina a necessidade de traslados!`);
  };

  const handleAdicionarParada = (grupo) => {
    const jaExiste = paradasLogistica.some(
      p => p.showId === grupo.show.id && p.origem === grupo.origemId && p.destino === grupo.destinoId
    );

    if (jaExiste) {
      showToast("Esta parada de logística já foi adicionada ao dashboard!", "warning");
      return;
    }

    addParadaLogistica({
      showId: grupo.show.id,
      showNome: grupo.show.nome,
      origem: grupo.origemId,
      origemNome: grupo.origemNome,
      destino: grupo.destinoId,
      destinoNome: grupo.destinoNome,
      profissionais: grupo.show.profissionais, // profissionais do show que vão realizar a parada
      equipamentos: grupo.equipamentos.map(e => ({ id: e.id, nome_modelo: e.nome_modelo })),
      resolvido: false
    });

    showToast("Parada adicionada! Um lembrete com emoji de alerta ⚠️ foi gerado no dashboard do profissional.");
  };

  function showToast(msg) {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  }

  const { trocasPossiveis, transferenciasAgrupadas } = analiseLogistica;

  return (
    <div style={{ padding: 20, maxWidth: 1000, margin: '0 auto', height: '100%', overflowY: 'auto' }}>
      
      {/* Toast flutuante */}
      {toastMessage && (
        <div style={{
          position: 'fixed', bottom: 20, right: 20, background: 'var(--blue)', color: '#fff',
          padding: '12px 24px', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
          zIndex: 9999, fontWeight: 700, fontSize: 13, border: '1px solid rgba(255,255,255,0.1)',
          animation: 'fadeIn 0.3s ease-out'
        }}>
          ✨ {toastMessage}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
        <Zap size={32} color="var(--pink)" style={{ filter: 'drop-shadow(0 0 8px var(--pink))' }} />
        <div>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Otimização & Logística de Equipamentos</h2>
          <p style={{ margin: 0, color: 'var(--text3)', fontSize: 13 }}>Análise automática de compatibilidade e equivalência de equipamentos livres para a melhor resolução logística.</p>
        </div>
      </div>

      {/* SEÇÃO 1: TROCAS DE COMPATIBILIDADE INTELIGENTES */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <Layers size={18} color="var(--blue)" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--blue)' }}>Oportunidades de Troca Inteligente</h3>
        </div>

        {trocasPossiveis.length === 0 ? (
          <div className="card" style={{ padding: 20, background: 'rgba(255,255,255,0.01)', border: '1px dashed var(--border)', textAlign: 'center', color: 'var(--text3)' }}>
            Nenhum equipamento equivalente livre detectado nas bases de destino. Nenhuma substituição recomendada no momento.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {trocasPossiveis.map((troca, idx) => (
              <div key={idx} className="card" style={{ padding: 18, borderLeft: '4px solid var(--blue)', background: 'linear-gradient(90deg, rgba(0, 127, 255, 0.03) 0%, rgba(0,0,0,0) 100%)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <span className="badge" style={{ background: 'rgba(0,127,255,0.1)', color: 'var(--blue)', border: '1px solid rgba(0,127,255,0.2)', marginBottom: 8, display: 'inline-block' }}>
                      <RefreshCw size={10} style={{ marginRight: 4 }} /> Substituição Equivalente Livre
                    </span>
                    <h4 style={{ margin: '4px 0', fontSize: 15 }}>{troca.show.nome}</h4>
                    <p style={{ margin: '4px 0', fontSize: 12, color: 'var(--text3)' }}>
                      A base do show requer <strong>{troca.show.retorno_casa}</strong>. O item alocado <strong>{troca.equipamentoOriginal.id}</strong> ({troca.equipamentoOriginal.nome_modelo}) está na base <strong>{troca.equipamentoOriginal.localizacao_atual}</strong>.
                    </p>
                  </div>
                </div>

                <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8, background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text2)', textTransform: 'uppercase' }}>Equivalentes livres na base {troca.show.retorno_casa} para este dia:</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {troca.equivalentesDisponiveis.map(eq => (
                      <div key={eq.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--surface)', padding: '6px 12px', borderRadius: 6, border: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                          <Package size={14} color="var(--green)" />
                          <span>{eq.nome_modelo} <span style={{ color: 'var(--text3)' }}>({eq.id})</span></span>
                          <span style={{ fontSize: 10, background: 'rgba(57,255,20,0.1)', color: 'var(--green)', padding: '2px 6px', borderRadius: 4 }}>LIVRE</span>
                        </div>
                        <button 
                          className="btn btn-secondary btn-sm" 
                          style={{ padding: '4px 10px', fontSize: 11 }}
                          onClick={() => handleTrocarEquipamento(troca.show, troca.equipamentoOriginal.id, eq.id)}
                        >
                          <RefreshCw size={12} style={{ marginRight: 4 }} /> Trocar na Agenda
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SEÇÃO 2: TRANSFERÊNCIAS FÍSICAS REAIS */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <MapPin size={18} color="var(--pink)" />
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--pink)' }}>Traslados Físicos Necessários</h3>
        </div>

        {transferenciasAgrupadas.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: 40 }}>
            <CheckCircle2 size={42} color="var(--green)" style={{ marginBottom: 16, filter: 'drop-shadow(0 0 6px var(--green))' }} />
            <h3>Logística 100% Otimizada!</h3>
            <p style={{ color: 'var(--text3)', fontSize: 13, marginTop: 4 }}>Não há necessidade de transporte físico de equipamentos entre as bases para os próximos shows agendados.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {transferenciasAgrupadas.map(grupo => (
              <div 
                key={grupo.id} 
                className="card" 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: 14, 
                  borderLeft: grupo.nivel === 'high' ? '4px solid var(--red)' : '4px solid var(--yellow)',
                  background: 'var(--surface)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <AlertCircle size={14} color={grupo.nivel === 'high' ? 'var(--red)' : 'var(--yellow)'} />
                      <span style={{ fontWeight: 700, fontSize: 12, color: grupo.nivel === 'high' ? 'var(--red)' : 'var(--yellow)' }}>
                        {grupo.nivel === 'high' ? 'Traslado Crítico' : 'Traslado Recomendado'}
                      </span>
                    </div>
                    <h4 style={{ margin: 0, fontSize: 16 }}>Para o show: {grupo.show.nome}</h4>
                    <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>
                      🗓️ {new Date(grupo.show.data_inicio).toLocaleDateString('pt-BR')} · Encarregado(s): {grupo.show.profissionais.map(pId => profissionais.find(p => p.id === pId)?.nome || pId).join(', ')}
                    </div>
                  </div>
                  <button 
                    className="btn btn-primary btn-sm"
                    style={{ background: 'var(--pink)', borderColor: 'var(--pink)', color: '#fff' }}
                    onClick={() => handleAdicionarParada(grupo)}
                  >
                    <Plus size={14} style={{ marginRight: 4 }} /> Adicionar Parada
                  </button>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(255,255,255,0.02)', padding: '12px 16px', borderRadius: 10, border: '1px solid var(--border)' }}>
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Base Origem</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{grupo.origemNome}</div>
                  </div>
                  <ArrowRight size={18} color="var(--text3)" />
                  <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', fontWeight: 700, marginBottom: 4 }}>Base Destino (Show)</div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>{grupo.destinoNome}</div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--text2)' }}>Transportar {grupo.equipamentos.length} item(ns):</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {grupo.equipamentos.map(eq => (
                      <div key={eq.id} className="chip" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)' }}>
                        <Package size={12} color="var(--text3)" style={{ marginRight: 4 }} />
                        <span>{eq.nome_modelo} <span style={{ opacity: 0.5, fontSize: 10 }}>({eq.id})</span></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
