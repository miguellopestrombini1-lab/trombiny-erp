import React, { useState } from 'react';
import useStore from '../store/useStore';
import { LogOut } from 'lucide-react';

const PROF_CONFIG = {
  'jhonny': { emoji: '💛', cor: '#FFD700', cabo: 'CABOS2' },  // Cinza -> Amarelo (conforme dados)
  'bia':    { emoji: '🩷', cor: '#FF69B4', cabo: 'CABOS4' },  // Rosa
  'diogo':  { emoji: '🤓', cor: '#39FF14', cabo: 'CABOS3' },  // Verde
  'miguel': { emoji: '🦾', cor: '#007FFF', cabo: 'CABOS1' },  // Azul
};

export default function ProfessionalSelector({ onSelect }) {
  const { profissionais } = useStore();
  const [hovered, setHovered] = useState(null);

  const profs = profissionais.filter(p => ['jhonny','bia','diogo','miguel'].includes(p.id));

  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'radial-gradient(ellipse at 30% 30%, #05161c 0%, #050508 70%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 99999, padding: 20,
    }}>
      {/* Glow bg ciano-neon */}
      <div style={{ position: 'absolute', top: '20%', left: '25%', width: 400, height: 400, borderRadius: '50%', background: 'rgba(0,229,255,0.06)', filter: 'blur(80px)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '20%', right: '25%', width: 300, height: 300, borderRadius: '50%', background: 'rgba(0,127,255,0.06)', filter: 'blur(60px)', pointerEvents: 'none' }} />

      <div style={{ maxWidth: 560, width: '100%', textAlign: 'center', position: 'relative' }}>
        {/* Logo claquete com brilho */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ 
            fontSize: 56, 
            marginBottom: 12,
            filter: 'drop-shadow(0 0 15px rgba(0, 255, 255, 0.6))',
            animation: 'pulse 2s infinite alternate'
          }}>🎬</div>
          <h1 style={{ 
            fontSize: 36, 
            fontWeight: 900, 
            margin: 0, 
            color: '#00FFFF',
            textShadow: '0 0 10px rgba(0, 255, 255, 0.8), 0 0 20px rgba(0, 255, 255, 0.4), 0 0 30px rgba(0, 255, 255, 0.2)',
            letterSpacing: '1px'
          }}>
            Trombiny OS
          </h1>
          <p style={{ fontSize: 14, color: 'rgba(0, 255, 255, 0.6)', marginTop: 8, fontWeight: 500, letterSpacing: '0.5px' }}>
            Quem é você hoje?
          </p>
        </div>

        {/* Grid de profissionais */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 32 }}>
          {profs.map(prof => {
            const cfg = PROF_CONFIG[prof.id] || { emoji: '👤', cor: '#fff', cabo: null };
            const isHov = hovered === prof.id;
            return (
              <button
                key={prof.id}
                onMouseEnter={() => setHovered(prof.id)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => onSelect({ ...prof, cabo_padrao: cfg.cabo })}
                style={{
                  padding: '28px 20px',
                  border: `2px solid ${isHov ? cfg.cor : 'rgba(255,255,255,0.08)'}`,
                  background: isHov ? `${cfg.cor}15` : 'rgba(255,255,255,0.02)',
                  borderRadius: 20,
                  cursor: 'pointer',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: isHov ? 'translateY(-6px)' : 'none',
                  boxShadow: isHov ? `0 12px 32px ${cfg.cor}40, 0 0 15px ${cfg.cor}20` : 'none',
                  textAlign: 'center',
                  color: '#fff',
                  backdropFilter: 'blur(10px)'
                }}
              >
                <div style={{ 
                  fontSize: 52, 
                  marginBottom: 12, 
                  lineHeight: 1,
                  filter: isHov ? `drop-shadow(0 0 12px ${cfg.cor})` : 'none',
                  transition: 'all 0.2s'
                }}>{cfg.emoji}</div>
                <div style={{ 
                  fontSize: 18, 
                  fontWeight: 800, 
                  marginBottom: 4,
                  textShadow: isHov ? `0 0 8px ${cfg.cor}99` : 'none'
                }}>
                  {prof.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim()}
                </div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', marginBottom: 8 }}>{prof.cargo}</div>
                <div style={{ 
                  fontSize: 11, 
                  color: cfg.cor, 
                  fontWeight: 700, 
                  letterSpacing: 1,
                  textShadow: `0 0 4px ${cfg.cor}33`
                }}>
                  {prof.casa_base}
                </div>
              </button>
            );
          })}
        </div>

        <p style={{ fontSize: 11, color: 'rgba(0, 255, 255, 0.4)' }}>
          Suas ações serão registradas com seu nome na auditoria.
        </p>
      </div>
    </div>
  );
}

// Botão flutuante para trocar de profissional
export function ProfessionalBadge() {
  const { currentProfessional, clearCurrentProfessional } = useStore();
  if (!currentProfessional) return null;

  const cfg = PROF_CONFIG[currentProfessional.id] || { emoji: '👤', cor: '#fff' };
  const nomeSimples = currentProfessional.nome.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27FF}]/gu, '').trim();

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: 6, 
        padding: '4px 10px', 
        background: `${cfg.cor}18`, 
        border: `1px solid ${cfg.cor}55`, 
        borderRadius: 20,
        boxShadow: `0 0 10px ${cfg.cor}15`
      }}>
        <span style={{ fontSize: 14 }}>{cfg.emoji}</span>
        <span style={{ fontSize: 12, fontWeight: 700, color: cfg.cor }}>{nomeSimples}</span>
      </div>
      <button onClick={clearCurrentProfessional} title="Trocar profissional"
        style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', padding: 4, display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
        onMouseEnter={e => e.currentTarget.style.color = '#fff'}
        onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.3)'}
      >
        <LogOut size={13} />
      </button>
    </div>
  );
}

export { PROF_CONFIG };
