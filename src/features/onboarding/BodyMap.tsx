import { useMemo, useState } from 'react';
import { Eraser } from 'lucide-react';
import { ZONE_LABEL } from '../../data/bodyZones';
import type { BodyZoneId, ZoneMark, ZoneSeverity } from '../../types';

type View = 'front' | 'back';
type Tool = ZoneSeverity | 'erase';

interface ZoneShape { base: string; sided: boolean; cx: number; cy: number; rx: number; ry: number }
const z = (base: string, sided: boolean, cx: number, cy: number, rx: number, ry: number): ZoneShape => ({
  base, sided, cx, cy, rx, ry,
});

/** Coordonnées du côté gauche de l'écran ; le côté droit est le miroir (200 - cx). */
const FRONT: ZoneShape[] = [
  z('neck', false, 100, 67, 8, 8),
  z('shoulder', true, 61, 92, 12, 11),
  z('chest', true, 84, 106, 15, 12),
  z('ribs', true, 78, 138, 9, 14),
  z('abs', false, 100, 148, 10, 26),
  z('biceps', true, 54, 128, 6, 16),
  z('elbow', true, 50, 164, 6.5, 6.5),
  z('forearm', true, 46, 191, 6, 14),
  z('wrist', true, 42, 217, 6, 5),
  z('hip', true, 83, 211, 10, 10),
  z('quad', true, 85, 262, 11, 28),
  z('knee', true, 85, 305, 9, 9),
  z('ankle', true, 87, 364, 7, 7),
];

const BACK: ZoneShape[] = [
  z('neck', false, 100, 67, 8, 8),
  z('upper_back', false, 100, 104, 26, 14),
  z('lower_back', false, 100, 150, 14, 14),
  z('shoulder', true, 61, 92, 12, 11),
  z('triceps', true, 54, 128, 6, 16),
  z('elbow', true, 50, 164, 6.5, 6.5),
  z('forearm', true, 46, 191, 6, 14),
  z('wrist', true, 42, 217, 6, 5),
  z('glute', true, 85, 218, 14, 12),
  z('hamstring', true, 85, 265, 11, 26),
  z('knee', true, 85, 305, 9, 9),
  z('calf', true, 86, 335, 8, 18),
  z('ankle', true, 87, 364, 7, 7),
];

const COLOR: Record<ZoneSeverity, string> = { red: '#ef4444', orange: '#f59e0b', green: '#22c55e' };

const TOOLS: { key: Tool; label: string; cls: string }[] = [
  { key: 'red', label: 'Blessure / arrêt', cls: 'bg-injury' },
  { key: 'orange', label: 'Gêne articulaire', cls: 'bg-gene' },
  { key: 'green', label: 'Priorité muscle', cls: 'bg-priority' },
  { key: 'erase', label: 'Effacer', cls: 'bg-ink-600' },
];

/** Demi-silhouette (côté gauche de l'écran), fermée sur l'axe x = 100. */
const HALF_BODY =
  'M100 60 L91 60 L90 72 C80 75 68 78 62 84 C55 88 52 98 51 110 L46 152 C45 160 43 168 41 176 ' +
  'L36 208 C34 216 33 222 35 228 L42 232 C46 230 48 224 49 216 L56 184 L61 156 C65 146 68 134 69 120 ' +
  'C71 146 72 164 72 184 C70 196 70 208 71 222 L73 262 C74 276 74 288 75 300 L77 336 ' +
  'C78 350 79 360 79 366 L74 378 L92 378 L96 366 L96 300 L98 250 L100 224 Z';

const BODY_FILL = '#222833';
const BODY_STROKE = '#3a4350';
const DETAIL = '#303846';

interface Cell { id: BodyZoneId; cx: number; cy: number; rx: number; ry: number }

export interface BodyMapProps {
  zones: ZoneMark[];
  onChange: (zones: ZoneMark[]) => void;
}

function Silhouette({ view }: { view: View }) {
  return (
    <g>
      <ellipse cx={100} cy={36} rx={15} ry={19} fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth={1.5} />
      <path d={HALF_BODY} fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={HALF_BODY} transform="translate(200 0) scale(-1 1)" fill={BODY_FILL} stroke={BODY_STROKE} strokeWidth={1.5} strokeLinejoin="round" />
      <g fill="none" stroke={DETAIL} strokeWidth={1.4} strokeLinecap="round">
        {view === 'front' ? (
          <>
            <path d="M100 96 L100 172" />
            <path d="M92 134 L108 134 M92 148 L108 148 M92 162 L108 162" />
            <path d="M72 100 C84 114 94 112 100 104 M128 100 C116 114 106 112 100 104" />
          </>
        ) : (
          <>
            <path d="M100 76 L100 196" />
            <path d="M76 92 C80 108 90 118 100 120 M124 92 C120 108 110 118 100 120" />
            <path d="M100 200 L100 226" />
          </>
        )}
      </g>
    </g>
  );
}

