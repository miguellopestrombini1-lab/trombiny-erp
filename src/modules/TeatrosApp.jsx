import React, { useState, useCallback, useRef } from 'react';
import {
  GoogleMap,
  useJsApiLoader,
  Marker,
  InfoWindow,
  DirectionsRenderer,
  Autocomplete,
} from '@react-google-maps/api';
import useStore from '../store/useStore';
import { Plus, X, ExternalLink, Trash2, MapPin, Navigation, Car, Clock, Edit3, ChevronDown, Home } from 'lucide-react';
import ConfirmModal from '../components/shared/ConfirmModal';
import Toast from '../components/shared/Toast';
import { MAPS_API_KEY, CASAS_COORDS, PROFISSIONAIS_CASA2 } from '../config/maps';
import { useRouteInfo } from '../hooks/useRouteInfo';

const LIBRARIES = ['places'];
const MAP_STYLE_DARK = [
  { elementType: 'geometry', stylers: [{ color: '#1a1a2e' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8e8ea0' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2d2d44' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1a1a2e' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3d3d5c' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d0d1a' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
];

export default function TeatrosApp() {
  const { teatros, profissionais, addTeatro, updateTeatro, removeTeatro } = useStore();
  const [editing, setEditing] = useState(null);
  const [selectedTeatro, setSelectedTeatro] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('mapa'); // 'mapa' | 'lista'
  const [directions, setDirections] = useState(null);
  const [rotaAtiva, setRotaAtiva] = useState(null); // { casaId, teatro }
  const mapRef = useRef(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: MAPS_API_KEY,
    libraries: LIBRARIES,
  });

  function handleDeleteRequest(id) {
    setConfirmDeleteId(id);
    setEditing(null);
    setSelectedTeatro(null);
  }

  function handleDeleteConfirm() {
    if (!confirmDeleteId) return;
    const t = teatros.find(x => x.id === confirmDeleteId);
    removeTeatro(confirmDeleteId, 'Exclusão confirmada', 'Operador');
    setConfirmDeleteId(null);
    setToast({ message: `${t?.apelido} removido.`, type: 'success' });
  }

  function calcularRota(casaId, teatro) {
    if (!window.google) return;
    const casa = CASAS_COORDS[casaId];
    const service = new window.google.maps.DirectionsService();
    service.route(
      {
        origin: casa.endereco,
        destination: teatro.endereco,
        travelMode: window.google.maps.TravelMode.DRIVING,
        drivingOptions: {
          departureTime: new Date(),
          trafficModel: window.google.maps.TrafficModel.BEST_GUESS,
        },
      },
      (result, status) => {
        if (status === 'OK') {
          setDirections(result);
          setRotaAtiva({ casaId, teatro });
        }
      }
    );
  }

  function limparRota() {
    setDirections(null);
    setRotaAtiva(null);
  }

  function focusTeatro(t) {
    setSelectedTeatro(t);
    limparRota();
    setActiveTab('mapa');
    if (mapRef.current) {
      mapRef.current.panTo({ lat: t.lat, lng: t.lng });
      mapRef.current.setZoom(15);
    }
  }

  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
  }, []);

  // Centro do mapa: SP
  const mapCenter = { lat: -23.5505, lng: -46.6333 };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', gap: 0 }}>

      {/* Header */}
      <div className="flex-between" style={{ marginBottom: 16, flexShrink: 0 }}>
        <h2 style={{ fontSize: 24, fontWeight: 800 }}>Teatros & Locais</h2>
        <div className="flex-gap">
          {/* Tabs */}
          <div style={{ display: 'flex', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 3 }}>
            {[{ id: 'mapa', label: '🗺️ Mapa' }, { id: 'lista', label: '📋 Lista' }].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '6px 14px', borderRadius: 8, border: 'none',
                  background: activeTab === tab.id ? 'var(--surface2)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--text)' : 'var(--text2)',
                  cursor: 'pointer', fontSize: 12, fontWeight: 600,
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => setEditing('new')}>
            <Plus size={14}/> Novo Local
          </button>
        </div>
      </div>

      {/* TAB: MAPA */}
      {activeTab === 'mapa' && (
        <div style={{ flex: 1, display: 'flex', gap: 16, overflow: 'hidden', minHeight: 0 }}>

          {/* Painel lateral esquerdo */}
          <div style={{
            width: 300, flexShrink: 0, display: 'flex', flexDirection: 'column',
            gap: 10, overflowY: 'auto',
          }}>

            {/* Casas (origens) */}
            <div style={{
              background: 'var(--surface)', border: '1px solid var(--border)',
              borderRadius: 12, padding: 14,
            }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 10 }}>
                Bases de Saída
              </div>
              {Object.entries(CASAS_COORDS).map(([id, casa]) => (
                <div key={id} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 0',
                  borderBottom: id === 'C01' ? '1px solid var(--border)' : 'none',
                }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: casa.cor, boxShadow: `0 0 8px ${casa.cor}`, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700 }}>{casa.nome}</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', lineHeight: 1.4 }}>{casa.endereco}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Teatros */}
            {teatros.map(t => (
              <TeatroCard
                key={t.id}
                teatro={t}
                isSelected={selectedTeatro?.id === t.id}
                rotaAtiva={rotaAtiva}
                onSelect={() => focusTeatro(t)}
                onRota={(casaId) => calcularRota(casaId, t)}
                onLimparRota={limparRota}
                onEdit={() => setEditing(t)}
                onDelete={() => handleDeleteRequest(t.id)}
                profissionais={profissionais}
              />
            ))}

            {teatros.length === 0 && (
              <div style={{ textAlign: 'center', padding: 30, color: 'var(--text3)', fontSize: 13 }}>
                Nenhum teatro cadastrado.<br/>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => setEditing('new')}>
                  <Plus size={12}/> Adicionar
                </button>
              </div>
            )}
          </div>

          {/* Mapa */}
          <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border)', position: 'relative', minHeight: 0 }}>
            {loadError && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12, color: 'var(--text2)', padding: 20 }}>
                <span style={{ fontSize: 40 }}>🗺️</span>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Erro ao carregar o Google Maps.</span>
                <span style={{ fontSize: 13, color: 'var(--text3)', textAlign: 'center', maxWidth: 400, lineHeight: 1.5 }}>
                  Verifique se a chave de API é válida e se as APIs <b>Maps JavaScript, Places e Directions</b> estão ativadas no Google Cloud Console.<br/><br/>
                  Se estiver usando restrição de <b>HTTP referrer</b>, certifique-se de que a origem atual ({window.location.origin}) está permitida.
                </span>
              </div>
            )}

            {!isLoaded && !loadError && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text3)', flexDirection: 'column', gap: 10 }}>
                <div style={{ width: 32, height: 32, border: '3px solid var(--border)', borderTopColor: 'var(--pink)', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                Carregando mapa...
              </div>
            )}

            {isLoaded && !loadError && (
              <GoogleMap
                mapContainerStyle={{ width: '100%', height: '100%' }}
                center={mapCenter}
                zoom={12}
                onLoad={onMapLoad}
                options={{
                  styles: MAP_STYLE_DARK,
                  disableDefaultUI: false,
                  zoomControl: true,
                  streetViewControl: true,
                  fullscreenControl: true,
                  mapTypeControl: false,
                }}
              >
                {/* Marcadores das Casas */}
                {Object.entries(CASAS_COORDS).map(([id, casa]) => (
                  <Marker
                    key={id}
                    position={{ lat: casa.lat, lng: casa.lng }}
                    label={{ text: id === 'C01' ? 'C1' : 'C2', color: '#fff', fontWeight: 'bold', fontSize: '11px' }}
                    icon={{
                      path: window.google.maps.SymbolPath.CIRCLE,
                      scale: 14,
                      fillColor: casa.cor,
                      fillOpacity: 1,
                      strokeColor: '#fff',
                      strokeWeight: 2,
                    }}
                  />
                ))}

                {/* Marcadores dos Teatros */}
                {teatros.map(t => (
                  <Marker
                    key={t.id}
                    position={{ lat: t.lat, lng: t.lng }}
                    onClick={() => focusTeatro(t)}
                    icon={{
                      path: window.google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
                      scale: 7,
                      fillColor: selectedTeatro?.id === t.id ? '#FFD700' : '#FF007F',
                      fillOpacity: 1,
                      strokeColor: '#fff',
                      strokeWeight: 1.5,
                    }}
                  />
                ))}

                {/* InfoWindow do teatro selecionado */}
                {selectedTeatro && !directions && (
                  <InfoWindow
                    position={{ lat: selectedTeatro.lat, lng: selectedTeatro.lng }}
                    onCloseClick={() => setSelectedTeatro(null)}
                  >
                    <div style={{ background: '#1a1a2e', padding: 12, minWidth: 200, color: '#fff', fontFamily: 'Inter, sans-serif' }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{selectedTeatro.apelido}</div>
                      <div style={{ fontSize: 11, color: '#aaa', marginBottom: 10 }}>{selectedTeatro.endereco}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          onClick={() => calcularRota('C01', selectedTeatro)}
                          style={{ flex: 1, padding: '6px 8px', background: 'rgba(255,0,127,0.2)', border: '1px solid rgba(255,0,127,0.4)', borderRadius: 6, color: '#FF007F', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                        >
                          📍 Casa 01
                        </button>
                        <button
                          onClick={() => calcularRota('C02', selectedTeatro)}
                          style={{ flex: 1, padding: '6px 8px', background: 'rgba(0,127,255,0.2)', border: '1px solid rgba(0,127,255,0.4)', borderRadius: 6, color: '#007FFF', fontSize: 11, fontWeight: 700, cursor: 'pointer' }}
                        >
                          📍 Casa 02
                        </button>
                      </div>
                    </div>
                  </InfoWindow>
                )}

                {/* Rota */}
                {directions && (
                  <DirectionsRenderer
                    directions={directions}
                    options={{
                      suppressMarkers: false,
                      polylineOptions: {
                        strokeColor: rotaAtiva?.casaId === 'C01' ? '#FF007F' : '#007FFF',
                        strokeWeight: 4,
                        strokeOpacity: 0.85,
                      },
                    }}
                  />
                )}
              </GoogleMap>
            )}

            {/* Badge rota ativa */}
            {rotaAtiva && directions && (
              <div style={{
                position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)',
                background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)',
                border: `1px solid ${CASAS_COORDS[rotaAtiva.casaId].cor}40`,
                borderRadius: 20, padding: '6px 16px',
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 12, fontWeight: 600, color: CASAS_COORDS[rotaAtiva.casaId].cor,
              }}>
                <Navigation size={12}/>
                {CASAS_COORDS[rotaAtiva.casaId].nome} → {rotaAtiva.teatro.apelido}
                <button onClick={limparRota} style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 0, marginLeft: 4 }}>
                  <X size={12}/>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LISTA */}
      {activeTab === 'lista' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {teatros.map(t => (
              <div key={t.id} style={{
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 16, overflow: 'hidden', transition: 'border-color 0.2s',
              }}>
                <div style={{
                  width: '100%', height: 130,
                  background: t.foto ? 'transparent' : 'linear-gradient(135deg, rgba(255,0,127,0.08), rgba(0,127,255,0.08))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
                }}>
                  {t.foto
                    ? <img src={t.foto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <span style={{ fontSize: 48, opacity: 0.3 }}>🏛️</span>
                  }
                  <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700, color: 'var(--text2)' }}>
                    {t.id}
                  </div>
                  <button onClick={() => setEditing(t)} style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600 }}>
                    <Edit3 size={11}/> Editar
                  </button>
                </div>
                <div style={{ padding: 14 }}>
                  <h4 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{t.apelido}</h4>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 5, marginBottom: 12 }}>
                    <MapPin size={11} color="var(--text3)" style={{ marginTop: 2, flexShrink: 0 }} />
                    <p style={{ fontSize: 11, color: 'var(--text2)', lineHeight: 1.5, margin: 0 }}>{t.endereco}</p>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.endereco)}`} target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 11, color: 'var(--blue)', textDecoration: 'none', fontWeight: 600, padding: '7px 10px', borderRadius: 7, background: 'rgba(0,127,255,0.08)', border: '1px solid rgba(0,127,255,0.2)' }}>
                      <ExternalLink size={11}/> Maps
                    </a>
                    <button onClick={() => focusTeatro(t)} style={{ flex: 1, padding: '7px 10px', borderRadius: 7, background: 'rgba(255,0,127,0.08)', border: '1px solid rgba(255,0,127,0.2)', color: 'var(--pink)', cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                      <Navigation size={11}/> Ver no mapa
                    </button>
                    <button onClick={() => handleDeleteRequest(t.id)} style={{ padding: '7px 10px', borderRadius: 7, background: 'rgba(255,70,70,0.08)', border: '1px solid rgba(255,70,70,0.2)', color: '#ff5050', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                      <Trash2 size={12}/>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modais */}
      {editing && (
        <TeatroModal
          teatro={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSave={data => {
            editing === 'new' ? addTeatro(data) : updateTeatro(data);
            setEditing(null);
            setToast({ message: `${data.apelido} salvo!`, type: 'success' });
          }}
          onDelete={handleDeleteRequest}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message={`Excluir "${teatros.find(x => x.id === confirmDeleteId)?.apelido}"? Esta ação é registrada na auditoria.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

      {toast && <Toast {...toast} onDone={() => setToast(null)} />}
    </div>
  );
}

