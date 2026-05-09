import React, { useState } from 'react';
import useStore from '../store/useStore';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

const INITIAL_WIDGETS = [
  { id: 'w-stats', type: 'stats' },
  { id: 'w-nextshow', type: 'nextshow' },
  { id: 'w-alerts', type: 'alerts' }
];

function SortableItem({ id, editMode, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 1,
    position: 'relative'
  };

  return (
    <div ref={setNodeRef} style={style} className="card">
      {editMode && (
        <div
          {...attributes}
          {...listeners}
          style={{ position: 'absolute', top: 10, right: 10, cursor: 'grab', color: 'var(--text3)', padding: 4 }}
        >
          <GripVertical size={16} />
        </div>
      )}
      {children}
    </div>
  );
}

export default function DashboardGrid({ editMode }) {
  const [items, setItems] = useState(INITIAL_WIDGETS);
  const { equipamentos, shows } = useStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event) {
    const { active, over } = event;
    if (!over) return; // ✅ Guard: over é null quando solto fora de área válida
    if (active.id !== over.id) {
      setItems((items) => {
        const oldIndex = items.findIndex(i => i.id === active.id);
        const newIndex = items.findIndex(i => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  // --- Widget Renderers ---
  const renderWidget = (type) => {
    switch (type) {
      case 'stats': {
        const total = equipamentos.length;
        const c01 = equipamentos.filter(e => e.localizacao_atual === 'C01').length;
        const c02 = equipamentos.filter(e => e.localizacao_atual === 'C02').length;
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Visão Geral de Equipamentos</h3>
            <div style={{ display: 'flex', gap: 20 }}>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--pink)' }}>{total}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>TOTAL</div></div>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--pink)' }}>{c01}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>CASA 01</div></div>
              <div><div style={{ fontSize: 32, fontWeight: 800, color: 'var(--blue)' }}>{c02}</div><div style={{ fontSize: 10, color: 'var(--text3)' }}>CASA 02</div></div>
            </div>
          </div>
        );
      }
      case 'nextshow': {
        const next = shows.filter(s => s.status === 'Agendado').sort((a, b) => new Date(a.data_inicio) - new Date(b.data_inicio))[0];
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Próximo Show</h3>
            {next ? (
              <div>
                <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--yellow)' }}>{next.nome}</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 8 }}>{new Date(next.data_inicio).toLocaleString('pt-BR')}</div>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>Nenhum show agendado.</div>
            )}
          </div>
        );
      }
      case 'alerts': {
        const bad = equipamentos.filter(e => e.status_saude === '🔴');
        return (
          <div>
            <h3 style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Alertas Críticos</h3>
            {bad.length > 0 ? (
              <div style={{ color: '#ff5050', fontSize: 24, fontWeight: 700 }}>{bad.length} itens danificados</div>
            ) : (
              <div style={{ fontSize: 13, color: 'var(--green)' }}>Todos os equipamentos operantes.</div>
            )}
          </div>
        );
      }
      default: return null;
    }
  };

  return (
    <div>
      <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 24 }}>Dashboard</h2>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items} strategy={rectSortingStrategy}>
          <div className="dashboard-grid">
            {items.map((item) => (
              <SortableItem key={item.id} id={item.id} editMode={editMode}>
                {renderWidget(item.type)}
              </SortableItem>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
