import React from 'react';
import { LayoutDashboard, Calendar, Package, MapPin, Users, FileText } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'agenda', label: 'Agenda', icon: <Calendar size={16} /> },
    { id: 'inventario', label: 'Inventário', icon: <Package size={16} /> },
    { id: 'profissionais', label: 'Profissionais', icon: <Users size={16} /> },
    { id: 'teatros', label: 'Teatros', icon: <MapPin size={16} /> },
    { id: 'auditoria', label: 'Auditoria', icon: <FileText size={16} /> },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">T</div>
        <span style={{ fontSize: 14, fontWeight: 700, letterSpacing: -0.3 }}>Trombiny OS</span>
      </div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => (
          <div 
            key={item.id} 
            className={`sidebar-item ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            {item.icon}
            {item.label}
          </div>
        ))}
      </div>

      <div style={{ padding: '10px', fontSize: 10, color: 'var(--text3)', textAlign: 'center' }}>
        v27.0 - Workspace
      </div>
    </div>
  );
}
