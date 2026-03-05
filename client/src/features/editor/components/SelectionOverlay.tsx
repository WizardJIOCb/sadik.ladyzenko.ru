import { useEditorStore } from '../stores/editor-store';

interface SelectionOverlayProps {
  objectId: string;
}

export function SelectionOverlay({ objectId }: SelectionOverlayProps) {
  const object = useEditorStore((s) => s.objects.get(objectId));
  if (!object) return null;

  const { xM, yM, wM, hM } = object;
  const pad = 0.08;
  const handleSize = 0.15;

  const handles = [
    { cx: -pad, cy: -pad, cursor: 'nw-resize', dir: 'nw' },
    { cx: wM / 2, cy: -pad, cursor: 'n-resize', dir: 'n' },
    { cx: wM + pad, cy: -pad, cursor: 'ne-resize', dir: 'ne' },
    { cx: wM + pad, cy: hM / 2, cursor: 'e-resize', dir: 'e' },
    { cx: wM + pad, cy: hM + pad, cursor: 'se-resize', dir: 'se' },
    { cx: wM / 2, cy: hM + pad, cursor: 's-resize', dir: 's' },
    { cx: -pad, cy: hM + pad, cursor: 'sw-resize', dir: 'sw' },
    { cx: -pad, cy: hM / 2, cursor: 'w-resize', dir: 'w' },
  ];

  return (
    <g transform={`translate(${xM}, ${yM})`}>
      <rect
        x={-pad}
        y={-pad}
        width={wM + pad * 2}
        height={hM + pad * 2}
        fill="none"
        stroke="#229ed9"
        strokeWidth={0.03}
        strokeDasharray="0.08 0.04"
        style={{ pointerEvents: 'none' }}
      />
      {handles.map((h) => (
        <rect
          key={h.dir}
          x={h.cx - handleSize / 2}
          y={h.cy - handleSize / 2}
          width={handleSize}
          height={handleSize}
          fill="white"
          stroke="#229ed9"
          strokeWidth={0.02}
          style={{ cursor: h.cursor }}
        />
      ))}
    </g>
  );
}
