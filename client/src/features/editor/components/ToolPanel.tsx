import { useEditorStore, OBJECT_TYPE_LABELS, type DEFAULT_OBJECT_SIZES } from '../stores/editor-store';
import { OBJECT_TYPES, type ObjectType } from '@sadik/shared';

export function ToolPanel() {
  const editorMode = useEditorStore((s) => s.editorMode);
  const createObjectType = useEditorStore((s) => s.createObjectType);
  const setCreateType = useEditorStore((s) => s.setCreateType);
  const setEditorMode = useEditorStore((s) => s.setEditorMode);
  const gridSettings = useEditorStore((s) => s.gridSettings);
  const setGridSettings = useEditorStore((s) => s.setGridSettings);

  return (
    <div className="w-48 bg-surface border-r border-border flex flex-col shrink-0 overflow-y-auto">
      <div className="p-3 border-b border-border">
        <h3 className="text-xs font-semibold text-muted-text uppercase mb-2">Инструменты</h3>
        <div className="flex gap-1 mb-2">
          <ToolButton
            label="Выбор"
            active={editorMode === 'select'}
            onClick={() => setEditorMode('select')}
          />
          <ToolButton
            label="Рука"
            active={editorMode === 'pan'}
            onClick={() => setEditorMode('pan')}
          />
        </div>
      </div>

      <div className="p-3 border-b border-border">
        <h3 className="text-xs font-semibold text-muted-text uppercase mb-2">Объекты</h3>
        <div className="flex flex-col gap-1">
          {OBJECT_TYPES.map((type) => (
            <button
              key={type}
              onClick={() => setCreateType(createObjectType === type ? null : type)}
              className={`text-left px-2 py-1.5 rounded text-sm transition-colors cursor-pointer border-none ${
                createObjectType === type
                  ? 'bg-primary text-primary-text'
                  : 'bg-transparent text-text hover:bg-surface2'
              }`}
            >
              {OBJECT_TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3">
        <h3 className="text-xs font-semibold text-muted-text uppercase mb-2">Сетка</h3>
        <div className="flex flex-col gap-2">
          <select
            value={gridSettings.gridStepM}
            onChange={(e) => setGridSettings({ gridStepM: Number(e.target.value) })}
            className="px-2 py-1 text-sm border border-border rounded bg-bg text-text outline-none"
          >
            <option value={0.25}>0.25 м</option>
            <option value={0.5}>0.5 м</option>
            <option value={1}>1 м</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={gridSettings.snapToGrid}
              onChange={(e) => setGridSettings({ snapToGrid: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Привязка
          </label>
          <label className="flex items-center gap-2 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={gridSettings.showGrid}
              onChange={(e) => setGridSettings({ showGrid: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Сетка
          </label>
          <label className="flex items-center gap-2 text-sm text-text cursor-pointer">
            <input
              type="checkbox"
              checked={gridSettings.showCompass}
              onChange={(e) => setGridSettings({ showCompass: e.target.checked })}
              className="accent-[var(--primary)]"
            />
            Компас
          </label>
        </div>
      </div>
    </div>
  );
}

function ToolButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 px-2 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer border-none ${
        active ? 'bg-primary text-primary-text' : 'bg-surface2 text-text hover:bg-border'
      }`}
    >
      {label}
    </button>
  );
}
