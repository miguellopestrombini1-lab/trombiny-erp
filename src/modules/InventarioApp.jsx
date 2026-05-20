import React, { useState } from 'react';
import useStore from '../store/useStore';
import { 
  Folder, FolderOpen, Package, Plus, Search, Grid, List, MapPin, Edit3, X, AlertCircle, Camera, CheckCircle2, ChevronRight,
  Aperture, Layers, Disc, Battery, Sun, Mic, Tv, Zap, HardDrive
} from 'lucide-react';
import { DndContext, useDraggable, useDroppable, DragOverlay, closestCenter, useSensors, useSensor, MouseSensor, TouchSensor } from '@dnd-kit/core';
import ConfirmModal from '../components/shared/ConfirmModal';

export function getEquipCategoryIcon(categoria, size = 24) {
  const normCat = (categoria || '').trim().toLowerCase();
  switch (normCat) {
    
    case 'câmera':
    case 'camera':
      return <Camera size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 255, 255, 0.7))' }} color="#00FFFF" />;
    case 'lente':
      return <Aperture size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 0, 127, 0.7))' }} color="#FF007F" />;
    case 'tripé':
    case 'tripe':
      return <Layers size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(57, 255, 20, 0.7))' }} color="#39FF14" />;
    case 'memória':
    case 'memoria':
      return <HardDrive size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 127, 255, 0.7))' }} color="#007FFF" />;
    case 'bateria':
      return <Battery size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 215, 0, 0.7))' }} color="#FFD700" />;
    case 'iluminação':
    case 'iluminacao':
      return <Sun size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 136, 0, 0.7))' }} color="#FF8800" />;
    case 'áudio':
    case 'audio':
      return <Mic size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(153, 0, 255, 0.7))' }} color="#9900FF" />;
    case 'gravador':
      return <Disc size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 85, 0, 0.7))' }} color="#FF5500" />;
    case 'fone':
    case 'fones':
      return <Headphones size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 255, 127, 0.7))' }} color="#00FF7F" />;
    case 'monitor':
      return <Tv size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(0, 168, 255, 0.7))' }} color="#00A8FF" />;
    case 'cabo':
    case 'cabos':
      return <Zap size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 0, 0.7))' }} color="#FFFF00" />;
  default:
      return <Package size={size} style={{ filter: 'drop-shadow(0 0 4px rgba(168, 128, 255, 0.7))' }} color="#A880FF" />;
  }
}

// Badge de Saúde dos Equipamentos
function HealthBadge({ status, compact = false }) {
  const colors = {
    '🟢': 'var(--green)',
    '🟡': 'var(--yellow)',
    '🔴': 'var(--red)',
  };
  const labels = {
    '🟢': 'Excelente',
    '🟡': 'Avaria Leve',
    '🔴': 'Manutenção',
  };
  
  if (compact) {
    return <span style={{ color: colors[status] || 'var(--text)' }}>{status}</span>;
  }
  
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <span style={{ color: colors[status] || 'var(--text)' }}>{status}</span>
      <span style={{ fontSize: 12, fontWeight: 600 }}>{labels[status] || status}</span>
    </span>
  );
}

