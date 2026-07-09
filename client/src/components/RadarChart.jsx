/**
 * Pentagon Radar Chart — Red/Crimson Theme
 * Five axes: Financial, Market, News, Moat, Risk (scale 0–10)
 * Pure SVG — no external charting library.
 */

const AXES = [
  { key: 'financial', label: 'Financial', angle: -90 },
  { key: 'market',    label: 'Market',    angle: -18 },
  { key: 'risk',      label: 'Risk',      angle:  54 },
  { key: 'moat',      label: 'Moat',      angle: 126 },
  { key: 'news',      label: 'News',      angle: 198 },
];

const SIZE = 240;
const CX   = SIZE / 2;
const CY   = SIZE / 2;
const R    = 88;

function toRad(deg) { return (deg * Math.PI) / 180; }
function pt(angle, r) { return [CX + r * Math.cos(toRad(angle)), CY + r * Math.sin(toRad(angle))]; }
function toPath(pts) { return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ' Z'; }

export default function RadarChart({ scores = {} }) {
  const rings   = [2, 4, 6, 8, 10].map(v => toPath(AXES.map(a => pt(a.angle, (v / 10) * R))));
  const dataPath = toPath(AXES.map(a => pt(a.angle, (Math.min(10, Math.max(0, scores[a.key] ?? 5)) / 10) * R)));
  const outerPts = AXES.map(a => pt(a.angle, R));

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ display: 'block' }}>
      {/* Rings */}
      {rings.map((d, i) => (
        <path key={i} d={d} fill="none" stroke={i === 4 ? 'rgba(185,28,28,0.15)' : 'rgba(185,28,28,0.07)'} strokeWidth={1} />
      ))}

      {/* Axis lines */}
      {AXES.map((a, i) => (
        <line key={i} x1={CX} y1={CY} x2={outerPts[i][0]} y2={outerPts[i][1]}
          stroke="rgba(185,28,28,0.12)" strokeWidth={1} />
      ))}

      {/* Data fill */}
      <path d={dataPath} fill="rgba(185,28,28,0.1)" stroke="#B91C1C" strokeWidth={2} strokeLinejoin="round" />

      {/* Data points */}
      {AXES.map((a, i) => {
        const [x, y] = pt(a.angle, (Math.min(10, Math.max(0, scores[a.key] ?? 5)) / 10) * R);
        return <circle key={i} cx={x} cy={y} r={4} fill="#B91C1C" />;
      })}

      {/* Center */}
      <circle cx={CX} cy={CY} r={3} fill="rgba(185,28,28,0.3)" />

      {/* Labels */}
      {AXES.map((a, i) => {
        const [lx, ly] = pt(a.angle, R + 16);
        return (
          <text key={i} x={lx} y={ly}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="9" fontFamily="JetBrains Mono, monospace"
            fill="#6B7280" fontWeight="600">
            {a.label}
          </text>
        );
      })}
    </svg>
  );
}
