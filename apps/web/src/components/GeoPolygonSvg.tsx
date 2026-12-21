export interface GeoPlotPolygon {
  id: string;
  name: string;
  areaAcres: number;
  cropLabel?: string;
  geoJsonPolygon?: string;
  isDemo?: boolean;
}

/**
 * Pure dependency-free offline SVG GeoJSON boundary map.
 * Works 100% offline with zero external map tile CDNs.
 */
export function GeoPolygonSvg({
  plots,
  selectedId,
  onSelect,
}: {
  plots: GeoPlotPolygon[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const parsed: Array<{ plot: GeoPlotPolygon; ring: Array<[number, number]> }> = [];
  for (const plot of plots) {
    if (!plot.geoJsonPolygon) continue;
    try {
      const geo = JSON.parse(plot.geoJsonPolygon) as {
        type: string;
        coordinates?: number[][][];
      };
      const ring = geo?.coordinates?.[0];
      if (geo.type === 'Polygon' && Array.isArray(ring) && ring.length >= 3) {
        parsed.push({
          plot,
          ring: ring.map(([lon, lat]) => [Number(lon), Number(lat)]),
        });
      }
    } catch {
      // Skip malformed GeoJSON safely
    }
  }

  if (parsed.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-mm-border bg-mm-bg p-6 text-center text-sm text-mm-muted">
        No GeoJSON plot boundaries added yet. Add coordinates to any plot below to render an offline field map.
      </div>
    );
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const { ring } of parsed) {
    for (const [x, y] of ring) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const w = 400;
  const h = 240;
  const pad = 24;
  const spanX = Math.max(0.0001, maxX - minX);
  const spanY = Math.max(0.0001, maxY - minY);
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);

  const project = ([x, y]: [number, number]): [number, number] => [
    pad + (x - minX) * scale,
    h - pad - (y - minY) * scale,
  ];

  return (
    <div className="rounded-xl border border-mm-border bg-[#EEF3E8] p-3">
      <div className="mb-1 flex items-center justify-between text-xs text-mm-muted">
        <span>Offline GeoJSON Plot Map (tap a plot)</span>
        <span>EPSG:4326</span>
      </div>
      <svg
        role="img"
        aria-label="Interactive offline plot boundary map"
        viewBox={`0 0 ${w} ${h}`}
        className="h-56 w-full rounded-lg bg-[#FAF7F0] border border-mm-border"
      >
        {parsed.map(({ plot, ring }) => {
          const pts = ring.map(project);
          const polyStr = pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
          const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
          const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
          const active = plot.id === selectedId;
          return (
            <g key={plot.id} onClick={() => onSelect(plot.id)} className="cursor-pointer">
              <polygon
                points={polyStr}
                fill={active ? '#79AD44' : '#C9DFAF'}
                fillOpacity={active ? 0.65 : 0.5}
                stroke={active ? '#1F5127' : '#6D4934'}
                strokeWidth={active ? 3 : 1.8}
              />
              <text
                x={cx}
                y={cy - 4}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#261C15"
              >
                {plot.name}
              </text>
              <text
                x={cx}
                y={cy + 11}
                textAnchor="middle"
                fontSize="9.5"
                fill="#5A4A3E"
              >
                {plot.areaAcres} ac{plot.cropLabel ? ` · ${plot.cropLabel}` : ''}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
