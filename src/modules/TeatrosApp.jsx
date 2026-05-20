import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
  DirectionsRenderer,
  Autocomplete,
} from '@react-google-maps/api';
import useStore from '../store/useStore';
import { MapPin, Edit3, Plus, X, Search, Clock, Car, Trash2, Navigation, Map as MapIcon, Image as ImageIcon, Camera, CheckCircle2 } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { MAPS_API_KEY } from '../config/maps';
import GoogleMapsApp from './GoogleMapsApp';

const LIBRARIES = ['places'];

// Imagens reais e belas de teatros do Unsplash para fallbacks inteligentes e inabaláveis
const UNSPLASH_THEATERS = [
  'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1580809361436-42a7ec20488f?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1460881680858-30d872d5b530?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&q=80&w=600',
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&q=80&w=600'
];

const getTheaterFallback = (id) => {
  if (!id) return UNSPLASH_THEATERS[0];
  let hash = 0;
  const str = String(id);
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % UNSPLASH_THEATERS.length;
  return UNSPLASH_THEATERS[index];
};

// Estilo de mapa escuro cyberpunk premium
const MAP_STYLE_DARK = [
  { elementType: "geometry", stylers: [{ color: "#0d0d12" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0d0d12" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#747480" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#2d2d3a" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#a0a0b0" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#1c1c24" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8e8e9c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#2d2d3d" }] },
  { featureType: "road.highway.controlled_access", elementType: "geometry", stylers: [{ color: "#3a3a50" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#050508" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#4d4d5e" }] }
];

export default function TeatrosApp({ isMapsLoaded }) {
  const isLoaded = isMapsLoaded;
  const { teatros, locaisSaida, currentProfessional, addTeatro, updateTeatro, removeTeatro, addLocalSaida, updateLocalSaida, removeLocalSaida } = useStore();
  
  const [editingMode, setEditingMode] = useState(null); // 'teatro' | 'local' | null
  const [editingItem, setEditingItem] = useState(null);
  
  const [selectedItem, setSelectedItem] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast] = useState(null);
  
  const [activeTab, setActiveTab] = useState('mapa'); // mapa, teatros, bases
  
  const [directions, setDirections] = useState(null);
  const [rotaAtiva, setRotaAtiva] = useState(null);
  const mapRef = useRef(null);


  // Efeito para autovinculação dinâmica de foto do teatro via Google Places API / Street View ao selecioná-lo
  useEffect(() => {
    if (!isLoaded || !window.google || !selectedItem || !selectedItem.apelido || selectedItem.foto) return;

    const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${selectedItem.lat},${selectedItem.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;

    try {
      const container = document.createElement('div');
      const service = new window.google.maps.places.PlacesService(mapRef.current || container);
      
      const request = {
        query: `${selectedItem.apelido} ${selectedItem.endereco || ''}`,
        fields: ['photos', 'name', 'place_id']
      };

      service.findPlaceFromQuery(request, (results, status) => {
        let photoUrl = getTheaterFallback(selectedItem.id); // Fallback inteligente Unsplash caso o Google dê erro de faturamento ou sem fotos

        if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results[0]) {
          const place = results[0];
          if (place.photos && place.photos.length > 0) {
            photoUrl = place.photos[0].getUrl({ maxWidth: 600 });
          } else {
            photoUrl = streetViewFallback;
          }
        }
        
        // Atualiza no estado selecionado atual para o InfoWindow exibir a foto em tempo real
        setSelectedItem(prev => prev && prev.id === selectedItem.id ? { ...prev, foto: photoUrl } : prev);
        
        // Persiste a foto na store para que fique registrada definitivamente no teatro
        updateTeatro({
          ...selectedItem,
          foto: photoUrl
        });
      });
    } catch (err) {
      console.error("Erro ao buscar a foto do teatro automaticamente via Google Places:", err);
      // Fallback imediato em caso de falha de exceção
      const fallbackUrl = getTheaterFallback(selectedItem.id);
      setSelectedItem(prev => prev && prev.id === selectedItem.id ? { ...prev, foto: fallbackUrl } : prev);
      updateTeatro({
        ...selectedItem,
        foto: fallbackUrl
      });
    }
  }, [selectedItem, isLoaded, updateTeatro]);


  // Efeito de segundo plano para buscar e salvar fotos de teatros que ainda não têm foto
  useEffect(() => {
    if (!isLoaded || !window.google || !teatros.length) return;

    const teatrosSemFoto = teatros.filter(t => !t.foto);
    if (teatrosSemFoto.length === 0) return;

    if (!window.fetchedPhotosMap) {
      window.fetchedPhotosMap = {};
    }

    const container = document.createElement('div');
    const service = new window.google.maps.places.PlacesService(mapRef.current || container);

    teatrosSemFoto.forEach(teatro => {
      if (window.fetchedPhotosMap[teatro.id]) return;
      window.fetchedPhotosMap[teatro.id] = true;

      const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${teatro.lat},${teatro.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      
      const request = {
        query: `${teatro.apelido} ${teatro.endereco || ''}`,
        fields: ['photos', 'name', 'place_id']
      };

      try {
        service.findPlaceFromQuery(request, (results, status) => {
          let photoUrl = getTheaterFallback(teatro.id);

          if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results[0]) {
            const place = results[0];
            if (place.photos && place.photos.length > 0) {
              photoUrl = place.photos[0].getUrl({ maxWidth: 600 });
            } else {
              photoUrl = streetViewFallback;
            }
          }
          
          updateTeatro({
            ...teatro,
            foto: photoUrl
          });
        });
      } catch (err) {
        console.error(`Erro ao buscar foto em lote para ${teatro.apelido}:`, err);
        updateTeatro({
          ...teatro,
          foto: getTheaterFallback(teatro.id)
        });
      }
    });
  }, [isLoaded, teatros, updateTeatro]);


  function handleDeleteConfirm() {
    const autor = currentProfessional?.nome || 'Operador';
    if (confirmDelete.type === 'teatro') {
      removeTeatro(confirmDelete.id, 'Exclusão confirmada', autor);
      setToast({ message: `Teatro removido.`, type: 'success' });
    } else {
      removeLocalSaida(confirmDelete.id);
      setToast({ message: `Base removida.`, type: 'success' });
    }
    setConfirmDelete(null);
    setEditingMode(null);
    setSelectedItem(null);
  }

  function calcularRota(localId, teatro) {
    if (!window.google) return;
    const local = locaisSaida.find(l => l.id === localId);
    if (!local || !teatro) return;
    
    const service = new window.google.maps.DirectionsService();
    service.route(
      {
        origin: { lat: local.lat, lng: local.lng },
        destination: { lat: teatro.lat, lng: teatro.lng },
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: { departureTime: new Date(), trafficModel: window.google.maps.TrafficModel.BEST_GUESS },
      },
      (result, status) => {
        if (status === 'OK') {
          setDirections(result);
          setRotaAtiva({ localId, teatro });
        }
      }
    );
  }

  function limparRota() {
    setDirections(null);
    setRotaAtiva(null);
  }

  function focusItem(item) {
    setSelectedItem(item);
    limparRota();
    setActiveTab('mapa');
    if (mapRef.current) {
      mapRef.current.panTo({ lat: item.lat, lng: item.lng });
      mapRef.current.setZoom(16);
    }
  }

  const handleDragEnd = (e, item, type) => {
    const newLat = e.latLng.lat();
    const newLng = e.latLng.lng();
    
    if (!window.google) return;
    
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat: newLat, lng: newLng } }, (results, status) => {
      let address = item.endereco;
      if (status === 'OK' && results[0]) {
        address = results[0].formatted_address;
      }
      
      if (type === 'teatro') {
        const streetViewFallback = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${newLat},${newLng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
        const fotoFinal = (!item.foto || item.foto.includes('streetview')) 
          ? streetViewFallback 
          : item.foto;

        updateTeatro({ 
          ...item, 
          lat: newLat, 
          lng: newLng, 
          endereco: address,
          foto: fotoFinal
        });
        setToast({ message: `Posição e endereço do teatro "${item.apelido}" atualizados.`, type: 'success' });
      } else {
        updateLocalSaida({ 
          ...item, 
          lat: newLat, 
          lng: newLng, 
          endereco: address 
        });
        setToast({ message: `Posição e endereço da base "${item.nome}" atualizados.`, type: 'success' });
      }
    });
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="flex-between" style={{ marginBottom: 20, flexShrink: 0 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Geolocalização & Bases</h2>
        <div className="flex-gap">
          <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 4 }}>
            {[
              { id: 'mapa', label: '🗺️ Mapa' }, 
              { id: 'teatros', label: '🎭 Teatros' },
              { id: 'bases', label: '🏠 Bases de Saída' },
              { id: 'teste-google-maps', label: '🗺️ Testar Google Maps' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 16px', borderRadius: 8, border: '1px solid transparent',
                  background: activeTab === tab.id ? 'rgba(0, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === tab.id ? '#00FFFF' : 'var(--text2)',
                  borderColor: activeTab === tab.id ? 'rgba(0, 255, 255, 0.45)' : 'transparent',
                  boxShadow: activeTab === tab.id ? '0 0 15px rgba(0, 255, 255, 0.35), inset 0 0 8px rgba(0, 255, 255, 0.15)' : 'none',
                  cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button className="btn btn-secondary" onClick={() => { setEditingMode('local'); setEditingItem(null); }}>
            <Plus size={14}/> Nova Base
          </button>
          <button className="btn btn-primary" onClick={() => { setEditingMode('teatro'); setEditingItem(null); }}>
            <Plus size={14}/> Novo Teatro
          </button>
        </div>
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', gap: 20 }}>
        
        {/* MAPA */}
        {activeTab === 'mapa' && (
          <div style={{ flex: 1, display: 'flex', gap: 16, overflow: 'hidden' }}>
            <div style={{ width: 320, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 16, overflowY: 'auto', paddingRight: 4 }}>
              
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 12 }}>Bases de Saída</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {locaisSaida.map(l => (
                    <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: l.cor, flexShrink: 0, boxShadow: `0 0 8px ${l.cor}` }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.nome}</div>
                      </div>
                      <button className="btn btn-ghost btn-icon" onClick={() => focusItem(l)}><MapPin size={14}/></button>
                      <button className="btn btn-ghost btn-icon" onClick={() => { setEditingMode('local'); setEditingItem(l); }}><Edit3 size={14}/></button>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                 <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 12 }}>Teatros Cadastrados</div>
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                   {teatros.map(t => (
                     <div key={t.id} onClick={() => focusItem(t)} style={{ padding: 12, background: 'var(--surface2)', borderRadius: 8, border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', gap: 10, alignItems: 'center' }}>
                       <div style={{ width: 40, height: 40, borderRadius: 6, background: '#1a1a24', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                         <img src={t.foto || `https://maps.googleapis.com/maps/api/streetview?size=100x100&location=${t.lat},${t.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} />
                       </div>
                       <div style={{ flex: 1, minWidth: 0 }}>
                         <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.apelido}</div>
                         <div style={{ fontSize: 11, color: 'var(--text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.endereco}</div>
                       </div>
                     </div>
                   ))}
                 </div>
              </div>
            </div>

            <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', position: 'relative' }}>
              {!isLoaded ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', background: '#09090d', color: 'var(--text2)' }}>Carregando Maps...</div>
              ) : (
                <GoogleMap mapContainerStyle={{ width: '100%', height: '100%' }} zoom={12} center={{ lat: -23.55, lng: -46.63 }} options={{ styles: MAP_STYLE_DARK, disableDefaultUI: true, zoomControl: true }} onLoad={m => mapRef.current = m}>
                  {locaisSaida.map(l => (
                     <Marker key={l.id} position={{ lat: l.lat, lng: l.lng }} draggable={true} onDragEnd={(e) => handleDragEnd(e, l, 'local')}
                       icon={{ path: window.google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: l.cor, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 }}
                       onClick={() => setSelectedItem(l)}
                     />
                  ))}
                  {teatros.map(t => (
                     <Marker key={t.id} position={{ lat: t.lat, lng: t.lng }} draggable={true} onDragEnd={(e) => handleDragEnd(e, t, 'teatro')}
                       icon={{ url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="%23FFD700" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>', scaledSize: new window.google.maps.Size(36, 36) }}
                       onClick={() => setSelectedItem(t)}
                     />
                  ))}
                  {directions && <DirectionsRenderer directions={directions} options={{ polylineOptions: { strokeColor: locaisSaida.find(l=>l.id===rotaAtiva?.localId)?.cor || '#007FFF', strokeWeight: 5, strokeOpacity: 0.8 }, suppressMarkers: true }} />}

                  {selectedItem && (
                    <InfoWindow position={{ lat: selectedItem.lat, lng: selectedItem.lng }} onCloseClick={() => setSelectedItem(null)} options={{ pixelOffset: new window.google.maps.Size(0, -35) }}>
                      <div style={{ color: '#fff', minWidth: 240, maxWidth: 300, padding: '10px 12px', background: '#0a0a0f', borderRadius: 12, fontFamily: 'Inter, sans-serif', border: '1px solid rgba(255,255,255,0.08)' }}>
                        {selectedItem.foto && <img src={selectedItem.foto} alt="" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8, marginBottom: 12, border: '1px solid rgba(255,255,255,0.08)' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(selectedItem.id); }} />}
                        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 4, color: '#fff', textShadow: '0 0 10px rgba(255,255,255,0.1)' }}>{selectedItem.apelido || selectedItem.nome}</div>
                        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', marginBottom: 12, lineHeight: 1.4 }}>{selectedItem.endereco}</div>
                        
                        {selectedItem.apelido && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ fontSize: 9, fontWeight: 800, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Traçar Rota a partir de:</div>
                            <div style={{ display: 'flex', gap: 6 }}>
                               {locaisSaida.map(l => (
                                 <button key={l.id} onClick={() => calcularRota(l.id, selectedItem)} style={{ padding: '6px 10px', borderRadius: 6, border: 'none', background: l.cor, color: '#000', fontSize: 11, cursor: 'pointer', fontWeight: 800, flex: 1, transition: 'all 0.2s', boxShadow: `0 0 10px ${l.cor}33` }}>{l.nome}</button>
                               ))}
                            </div>
                            {rotaAtiva?.teatro?.id === selectedItem.id && directions && (
                              <div style={{ marginTop: 8, padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', fontSize: 12, fontWeight: 600 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fff', marginBottom: 8 }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Car size={13} color="var(--blue)"/> {directions.routes[0].legs[0].distance.text}</span>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={13} color="var(--pink)"/> {directions.routes[0].legs[0].duration.text}</span>
                                </div>
                                <button style={{ width: '100%', padding: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.8)', borderRadius: 6, cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s' }} onClick={limparRota}>Limpar Rota</button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              )}
            </div>

          </div>
        )}

        {/* TAB: TEATROS CARDS */}
        {activeTab === 'teatros' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {teatros.length === 0 ? (
               <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum teatro cadastrado.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
                {teatros.map(t => (
                  <div 
                    key={t.id} 
                    className="card" 
                    style={{ 
                      display: 'flex', 
                      flexDirection: 'column', 
                      overflow: 'hidden', 
                      border: '1px solid var(--border)', 
                      background: 'linear-gradient(145deg, rgba(255, 255, 255, 0.01) 0%, rgba(255, 255, 255, 0.03) 100%)',
                      padding: 0,
                      borderRadius: 16,
                      transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                      position: 'relative'
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.borderColor = 'rgba(255, 215, 0, 0.35)';
                      e.currentTarget.style.boxShadow = '0 12px 30px rgba(255, 215, 0, 0.1)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.borderColor = 'var(--border)';
                      e.currentTarget.style.boxShadow = 'none';
                    }}
                  >
                    <div style={{ width: '100%', height: 160, background: 'var(--surface2)', position: 'relative', overflow: 'hidden' }}>
                      {t.foto || (t.lat && t.lng) ? (
                        <img 
                          src={t.foto || `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${t.lat},${t.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`} 
                          alt="" 
                          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }} 
                          onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(t.id); }} 
                        />
                      ) : (
                        <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', color: 'var(--text3)' }}><MapIcon size={36} opacity={0.2}/></div>
                      )}
                      <div style={{ position: 'absolute', top: 12, right: 12, display: 'flex', gap: 6, zIndex: 10 }}>
                        <button className="btn btn-icon btn-sm" style={{ background: 'rgba(10,10,15,0.75)', backdropFilter: 'blur(8px)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' }} onClick={(e) => { e.stopPropagation(); setEditingMode('teatro'); setEditingItem(t); }}><Edit3 size={13}/></button>
                        <button className="btn btn-icon btn-sm" style={{ background: 'rgba(255,70,70,0.2)', backdropFilter: 'blur(8px)', color: '#ff5050', border: '1px solid rgba(255,70,70,0.3)' }} onClick={(e) => { e.stopPropagation(); setConfirmDelete({ id: t.id, type: 'teatro' }); }}><Trash2 size={13}/></button>
                      </div>
                      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '50%', background: 'linear-gradient(to top, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0) 100%)' }} />
                    </div>
                    <div style={{ padding: 20 }}>
                      <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 8, color: '#fff', letterSpacing: 0.3 }}>{t.apelido}</div>
                      <div style={{ fontSize: 12, color: 'var(--text2)', display: 'flex', alignItems: 'flex-start', gap: 6, lineHeight: 1.4 }}>
                        <Navigation size={14} style={{ flexShrink: 0, marginTop: 2 }} color="var(--yellow)" />
                        {t.endereco}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            )}
          </div>
        )}

        {/* TAB: TESTE GOOGLE MAPS */}
        {activeTab === 'teste-google-maps' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <GoogleMapsApp isMapsLoaded={isLoaded} />
          </div>
        )}

        {/* TAB: BASES CARDS */}
        {activeTab === 'bases' && (
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {locaisSaida.length === 0 ? (
               <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhuma base cadastrada.</div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                {locaisSaida.map(l => (
                  <div key={l.id} className="card" style={{ padding: 20, border: `2px solid ${l.cor}33`, background: `linear-gradient(145deg, ${l.cor}11 0%, rgba(0,0,0,0) 100%)` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', background: l.cor, boxShadow: `0 0 12px ${l.cor}` }} />
                        <h3 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: l.cor }}>{l.nome}</h3>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-ghost btn-icon" onClick={() => { setEditingMode('local'); setEditingItem(l); }}><Edit3 size={16}/></button>
                        <button className="btn btn-ghost btn-icon" style={{ color: 'var(--red)' }} onClick={() => setConfirmDelete({ id: l.id, type: 'local' })}><Trash2 size={16}/></button>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text2)', display: 'flex', alignItems: 'flex-start', gap: 8, background: 'var(--surface2)', padding: 12, borderRadius: 8 }}>
                      <Navigation size={16} color="var(--text3)" /> {l.endereco}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {editingMode && (
        <ModalEdicao 
          mode={editingMode} 
          item={editingItem} 
          onClose={() => setEditingMode(null)} 
          isLoaded={isLoaded}
        />
      )}

      {confirmDelete && (
        <ConfirmModal 
          message={`Tem certeza que deseja excluir? Esta ação não pode ser desfeita.`} 
          onConfirm={handleDeleteConfirm} 
          onCancel={() => setConfirmDelete(null)} 
        />
      )}
    </div>
  );
}

// ── MODAL UNIFICADO COM AUTOCOMPLETE DO GOOGLE (NATIVO E ROBUSTO) ──
function ModalEdicao({ mode, item, onClose, isLoaded }) {
  const { addTeatro, updateTeatro, addLocalSaida, updateLocalSaida, currentProfessional } = useStore();
  const autocompleteRef = useRef(null);
  const inputRef = useRef(null);

  const [f, setF] = useState({
    nome: item?.apelido || item?.nome || '',
    endereco: item?.endereco || '',
    lat: item?.lat || null,
    lng: item?.lng || null,
    foto: item?.foto || null,
    cor: item?.cor || '#007FFF',
  });

  const corTema = mode === 'teatro' ? 'var(--yellow)' : f.cor;

  useEffect(() => {
    if (!isLoaded || !window.google || !inputRef.current) return;
    const node = inputRef.current;
    
    // Evita duplicar a inicialização caso o useEffect execute de novo
    if (autocompleteRef.current) return;

    const auto = new window.google.maps.places.Autocomplete(node, {
      componentRestrictions: { country: 'br' },
      fields: ['address_components', 'geometry', 'name', 'formatted_address', 'photos']
    });

    auto.addListener('place_changed', () => {
      const place = auto.getPlace();
      if (!place.geometry) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      let photoUrl = null;
      if (place.photos && place.photos.length > 0) {
        photoUrl = place.photos[0].getUrl({ maxWidth: 800 });
      } else {
        photoUrl = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      }

      setF(prev => ({
        ...prev,
        nome: prev.nome || place.name || '',
        endereco: place.formatted_address || '',
        lat,
        lng,
        foto: prev.foto || photoUrl,
      }));
    });


    const handleKeyDown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    };
    node.addEventListener('keydown', handleKeyDown);

    autocompleteRef.current = {
      autocomplete: auto,
      node,
      listener: handleKeyDown
    };

    return () => {
      if (autocompleteRef.current) {
        const { autocomplete, node, listener } = autocompleteRef.current;
        if (window.google && window.google.maps && window.google.maps.event) {
          window.google.maps.event.clearInstanceListeners(autocomplete);
        }
        if (node) {
          node.removeEventListener('keydown', listener);
        }
        autocompleteRef.current = null;
      }
    };
  }, [isLoaded]);

  function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        // Redimensiona mantendo proporção (largura máxima 450px)
        const MAX_WIDTH = 450;
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // Exporta como JPEG compacto (qualidade 0.7)
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        setF(p => ({ ...p, foto: compressedBase64 }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.nome || !f.endereco || !f.lat) {
      alert('Por favor, busque um local válido no mapa ou preencha nome, endereço e coordenadas.');
      return;
    }

    const id = item?.id || (mode === 'teatro' ? 'T' + Date.now() : 'L' + Date.now());
    const autor = currentProfessional?.nome || 'Operador';

    if (mode === 'teatro') {
      const fotoFinal = f.foto || `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
      const payload = { id, apelido: f.nome, endereco: f.endereco, lat: f.lat, lng: f.lng, foto: fotoFinal };
      if (item) updateTeatro(payload); else addTeatro(payload, autor);
    } else {
      const payload = { id, nome: f.nome, endereco: f.endereco, lat: f.lat, lng: f.lng, cor: f.cor };
      if (item) updateLocalSaida(payload); else addLocalSaida(payload);
    }

    onClose();
  }

  const previewFoto = f.foto || (f.lat && f.lng ? `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${f.lat},${f.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}` : null);

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ 
        maxWidth: 480,
        border: `1px solid rgba(255, 255, 255, 0.08)`,
        borderTop: `4px solid ${corTema}`,
        boxShadow: `0 0 35px ${corTema}22`,
        background: 'rgba(12, 12, 16, 0.96)',
        backdropFilter: 'blur(25px)',
        borderRadius: '20px',
        overflow: 'hidden',
        transition: 'all 0.3s ease'
      }}>
        <div className="modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 16 }}>
          <h3 style={{ 
            fontSize: 18, 
            fontWeight: 800, 
            color: corTema, 
            textShadow: `0 0 10px ${corTema}33`,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            {mode === 'teatro' ? '🎭' : '🏠'} {item ? 'Editar' : 'Cadastrar'} {mode === 'teatro' ? 'Teatro' : 'Base de Saída'}
          </h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose} style={{ color: 'var(--text2)' }}><X size={16}/></button>
        </div>
        
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '20px 22px' }}>
          
          <div className="form-group">
            <label className="form-label" style={{ color: corTema, fontWeight: 700 }}>🔍 Buscar Local (Google Maps)</label>
            <input 
              ref={inputRef}
              className="form-input" 
              defaultValue={f.endereco}
              placeholder={isLoaded ? "Digite o nome ou endereço do local..." : "Google Maps Carregando..."} 
              disabled={!isLoaded}
              style={{ 
                borderColor: f.lat ? 'var(--green)' : 'rgba(255,255,255,0.15)',
                boxShadow: f.lat ? '0 0 10px rgba(57, 255, 20, 0.15)' : 'none',
                background: 'rgba(255,255,255,0.03)',
                transition: 'all 0.3s'
              }} 
            />
            {f.lat ? (
              <div style={{ fontSize: 11, color: 'var(--green)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                <CheckCircle2 size={13} /> Localização e Fachada Sincronizadas
              </div>
            ) : (
              <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4 }}>Busque para preencher endereço, coordenadas e fachada automaticamente.</div>
            )}
          </div>

          {mode === 'teatro' && (
            <div style={{ 
              display: 'flex', 
              gap: 16, 
              alignItems: 'center', 
              background: 'rgba(255,255,255,0.02)', 
              padding: 14, 
              borderRadius: 12, 
              border: '1px solid rgba(255,255,255,0.06)' 
            }}>
              <div style={{ 
                width: 72, 
                height: 72, 
                borderRadius: 10, 
                background: 'rgba(255,255,255,0.03)', 
                border: '1px solid rgba(255,255,255,0.08)', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center', 
                overflow: 'hidden', 
                flexShrink: 0 
              }}>
                {f.foto ? <img src={f.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} /> : <ImageIcon size={22} color="var(--text3)"/>}
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content', padding: '6px 12px', fontSize: 11 }}>
                  <Camera size={13} /> Upload Foto Manual
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                </label>
                {f.foto && (
                  <button 
                    className="btn btn-ghost btn-sm" 
                    style={{ color: 'var(--red)', width: 'fit-content', padding: 0, fontSize: 11, fontWeight: 600 }} 
                    onClick={() => setF(p => ({...p, foto: null}))}
                  >
                    Remover Foto
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Nome do Local *</label>
            <input 
              className="form-input" 
              value={f.nome} 
              onChange={e => setF(p => ({ ...p, nome: e.target.value }))} 
              placeholder="Ex: Teatro Renault" 
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Endereço *</label>
            <input 
              className="form-input" 
              value={f.endereco} 
              onChange={e => setF(p => ({ ...p, endereco: e.target.value }))} 
              placeholder="Rua, Número, Bairro, Cidade" 
              style={{ background: 'rgba(255,255,255,0.03)' }}
            />
          </div>

          {mode === 'local' && (
            <div className="form-group">
              <label className="form-label">Cor de Identificação (Neon)</label>
              <div style={{ display: 'flex', gap: 12 }}>
                {['#FF007F', '#007FFF', '#39FF14', '#FFD700', '#9D00FF'].map(c => (
                  <button 
                    key={c} 
                    type="button"
                    onClick={() => setF(p => ({ ...p, cor: c }))} 
                    style={{ 
                      width: 32, 
                      height: 32, 
                      borderRadius: '50%', 
                      border: f.cor === c ? '2.5px solid #fff' : '2px solid transparent', 
                      background: c, 
                      cursor: 'pointer',
                      boxShadow: f.cor === c ? `0 0 12px ${c}` : 'none',
                      transition: 'all 0.2s',
                      transform: f.cor === c ? 'scale(1.15)' : 'none'
                    }} 
                  />
                ))}
              </div>
            </div>
          )}

          {previewFoto && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
              <label className="form-label">Fachada Dinâmica (Street View / Maps)</label>
              <div style={{ 
                width: '100%', 
                height: 160, 
                borderRadius: 12, 
                overflow: 'hidden', 
                border: '1px solid rgba(255, 255, 255, 0.08)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.6)',
                position: 'relative'
              }}>
                <img src={previewFoto} alt="Fachada do Teatro" style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={(e) => { e.target.onerror = null; e.target.src = getTheaterFallback(item?.id); }} />
                <div style={{ 
                  position: 'absolute', 
                  bottom: 0, 
                  left: 0, 
                  right: 0, 
                  background: 'linear-gradient(to top, rgba(0,0,0,0.85), transparent)', 
                  padding: '10px 14px',
                  fontSize: 11,
                  color: 'rgba(255,255,255,0.75)',
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {f.endereco || 'Sem endereço definido'}
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'none', gap: 10, background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--text3)', flex: 1 }}><strong>Lat:</strong> {f.lat || '---'}</div>
            <div style={{ fontSize: 11, color: 'var(--text3)', flex: 1 }}><strong>Lng:</strong> {f.lng || '---'}</div>
          </div>
          
          <div style={{ fontSize: 10, color: 'var(--text3)', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: 10 }}>
            💡 Busque sempre pela barra do Google Maps no topo do modal para obter a fachada Street View em tempo real de forma automática.
          </div>
        </div>
        
        <div className="modal-footer" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 16, paddingBottom: 22 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
          <button 
            className="btn btn-primary" 
            onClick={save}
            style={{
              background: corTema,
              color: '#000',
              fontWeight: 800,
              boxShadow: `0 0 15px ${corTema}44`
            }}
          >
            💾 Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}
