import { LayoutDashboard, Calendar, Package, MapPin, Users, FileText, Zap, Layers, Map } from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab }) {
  const items = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
    { id: 'agenda', label: 'Agenda', icon: <Calendar size={16} /> },
    { id: 'inventario', label: 'Inventário', icon: <Package size={16} /> },
    { id: 'profissionais', label: 'Profissionais', icon: <Users size={16} /> },
    { id: 'teatros', label: 'Teatros', icon: <MapPin size={16} /> },
    { id: 'google-maps', label: 'Google Maps', icon: <Map size={16} style={{ color: '#00FFFF' }} />, isSpecial: true },
    { id: 'compatibilidade', label: 'Compatibilidade', icon: <Layers size={16} /> },
    { id: 'auditoria', label: 'Auditoria', icon: <FileText size={16} /> },
    { id: 'logistica', label: 'Logística', icon: <Zap size={16} /> },
  ];

  return (
    <div className="sidebar">
      <div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px 20px', borderBottom: '1px solid var(--border)', marginBottom: 10 }}>
        <span style={{ 
          fontSize: 24, 
          filter: 'drop-shadow(0 0 8px rgba(0, 255, 255, 0.7))',
          animation: 'pulse 2s infinite alternate' 
        }}>🎬</span>
        <span style={{ 
          fontSize: 16, 
          fontWeight: 900, 
          color: '#00FFFF', 
          letterSpacing: '-0.5px',
          textShadow: '0 0 10px rgba(0, 255, 255, 0.6), 0 0 20px rgba(0, 255, 255, 0.3)'
        }}>Trombiny OS</span>
      </div>
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => {
          const isActive = activeTab === item.id;
          const specialGlow = item.isSpecial && isActive ? {
            background: 'rgba(0, 255, 255, 0.12)',
            color: '#00FFFF',
            boxShadow: '0 0 15px rgba(0, 255, 255, 0.35), inset 0 0 8px rgba(0, 255, 255, 0.15)',
            border: '1px solid rgba(0, 255, 255, 0.45)'
          } : {};
          
          return (
            <div 
              key={item.id} 
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
              style={specialGlow}
            >
              {item.icon}
              {item.label}
            </div>
          );
        })}
      </div>

      <div style={{ padding: '10px', fontSize: 10, color: 'var(--text3)', textAlign: 'center' }}>
        v31.0 - Operations
      </div>
    </div>
  );
}
