import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  EQUIPAMENTOS_INICIAIS, PROFISSIONAIS_INICIAIS, TEATROS_INICIAIS, LOCAIS_SAIDA_INICIAIS,
  SHOWS_INICIAIS, AUDITORIA_INICIAL, ABAS_MENU_INICIAIS,
} from '../data/initialData';

const useStore = create(
  persist(
    (set, get) => ({
      equipamentos: EQUIPAMENTOS_INICIAIS,
      profissionais: PROFISSIONAIS_INICIAIS,
      teatros: TEATROS_INICIAIS,
      locaisSaida: LOCAIS_SAIDA_INICIAIS,
      shows: SHOWS_INICIAIS,
      auditoria: AUDITORIA_INICIAL,
      abasMenu: ABAS_MENU_INICIAIS,
      googleUser: null,
      currentProfessional: null,
      compatibilidades: {},
      paradasLogistica: [],

      setGoogleUser: (user) => set({ googleUser: user }),
      logoutGoogle: () => set({ googleUser: null }),
      setCurrentProfessional: (prof) => set({ currentProfessional: prof }),
      clearCurrentProfessional: () => set({ currentProfessional: null }),

      updateAbas: (abas) => set({ abasMenu: abas }),
      updateCompatibilidade: (modelo, listaCompativeis) => set((state) => ({
        compatibilidades: {
          ...state.compatibilidades,
          [modelo.trim().toUpperCase()]: listaCompativeis
        }
      })),

      // ── EQUIPAMENTOS ──
      addEquipamento: (eq, autor = 'Sistema') => set((state) => {
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'CADASTRO', item: eq.id, origem: null, destino: eq.localizacao_atual, justificativa: `Cadastro: ${eq.nome_modelo}` };
        return { equipamentos: [...state.equipamentos, eq], auditoria: [log, ...state.auditoria] };
      }),
      updateEquipamento: (eq, idAntigo = null) => set((state) => {
        const idToMatch = idAntigo || eq.id;
        let showsUpd = state.shows;
        if (idAntigo && idAntigo !== eq.id) {
           showsUpd = state.shows.map(s => ({
             ...s, 
             equipamentos: (s.equipamentos||[]).map(x => x === idAntigo ? eq.id : x),
             snapshot_kit: (s.snapshot_kit||[]).map(x => x === idAntigo ? eq.id : x)
           }));
        }
        return {
          equipamentos: state.equipamentos.map(e => e.id === idToMatch ? { ...e, ...eq } : e),
          shows: showsUpd
        };
      }),
      updateSaude: (id, status_saude, descricao_dano, foto_dano, autor = 'Operador') => set((state) => {
        const old = state.equipamentos.find(e => e.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'ATUALIZAÇÃO SAÚDE', item: id, origem: old?.status_saude, destino: status_saude, justificativa: descricao_dano || 'Saúde atualizada' };
        return {
          equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, status_saude, descricao_dano, foto_dano } : e),
          auditoria: [log, ...state.auditoria]
        };
      }),
      moverEquipamento: (id, destino, justificativa, autor = 'Operador') => set((state) => {
        const old = state.equipamentos.find(e => e.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'MOVIMENTAÇÃO', item: id, origem: old?.localizacao_atual, destino, justificativa };
        return {
          equipamentos: state.equipamentos.map(e => e.id === id ? { ...e, localizacao_atual: destino } : e),
          auditoria: [log, ...state.auditoria]
        };
      }),

      
      addLocalSaida: (local) => set((state) => ({ locaisSaida: [...state.locaisSaida, local] })),
      updateLocalSaida: (local) => set((state) => ({ locaisSaida: state.locaisSaida.map(l => l.id === local.id ? { ...l, ...local } : l) })),
      removeLocalSaida: (id) => set((state) => ({ locaisSaida: state.locaisSaida.filter(l => l.id !== id) })),

      // ── SHOWS ──
      addShow: (showData, autor = 'Sistema') => set((state) => {
        const prof = state.currentProfessional;
        const autorFinal = prof?.nome || autor;
        const show = {
          ...showData,
          id: showData.id || uuidv4(),
          snapshot_kit: [...(showData.equipamentos || [])],
          criado_por: autorFinal,
          criado_por_id: prof?.id || null,
          criado_em: new Date().toISOString(),
        };
        const logs = (show.equipamentos || []).map(eqId => ({
          id: uuidv4(), timestamp: new Date().toISOString(), autor: autorFinal,
          acao: 'SAÍDA SHOW', item: eqId,
          origem: state.equipamentos.find(e => e.id === eqId)?.localizacao_atual || '?',
          destino: show.local_id,
          show_nome: show.nome,
          show_id: show.id,
          justificativa: `Saiu para: ${show.nome}`,
        }));
        return { shows: [...state.shows, show], auditoria: [...logs, ...state.auditoria] };
      }),
      updateShow: (showData) => set((state) => ({
        shows: state.shows.map(s => s.id === showData.id ? { ...s, ...showData } : s)
      })),
      liberarShow: (showId, autor = 'Operador') => set((state) => {
        const show = state.shows.find(s => s.id === showId);
        if (!show) return {};
        const logs = show.equipamentos.map(eqId => ({
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'LIBERAÇÃO MANUAL', item: eqId, origem: show.local_id, destino: show.retorno_casa,
          justificativa: `Liberação show ${show.nome}`,
        }));
        const updEqs = state.equipamentos.map(e => show.equipamentos.includes(e.id) ? { ...e, localizacao_atual: show.retorno_casa } : e);
        return {
          equipamentos: updEqs,
          shows: state.shows.map(s => s.id === showId ? { ...s, status: 'Finalizado' } : s),
          auditoria: [...logs, ...state.auditoria]
        };
      }),
      removeShow: (id, justificativa, autor = 'Operador') => set((state) => {
        const s = state.shows.find(x => x.id === id);
        const prof = state.currentProfessional;
        const autorFinal = prof?.nome || autor;
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor: autorFinal,
          acao: 'EXCLUSÃO', item: id,
          show_nome: s?.nome, show_id: id,
          origem: s?.nome || 'Sem nome', destino: 'Removido',
          justificativa: justificativa || `Show "${s?.nome || id}" removido`
        };
        return {
          shows: state.shows.filter(x => x.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      // ── PROFISSIONAIS ──
      addProfissional: (p) => set((state) => ({ profissionais: [...state.profissionais, p] })),
      updateProfissional: (p) => set((state) => ({ profissionais: state.profissionais.map(x => x.id === p.id ? { ...x, ...p } : x) })),
      removeProfissional: (id, justificativa, autor = 'Sistema') => set((state) => {
        const p = state.profissionais.find(x => x.id === id);
        const log = { id: uuidv4(), timestamp: new Date().toISOString(), autor, acao: 'EXCLUSÃO', item: id, origem: '?', destino: 'Excluído', justificativa: `Remoção do profissional ${p?.nome} - ${justificativa}` };
        return { profissionais: state.profissionais.filter(x => x.id !== id), auditoria: [log, ...state.auditoria] };
      }),

      // ── TEATROS ──
      addTeatro: (t) => set((state) => ({ teatros: [...state.teatros, t] })),
      updateTeatro: (t) => set((state) => ({ teatros: state.teatros.map(x => x.id === t.id ? { ...x, ...t } : x) })),

      removeEquipamento: (id, justificativa, autor = 'Operador') => set((state) => {
        const eq = state.equipamentos.find(e => e.id === id);
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'EXCLUSÃO', item: id, origem: eq?.localizacao_atual,
          destino: 'Removido',
          justificativa: justificativa || `Equipamento ${id} removido`
        };
        return {
          equipamentos: state.equipamentos.filter(e => e.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      removeTeatro: (id, justificativa, autor = 'Operador') => set((state) => {
        const log = {
          id: uuidv4(), timestamp: new Date().toISOString(), autor,
          acao: 'EXCLUSÃO', item: id, origem: 'Cadastro',
          destino: 'Removido', justificativa: justificativa || `Teatro ${id} removido`
        };
        return {
          teatros: state.teatros.filter(t => t.id !== id),
          auditoria: [log, ...state.auditoria]
        };
      }),

      updateAuditoriaJustificativa: (id, novaJustificativa) => set((state) => ({
        auditoria: state.auditoria.map(a =>
          a.id === id ? { ...a, justificativa: novaJustificativa } : a
        )
      })),

      setShowStatus: (showId, status) => set((state) => ({
        shows: state.shows.map(s => s.id === showId ? { ...s, status } : s)
      })),

      addParadaLogistica: (parada) => set((state) => ({
        paradasLogistica: [...(state.paradasLogistica || []), { id: uuidv4(), timestamp: new Date().toISOString(), ...parada }]
      })),
      removeParadaLogistica: (id) => set((state) => ({
        paradasLogistica: (state.paradasLogistica || []).filter(p => p.id !== id)
      })),
      limparAuditoria: () => set({ auditoria: [] }),
    }),
    {
      name: 'trombiny-storage-v2',
      partialize: (state) => {
        const { currentProfessional, ...rest } = state;
        return rest;
      }
    }
  )
);

export default useStore;
