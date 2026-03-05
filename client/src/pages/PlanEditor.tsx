import { useEffect, useCallback, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import {
  useEditorStore,
  snapToGrid as snapFn,
  DEFAULT_OBJECT_SIZES,
  DEFAULT_OBJECT_STYLES,
} from '../features/editor/stores/editor-store';
import { SVGCanvas } from '../features/editor/components/SVGCanvas';
import { ToolPanel } from '../features/editor/components/ToolPanel';
import { ObjectDetailPanel } from '../features/editor/components/ObjectDetailPanel';
import { ExportDialog } from '../features/editor/components/ExportDialog';
import type { Plan, PlanObject } from '@sadik/shared';

export function PlanEditor() {
  const { gardenId, planId } = useParams<{ gardenId: string; planId: string }>();
  const [showExport, setShowExport] = useState(false);
  const setPlan = useEditorStore((s) => s.setPlan);
  const setObjects = useEditorStore((s) => s.setObjects);
  const addObject = useEditorStore((s) => s.addObject);
  const plan = useEditorStore((s) => s.plan);
  const editorMode = useEditorStore((s) => s.editorMode);
  const createObjectType = useEditorStore((s) => s.createObjectType);
  const setCreateType = useEditorStore((s) => s.setCreateType);
  const setEditorMode = useEditorStore((s) => s.setEditorMode);
  const selectObject = useEditorStore((s) => s.selectObject);
  const removeObject = useEditorStore((s) => s.removeObject);
  const selectedObjectId = useEditorStore((s) => s.selectedObjectId);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const setSaveStatus = useEditorStore((s) => s.setSaveStatus);
  const isDirty = useEditorStore((s) => s.isDirty);

  // Debounced auto-save
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const objectsRef = useRef(useEditorStore.getState().objects);

  useEffect(() => {
    return useEditorStore.subscribe((state) => {
      objectsRef.current = state.objects;
    });
  }, []);

  useEffect(() => {
    if (!isDirty || !planId) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus('saving');
      const objects = Array.from(objectsRef.current.values());
      const updates = objects.map((o) => ({
        id: o.id,
        xM: o.xM,
        yM: o.yM,
        wM: o.wM,
        hM: o.hM,
        rotationDeg: o.rotationDeg,
      }));
      try {
        await apiFetch(`/app/plans/${planId}/objects/bulk`, {
          method: 'PATCH',
          body: JSON.stringify({ updates }),
        });
        setSaveStatus('saved');
      } catch {
        setSaveStatus('unsaved');
      }
    }, 1000);
    return () => clearTimeout(saveTimerRef.current);
  }, [isDirty, planId, setSaveStatus]);

  // Load plan and objects
  useEffect(() => {
    if (!gardenId || !planId) return;
    (async () => {
      const [planRes, objectsRes] = await Promise.all([
        apiFetch<{ plan: Plan }>(`/app/gardens/${gardenId}/plans/${planId}`),
        apiFetch<{ objects: PlanObject[] }>(`/app/plans/${planId}/objects`),
      ]);
      setPlan(planRes.plan);
      setObjects(objectsRes.objects);
    })();
  }, [gardenId, planId, setPlan, setObjects]);

  // Handle canvas click for create mode
  useEffect(() => {
    const handleCanvasClick = async (e: MouseEvent) => {
      if (editorMode !== 'create' || !createObjectType || !planId) return;
      // Only proceed if clicking inside SVG canvas area
      const target = e.target as Element;
      if (!target.closest('svg')) return;

      const store = useEditorStore.getState();
      const gridSettings = store.gridSettings;

      // Use approximate position from ghost
      const containerEl = document.querySelector('.flex-1.overflow-hidden');
      if (!containerEl || !store.plan) return;

      const rect = containerEl.getBoundingClientRect();
      const { zoom, panX, panY } = store.viewport;
      const x = (e.clientX - rect.left - panX) / zoom;
      const y = (e.clientY - rect.top - panY) / zoom;
      const scale = Math.min(rect.width / store.plan.widthM, rect.height / store.plan.heightM);
      let xM = x / scale;
      let yM = y / scale;

      if (gridSettings.snapToGrid) {
        xM = snapFn(xM, gridSettings.gridStepM);
        yM = snapFn(yM, gridSettings.gridStepM);
      }

      const size = DEFAULT_OBJECT_SIZES[createObjectType];
      const style = DEFAULT_OBJECT_STYLES[createObjectType];

      const body: Record<string, unknown> = {
        type: createObjectType,
        name: `${createObjectType === 'bed' ? 'Грядка' : createObjectType === 'greenhouse' ? 'Теплица' : createObjectType} ${Date.now() % 1000}`,
        xM: Math.max(0, xM),
        yM: Math.max(0, yM),
        wM: size.wM,
        hM: size.hM,
        styleJson: style,
      };

      if (createObjectType === 'bed') {
        body.bed = { rowsCount: 1 };
      }

      try {
        const res = await apiFetch<{ object: PlanObject }>(`/app/plans/${planId}/objects`, {
          method: 'POST',
          body: JSON.stringify(body),
        });
        addObject(res.object);
        selectObject(res.object.id);
        setCreateType(null);
        setEditorMode('select');
      } catch (err) {
        console.error('Failed to create object:', err);
      }
    };

    document.addEventListener('click', handleCanvasClick);
    return () => document.removeEventListener('click', handleCanvasClick);
  }, [editorMode, createObjectType, planId, addObject, selectObject, setCreateType, setEditorMode]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editorMode === 'create') {
          setCreateType(null);
          setEditorMode('select');
        } else {
          selectObject(null);
        }
      }
      if (e.key === 'Delete' && selectedObjectId && planId) {
        (async () => {
          await apiFetch(`/app/plans/${planId}/objects/${selectedObjectId}`, {
            method: 'DELETE',
          });
          removeObject(selectedObjectId);
        })();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [editorMode, selectedObjectId, planId, selectObject, setCreateType, setEditorMode, removeObject]);

  if (!plan) {
    return <div className="p-6 text-muted-text">Загрузка плана...</div>;
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <div className="h-12 bg-surface border-b border-border flex items-center px-4 gap-4 shrink-0">
        <Link to={`/app/g/${gardenId}`} className="text-sm text-primary hover:underline">
          &larr; Назад
        </Link>
        <h1 className="text-sm font-semibold text-text">{plan.title}</h1>
        <span
          className={`text-xs px-2 py-0.5 rounded ${
            saveStatus === 'saved'
              ? 'text-success'
              : saveStatus === 'saving'
              ? 'text-warning'
              : 'text-danger'
          }`}
        >
          {saveStatus === 'saved' ? 'Сохранено' : saveStatus === 'saving' ? 'Сохранение...' : 'Не сохранено'}
        </span>
        <div className="flex-1" />
        <div className="text-xs text-muted-text">
          {plan.widthM} &times; {plan.heightM} м
        </div>
        <button
          onClick={() => setShowExport(true)}
          className="px-3 py-1 text-xs bg-primary text-primary-text rounded-lg cursor-pointer border-none hover:opacity-90"
        >
          Экспорт PNG
        </button>
      </div>

      {/* Editor area */}
      <div className="flex-1 flex overflow-hidden">
        <ToolPanel />
        <SVGCanvas />
        <ObjectDetailPanel />
      </div>

      {showExport && <ExportDialog onClose={() => setShowExport(false)} />}
    </div>
  );
}
