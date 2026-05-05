import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import NovoShowModal from '../components/NovoShowModal';

const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function daysInMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export default function Agenda() {
  const { shows, teatros } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = startOfMonth(currentDate).getDay();
  const totalDays = daysInMonth(currentDate);
  const today = new Date();

  function prevMonth() { setCurrentDate(new Date(year, month - 1, 1)); }
  function nextMonth() { setCurrentDate(new Date(year, month + 1, 1)); }

  function getShowsForDay(day) {
    const d = new Date(year, month, day);
    return shows.filter(s => {
      const inicio = new Date(s.data_inicio);
      return inicio.getFullYear() === d.getFullYear() &&
        inicio.getMonth() === d.getMonth() &&
        inicio.getDate() === d.getDate();
    });
  }

  const statusColor = {
    'Agendado': { bg: 'rgba(255,215,0,0.2)', color: 'var(--yellow)' },
    'Em Show': { bg: 'rgba(57,255,20,0.2)', color: 'var(--green)' },
    'Finalizado': { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-2)' },
  };

  // Build grid
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= totalDays; d++) cells.push(d);

  const selectedShows = selectedDay ? getShowsForDay(selectedDay) : [];

  return (
    <div>
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h2>Agenda</h2>
            <p>Calendário de shows e filmagens</p>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            + Nova Filmagem
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Month Nav */}
        <div className="flex-between" style={{ marginBottom: 16 }}>
          <button className="btn btn-ghost btn-icon" onClick={prevMonth}><ChevronLeft size={16} /></button>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>
            {currentDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={nextMonth}><ChevronRight size={16} /></button>
        </div>

        {/* Calendar */}
        <div className="calendar-grid">
          {DIAS.map(d => (
            <div key={d} className="calendar-day-header">{d}</div>
          ))}
          {cells.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} className="calendar-day other-month" />;
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
            const dayShows = getShowsForDay(day);
            return (
              <div
                key={day}
                className={`calendar-day ${isToday ? 'today' : ''} ${selectedDay === day ? 'selected' : ''}`}
                onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                style={selectedDay === day ? { background: 'rgba(255,0,127,0.08)' } : {}}
              >
                <div className="calendar-day-num">{day}</div>
                {dayShows.map(s => {
                  const sc = statusColor[s.status] || statusColor['Agendado'];
                  return (
                    <div
                      key={s.id}
                      className="calendar-event"
                      style={{ background: sc.bg, color: sc.color }}
                    >
                      {s.nome}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Day detail */}
        {selectedDay && (
          <div style={{ marginTop: 24 }}>
            <div className="section-title">
              {selectedDay} de {currentDate.toLocaleDateString('pt-BR', { month: 'long' })}
              {selectedShows.length === 0 && ' — Nenhum show'}
            </div>
            {selectedShows.map(s => {
              const teatro = teatros.find(t => t.id === s.local_id);
              const sc = statusColor[s.status] || statusColor['Agendado'];
              return (
                <div key={s.id} style={{
                  padding: '16px', borderRadius: 12,
                  background: 'var(--surface)', border: '1px solid var(--border)',
                  marginBottom: 8,
                }}>
                  <div className="flex-between">
                    <div style={{ fontWeight: 600, fontSize: 15 }}>{s.nome}</div>
                    <span className="badge" style={{ background: sc.bg, color: sc.color }}>{s.status}</span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-2)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <span>📍 {teatro?.apelido || s.local_id}</span>
                    <span>🕐 {new Date(s.data_inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} - {new Date(s.data_fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    <span>🎒 {s.equipamentos.length} equipamentos</span>
                    <span>🏠 Retorno: {s.retorno_casa}</span>
                  </div>
                  {s.link_backup && (
                    <a href={s.link_backup} target="_blank" rel="noreferrer"
                      style={{ display: 'inline-block', marginTop: 8, fontSize: 12, color: 'var(--blue)' }}>
                      🔗 Link de Backup
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && <NovoShowModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