// Componente do Item do Equipamento (Draggable com clique prolongado / long press e clique simples para editar)
function DraggableEquip({ equip, viewMode, onClick, onEdit }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: equip.id,
    data: equip
  });

  const style = {
    opacity: isDragging ? 0.4 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
    border: isDragging ? '2px dashed var(--pink)' : '1px solid var(--border)',
    boxShadow: isDragging ? '0 0 15px rgba(255, 61, 139, 0.4)' : 'none',
    borderRadius: 8,
    background: 'var(--surface)',
    padding: viewMode === 'list' || viewMode === 'details' ? 8 : 12,
    display: 'flex',
    flexDirection: viewMode === 'list' || viewMode === 'details' ? 'row' : 'column',
    alignItems: viewMode === 'list' || viewMode === 'details' ? 'center' : 'flex-start',
    gap: 8,
    position: 'relative',
    minWidth: 0,
    userSelect: 'none',
    transition: 'border 0.2s, box-shadow 0.2s'
  };

  if (viewMode === 'list') {
    return (
      <div 
        ref={setNodeRef} 
        style={style} 
        {...listeners} 
        {...attributes} 
        onClick={(e) => {
          if (!isDragging) {
            e.stopPropagation();
            onClick();
          }
        }}
        title="Clique e segure por um momento para arrastar, ou clique rápido para editar"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22 }}>
          {getEquipCategoryIcon(equip.categoria, 16)}
        </div>
        <div style={{ fontSize: 14 }}>{equip.status_saude}</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{equip.nome_modelo}</div>
        </div>
        <div style={{ fontSize: 10, color: 'var(--text3)' }}>{equip.id}</div>
        {isDragging && (
          <span style={{ fontSize: 10, color: 'var(--pink)', fontWeight: 700, marginLeft: 8 }}>ARRASANDO...</span>
        )}
      </div>
    );
  }

  let iconSize = 24;
  let fontSize = 12;
  if (viewMode === 'grid-md') { iconSize = 36; fontSize = 13; }
  if (viewMode === 'grid-lg') { iconSize = 48; fontSize = 14; }

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...listeners} 
      {...attributes} 
      onClick={(e) => {
        if (!isDragging) {
          e.stopPropagation();
          onClick();
        }
      }}
      className="equip-card"
      title="Clique e segure por um momento para arrastar, ou clique rápido para editar"
    >
       <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
         <span style={{ fontSize: 14 }}>{equip.status_saude}</span>
         {equip.status_saude !== '🟢' && <AlertCircle size={14} color="var(--yellow)" />}
       </div>
       <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', padding: '10px 0' }}>
         {equip.foto_real ? (
           <img src={equip.foto_real} style={{ width: iconSize*2, height: iconSize*2, objectFit: 'cover', borderRadius: 8 }} />
         ) : (
           getEquipCategoryIcon(equip.categoria, iconSize)
         )}
       </div>
       <div style={{ width: '100%' }}>
         <div style={{ fontWeight: 600, fontSize, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'center' }}>{equip.nome_modelo}</div>
         <div style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center', marginTop: 4 }}>{equip.id}</div>
       </div>
       <button 
         className="btn btn-ghost btn-icon" 
         style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, opacity: 1, background: 'rgba(0,0,0,0.4)', borderRadius: '50%' }} 
         onClick={(e) => { 
           e.stopPropagation(); 
           onEdit(equip.id); 
         }}
         title="Editar Equipamento"
       >
         <Edit3 size={12} color="#fff"/>
       </button>
    </div>
  );
}

// Pasta lateral Droppable para Locais
function DroppableFolder({ local, activeCategory, setCategory }) {
  const { isOver, setNodeRef } = useDroppable({
    id: local.id,
    data: local
  });

  const isActive = activeCategory === local.id;

  return (
    <div 
      ref={setNodeRef}
      onClick={() => setCategory(local.id)}
      style={{
        padding: '8px 12px', borderRadius: 6, cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 8,
        background: isOver ? 'rgba(255,255,255,0.1)' : (isActive ? `${local.cor}18` : 'transparent'),
        color: isActive ? '#fff' : 'var(--text2)',
        fontWeight: isActive ? 700 : 400,
        border: isOver ? `1px solid ${local.cor}` : (isActive ? `1px solid ${local.cor}66` : '1px solid transparent'),
        boxShadow: isActive ? `0 0 10px ${local.cor}25` : 'none',
        transition: 'all 0.15s'
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: '50%', background: local.cor, boxShadow: `0 0 8px ${local.cor}` }}></div>
      <span style={{ flex: 1 }}>{local.nome}</span>
    </div>
  );
}

