import React, { useState, useRef, useEffect } from 'react';
import { GoogleMap, Marker, InfoWindow, Autocomplete } from '@react-google-maps/api';
import { Search, MapPin, Globe, Phone, Star, ImageIcon, CheckCircle, Navigation } from 'lucide-react';
import useStore from '../store/useStore';
import { MAPS_API_KEY } from '../config/maps';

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

// Estilo de mapa cyberpunk ciano-escuro ultra-premium
const MAP_STYLE_DARK = [
  { elementType: "geometry", stylers: [{ color: "#0a0a0f" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0a0a0f" }, { weight: 2 }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#00e5ff" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ color: "#1c1c24" }] },
  { featureType: "administrative.country", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }] },
  { featureType: "poi", stylers: [{ visibility: "on" }] },
  { featureType: "poi", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }, { opacity: 0.7 }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#161622" }] },
  { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#8e8e9c" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#222230" }] },
  { featureType: "road.highway", elementType: "labels.text.fill", stylers: [{ color: "#00ffff" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#020205" }] },
  { featureType: "water", elementType: "labels.text.fill", stylers: [{ color: "#00a2ff" }] }
];

export default function GoogleMapsApp({ isMapsLoaded }) {
  const { teatros, addTeatro, currentProfessional } = useStore();
  const [map, setMap] = useState(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [markerPosition, setMarkerPosition] = useState({ lat: -23.55052, lng: -46.633308 }); // SP Centro
  const [zoom, setZoom] = useState(13);

  const inputRef = useRef(null);

  // Efeito para carregar as fotos e detalhes do local pelo PlacesService se o autocomplete for acionado
  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      if (!place.geometry) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      const newPos = { lat, lng };

      setMarkerPosition(newPos);
      setZoom(16);
      if (map) {
        map.panTo(newPos);
      }

      // Extraindo as fotos reais do Google Places
      let photoUrls = [];
      if (place.photos && place.photos.length > 0) {
        photoUrls = place.photos.map(p => p.getUrl({ maxWidth: 800 }));
      } else {
        // Fallback do Street View se a Places API não fornecer fotos
        photoUrls = [`https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${lat},${lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`];
      }

      setSelectedPlace({
        id: place.place_id || 'G' + Date.now(),
        nome: place.name || 'Local Selecionado',
        endereco: place.formatted_address || '',
        lat,
        lng,
        telefone: place.formatted_phone_number || '',
        site: place.website || '',
        nota: place.rating || null,
        fotos: photoUrls,
        fotoAtiva: photoUrls[0] || null
      });
    }
  };

  const onLoad = (autocompleteInstance) => {
    setAutocomplete(autocompleteInstance);
  };

  // Cadastro rápido do local como teatro
  const handleCadastrarComoTeatro = () => {
    if (!selectedPlace) return;
    
    // Verifica se já está cadastrado
    const jaCadastrado = teatros.find(t => t.lat === selectedPlace.lat && t.lng === selectedPlace.lng);
    if (jaCadastrado) {
      alert('Este teatro já está cadastrado!');
      return;
    }

    const autor = currentProfessional?.nome || 'Operador';
    const payload = {
      id: 'T' + Date.now(),
      apelido: selectedPlace.nome,
      endereco: selectedPlace.endereco,
      lat: selectedPlace.lat,
      lng: selectedPlace.lng,
      foto: selectedPlace.fotoAtiva
    };

    addTeatro(payload, autor);
    alert(`Teatro "${selectedPlace.nome}" cadastrado com sucesso!`);
  };

  return (
    <div style={{ display: 'flex', height: '100%', gap: 20, background: 'var(--bg)' }}>
      {/* PAINEL ESQUERDO: DETALHES DO LOCAL E FOTOS GENÉRICAS */}
      <div style={{
        width: 380,
        background: 'rgba(12, 12, 16, 0.95)',
        border: '1px solid rgba(0, 255, 255, 0.15)',
        borderRadius: 20,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        overflowY: 'auto',
        boxShadow: '0 0 30px rgba(0, 255, 255, 0.05)',
        flexShrink: 0
      }}>
        <div>
          <h2 style={{
            fontSize: 20,
            fontWeight: 800,
            color: '#00FFFF',
            textShadow: '0 0 10px rgba(0, 255, 255, 0.4)',
            marginBottom: 4,
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}>
            <Globe size={20} /> Explorador de Locais
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text2)' }}>
            Navegue pelo mapa, busque locais e verifique o carregamento de fotos do Google Maps.
          </p>
        </div>

        {/* BUSCA COM AUTOCOMPLETE */}
        <div style={{ position: 'relative' }}>
          {isMapsLoaded && window.google ? (
            <Autocomplete onLoad={onLoad} onPlaceChanged={onPlaceChanged} restrictions={{ country: 'br' }}>
              <div className="search-box" style={{ 
                width: '100%', 
                border: '1px solid rgba(0, 255, 255, 0.3)', 
                background: 'rgba(0, 255, 255, 0.02)',
                boxShadow: '0 0 10px rgba(0, 255, 255, 0.05)'
              }}>
                <Search size={16} color="#00FFFF" />
                <input
                  ref={inputRef}
                  placeholder="Pesquisar teatros ou pontos no Google..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ color: '#fff', fontSize: 13 }}
                />
              </div>
            </Autocomplete>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text3)' }}>Carregando biblioteca do Google Maps...</div>
          )}
        </div>

        {/* EXIBIÇÃO DO LOCAL SELECIONADO */}
        {selectedPlace ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Foto Ativa com Carregamento Seguro */}
            {selectedPlace.fotoAtiva ? (
              <div style={{ position: 'relative', width: '100%', height: 180, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <img 
                  src={selectedPlace.fotoAtiva} 
                  alt={selectedPlace.nome}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={(e) => {
                    const currentSrc = e.target.src;
                    e.target.onerror = null;
                    if (currentSrc.includes('streetview')) {
                      e.target.src = getTheaterFallback(selectedPlace.id);
                    } else {
                      // Tenta carregar do Street View, e se der erro no Street View de novo, chama o getTheaterFallback
                      e.target.src = `https://maps.googleapis.com/maps/api/streetview?size=600x400&location=${selectedPlace.lat},${selectedPlace.lng}&fov=90&heading=235&pitch=10&key=${MAPS_API_KEY}`;
                      e.target.onerror = () => {
                        e.target.src = getTheaterFallback(selectedPlace.id);
                      };
                    }
                  }}
                />
                <div style={{
                  position: 'absolute',
                  bottom: 0, left: 0, right: 0,
                  background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6
                }}>
                  <CheckCircle size={14} color="#00FFFF" />
                  <span style={{ fontSize: 10, color: '#00FFFF', fontWeight: 700 }}>Google Places Media</span>
                </div>
              </div>
            ) : (
              <div style={{
                height: 180,
                background: 'rgba(255,255,255,0.02)',
                borderRadius: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px dashed var(--border)'
              }}>
                <ImageIcon size={32} opacity={0.3} />
              </div>
            )}

            {/* Carrossel de fotos miniaturas se houver mais de uma */}
            {selectedPlace.fotos && selectedPlace.fotos.length > 1 && (
              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 6 }}>
                {selectedPlace.fotos.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedPlace(prev => ({ ...prev, fotoAtiva: imgUrl }))}
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 6,
                      border: selectedPlace.fotoAtiva === imgUrl ? '2px solid #00FFFF' : '1px solid rgba(255,255,255,0.1)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      background: 'none',
                      transition: 'all 0.2s',
                      boxShadow: selectedPlace.fotoAtiva === imgUrl ? '0 0 10px rgba(0,255,255,0.4)' : 'none'
                    }}
                  >
                    <img src={imgUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}

            <div>
              <h3 style={{ fontSize: 18, fontWeight: 800, color: '#fff', marginBottom: 4 }}>{selectedPlace.nome}</h3>
              {selectedPlace.nota && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--yellow)', fontSize: 13, fontWeight: 700 }}>
                  <Star size={14} fill="var(--yellow)" /> {selectedPlace.nota.toFixed(1)} / 5.0
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12, color: 'var(--text2)' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <MapPin size={15} color="#00FFFF" style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{selectedPlace.endereco}</span>
              </div>
              {selectedPlace.telefone && (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <Phone size={15} color="#00FFFF" style={{ flexShrink: 0 }} />
                  <span>{selectedPlace.telefone}</span>
                </div>
              )}
            </div>

            <button 
              className="btn btn-primary"
              onClick={handleCadastrarComoTeatro}
              style={{
                width: '100%',
                background: '#00FFFF',
                color: '#000',
                fontWeight: 800,
                boxShadow: '0 0 15px rgba(0, 255, 255, 0.3)',
                border: 'none',
                marginTop: 8
              }}
            >
              <CheckCircle size={15} /> Cadastrar como Teatro
            </button>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--text3)', textAlign: 'center' }}>
            <MapPin size={40} strokeWidth={1} style={{ color: 'rgba(0, 255, 255, 0.2)' }} />
            <span style={{ fontSize: 13 }}>Nenhum local selecionado. Busque acima ou clique em algum marcador no mapa.</span>
          </div>
        )}
      </div>

      {/* MAPA INTERATIVO GENÉRICO */}
      <div style={{ flex: 1, border: '1px solid rgba(0, 255, 255, 0.15)', borderRadius: 20, overflow: 'hidden', position: 'relative' }}>
        {!isMapsLoaded ? (
          <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center', background: '#09090d', color: '#00FFFF' }}>Carregando Maps...</div>
        ) : (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            zoom={zoom}
            center={markerPosition}
            options={{
              styles: MAP_STYLE_DARK,
              disableDefaultUI: false,
              zoomControl: true,
              streetViewControl: true,
              mapTypeControl: false
            }}
            onLoad={m => setMap(m)}
          >
            {/* Marcador da Busca Atual */}
            {selectedPlace && (
              <Marker
                position={markerPosition}
                icon={{
                  url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="%2300FFFF" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
                  scaledSize: new window.google.maps.Size(40, 40)
                }}
                onClick={() => setSelectedPlace(prev => prev)}
              />
            )}

            {/* Marcadores dos Teatros já cadastrados */}
            {teatros.map(t => (
              <Marker
                key={t.id}
                position={{ lat: t.lat, lng: t.lng }}
                icon={{
                  url: 'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="%23FFD700" stroke="%23000" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>',
                  scaledSize: new window.google.maps.Size(32, 32)
                }}
                onClick={() => {
                  setSelectedPlace({
                    id: t.id,
                    nome: t.apelido,
                    endereco: t.endereco,
                    lat: t.lat,
                    lng: t.lng,
                    fotos: t.foto ? [t.foto] : [],
                    fotoAtiva: t.foto || null
                  });
                  setMarkerPosition({ lat: t.lat, lng: t.lng });
                  setZoom(16);
                }}
              />
            ))}
          </GoogleMap>
        )}
      </div>
    </div>
  );
}
