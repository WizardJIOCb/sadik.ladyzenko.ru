import { useEditorStore, DEFAULT_OBJECT_SIZES, DEFAULT_OBJECT_STYLES } from '../stores/editor-store';

interface GhostObjectProps {
  position: { xM: number; yM: number };
}

export function GhostObject({ position }: GhostObjectProps) {
  const createType = useEditorStore((s) => s.createObjectType);
  if (!createType) return null;

  const size = DEFAULT_OBJECT_SIZES[createType];
  const style = DEFAULT_OBJECT_STYLES[createType];

  return (
    <rect
      x={position.xM}
      y={position.yM}
      width={size.wM}
      height={size.hM}
      fill={style.fill}
      stroke={style.stroke}
      strokeWidth={0.04}
      opacity={0.5}
      strokeDasharray="0.1 0.05"
      style={{ pointerEvents: 'none' }}
    />
  );
}
