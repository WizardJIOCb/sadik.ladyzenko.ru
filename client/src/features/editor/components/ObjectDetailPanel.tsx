import { useState } from 'react';
import { useEditorStore, OBJECT_TYPE_LABELS } from '../stores/editor-store';
import { apiFetch } from '../../../lib/api';
import type { PlanObject } from '@sadik/shared';

export function ObjectDetailPanel() {
  const selectedObject = useEditorStore((s) => s.getSelectedObject());
  const updateObject = useEditorStore((s) => s.updateObject);
  const removeObject = useEditorStore((s) => s.removeObject);
  const plan = useEditorStore((s) => s.plan);

  if (!selectedObject || !plan) {
    return (
      <div className="w-64 bg-surface border-l border-border p-4 shrink-0">
        <p className="text-sm text-muted-text">Выберите объект для просмотра свойств</p>
      </div>
    );
  }

  return (
    <ObjectCard
      key={selectedObject.id}
      object={selectedObject}
      planId={plan.id}
      onUpdate={updateObject}
      onDelete={removeObject}
    />
  );
}

function ObjectCard({
  object,
  planId,
  onUpdate,
  onDelete,
}: {
  object: PlanObject;
  planId: string;
  onUpdate: (id: string, partial: Partial<PlanObject>) => void;
  onDelete: (id: string) => void;
}) {
  const [name, setName] = useState(object.name);
  const [saving, setSaving] = useState(false);

  const saveName = async () => {
    if (name === object.name) return;
    setSaving(true);
    onUpdate(object.id, { name });
    await apiFetch(`/app/plans/${planId}/objects/${object.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm(`Удалить "${object.name}"?`)) return;
    await apiFetch(`/app/plans/${planId}/objects/${object.id}`, { method: 'DELETE' });
    onDelete(object.id);
  };

  const saveBedField = async (field: string, value: unknown) => {
    await apiFetch(`/app/plans/${planId}/objects/${object.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ bed: { [field]: value } }),
    });
  };

  return (
    <div className="w-64 bg-surface border-l border-border p-4 shrink-0 overflow-y-auto flex flex-col gap-4">
      <div>
        <span className="text-xs text-muted-text uppercase">{OBJECT_TYPE_LABELS[object.type]}</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={saveName}
          className="w-full mt-1 px-2 py-1 border border-border rounded bg-bg text-text text-lg font-semibold outline-none focus:border-primary"
        />
      </div>

      <div>
        <h4 className="text-xs text-muted-text uppercase mb-1">Положение</h4>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="text-xs text-muted-text">X</span>
            <div className="text-text">{object.xM.toFixed(2)} м</div>
          </div>
          <div>
            <span className="text-xs text-muted-text">Y</span>
            <div className="text-text">{object.yM.toFixed(2)} м</div>
          </div>
          <div>
            <span className="text-xs text-muted-text">Ширина</span>
            <div className="text-text">{object.wM.toFixed(2)} м</div>
          </div>
          <div>
            <span className="text-xs text-muted-text">Высота</span>
            <div className="text-text">{object.hM.toFixed(2)} м</div>
          </div>
        </div>
      </div>

      {object.type === 'bed' && object.bed && (
        <div>
          <h4 className="text-xs text-muted-text uppercase mb-1">Грядка</h4>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 text-sm text-text cursor-pointer">
              <input
                type="checkbox"
                checked={object.bed.hasTrellis}
                onChange={async (e) => {
                  onUpdate(object.id, {
                    bed: { ...object.bed!, hasTrellis: e.target.checked },
                  });
                  await saveBedField('hasTrellis', e.target.checked);
                }}
                className="accent-[var(--primary)]"
              />
              Шпалера
            </label>
            <div>
              <label className="text-xs text-muted-text">Рядов</label>
              <input
                type="number"
                value={object.bed.rowsCount}
                min={1}
                max={10}
                onChange={async (e) => {
                  const val = parseInt(e.target.value) || 1;
                  onUpdate(object.id, {
                    bed: { ...object.bed!, rowsCount: val },
                  });
                  await saveBedField('rowsCount', val);
                }}
                className="w-full px-2 py-1 border border-border rounded bg-bg text-text text-sm outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-muted-text">Зона</label>
              <input
                type="text"
                value={object.bed.zone || ''}
                onChange={async (e) => {
                  onUpdate(object.id, {
                    bed: { ...object.bed!, zone: e.target.value || null },
                  });
                }}
                onBlur={async (e) => {
                  await saveBedField('zone', e.target.value || null);
                }}
                placeholder="открытый/теплица"
                className="w-full px-2 py-1 border border-border rounded bg-bg text-text text-sm outline-none"
              />
            </div>
          </div>
        </div>
      )}

      <button
        onClick={handleDelete}
        className="mt-auto px-3 py-2 text-sm border border-danger text-danger rounded-lg hover:bg-danger hover:text-white transition-colors cursor-pointer bg-transparent"
      >
        Удалить объект
      </button>
    </div>
  );
}