export function BodyMap({ zones, onChange }: BodyMapProps) {
  const [view, setView] = useState<View>('front');
  const [tool, setTool] = useState<Tool>('red');
  const [last, setLast] = useState<BodyZoneId | null>(null);
  const marks = useMemo(() => new Map(zones.map((m) => [m.zone, m.severity] as const)), [zones]);

  const leftSuffix = view === 'front' ? 'r' : 'l';
  const rightSuffix = view === 'front' ? 'l' : 'r';
  const shapes = view === 'front' ? FRONT : BACK;

  const cells: Cell[] = shapes.flatMap((s): Cell[] =>
    s.sided
      ? [
          { id: `${s.base}_${leftSuffix}` as BodyZoneId, cx: s.cx, cy: s.cy, rx: s.rx, ry: s.ry },
          { id: `${s.base}_${rightSuffix}` as BodyZoneId, cx: 200 - s.cx, cy: s.cy, rx: s.rx, ry: s.ry },
        ]
      : [{ id: s.base as BodyZoneId, cx: s.cx, cy: s.cy, rx: s.rx, ry: s.ry }],
  );

  const apply = (zone: BodyZoneId): void => {
    setLast(zone);
    const rest = zones.filter((m) => m.zone !== zone);
    if (tool === 'erase' || marks.get(zone) === tool) {
      onChange(rest);
      return;
    }
    onChange([...rest, { zone, severity: tool }]);
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {(['front', 'back'] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className={view === v ? 'btn-primary' : 'btn-ghost'}>
            {v === 'front' ? 'Face' : 'Dos'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {TOOLS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTool(t.key)}
            className={`flex min-h-tap items-center gap-2 rounded-2xl border px-3 text-sm font-semibold ${
              tool === t.key ? 'border-white bg-ink-700' : 'border-ink-600 bg-ink-800'
            }`}
          >
            {t.key === 'erase' ? <Eraser size={16} /> : <span className={`h-3 w-3 rounded-full ${t.cls}`} />}
            {t.label}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 200 390" className="mx-auto h-auto w-full max-w-[18rem]" role="group" aria-label="Carte anatomique">
        <Silhouette view={view} />

        {cells.map((c) => {
          const sev = marks.get(c.id);
          const label = `${ZONE_LABEL[c.id] ?? c.id}${sev ? ` : ${sev}` : ''}`;
          return (
            <g key={c.id} role="button" aria-label={label} style={{ cursor: 'pointer' }} onClick={() => apply(c.id)}>
              <ellipse cx={c.cx} cy={c.cy} rx={c.rx + 4} ry={c.ry + 4} fill="transparent" />
              <ellipse
                cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry}
                fill={sev ? COLOR[sev] : '#ffffff'}
                fillOpacity={sev ? 0.7 : 0.06}
                stroke={sev ? COLOR[sev] : '#ffffff'}
                strokeOpacity={sev ? 1 : 0.4}
                strokeWidth={sev ? 2 : 1.2}
                style={sev ? { filter: `drop-shadow(0 0 4px ${COLOR[sev]})` } : undefined}
                pointerEvents="none"
              />
            </g>
          );
        })}

        <text x={8} y={16} fill="#9ca3af" fontSize={10} fontWeight={700}>
          {view === 'front' ? 'DROITE' : 'GAUCHE'}
        </text>
        <text x={192} y={16} fill="#9ca3af" fontSize={10} fontWeight={700} textAnchor="end">
          {view === 'front' ? 'GAUCHE' : 'DROITE'}
        </text>
      </svg>

      <p className="text-center text-xs text-white/60">
        Gauche / droite = côté de ton corps. {last ? `Dernière zone : ${ZONE_LABEL[last] ?? last}.` : 'Touche une zone pour la marquer.'}
      </p>

      {zones.length > 0 && (
        <ul className="space-y-2">
          {zones.map((m) => (
            <li key={m.zone} className="flex items-center justify-between rounded-xl bg-ink-800 px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ background: COLOR[m.severity] }} />
                {ZONE_LABEL[m.zone] ?? m.zone}
              </span>
              <button
                type="button"
                className="px-2 py-1 text-xs text-white/60 underline"
                onClick={() => onChange(zones.filter((x) => x.zone !== m.zone))}
              >
                Retirer
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
