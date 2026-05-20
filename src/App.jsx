import React, { useState, useEffect } from 'react';
import useStore from './store/useStore';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ConflictShelf from './components/ConflictShelf';
import ZoomControl from './components/ZoomControl';
import DashboardApp from './modules/DashboardApp';
import AgendaApp from './modules/AgendaApp';
import InventarioApp from './modules/InventarioApp';
import ProfissionaisApp from './modules/ProfissionaisApp';
import TeatrosApp from './modules/TeatrosApp';
import AuditoriaApp from './modules/AuditoriaApp';
import LogisticaApp from './modules/LogisticaApp';
import CompatibilidadeApp from './modules/CompatibilidadeApp';
import GoogleMapsApp from './modules/GoogleMapsApp';
import ProfessionalSelector from './components/ProfessionalSelector';
import { useJsApiLoader } from '@react-google-maps/api';
import { MAPS_API_KEY } from './config/maps';
import './index.css';

const LIBRARIES = ['places'];


export default function App() {
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY,
    libraries: LIBRARIES,
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [editMode, setEditMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const { currentProfessional, setCurrentProfessional, limparAuditoria } = useStore();

  // Força o reset do profissional e a limpeza da auditoria na montagem inicial
  useEffect(() => {
    setCurrentProfessional(null);
    limparAuditoria();
  }, [setCurrentProfessional, limparAuditoria]);

  // Tela de seleção de profissional antes de entrar no sistema
  if (!currentProfessional) {
    return <ProfessionalSelector onSelect={setCurrentProfessional} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardApp />;
      case 'agenda': return <AgendaApp isMapsLoaded={isLoaded} />;
      case 'inventario': return <InventarioApp editMode={editMode} />;
      case 'profissionais': return <ProfissionaisApp />;
      case 'teatros': return <TeatrosApp isMapsLoaded={isLoaded} />;
      case 'google-maps': return <GoogleMapsApp isMapsLoaded={isLoaded} />;
      case 'auditoria': return <AuditoriaApp />;
      case 'logistica': return <LogisticaApp />;
      case 'compatibilidade': return <CompatibilidadeApp />;
      default: return <DashboardApp />;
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
