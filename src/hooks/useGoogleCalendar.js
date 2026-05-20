import { useState, useCallback } from 'react';
import useStore from '../store/useStore';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

// Mapeamento das cores padrão do Google Calendar
export const GOOGLE_COLORS = {
  '1': '#7986cb', // Lavanda
  '2': '#33b679', // Sálvia
  '3': '#8e24aa', // Uva
  '4': '#e67c73', // Flamingo
  '5': '#f6bf26', // Banana
  '6': '#f4511e', // Tangerina
  '7': '#039be5', // Pavão
  '8': '#616161', // Grafite
  '9': '#3f51b5', // Mirtilo
  '10': '#0b8043', // Manjericão
  '11': '#d50000', // Tomate
};

export function useGoogleCalendar() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { logoutGoogle } = useStore();

  // ── Tratamento centralizado de erros de auth ──
  function handleAuthError(status, operation) {
    if (status === 401) {
      console.error(`[Google Calendar] Token expirado ao ${operation}`);
      logoutGoogle();
      return true;
    }
    return false;
  }

  // ── CRIAR EVENTO ──
  async function criarEvento(accessToken, show, profissionaisNomes, kitsIds) {
    if (!accessToken) {
      console.warn('[Google] Sem token — evento não criado no Google Calendar.');
      return null;
    }
    setLoading(true);
    setError(null);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${(profissionaisNomes || []).join(', ')} | GEAR: ${(kitsIds || []).join(', ')}`,
        start: { dateTime: show.data_inicio, timeZone: 'America/Sao_Paulo' },
        end: { dateTime: show.data_fim, timeZone: 'America/Sao_Paulo' },
      };
      const res = await fetch(CALENDAR_API, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (handleAuthError(res.status, 'criar evento')) return null;
      if (!res.ok) throw new Error(`Google API: ${res.status} ${res.statusText}`);
      const data = await res.json();
      console.log('[Google] Evento criado:', data.id);
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro criar:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  // ── ATUALIZAR EVENTO ──
  async function atualizarEvento(accessToken, googleEventId, show, profissionaisNomes, kitsIds) {
    if (!accessToken || !googleEventId) return null;
    setLoading(true);
    setError(null);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${(profissionaisNomes || []).join(', ')} | GEAR: ${(kitsIds || []).join(', ')}`,
        start: { dateTime: show.data_inicio, timeZone: 'America/Sao_Paulo' },
        end: { dateTime: show.data_fim, timeZone: 'America/Sao_Paulo' },
      };
      const res = await fetch(`${CALENDAR_API}/${googleEventId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      if (handleAuthError(res.status, 'atualizar evento')) return null;
      if (!res.ok) throw new Error(`Google API PATCH: ${res.status}`);
      const data = await res.json();
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro PATCH:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  // ── DELETAR EVENTO ──
  async function deletarEvento(accessToken, googleEventId) {
    if (!accessToken || !googleEventId) return false;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${CALENDAR_API}/${googleEventId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (handleAuthError(res.status, 'deletar evento')) return false;
      // 204 = sucesso, 404 = já não existe (considerar sucesso)
      if (res.status === 204 || res.status === 404) {
        console.log('[Google] Evento deletado/ausente:', googleEventId);
        return true;
      }
      throw new Error(`Erro ao deletar: ${res.status}`);
    } catch (e) {
      console.error('[Google Calendar] Erro DELETE:', e.message);
      setError(e.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  // ── LISTAR / BUSCAR EVENTOS ──
  const listarEventos = useCallback(async (accessToken, timeMin, timeMax) => {
    if (!accessToken) return [];
    setLoading(true);
    setError(null);
    try {
      const queryMin = timeMin || new Date(Date.now() - 30 * 86400000).toISOString();
      const queryMax = timeMax || new Date(Date.now() + 90 * 86400000).toISOString();
      const params = new URLSearchParams({
        timeMin: queryMin,
        timeMax: queryMax,
        maxResults: '500',
        singleEvents: 'true',
        orderBy: 'startTime',
      });
      const res = await fetch(`${CALENDAR_API}?${params}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (handleAuthError(res.status, 'listar eventos')) return [];
      if (!res.ok) throw new Error(`Google API GET: ${res.status}`);
      const data = await res.json();
      return data.items || [];
    } catch (e) {
      console.error('[Google Calendar] Erro GET:', e.message);
      setError(e.message);
      return [];
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { criarEvento, atualizarEvento, deletarEvento, listarEventos, loading, error };
}
