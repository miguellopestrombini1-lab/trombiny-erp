import React from 'react';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export default function ZoomControl({ zoom, setZoom }) {
  const zoomLevels = [0.75, 0.85, 1, 1.15, 1.25, 1.5];

  function handleZoomIn() {
    const currentIndex = zoomLevels.indexOf(zoom);
    if (currentIndex < zoomLevels.length - 1) {
      setZoom(zoomLevels[currentIndex + 1]);
    }
  }

  function handleZoomOut() {
    const currentIndex = zoomLevels.indexOf(zoom);
    if (currentIndex > 0) {
      setZoom(zoomLevels[currentIndex - 1]);
    }
  }

  function resetZoom() {
    setZoom(1);
  }

  return (
    <div style={{
      position: 'fixed', bottom: 24, right: 24, zIndex: 9000,
      display: 'flex', alignItems: 'center', gap: 8,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(20px)',
      border: '1px solid var(--border2)', borderRadius: 12, padding: 8,
    }}>
      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={handleZoomOut}
        disabled={zoom === zoomLevels[0]}
        title="Reduzir zoom"
      >
        <ZoomOut size={14} />
      </button>

      <div style={{
        minWidth: 60, textAlign: 'center', fontSize: 13, fontWeight: 600,
        color: 'var(--text)', cursor: 'pointer',
      }} onClick={resetZoom} title="Resetar zoom (100%)">
        {Math.round(zoom * 100)}%
      </div>

      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={handleZoomIn}
        disabled={zoom === zoomLevels[zoomLevels.length - 1]}
        title="Aumentar zoom"
      >
        <ZoomIn size={14} />
      </button>

      <div style={{ width: 1, height: 24, background: 'var(--border)', margin: '0 4px' }} />

      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={resetZoom}
        title="Resetar zoom"
      >
        <Maximize2 size={14} />
      </button>
    </div>
  );
}