// ── Card de teatro no painel lateral do mapa ──────────────────
function TeatroCard({ teatro, isSelected, rotaAtiva, onSelect, onRota, onLimparRota, onEdit, onDelete, profissionais }) {
  const [expanded, setExpanded] = useState(false);
  const { routeData: rotaC01, loading: loadC01 } = useRouteInfo(
    expanded ? CASAS_COORDS.C01.endereco : null,
    expanded ? teatro.endereco : null
  );
  const { routeData: rotaC02, loading: loadC02 } = useRouteInfo(
    expanded ? CASAS_COORDS.C02.endereco : null,
    expanded ? teatro.endereco : null
  );

  const profC01 = profissionais.filter(p => !PROFISSIONAIS_CASA2.includes(p.id));
  const profC02 = profissionais.filter(p => PROFISSIONAIS_CASA2.includes(p.id));

  const estaRotando = rotaAtiva?.teatro?.id === teatro.id;

  return (
    <div style={{
      background: isSelected ? 'rgba(255,0,127,0.06)' : 'var(--surface)',
      border: `1px solid ${isSelected ? 'rgba(255,0,127,0.3)' : 'var(--border)'}`,
      borderRadius: 12,
      overflow: 'hidden',
      transition: 'all 0.2s',
    }}>
      {/* Cabeçalho */}
      <div style={{ padding: '12px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }} onClick={onSelect}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{teatro.apelido}</div>
          <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>{teatro.id}</div>
        </div>
        <button
          onClick={e => { e.stopPropagation(); setExpanded(!expanded); }}
          style={{ background: 'none', border: 'none', color: 'var(--text3)', cursor: 'pointer', padding: 4, display: 'flex' }}
        >
          <ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }} />
        </button>
      </div>

      {/* Detalhes expandidos */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>

          {/* Rota C01 */}
          <RouteInfoCard
            casaId="C01"
            casa={CASAS_COORDS.C01}
            routeData={rotaC01}
            loading={loadC01}
            profissionais={profC01}
            isActive={rotaAtiva?.casaId === 'C01' && estaRotando}
            onShowRoute={() => estaRotando && rotaAtiva?.casaId === 'C01' ? onLimparRota() : onRota('C01')}
          />

          {/* Rota C02 */}
          <RouteInfoCard
            casaId="C02"
            casa={CASAS_COORDS.C02}
            routeData={rotaC02}
            loading={loadC02}
            profissionais={profC02}
            isActive={rotaAtiva?.casaId === 'C02' && estaRotando}
            onShowRoute={() => estaRotando && rotaAtiva?.casaId === 'C02' ? onLimparRota() : onRota('C02')}
          />

          {/* Ações */}
          <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
            <button onClick={onEdit} style={{ flex: 1, padding: '7px 10px', borderRadius: 8, background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text2)', cursor: 'pointer', fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Edit3 size={11}/> Editar
            </button>
            <button onClick={onDelete} style={{ padding: '7px 10px', borderRadius: 8, background: 'rgba(255,70,70,0.08)', border: '1px solid rgba(255,70,70,0.2)', color: '#ff5050', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <Trash2 size={12}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Card de rota (C01 ou C02) ─────────────────────────────────
function RouteInfoCard({ casaId, casa, routeData, loading, profissionais, isActive, onShowRoute }) {
  return (
    <div style={{
      background: isActive ? `${casa.cor}12` : 'rgba(255,255,255,0.02)',
      border: `1px solid ${isActive ? `${casa.cor}40` : 'var(--border)'}`,
      borderRadius: 10, padding: 10,
      transition: 'all 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: casa.cor, boxShadow: `0 0 6px ${casa.cor}` }} />
        <span style={{ fontSize: 12, fontWeight: 700, color: casa.cor }}>{casa.nome}</span>
      </div>

      {/* Profissionais desta casa */}
      {profissionais.length > 0 && (
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
          {profissionais.map(p => (
            <span key={p.id} style={{
              fontSize: 10, fontWeight: 600,
              background: `${p.cor}18`, border: `1px solid ${p.cor}30`,
              color: p.cor, padding: '2px 7px', borderRadius: 10,
            }}>
              {p.nome}
            </span>
          ))}
        </div>
      )}

      {/* Dados da rota */}
      {loading && (
        <div style={{ fontSize: 11, color: 'var(--text3)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 10, height: 10, border: '2px solid var(--border)', borderTopColor: casa.cor, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
          Calculando com trânsito...
        </div>
      )}

      {routeData && !loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Clock size={11} color="var(--text3)" />
              <span style={{ fontSize: 12, fontWeight: 700 }}>{routeData.duracao}</span>
              {routeData.duracao !== routeData.duracaoSemTrafico && (
                <span style={{ fontSize: 10, color: '#FFD700' }}>com trânsito</span>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text3)' }}>{routeData.distancia}</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Car size={11} color="var(--text3)" />
            <span style={{ fontSize: 11, color: 'var(--text2)' }}>
              Uber estimado: <strong style={{ color: 'var(--green)' }}>R$ {routeData.uberMin}–{routeData.uberMax}</strong>
            </span>
          </div>
        </div>
      )}

      <button
        onClick={onShowRoute}
        style={{
          marginTop: 8, width: '100%', padding: '6px 10px',
          borderRadius: 7, border: `1px solid ${casa.cor}40`,
          background: isActive ? `${casa.cor}20` : 'transparent',
          color: casa.cor, cursor: 'pointer', fontSize: 11, fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
          transition: 'all 0.15s',
        }}
      >
        <Navigation size={11}/>
        {isActive ? 'Limpar rota' : 'Ver rota no mapa'}
      </button>
    </div>
  );
}

// ── Modal de edição/criação de teatro ─────────────────────────
function TeatroModal({ teatro, onClose, onSave, onDelete }) {
  const [f, setF] = useState({
    id: teatro?.id || '',
    apelido: teatro?.apelido || '',
    endereco: teatro?.endereco || '',
    lat: teatro?.lat || -23.5505,
    lng: teatro?.lng || -46.6333,
    foto: teatro?.foto || null,
  });
  const [autocomplete, setAutocomplete] = useState(null);

  React.useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  // Quando usuário seleciona um lugar no autocomplete
  function onPlaceChanged() {
    if (!autocomplete) return;
    const place = autocomplete.getPlace();
    if (!place.geometry) return;
    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();
    const endereco = place.formatted_address || f.endereco;
    setF(p => ({ ...p, endereco, lat, lng }));
  }

  function save() {
    if (!f.id.trim() || !f.apelido.trim() || !f.endereco.trim()) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }
    onSave({ ...f, id: f.id.toUpperCase().replace(/\s/g, '') });
  }

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto: ev.target.result }));
    reader.readAsDataURL(file);
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{teatro ? 'Editar Local' : 'Novo Local'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Sigla (ID) *</label>
              <input className="form-input" value={f.id} placeholder="Ex: TAL"
                onChange={e => setF(p => ({ ...p, id: e.target.value.toUpperCase() }))}
                disabled={!!teatro} style={teatro ? { opacity: 0.5 } : {}} />
            </div>
            <div className="form-group">
              <label className="form-label">Apelido *</label>
              <input className="form-input" value={f.apelido} placeholder="Ex: Teatro Alfa"
                onChange={e => setF(p => ({ ...p, apelido: e.target.value }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Endereço Completo * <span style={{ color: 'var(--text3)', fontSize: 10, textTransform: 'none' }}>(busque pelo Places — lat/lng preenchidos automaticamente)</span></label>
            {window.google ? (
              <Autocomplete
                onLoad={setAutocomplete}
                onPlaceChanged={onPlaceChanged}
                options={{ componentRestrictions: { country: 'br' }, fields: ['formatted_address', 'geometry'] }}
              >
                <input
                  className="form-input"
                  value={f.endereco}
                  placeholder="Digite o endereço e selecione na lista"
                  onChange={e => setF(p => ({ ...p, endereco: e.target.value }))}
                />
              </Autocomplete>
            ) : (
              <input className="form-input" value={f.endereco}
                placeholder="Rua, número - Bairro, São Paulo - SP"
                onChange={e => setF(p => ({ ...p, endereco: e.target.value }))} />
            )}
            {f.lat !== -23.5505 && (
              <div style={{ fontSize: 10, color: 'var(--green)', marginTop: 4 }}>
                ✅ Coordenadas: {f.lat.toFixed(5)}, {f.lng.toFixed(5)}
              </div>
            )}
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Latitude</label>
              <input className="form-input" type="number" step="0.0001" value={f.lat}
                onChange={e => setF(p => ({ ...p, lat: parseFloat(e.target.value) }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Longitude</label>
              <input className="form-input" type="number" step="0.0001" value={f.lng}
                onChange={e => setF(p => ({ ...p, lng: parseFloat(e.target.value) }))} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Foto da Fachada</label>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', gap: 6 }}>
              📷 Upload
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
            </label>
            {f.foto && <img src={f.foto} alt="" style={{ marginTop: 8, maxWidth: '100%', maxHeight: 140, borderRadius: 8, objectFit: 'cover', display: 'block' }} />}
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          {teatro ? (
            <button className="btn btn-danger" onClick={() => { onDelete(teatro.id); onClose(); }}>
              <Trash2 size={14}/> Excluir
            </button>
          ) : <div />}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>
              {teatro ? 'Salvar Alterações' : 'Adicionar Local'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
