import type { PlanObject } from '@sadik/shared';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface PlanObjectShapeProps {
  object: PlanObject;
  isSelected: boolean;
  onPointerDown: (e: ReactPointerEvent) => void;
  onClick: () => void;
}

export function PlanObjectShape({ object, isSelected, onPointerDown, onClick }: PlanObjectShapeProps) {
  const { xM, yM, wM, hM, type, name, styleJson, rotationDeg } = object;
  const style = styleJson || {};
  const fill = style.fill || '#e0e0e0';
  const stroke = style.stroke || '#999';
  const strokeWidth = style.strokeWidth ? style.strokeWidth * 0.02 : 0.04;
  const labelColor = style.labelColor || '#333';

  const fontSize = Math.min(wM, hM) * 0.22;
  const clampedFontSize = Math.max(0.15, Math.min(0.5, fontSize));

  const isCircular = type === 'tree' || type === 'bush';
  const isDashed = type === 'greenhouse' || type === 'zone';

  return (
    <g
      transform={`translate(${xM}, ${yM})${rotationDeg ? ` rotate(${rotationDeg}, ${wM / 2}, ${hM / 2})` : ''}`}
      onPointerDown={onPointerDown}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      style={{ cursor: 'pointer' }}
    >
      {isCircular ? (
        <ellipse
          cx={wM / 2}
          cy={hM / 2}
          rx={wM / 2}
          ry={hM / 2}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      ) : (
        <rect
          width={wM}
          height={hM}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={isDashed ? `${0.1} ${0.06}` : undefined}
          rx={type === 'building' ? 0.05 : 0}
        />
      )}

      {/* Row lines for beds */}
      {type === 'bed' && object.bed && object.bed.rowsCount > 1 && (
        <>
          {Array.from({ length: object.bed.rowsCount - 1 }, (_, i) => {
            const y = (hM / object.bed!.rowsCount) * (i + 1);
            return (
              <line
                key={i}
                x1={0.05}
                y1={y}
                x2={wM - 0.05}
                y2={y}
                stroke={stroke}
                strokeWidth={0.01}
                opacity={0.4}
              />
            );
          })}
        </>
      )}

      {/* Label */}
      {type !== 'label' ? (
        <text
          x={wM / 2}
          y={hM / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fill={labelColor}
          fontSize={clampedFontSize}
          fontWeight={500}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {name}
        </text>
      ) : (
        <text
          x={wM / 2}
          y={hM / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fill={labelColor}
          fontSize={clampedFontSize}
          fontWeight={600}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {name}
        </text>
      )}
    </g>
  );
}