export default function InventarioApp({ editMode }) {
  const { equipamentos, locaisSaida, moverEquipamento, shows } = useStore();
  const [viewMode, setViewMode] = useState('grid-md'); // list, grid-sm, grid-md, grid-lg, details
  const [activeCategory, setActiveCategory] = useState('todos'); // categorias, locais ou 'show'
  const [search, setSearch] = useState('');
  const [activeDragItem, setActiveDragItem] = useState(null);
  const [editingEq, setEditingEq] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Derivando shows futuros
  const futuros = shows.filter(s => new Date(s.data_inicio) > new Date(Date.now() - 86400000));
  const showsComEqs = futuros.filter(s => s.equipamentos && s.equipamentos.length > 0);

  // Sensores para não bloquear cliques puros (segurar por 250ms ativa o drag, clique simples apenas abre o editor)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } })
  );

  function handleDragStart(e) {
    setActiveDragItem(e.active.data.current);
  }

  function handleDragEnd(e) {
    setActiveDragItem(null);
    const { active, over } = e;
    if (!over) return;
    
    // Verifica se over é um local de saída
    const destinoId = over.id;
    const destinoLocal = locaisSaida.find(l => l.id === destinoId);
    
    if (destinoLocal) {
      if (active.data.current.localizacao_atual !== destinoId) {
        moverEquipamento(active.id, destinoId, 'Movido via Drag and Drop');
      }
    }
  }

  // Filtragem
  let filtered = equipamentos;
  if (search) {
    filtered = filtered.filter(e => e.nome_modelo.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase()));
  }

  if (activeCategory !== 'todos') {
    if (activeCategory === 'show') {
       // Aba "Em Show" - Equipamentos associados a shows futuros (será renderizada por dia/show abaixo)
    } else {
       // Pode ser um local de saída ou uma categoria (Áudio, Câmera, etc)
       const isLocal = locaisSaida.find(l => l.id === activeCategory);
       if (isLocal) {
         filtered = filtered.filter(e => e.localizacao_atual === activeCategory);
       } else {
         filtered = filtered.filter(e => e.categoria === activeCategory || activeCategory.includes(e.categoria)); // Simplificação
       }
    }
  }

  // Categorias fixas
  const catFixas = [
    { id: 'Câmera', label: 'Câmeras', icon: getEquipCategoryIcon('Câmera', 16) },
    { id: 'Lente', label: 'Lentes', icon: getEquipCategoryIcon('Lente', 16) },
    { id: 'Tripé', label: 'Tripés', icon: getEquipCategoryIcon('Tripé', 16) },
    { id: 'Áudio', label: 'Áudio', icon: getEquipCategoryIcon('Áudio', 16) },
    { id: 'Gravador', label: 'Gravadores', icon: getEquipCategoryIcon('Gravador', 16) },
    { id: 'Fone', label: 'Fones', icon: getEquipCategoryIcon('Fone', 16) },
    { id: 'Memória', label: 'Energia & Memória', icon: getEquipCategoryIcon('Memória', 16) },
    { id: 'Cabo', label: 'Acessórios e Cabos', icon: getEquipCategoryIcon('Cabo', 16) },
  ];

  // Map viewMode to grid style
  const gridStyle = {
    display: 'grid',
    gap: 16,
    padding: 10,
    gridTemplateColumns: 
      viewMode === 'list' ? '1fr' :
      viewMode === 'grid-sm' ? 'repeat(auto-fill, minmax(100px, 1fr))' :
      viewMode === 'grid-md' ? 'repeat(auto-fill, minmax(140px, 1fr))' :
      'repeat(auto-fill, minmax(200px, 1fr))'
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd} collisionDetection={closestCenter} sensors={sensors}>
      <div style={{ display: 'flex', height: '100%', background: 'var(--bg)' }}>
        
        {/* SIDEBAR ESQUERDA - PASTAS E LOCAIS */}
        <div style={{ width: 240, borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--surface)' }}>
           <div style={{ padding: 20, borderBottom: '1px solid var(--border)' }}>
             <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text3)' }}>EXPLORADOR</h3>
           </div>
           <div style={{ padding: 10, flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
             
             <div 
               onClick={() => setActiveCategory('todos')}
               style={{ 
                 padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                 background: activeCategory === 'todos' ? 'rgba(0, 255, 255, 0.08)' : 'transparent', 
                 color: activeCategory === 'todos' ? '#00FFFF' : 'var(--text2)', 
                 fontWeight: activeCategory === 'todos' ? 700 : 400,
                 border: activeCategory === 'todos' ? '1px solid rgba(0, 255, 255, 0.3)' : '1px solid transparent',
                 boxShadow: activeCategory === 'todos' ? '0 0 10px rgba(0, 255, 255, 0.15)' : 'none',
                 transition: 'all 0.15s'
               }}
             >
               <Package size={16} color={activeCategory === 'todos' ? '#00FFFF' : 'var(--text3)'} /> Todos os Equipamentos
             </div>

             <div 
               onClick={() => setActiveCategory('show')}
               style={{ 
                 padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                 background: activeCategory === 'show' ? 'rgba(255, 0, 127, 0.08)' : 'transparent', 
                 color: activeCategory === 'show' ? 'var(--pink)' : 'var(--text2)', 
                 fontWeight: activeCategory === 'show' ? 700 : 400,
                 border: activeCategory === 'show' ? '1px solid rgba(255, 0, 127, 0.3)' : '1px solid transparent',
                 boxShadow: activeCategory === 'show' ? '0 0 10px rgba(255, 0, 127, 0.15)' : 'none',
                 transition: 'all 0.15s'
               }}
             >
               <CheckCircle2 size={16} color="var(--pink)"/> 
               <span style={{ color: activeCategory === 'show' ? 'var(--pink)' : 'var(--text2)' }}>Em Show (Reservados)</span>
             </div>

             <div style={{ marginTop: 16, marginBottom: 8, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase' }}>Locais (Arraste para Mover)</div>
             {locaisSaida.map(l => (
               <DroppableFolder key={l.id} local={l} activeCategory={activeCategory} setCategory={setActiveCategory} />
             ))}

             <div style={{ marginTop: 16, marginBottom: 8, paddingLeft: 12, fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase' }}>Categorias</div>
             {catFixas.map(c => {
               const isActive = activeCategory === c.id;
               const glowColor = c.id === 'Câmera' ? '#00FFFF' :
                                 c.id === 'Lente' ? '#FF007F' :
                                 c.id === 'Tripé' ? '#39FF14' :
                                 c.id === 'Memória' ? '#007FFF' :
                                 c.id === 'Gravador' || c.id === 'Microfone' ? '#9900FF' :
                                 c.id === 'Cabo' ? '#FFFF00' : '#A880FF';
               return (
                 <div 
                   key={c.id}
                   onClick={() => setActiveCategory(c.id)}
                   style={{ 
                     padding: '8px 12px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, 
                     background: isActive ? `${glowColor}15` : 'transparent', 
                     color: isActive ? '#fff' : 'var(--text2)', 
                     fontWeight: isActive ? 700 : 400,
                     border: isActive ? `1px solid ${glowColor}50` : '1px solid transparent',
                     boxShadow: isActive ? `0 0 10px ${glowColor}30` : 'none',
                     transition: 'all 0.15s'
                   }}
                 >
                   {c.icon} {c.label}
                 </div>
               );
             })}

           </div>
        </div>

        {/* PAINEL PRINCIPAL */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
           
           {/* TOOLBAR */}
           <div style={{ display: 'flex', alignItems: 'center', padding: '12px 20px', borderBottom: '1px solid var(--border)', gap: 16 }}>
             
             <div className="search-box" style={{ width: 300 }}>
                <Search size={14} color="var(--text3)" />
                <input placeholder="Pesquisar ID, nome..." value={search} onChange={e => setSearch(e.target.value)} />
                {search && <X size={12} style={{cursor:'pointer'}} onClick={() => setSearch('')}/>}
             </div>

             <div style={{ flex: 1 }}></div>

             <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 4 }}>
               {[
                 { id: 'list', icon: <List size={14}/>, title: 'Lista' },
                 { id: 'grid-sm', icon: <Grid size={12}/>, title: 'Ícones Pequenos' },
                 { id: 'grid-md', icon: <Grid size={16}/>, title: 'Ícones Médios' },
                 { id: 'grid-lg', icon: <Grid size={20}/>, title: 'Ícones Grandes' },
               ].map(m => (
                 <button 
                   key={m.id}
                   className={`btn btn-icon ${viewMode === m.id ? 'btn-secondary' : 'btn-ghost'}`}
                   style={{ width: 32, height: 32, borderRadius: 6 }}
                   onClick={() => setViewMode(m.id)}
                   title={m.title}
                 >
                   {m.icon}
                 </button>
               ))}
             </div>

             <button className="btn btn-primary" onClick={() => setEditingEq('new')}>
               <Plus size={14} /> Cadastrar Equipamento
             </button>

           </div>

           {/* LISTA */}
           <div style={{ flex: 1, overflowY: 'auto' }}>
              {activeCategory === 'show' ? (
                 <div style={{ display: 'flex', flexDirection: 'column', gap: 24, padding: 20 }}>
                    <div style={{ color: 'var(--text2)', fontSize: 13, marginBottom: -10 }}>
                      Exibindo equipamentos reservados em shows (por dia).
                    </div>
                    {(() => {
                      const hojeZero = new Date();
                      hojeZero.setHours(0,0,0,0);
                      const showsDoDiaEmDiante = shows.filter(s => new Date(s.data_inicio) >= hojeZero && s.equipamentos && s.equipamentos.length > 0);
                      
                      const diasMap = {};
                      showsDoDiaEmDiante.forEach(s => {
                        const dataStr = new Date(s.data_inicio).toLocaleDateString('pt-BR');
                        if (!diasMap[dataStr]) diasMap[dataStr] = [];
                        diasMap[dataStr].push(s);
                      });
                      
                      const diasOrdenados = Object.keys(diasMap).sort((a, b) => {
                        const [da, ma, aa] = a.split('/').map(Number);
                        const [db, mb, ab] = b.split('/').map(Number);
                        return new Date(aa, ma - 1, da) - new Date(ab, mb - 1, db);
                      });
                      
                      if (diasOrdenados.length === 0) {
                        return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum equipamento em show reservado para hoje ou datas futuras.</div>;
                      }
                      
                      return diasOrdenados.map(diaStr => {
                        const showsDoDia = diasMap[diaStr];
                        const eqIdsNoDia = [...new Set(showsDoDia.flatMap(s => s.equipamentos))];
                        const eqsNoDia = eqIdsNoDia.map(eid => equipamentos.find(e => e.id === eid)).filter(Boolean);
                        
                        const porCategoria = eqsNoDia.reduce((acc, eq) => {
                          const cat = eq.categoria || 'Outros';
                          acc[cat] = acc[cat] || [];
                          acc[cat].push(eq);
                          return acc;
                        }, {});
                        
                        return (
                          <div key={diaStr} className="card" style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'var(--border)' }}>
                            <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--pink)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                              <CheckCircle2 size={16} /> 📅 {diaStr}
                            </h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                              {Object.entries(porCategoria).map(([cat, eqs]) => (
                                <div key={cat}>
                                  <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', marginBottom: 8 }}>
                                    {cat} ({eqs.length})
                                  </div>
                                  <div style={gridStyle}>
                                    {eqs.map(eq => (
                                      <DraggableEquip 
                                        key={eq.id} 
                                        equip={eq} 
                                        viewMode={viewMode} 
                                        onClick={() => setEditingEq(eq.id)} 
                                        onEdit={(id) => setEditingEq(id)} 
                                      />
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      });
                    })()}
                 </div>
              ) : filtered.length === 0 ? (
                 <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>Nenhum equipamento encontrado.</div>
              ) : (
                 <div style={gridStyle}>
                   {filtered.map(eq => (
                      <DraggableEquip key={eq.id} equip={eq} viewMode={viewMode} onClick={() => setEditingEq(eq.id)} onEdit={(id) => setEditingEq(id)} />
                   ))}
                 </div>
              )}
           </div>

        </div>
      </div>
      
      {/* DRAG OVERLAY */}
      <DragOverlay dropAnimation={null}>
        {activeDragItem ? (
          <div style={{ background: 'var(--blue)', color: '#fff', padding: '8px 16px', borderRadius: 8, fontWeight: 700, boxShadow: '0 4px 12px rgba(0,0,0,0.5)' }}>
            Mover {activeDragItem.id}
          </div>
        ) : null}
      </DragOverlay>

      {/* MODALS */}
      {editingEq && (
        <EquipModal
          equipId={editingEq === 'new' ? null : editingEq}
          onClose={() => setEditingEq(null)}
          onDelete={(id) => setConfirmDeleteId(id)}
        />
      )}

      {confirmDeleteId && (
        <ConfirmModal
          message="Tem certeza que deseja excluir este equipamento?"
          onConfirm={() => {
            useStore.getState().removeEquipamento?.(confirmDeleteId, 'Removido pelo operador', 'Operador');
            setConfirmDeleteId(null);
            setEditingEq(null);
          }}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}

    </DndContext>
  );
}

// ── Modal de Cadastro/Edição ──
function EquipModal({ equipId, onClose, onDelete }) {
  const { equipamentos, addEquipamento, updateEquipamento, locaisSaida } = useStore();
  const eq = equipId ? equipamentos.find(e => e.id === equipId) : null;

  const [f, setF] = useState({
    id: eq?.id || '',
    nome_modelo: eq?.nome_modelo || '',
    categoria: eq?.categoria || 'Câmera',
    status_saude: eq?.status_saude || '🟢',
    localizacao_atual: eq?.localizacao_atual || (locaisSaida[0]?.id || 'C01'),
    descricao_dano: eq?.descricao_dano || '',
    foto_real: eq?.foto_real || null,
  });

  function handleFoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setF(p => ({ ...p, foto_real: ev.target.result }));
    reader.readAsDataURL(file);
  }

  function save() {
    if (!f.id.trim() || !f.nome_modelo.trim()) return alert('Preencha ID e Nome');
    if (eq) {
      if (f.id !== eq.id && equipamentos.find(x => x.id === f.id)) return alert('Este ID já existe!');
      updateEquipamento({ ...eq, ...f }, eq.id);
    } else {
      if (equipamentos.find(x => x.id === f.id)) return alert('ID já existe!');
      addEquipamento({ ...f });
    }
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{eq ? 'Editar Equipamento' : 'Novo Equipamento'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
             <div style={{ width: 64, height: 64, borderRadius: 8, background: 'var(--surface2)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {f.foto_real ? <img src={f.foto_real} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}} /> : getEquipCategoryIcon(f.categoria, 32)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', width: 'fit-content' }}>
                <Camera size={14} /> Foto
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFoto} />
              </label>
              {f.foto_real && (
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)', width: 'fit-content', padding: 0 }} onClick={() => setF(p => ({...p, foto_real: null}))}>
                  Remover Foto
                </button>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Código (ID) *</label>
              <input className="form-input" value={f.id} onChange={e=>setF(p=>({...p,id:e.target.value.toUpperCase()}))} />
            </div>
            <div className="form-group">
              <label className="form-label">Modelo *</label>
              <input className="form-input" value={f.nome_modelo} onChange={e=>setF(p=>({...p,nome_modelo:e.target.value}))} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Categoria</label>
              <select className="form-input" value={f.categoria} onChange={e=>setF(p=>({...p,categoria:e.target.value}))}>
                <option value="Câmera">Câmera</option>
                <option value="Lente">Lente</option>
                <option value="Tripé">Tripé</option>
                <option value="Gravador">Gravador</option>
                <option value="Microfone">Microfone</option>
                <option value="Memória">Memória</option>
                <option value="Bateria">Bateria</option>
                <option value="Cabo">Cabo</option>
                <option value="Iluminação">Iluminação</option>
                <option value="Monitor">Monitor</option>
                <option value="Acessório">Acessório</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Local Inicial</label>
              <select className="form-input" value={f.localizacao_atual} disabled={!!eq} onChange={e=>setF(p=>({...p,localizacao_atual:e.target.value}))}>
                {locaisSaida.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
             <label className="form-label">Saúde</label>
             <div style={{ display: 'flex', gap: 10 }}>
               {['🟢','🟡','🔴'].map(s => (
                  <button key={s} className={`btn ${f.status_saude === s ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setF(p => ({...p, status_saude: s}))}>
                    <HealthBadge status={s} />
                  </button>
               ))}
             </div>
          </div>
          <div className="form-group">
            <label className="form-label">Observações / Avarias</label>
            <textarea className="form-input" style={{ minHeight: 60, resize: 'vertical' }} value={f.descricao_dano || ''} onChange={e=>setF(p=>({...p,descricao_dano:e.target.value}))} placeholder="Anotações sobre riscos, botões frouxos, itens ausentes..." />
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: eq ? 'space-between' : 'flex-end' }}>
          {eq && <button className="btn btn-ghost" style={{color:'var(--red)'}} onClick={()=>onDelete(eq.id)}>Excluir</button>}
          <div className="flex-gap">
            <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
