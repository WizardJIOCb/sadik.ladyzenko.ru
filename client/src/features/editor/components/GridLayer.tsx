interface GridLayerProps {
  widthM: number;
  heightM: number;
  gridStepM: number;
}

export function GridLayer({ widthM, heightM, gridStepM }: GridLayerProps) {
  const patternId = `grid-${gridStepM}`;

  return (
    <>
      <defs>
        <pattern
          id={patternId}
          width={gridStepM}
          height={gridStepM}
          patternUnits="userSpaceOnUse"
        >
          <path
            d={`M ${gridStepM} 0 L 0 0 0 ${gridStepM}`}
            fill="none"
            stroke="var(--border)"
            strokeWidth={0.02}
            opacity={0.5}
          />
        </pattern>
      </defs>
      <rect
        className="grid-bg"
        width={widthM}
        height={heightM}
        fill="var(--surface)"
      />
      <rect
        className="grid-bg"
        width={widthM}
        height={heightM}
        fill={`url(#${patternId})`}
      />
      <rect
        width={widthM}
        height={heightM}
        fill="none"
        stroke="var(--border)"
        strokeWidth={0.04}
      />
    </>
  );
}
