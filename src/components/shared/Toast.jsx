import React, { useEffect } from 'react';

export default function Toast({ message, type = 'success', onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  const colors = {
    success: { bg: 'rgba(57,255,20,0.12)', border: 'rgba(57,255,20,0.3)', color: 'var(--green)' },
    error:   { bg: 'rgba(255,70,70,0.12)', border: 'rgba(255,70,70,0.3)', color: '#ff5050' },
    info:    { bg: 'rgba(0,127,255,0.12)', border: 'rgba(0,127,255,0.3)', color: 'var(--blue)' },
  };
  const c = colors[type] || colors.info;

  return (
    <div style={{
      position: 'fixed', bottom: 80, right: 24, zIndex: 9999,
      background: c.bg, border: `1px solid ${c.border}`, color: c.color,
      padding: '12px 20px', borderRadius: 12, fontSize: 13, fontWeight: 600,
      backdropFilter: 'blur(20px)', animation: 'slideUp 0.2s ease',
      maxWidth: 340, boxShadow: '0 8px 32px rgba(0,0,0,0.4)'
    }}>
      {message}
    </div>
  );
}
