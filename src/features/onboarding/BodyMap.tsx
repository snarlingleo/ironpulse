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
  z('neck', false, 100, 66, 9, 9),
  z('abs', false, 100, 158, 12, 24),
  z('shoulder', true, 64, 88, 14, 12),
  z('chest', true, 85, 112, 15, 13),
  z('ribs', true, 76, 142, 10, 16),
  z('biceps', true, 54, 122, 8, 17),
  z('elbow', true, 50, 152, 8, 8),
  z('forearm', true, 45, 180, 8, 18),
  z('wrist', true, 41, 207, 8, 7),
  z('hip', true, 82, 200, 12, 10),
  z('quad', true, 80, 248, 14, 30),
  z('knee', true, 80, 294, 10, 10),
  z('ankle', true, 78, 368, 8, 8),
];

const BACK: ZoneShape[] = [
  z('neck', false, 100, 66, 9, 9),
  z('upper_back', false, 100, 108, 24, 16),
  z('lower_back', false, 100, 160, 14, 14),
  z('shoulder', true, 64, 88, 14, 12),
  z('triceps', true, 54, 122, 8, 17),
  z('elbow', true, 50, 152, 8, 8),
  z('forearm', true, 45, 180, 8, 18),
  z('wrist', true, 41, 207, 8, 7),
  z('glute', true, 84, 208, 15, 14),
  z('hamstring', true, 80, 256, 13, 30),
  z('knee', true, 80, 294, 10, 10),
  z('calf', true, 80, 332, 11, 24),
  z('ankle', true, 78, 368, 8, 8),
];

const COLOR: Record<ZoneSeverity, string> = { red: '#ef4444', orange: '#f59e0b', green: '#22c55e' };

const TOOLS: { key: Tool; label: string; cls: string }[] = [
  { key: 'red', label: 'Blessure / arrêt', cls: 'bg-injury' },
  { key: 'orange', label: 'Gêne articulaire', cls: 'bg-gene' },
  { key: 'green', label: 'Priorité muscle', cls: 'bg-priority' },
  { key: 'erase', label: 'Effacer', cls: 'bg-ink-600' },
];

interface Cell { id: BodyZoneId; cx: number; cy: number; rx: number; ry: number }

export interface BodyMapProps {
  zones: ZoneMark[];
  onChange: (zones: ZoneMark[]) => void;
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

  const body = '#1f242c';

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {(['front', 'back'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={view === v ? 'btn-primary' : 'btn-ghost'}
          >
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

      <svg viewBox="0 0 200 390" className="mx-auto h-auto w-full max-w-xs" role="group" aria-label="Carte anatomique">
        <circle cx={100} cy={40} r={17} fill={body} />
        <rect x={68} y={78} width={64} height={128} rx={18} fill={body} />
        <line x1={60} y1={92} x2={44} y2={208} stroke={body} strokeWidth={16} strokeLinecap="round" />
        <line x1={140} y1={92} x2={156} y2={208} stroke={body} strokeWidth={16} strokeLinecap="round" />
        <line x1={86} y1={204} x2={80} y2={372} stroke={body} strokeWidth={26} strokeLinecap="round" />
        <line x1={114} y1={204} x2={120} y2={372} stroke={body} strokeWidth={26} strokeLinecap="round" />

        {cells.map((c) => {
          const sev = marks.get(c.id);
          return (
            <ellipse
              key={c.id}
              cx={c.cx} cy={c.cy} rx={c.rx} ry={c.ry}
              role="button"
              aria-label={`${ZONE_LABEL[c.id] ?? c.id}${sev ? ` : ${sev}` : ''}`}
              fill={sev ? COLOR[sev] : 'transparent'}
              fillOpacity={sev ? 0.75 : 0}
              stroke={sev ? COLOR[sev] : '#ffffff'}
              strokeOpacity={sev ? 1 : 0.22}
              strokeWidth={1.5}
              style={{ cursor: 'pointer' }}
              onClick={() => apply(c.id)}
            />
          );
        })}

        <text x={10} y={20} fill="#9ca3af" fontSize={11} fontWeight={700}>
          {view === 'front' ? 'DROITE' : 'GAUCHE'}
        </text>
        <text x={190} y={20} fill="#9ca3af" fontSize={11} fontWeight={700} textAnchor="end">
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
