import { useRef, useCallback, useEffect, useMemo, type WheelEvent as ReactWheelEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useEditorStore, snapToGrid } from '../stores/editor-store';
import { GridLayer } from './GridLayer';
import { PlanObjectShape } from './PlanObjectShape';
import { SelectionOverlay } from './SelectionOverlay';
import { GhostObject } from './GhostObject';
import { useState } from 'react';

export function SVGCanvas() {
  const plan = useEditorStore((s) => s.plan);
  const objectsMap = useEditorStore((s) => s.objects);
  const objects = useMemo(
    () => Array.from(objectsMap.values()).sort((a, b) => a.sortOrder - b.sortOrder),
    [objectsMap],
  );
  const selectedObjectId = useEditorStore((s) => s.selectedObjectId);
  const editorMode = useEditorStore((s) => s.editorMode);
  const viewport = useEditorStore((s) => s.viewport);
  const gridSettings = useEditorStore((s) => s.gridSettings);
  const setViewport = useEditorStore((s) => s.setViewport);
  const selectObject = useEditorStore((s) => s.selectObject);
  const updateObject = useEditorStore((s) => s.updateObject);

  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [dragState, setDragState] = useState<{
    objectId: string;
    startX: number;
    startY: number;
    origXM: number;
    origYM: number;
  } | null>(null);
  const [ghostPos, setGhostPos] = useState<{ xM: number; yM: number } | null>(null);

  const screenToSvg = useCallback(
    (clientX: number, clientY: number): { xM: number; yM: number } => {
      if (!containerRef.current || !plan) return { xM: 0, yM: 0 };
      const rect = containerRef.current.getBoundingClientRect();
      const x = (clientX - rect.left - viewport.panX) / viewport.zoom;
      const y = (clientY - rect.top - viewport.panY) / viewport.zoom;
      const scale = Math.min(rect.width / plan.widthM, rect.height / plan.heightM);
      return { xM: x / scale, yM: y / scale };
    },
    [viewport, plan],
  );

  // Zoom
  const handleWheel = useCallback(
    (e: ReactWheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.min(10, Math.max(0.2, viewport.zoom * delta));

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const newPanX = cx - (cx - viewport.panX) * (newZoom / viewport.zoom);
      const newPanY = cy - (cy - viewport.panY) * (newZoom / viewport.zoom);

      setViewport({ zoom: newZoom, panX: newPanX, panY: newPanY });
    },
    [viewport, setViewport],
  );

  // Pan
  const handlePointerDown = useCallback(
    (e: ReactPointerEvent) => {
      if (e.button === 1 || (e.button === 0 && editorMode === 'pan')) {
        setIsPanning(true);
        setPanStart({ x: e.clientX - viewport.panX, y: e.clientY - viewport.panY });
        (e.target as Element).setPointerCapture(e.pointerId);
        return;
      }

      // Create mode
      if (e.button === 0 && editorMode === 'create') {
        const pos = screenToSvg(e.clientX, e.clientY);
        if (gridSettings.snapToGrid) {
          pos.xM = snapToGrid(pos.xM, gridSettings.gridStepM);
          pos.yM = snapToGrid(pos.yM, gridSettings.gridStepM);
        }
        // The actual creation is handled in PlanEditorPage via ghostPos
        setGhostPos(pos);
        return;
      }

      // Click on background = deselect
      if (e.button === 0 && editorMode === 'select') {
        const target = e.target as Element;
        if (target === svgRef.current || target.classList.contains('grid-bg')) {
          selectObject(null);
        }
      }
    },
    [editorMode, viewport, screenToSvg, gridSettings, selectObject],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent) => {
      if (isPanning) {
        setViewport({
          panX: e.clientX - panStart.x,
          panY: e.clientY - panStart.y,
        });
        return;
      }

      if (dragState) {
        const pos = screenToSvg(e.clientX, e.clientY);
        let newXM = dragState.origXM + (pos.xM - dragState.startX);
        let newYM = dragState.origYM + (pos.yM - dragState.startY);
        if (gridSettings.snapToGrid) {
          newXM = snapToGrid(newXM, gridSettings.gridStepM);
          newYM = snapToGrid(newYM, gridSettings.gridStepM);
        }
        newXM = Math.max(0, newXM);
        newYM = Math.max(0, newYM);
        updateObject(dragState.objectId, { xM: newXM, yM: newYM });
        return;
      }

      if (editorMode === 'create') {
        const pos = screenToSvg(e.clientX, e.clientY);
        if (gridSettings.snapToGrid) {
          pos.xM = snapToGrid(pos.xM, gridSettings.gridStepM);
          pos.yM = snapToGrid(pos.yM, gridSettings.gridStepM);
        }
        setGhostPos(pos);
      }
    },
    [isPanning, panStart, dragState, editorMode, screenToSvg, gridSettings, setViewport, updateObject],
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent) => {
      if (isPanning) {
        setIsPanning(false);
        return;
      }
      if (dragState) {
        setDragState(null);
        return;
      }
    },
    [isPanning, dragState],
  );

  const startDrag = useCallback(
    (objectId: string, e: ReactPointerEvent) => {
      if (editorMode !== 'select') return;
      const obj = useEditorStore.getState().objects.get(objectId);
      if (!obj) return;
      selectObject(objectId);
      const startPos = screenToSvg(e.clientX, e.clientY);
      setDragState({
        objectId,
        startX: startPos.xM,
        startY: startPos.yM,
        origXM: obj.xM,
        origYM: obj.yM,
      });
      (e.target as Element).setPointerCapture(e.pointerId);
      e.stopPropagation();
    },
    [editorMode, screenToSvg, selectObject],
  );

  if (!plan) return null;

  const containerRect = containerRef.current?.getBoundingClientRect();
  const containerW = containerRect?.width ?? 800;
  const containerH = containerRect?.height ?? 600;
  const scale = Math.min(containerW / plan.widthM, containerH / plan.heightM);
  const svgW = plan.widthM * scale;
  const svgH = plan.heightM * scale;

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-hidden bg-surface2 relative"
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ cursor: isPanning ? 'grabbing' : editorMode === 'pan' ? 'grab' : editorMode === 'create' ? 'crosshair' : 'default', touchAction: 'none' }}
    >
      <svg
        ref={svgRef}
        width={svgW}
        height={svgH}
        viewBox={`0 0 ${plan.widthM} ${plan.heightM}`}
        style={{
          transform: `translate(${viewport.panX}px, ${viewport.panY}px) scale(${viewport.zoom})`,
          transformOrigin: '0 0',
        }}
      >
        {gridSettings.showGrid && (
          <GridLayer
            widthM={plan.widthM}
            heightM={plan.heightM}
            gridStepM={gridSettings.gridStepM}
          />
        )}
        {objects.map((obj) => (
          <PlanObjectShape
            key={obj.id}
            object={obj}
            isSelected={obj.id === selectedObjectId}
            onPointerDown={(e) => startDrag(obj.id, e)}
            onClick={() => {
              if (editorMode === 'select') selectObject(obj.id);
            }}
          />
        ))}
        {selectedObjectId && (
          <SelectionOverlay objectId={selectedObjectId} />
        )}
        {editorMode === 'create' && ghostPos && <GhostObject position={ghostPos} />}
      </svg>

      {/* Compass overlay */}
      {gridSettings.showCompass && (
        <div className="absolute inset-0 pointer-events-none">
          <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs text-muted-text font-bold">Ю</span>
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-muted-text font-bold">С</span>
          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-text font-bold">В</span>
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-text font-bold">З</span>
        </div>
      )}
    </div>
  );
}
