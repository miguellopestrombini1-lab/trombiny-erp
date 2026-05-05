import React, { useRef, useState, useCallback } from 'react';
import { useWindows } from '../context/WindowContext';
import { GripVertical } from 'lucide-react';

export default function Window({ win, children }) {
  const { closeWindow, focusWindow, moveWindow, resizeWindow, minimize } = useWindows();
  const ref = useRef(null);
  const dragState = useRef(null);
  const resizeState = useRef(null);

  // ── Drag ──────────────────────────────
  const onTitleMouseDown = useCallback((e) => {
    if (e.target.closest('.win-dot')) return;
    e.preventDefault();
    focusWindow(win.id);
    const startX = e.clientX - win.x;
    const startY = e.clientY - win.y;
    dragState.current = { startX, startY };

    const onMove = (e) => {
      if (!dragState.current) return;
      let nx = e.clientX - dragState.current.startX;
      let ny = e.clientY - dragState.current.startY;
      nx = Math.max(0, Math.min(nx, window.innerWidth - win.w));
      ny = Math.max(44, Math.min(ny, window.innerHeight - 100));
      moveWindow(win.id, nx, ny);
    };
    const onUp = () => {
      dragState.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [win, focusWindow, moveWindow]);

  // ── Resize ─────────────────────────────
  const onResizeMouseDown = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    const startW = win.w, startH = win.h;
    const startX = e.clientX, startY = e.clientY;

    const onMove = (e) => {
      const nw = Math.max(320, startW + e.clientX - startX);
      const nh = Math.max(200, startH + e.clientY - startY);
      resizeWindow(win.id, nw, nh);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [win, resizeWindow]);

  if (win.minimized) return null;

  return (
    <div
      ref={ref}
      className={`win`}
      style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
      onMouseDown={() => focusWindow(win.id)}
    >
      {/* Title bar */}
      <div className="win-titlebar" onMouseDown={onTitleMouseDown}>
        <div className="win-dots">
          <div className="win-dot win-dot-close" onClick={(e) => { e.stopPropagation(); closeWindow(win.id); }} />
          <div className="win-dot win-dot-min" onClick={(e) => { e.stopPropagation(); minimize(win.id); }} />
          <div className="win-dot win-dot-max" />
        </div>
        <span className="win-icon">{win.icon}</span>
        <span className="win-title">{win.title}</span>
      </div>

      {/* Content */}
      <div className="win-body">
        {children}
      </div>

      {/* Resize handle */}
      <div className="win-resize" onMouseDown={onResizeMouseDown}>
        <GripVertical size={10} />
      </div>
    </div>
  );
}
