import React, { useState } from 'react';
import useStore from './store/useStore';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ConflictShelf from './components/ConflictShelf';
import ZoomControl from './components/ZoomControl';
import AgendaApp from './modules/AgendaApp';
import InventarioApp from './modules/InventarioApp';
import ProfissionaisApp from './modules/ProfissionaisApp';
import TeatrosApp from './modules/TeatrosApp';
import AuditoriaApp from './modules/AuditoriaApp';
import './index.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('inventario');
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);

  const renderContent = () => {
    switch (activeTab) {
      case 'agenda': return <AgendaApp />;
      case 'inventario': return <InventarioApp editMode={editMode} />;
      case 'profissionais': return <ProfissionaisApp />;
      case 'teatros': return <TeatrosApp />;
      case 'auditoria': return <AuditoriaApp />;
      default: return <InventarioApp editMode={editMode} />;
    }
  };

  const safeZoom = Math.max(0.1, zoom || 1);
  return (
    <div className="layout-root" style={{ 
      transform: `scale(${safeZoom})`, 
      transformOrigin: 'top left', 
      width: `${100 / safeZoom}%`, 
      height: `${100 / safeZoom}%`,
      background: 'var(--bg)'
    }}>
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <div className="layout-main">
        <TopBar editMode={editMode} setEditMode={setEditMode} />
        
        <div className="layout-content">
          {renderContent()}
        </div>

        <ConflictShelf />
      </div>

      <ZoomControl zoom={zoom} setZoom={setZoom} />
    </div>
  );
}
