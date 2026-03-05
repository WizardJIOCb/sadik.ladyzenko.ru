import { useState, useRef, useMemo } from 'react';
import { toPng } from 'html-to-image';
import { useEditorStore } from '../stores/editor-store';
import { GridLayer } from './GridLayer';
import { PlanObjectShape } from './PlanObjectShape';

const PRESETS = [
  { label: 'Пост (1080×1350)', width: 1080, height: 1350 },
  { label: 'Сторис (1080×1920)', width: 1080, height: 1920 },
  { label: 'Широкий (1920×1080)', width: 1920, height: 1080 },
] as const;

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const plan = useEditorStore((s) => s.plan);
  const objectsMap = useEditorStore((s) => s.objects);
  const objects = useMemo(
    () => Array.from(objectsMap.values()).sort((a, b) => a.sortOrder - b.sortOrder),
    [objectsMap],
  );
  const gridSettings = useEditorStore((s) => s.gridSettings);
  const [preset, setPreset] = useState(0);
  const [exporting, setExporting] = useState(false);
  const renderRef = useRef<HTMLDivElement>(null);

  if (!plan) return null;

  const { width, height } = PRESETS[preset];

  const handleExport = async () => {
    if (!renderRef.current) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(renderRef.current, {
        width,
        height,
        pixelRatio: 2,
        backgroundColor: 'white',
      });
      const link = document.createElement('a');
      link.download = `${plan.slug || 'plan'}-${width}x${height}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Export failed:', err);
    } finally {
      setExporting(false);
    }
  };

  // Calculate SVG scaling to fit in export dimensions
  const padding = 40;
  const availW = width - padding * 2;
  const availH = height - padding * 2 - 60; // space for title + watermark
  const scale = Math.min(availW / plan.widthM, availH / plan.heightM);
  const svgW = plan.widthM * scale;
  const svgH = plan.heightM * scale;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-surface rounded-xl border border-border p-6 max-w-lg w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-text mb-4">Экспорт PNG</h2>

        <div className="flex gap-2 mb-4">
          {PRESETS.map((p, i) => (
            <button
              key={i}
              onClick={() => setPreset(i)}
              className={`flex-1 px-3 py-2 rounded-lg text-sm cursor-pointer border transition-colors ${
                preset === i
                  ? 'border-primary bg-primary text-primary-text'
                  : 'border-border bg-bg text-text hover:bg-surface2'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Preview */}
        <div className="bg-surface2 rounded-lg p-4 mb-4 flex justify-center">
          <div
            className="border border-border bg-white"
            style={{
              width: Math.min(400, width * 0.3),
              height: Math.min(500, height * 0.3),
              overflow: 'hidden',
            }}
          >
            <div className="text-center text-[8px] text-gray-600 pt-1 font-semibold">
              {plan.title}
            </div>
            <svg
              viewBox={`0 0 ${plan.widthM} ${plan.heightM}`}
              style={{ width: '90%', margin: '2% 5%' }}
            >
              <rect width={plan.widthM} height={plan.heightM} fill="#f9f9f9" stroke="#ddd" strokeWidth={0.05} />
              {objects.map((obj) => (
                <PlanObjectShape
                  key={obj.id}
                  object={obj}
                  isSelected={false}
                  onPointerDown={() => {}}
                  onClick={() => {}}
                />
              ))}
            </svg>
            <div className="text-center text-[6px] text-gray-400 pb-1">
              sadik.ladyzenko.ru
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex-1 px-4 py-2 bg-primary text-primary-text rounded-lg cursor-pointer border-none disabled:opacity-50"
          >
            {exporting ? 'Экспорт...' : 'Скачать PNG'}
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-border rounded-lg text-text cursor-pointer bg-transparent hover:bg-surface2"
          >
            Закрыть
          </button>
        </div>
      </div>

      {/* Off-screen render target */}
      <div style={{ position: 'fixed', left: '-9999px', top: '-9999px' }}>
        <div
          ref={renderRef}
          style={{
            width,
            height,
            background: 'white',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 700, color: '#333', marginBottom: 12 }}>
            {plan.title}
          </div>
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${plan.widthM} ${plan.heightM}`}
          >
            <rect width={plan.widthM} height={plan.heightM} fill="#f9faf8" stroke="#d7e7d7" strokeWidth={0.05} />
            {gridSettings.showGrid && (
              <GridLayer widthM={plan.widthM} heightM={plan.heightM} gridStepM={gridSettings.gridStepM} />
            )}
            {objects.map((obj) => (
              <PlanObjectShape
                key={obj.id}
                object={obj}
                isSelected={false}
                onPointerDown={() => {}}
                onClick={() => {}}
              />
            ))}
          </svg>
          <div
            style={{
              marginTop: 16,
              fontSize: 14,
              color: '#999',
              fontWeight: 500,
            }}
          >
            sadik.ladyzenko.ru
          </div>
        </div>
      </div>
    </div>
  );
}
