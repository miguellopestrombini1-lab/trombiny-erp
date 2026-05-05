import { useState } from 'react';
import useStore from '../store/useStore';

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';

export function useGoogleCalendar() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { logoutGoogle } = useStore();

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
        description: `EQUIPE: ${profissionaisNomes.join(', ')} | GEAR: ${kitsIds.join(', ')}`,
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
      if (res.status === 401) {
        alert("Sessão do Google expirada. Por favor, faça login novamente.");
        logoutGoogle();
        throw new Error("Token expirado (401)");
      }
      if (!res.ok) throw new Error(`Google API: ${res.status} ${res.statusText}`);
      const data = await res.json();
      console.log('[Google] Evento criado:', data.id);
      return data.id;
    } catch (e) {
      console.error('[Google Calendar] Erro:', e.message);
      setError(e.message);
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function atualizarEvento(accessToken, googleEventId, show, profissionaisNomes, kitsIds) {
    if (!accessToken || !googleEventId) return null;
    setLoading(true);
    try {
      const body = {
        summary: show.nome,
        description: `EQUIPE: ${profissionaisNomes.join(', ')} | GEAR: ${kitsIds.join(', ')}`,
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
      if (res.status === 401) {
        alert("Sessão do Google expirada. Por favor, faça login novamente.");
        logoutGoogle();
        throw new Error("Token expirado (401)");
      }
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

  return { criarEvento, atualizarEvento, loading, error };
}
