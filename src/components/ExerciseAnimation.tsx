import { useEffect, useId, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { getExercise } from '../data/exercises';
import type { MuscleGroup } from '../types';
import type { AnimKey } from '../data/exerciseTypes';

type Pt = readonly [number, number];
type Joint = 'h' | 's' | 'p' | 'k' | 'a' | 'w';

/** h tête · s épaule · p bassin · e coude · w poignet · k genou · a cheville · t orteil */
interface Pose {
  h: Pt; s: Pt; p: Pt; e: Pt; w: Pt; k: Pt; a: Pt; t: Pt;
  /** Origine du bras si différente de l’épaule (vues de face). */
  sh?: Pt;
  /** Segments supplémentaires (deuxième bras, jambe arrière…). Même nombre dans les deux poses. */
  x?: readonly (readonly Pt[])[];
}
type Body = Pick<Pose, 'h' | 's' | 'p' | 'k' | 'a' | 't'>;

type Shape =
  | { k: 'r'; x: number; y: number; w: number; h: number }
  | { k: 'l'; x1: number; y1: number; x2: number; y2: number };

interface Anim {
  a: Pose;
  b: Pose;
  track: Joint;
  load: 'bar' | 'db' | 'cable' | 'none';
  anchor?: Pt;
  scene: Shape[];
}

const r = (x: number, y: number, w: number, h: number): Shape => ({ k: 'r', x, y, w, h });
const l = (x1: number, y1: number, x2: number, y2: number): Shape => ({ k: 'l', x1, y1, x2, y2 });

const BODY = '#e5e7eb';
const LIMB = '#c6f432';
const GEAR = '#f59e0b';

/* ───────────── Positions de base ───────────── */
const STAND: Body = { h: [100, 28], s: [100, 42], p: [100, 76], k: [100, 97], a: [100, 117], t: [108, 117] };
const LYING: Body = { h: [56, 82], s: [70, 86], p: [108, 86], k: [128, 98], a: [122, 117], t: [130, 117] };
const INCL: Body = { h: [70, 52], s: [78, 64], p: [98, 92], k: [122, 90], a: [120, 117], t: [128, 117] };
const ROW: Body = { h: [72, 56], s: [84, 62], p: [118, 76], k: [122, 96], a: [118, 117], t: [126, 117] };
const SEATED: Body = { h: [102, 46], s: [100, 60], p: [100, 94], k: [130, 90], a: [138, 104], t: [144, 104] };
const BAR_BASE = [l(66, 20, 134, 20), l(66, 20, 66, 118), l(134, 20, 134, 118)];

const ANIMS: Record<AnimKey, Anim> = {
  lying_press: {
    a: { ...LYING, e: [86, 78], w: [74, 70] },
    b: { ...LYING, e: [72, 68], w: [72, 52] },
    track: 'w', load: 'bar',
    scene: [r(50, 90, 80, 5), l(60, 95, 60, 118), l(120, 95, 120, 118)],
  },
  incline_press: {
    a: { ...INCL, e: [96, 66], w: [84, 58] },
    b: { ...INCL, e: [79, 48], w: [80, 32] },
    track: 'w', load: 'db',
    scene: [l(73, 68, 93, 96), r(90, 98, 34, 4), l(100, 102, 100, 118)],
  },
  pushup: {
    a: { h: [44, 96], s: [60, 100], p: [105, 106], k: [128, 110], a: [150, 114], t: [158, 116], e: [80, 104], w: [60, 114] },
    b: { h: [44, 72], s: [60, 78], p: [105, 92], k: [128, 100], a: [150, 108], t: [158, 114], e: [60, 96], w: [60, 114] },
    track: 's', load: 'none', scene: [],
  },
  dip: {
    a: { h: [100, 38], s: [98, 52], p: [94, 84], k: [98, 100], a: [86, 114], t: [80, 115], e: [82, 62], w: [98, 68] },
    b: { h: [100, 18], s: [98, 32], p: [94, 64], k: [98, 82], a: [86, 98], t: [82, 100], e: [98, 50], w: [98, 68] },
    track: 's', load: 'none', scene: [r(84, 68, 30, 4), l(112, 72, 112, 118)],
  },
  fly: {
    a: { ...STAND, e: [84, 50], w: [68, 58] },
    b: { ...STAND, e: [92, 56], w: [99, 64] },
    track: 'w', load: 'cable', anchor: [30, 8], mirror: true, scene: [l(30, 8, 30, 118)],
  },
  vertical_pull: {
    a: { h: [106, 44], s: [100, 56], p: [100, 90], k: [106, 104], a: [98, 114], t: [104, 115], e: [100, 38], w: [100, 20] },
    b: { h: [106, 12], s: [100, 32], p: [100, 66], k: [106, 82], a: [98, 94], t: [104, 95], e: [90, 38], w: [100, 20] },
    track: 's', load: 'none', scene: BAR_BASE,
  },
  horizontal_row: {
    a: { ...ROW, e: [85, 80], w: [86, 98] },
    b: { ...ROW, e: [106, 66], w: [92, 76] },
    track: 'w', load: 'bar', scene: [],
  },
  seated_row: {
    a: { ...SEATED, e: [118, 64], w: [136, 66] },
    b: { ...SEATED, e: [86, 72], w: [104, 70] },
    track: 'w', load: 'cable', anchor: [176, 66],
    scene: [r(84, 98, 28, 5), l(144, 94, 144, 114), l(176, 66, 176, 118)],
  },
  inverted_row: {
    a: { h: [52, 96], s: [66, 92], p: [108, 100], k: [130, 106], a: [152, 114], t: [158, 116], e: [66, 81], w: [66, 70] },
    b: { h: [52, 78], s: [66, 76], p: [108, 90], k: [130, 98], a: [152, 110], t: [158, 115], e: [78, 84], w: [66, 70] },
    track: 's', load: 'bar', scene: [l(40, 70, 40, 118), l(40, 70, 72, 70)],
  },
  overhead_press: {
    a: { ...STAND, h: [97, 28], e: [110, 54], w: [102, 38] },
    b: { ...STAND, h: [97, 28], e: [101, 26], w: [101, 10] },
    track: 'w', load: 'bar', scene: [],
  },
  lateral_raise: {
    a: {
      ...STAND, sh: [112, 44], e: [116, 62], w: [118, 80],
      x: [[[88, 44], [112, 44]], [[88, 44], [84, 62], [82, 80]]],
    },
    b: {
      ...STAND, sh: [112, 44], e: [130, 46], w: [146, 44],
      x: [[[88, 44], [112, 44]], [[88, 44], [70, 46], [54, 44]]],
    },
    track: 'w', load: 'db', scene: [],
  },
  rear_delt: {
    a: { ...STAND, e: [118, 46], w: [136, 44] },
    b: { ...STAND, e: [94, 36], w: [110, 30] },
    track: 'w', load: 'cable', anchor: [176, 40], scene: [l(176, 20, 176, 118)],
  },
  curl: {
    a: { ...STAND, e: [102, 60], w: [104, 80] },
    b: { ...STAND, e: [102, 60], w: [114, 42] },
    track: 'w', load: 'bar', scene: [],
  },
  triceps_ext: {
    a: { ...STAND, h: [108, 30], e: [101, 26], w: [92, 40] },
    b: { ...STAND, h: [108, 30], e: [101, 26], w: [101, 10] },
    track: 'w', load: 'db', scene: [],
  },
  pushdown: {
    a: { ...STAND, e: [104, 62], w: [114, 50] },
    b: { ...STAND, e: [104, 62], w: [106, 82] },
    track: 'w', load: 'cable', anchor: [124, 6], scene: [r(116, 3, 16, 5)],
  },
  squat: {
    a: { h: [104, 50], s: [98, 64], p: [84, 94], k: [108, 92], a: [102, 117], t: [112, 117], e: [100, 72], w: [95, 61] },
    b: { ...STAND, e: [93, 52], w: [96, 40] },
    track: 'p', load: 'bar', scene: [],
  },
  lunge: {
    a: {
      h: [100, 44], s: [100, 58], p: [100, 92], k: [122, 92], a: [118, 117], t: [126, 117],
      e: [100, 76], w: [100, 94], x: [[[100, 92], [86, 112], [68, 117]]],
    },
    b: {
      h: [100, 28], s: [100, 42], p: [100, 76], k: [112, 96], a: [116, 117], t: [124, 117],
      e: [100, 60], w: [100, 78], x: [[[100, 76], [90, 98], [80, 117]]],
    },
    track: 'p', load: 'db', scene: [],
  },
  hinge: {
    a: { h: [134, 54], s: [118, 58], p: [88, 76], k: [96, 98], a: [100, 117], t: [108, 117], e: [117, 76], w: [116, 94] },
    b: { ...STAND, e: [103, 60], w: [104, 78] },
    track: 'w', load: 'bar', scene: [],
  },
  hip_thrust: {
    a: { h: [56, 70], s: [66, 80], p: [102, 104], k: [124, 92], a: [128, 117], t: [136, 117], e: [84, 92], w: [98, 100] },
    b: { h: [56, 70], s: [66, 80], p: [104, 84], k: [126, 84], a: [128, 117], t: [136, 117], e: [84, 86], w: [102, 82] },
    track: 'p', load: 'bar', scene: [r(46, 84, 30, 5), l(54, 89, 54, 118)],
  },
  leg_extension: {
    a: { h: [82, 38], s: [80, 52], p: [84, 86], k: [110, 88], a: [106, 112], t: [114, 113], e: [90, 68], w: [100, 82] },
    b: { h: [82, 38], s: [80, 52], p: [84, 86], k: [110, 88], a: [136, 88], t: [144, 86], e: [90, 68], w: [100, 82] },
    track: 'a', load: 'none', scene: [r(68, 90, 40, 5), l(70, 44, 70, 92), l(80, 95, 80, 118)],
  },
  leg_curl: {
    a: { h: [48, 90], s: [60, 94], p: [100, 96], k: [128, 96], a: [160, 96], t: [168, 96], e: [66, 100], w: [76, 98] },
    b: { h: [48, 90], s: [60, 94], p: [100, 96], k: [128, 96], a: [134, 70], t: [142, 66], e: [66, 100], w: [76, 98] },
    track: 'a', load: 'none', scene: [r(40, 100, 100, 5), l(50, 105, 50, 118), l(130, 105, 130, 118)],
  },
  leg_press: {
    a: { h: [56, 74], s: [66, 84], p: [88, 104], k: [108, 82], a: [128, 94], t: [134, 86], e: [76, 96], w: [86, 102] },
    b: { h: [56, 74], s: [66, 84], p: [88, 104], k: [116, 88], a: [146, 76], t: [152, 70], e: [76, 96], w: [86, 102] },
    track: 'a', load: 'none', scene: [l(52, 78, 90, 116), l(112, 110, 164, 58)],
  },
  calf_raise: {
    a: { h: [100, 28], s: [100, 42], p: [100, 76], k: [100, 96], a: [100, 112], t: [112, 113], e: [103, 58], w: [104, 74] },
    b: { h: [100, 20], s: [100, 34], p: [100, 68], k: [100, 88], a: [100, 104], t: [112, 113], e: [103, 50], w: [104, 66] },
    track: 'p', load: 'db', scene: [r(86, 114, 36, 4)],
  },
  crunch: {
    a: { h: [50, 108], s: [62, 110], p: [100, 112], k: [122, 98], a: [128, 116], t: [136, 117], e: [52, 102], w: [56, 100] },
    b: { h: [68, 86], s: [74, 94], p: [100, 112], k: [122, 98], a: [128, 116], t: [136, 117], e: [64, 86], w: [68, 84] },
    track: 's', load: 'none', scene: [],
  },
  plank: {
    a: { h: [44, 84], s: [58, 88], p: [104, 100], k: [128, 106], a: [152, 112], t: [158, 116], e: [58, 114], w: [80, 114] },
    b: { h: [44, 83], s: [58, 87], p: [104, 97], k: [128, 103], a: [152, 111], t: [158, 116], e: [58, 114], w: [80, 114] },
    track: 'p', load: 'none', scene: [],
  },
  leg_raise: {
    a: { h: [106, 44], s: [100, 56], p: [100, 90], k: [101, 106], a: [100, 117], t: [106, 117], e: [100, 38], w: [100, 20] },
    b: { h: [106, 44], s: [100, 56], p: [100, 90], k: [124, 88], a: [146, 86], t: [152, 86], e: [100, 38], w: [100, 20] },
    track: 'a', load: 'none', scene: BAR_BASE,
  },
};

/* ───────────── Chronologie liée au tempo ───────────── */
interface Timeline { dur: number; keyTimes: string; splines: string }

/** Tempo « excentrique-pause basse-concentrique-pause haute » ; A→B = phase concentrique. */
function buildTimeline(tempo: string): Timeline {
  const [ecc = 2, bottom = 0, con = 1, top = 0] = tempo
    .split('-')
    .map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0));
  const c = Math.max(con, 1);
  const e = Math.max(ecc, 1);
  const q = Math.max(top, 0.5);
  const b = Math.max(bottom, 0.5);
  const total = c + q + e + b;
  const k1 = c / total;
  const k2 = (c + q) / total;
  const k3 = (c + q + e) / total;
  return {
    dur: total,
    keyTimes: `0;${k1};${k2};${k3};1`,
    splines: '.4 0 .2 1;0 0 1 1;.4 0 .2 1;0 0 1 1',
  };
}

function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState<boolean>(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (ev: MediaQueryListEvent) => setReduced(ev.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/* ───────────── Briques SVG ───────────── */
function Anim({ attr, a, b, tl }: { attr: string; a: string | number; b: string | number; tl: Timeline }) {
  return (
    <animate
      attributeName={attr}
      values={`${a};${b};${b};${a};${a}`}
      dur={`${tl.dur}s`}
      keyTimes={tl.keyTimes}
      calcMode="spline"
      keySplines={tl.splines}
      repeatCount="indefinite"
    />
  );
}

/* ───────────── Personnage articulé ───────────── */
const SKIN = '#e5e7eb';
const FAR = '#4b5563';
const FAR_LIMB = '#7a8f26';

const segPath = (a: Pt, b: Pt): string => `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
const shift = (pts: readonly Pt[], dx: number, dy = 0): Pt[] => pts.map((q): Pt => [q[0] + dx, q[1] + dy]);
const flip = (pts: readonly Pt[]): Pt[] => pts.map((q): Pt => [200 - q[0], q[1]]);
const armOf = (po: Pose): Pt[] => [po.sh ?? po.s, po.e, po.w];
const legOf = (po: Pose): Pt[] => [po.p, po.k, po.a, po.t];

interface Chain { a: readonly Pt[]; b: readonly Pt[]; w: readonly number[]; stroke: string }

/** Du plus éloigné (dessiné en premier) au plus proche. */
function buildChains(from: Pose, to: Pose, mirror: boolean): Chain[] {
  const out: Chain[] = [];
  const legW = [10, 8, 5];
  const armW = [6.5, 5.5];
  out.push({ a: shift(legOf(from), -4), b: shift(legOf(to), -4), w: legW, stroke: FAR });
  if (from.sh === undefined) {
    out.push(
      mirror
        ? { a: flip(armOf(from)), b: flip(armOf(to)), w: armW, stroke: FAR_LIMB }
        : { a: shift(armOf(from), -3), b: shift(armOf(to), -3), w: armW, stroke: FAR_LIMB },
    );
  }
  (from.x ?? []).forEach((s, k) => {
    out.push({ a: s, b: to.x?.[k] ?? s, w: Array.from({ length: s.length - 1 }, () => 6), stroke: FAR });
  });
  out.push({ a: [from.s, from.p], b: [to.s, to.p], w: [14], stroke: SKIN });
  out.push({ a: [from.h, from.s], b: [to.h, to.s], w: [4.5], stroke: SKIN });
  const dx = mirror ? 4 : 0;
  out.push({ a: shift(legOf(from), dx), b: shift(legOf(to), dx), w: legW, stroke: SKIN });
  out.push({ a: armOf(from), b: armOf(to), w: armW, stroke: LIMB });
  return out;
}

function musclePt(g: MuscleGroup, po: Pose): Pt {
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const shoulder = po.sh ?? po.s;
  switch (g) {
    case 'chest': return mid(po.s, mid(po.s, po.p));
    case 'back': return mid(po.s, po.p);
    case 'core': return mid(mid(po.s, po.p), po.p);
    case 'shoulders': return shoulder;
    case 'biceps':
    case 'triceps': return mid(shoulder, po.e);
    case 'quads':
    case 'hamstrings': return mid(po.p, po.k);
    case 'glutes': return po.p;
    case 'calves': return mid(po.k, po.a);
  }
}

function Seg({ a, b, play, tl, stroke, width }: {
  a: string; b: string; play: boolean; tl: Timeline; stroke: string; width: number;
}) {
  return (
    <path d={play ? a : b} stroke={stroke} strokeWidth={width} fill="none">
      {play && <Anim attr="d" a={a} b={b} tl={tl} />}
    </path>
  );
}

function Dot({ a, b, play, tl, r, fill, stroke, strokeWidth = 0 }: {
  a: Pt; b: Pt; play: boolean; tl: Timeline; r: number; fill: string; stroke?: string; strokeWidth?: number;
}) {
  return (
    <circle cx={play ? a[0] : b[0]} cy={play ? a[1] : b[1]} r={r} fill={fill} stroke={stroke} strokeWidth={strokeWidth}>
      {play && (
        <>
          <Anim attr="cx" a={a} b={b} tl={tl} />
          <Anim attr="cy" a={a} b={b} tl={tl} />
        </>
      )}
    </circle>
  );
}

function Figure({ from, to, play, tl, ghost = false, mirror = false, muscle }: {
  from: Pose; to: Pose; play: boolean; tl: Timeline; ghost?: boolean; mirror?: boolean; muscle?: MuscleGroup;
}) {
  const chains = buildChains(from, to, mirror);
  const handA = from.w;
  const handB = to.w;
  return (
    <g opacity={ghost ? 0.25 : 1} strokeLinecap="round" strokeLinejoin="round">
      {chains.map((c, ci) =>
        c.w.map((w, i) => (
          <Seg
            key={`${ci}-${i}`}
            a={segPath(c.a[i], c.a[i + 1])}
            b={segPath(c.b[i], c.b[i + 1])}
            play={play} tl={tl} stroke={c.stroke} width={w}
          />
        )),
      )}
      {muscle && !ghost && (
        <Dot a={musclePt(muscle, from)} b={musclePt(muscle, to)} play={play} tl={tl} r={10} fill={LIMB} fillOpacity={r === 10 ? 0.38 : 1} />
      )}
      <Dot a={from.h} b={to.h} play={play} tl={tl} r={8} fill="#12151a" stroke={SKIN} strokeWidth={3} />
      <Dot a={handA} b={handB} play={play} tl={tl} r={3.6} fill={LIMB} />
      {mirror && <Dot a={[200 - handA[0], handA[1]]} b={[200 - handB[0], handB[1]]} play={play} tl={tl} r={3.6} fill={FAR_LIMB} />}
    </g>
  );
}

function Load({ spec, play, tl }: { spec: Anim; play: boolean; tl: Timeline }) {
  if (spec.load === 'none') return null;
  const [ax, ay] = spec.a.w;
  const [bx, by] = spec.b.w;
  const cx = play ? ax : bx;
  const cy = play ? ay : by;
  const moving = play && (
    <>
      <Anim attr="cx" a={ax} b={bx} tl={tl} />
      <Anim attr="cy" a={ay} b={by} tl={tl} />
    </>
  );
  if (spec.load === 'cable' && spec.anchor) {
    const [nx, ny] = spec.anchor;
    return (
      <g>
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#9ca3af" strokeWidth={1.5}>
          {play && (
            <>
              <Anim attr="x1" a={ax} b={bx} tl={tl} />
              <Anim attr="y1" a={ay} b={by} tl={tl} />
            </>
          )}
        </line>
        <circle cx={cx} cy={cy} r={3.5} fill={GEAR}>{moving}</circle>
      </g>
    );
  }
  if (spec.load === 'bar') {
    return (
      <circle cx={cx} cy={cy} r={6} fill="none" stroke={GEAR} strokeWidth={3}>{moving}</circle>
    );
  }
  return <circle cx={cx} cy={cy} r={4.5} fill={GEAR}>{moving}</circle>;
}

function Trajectory({ spec, markerId }: { spec: Anim; markerId: string }) {
  const [ax, ay] = spec.a[spec.track];
  const [bx, by] = spec.b[spec.track];
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.hypot(dx, dy) < 8) return null;
  const cx = (ax + bx) / 2 - dy * 0.18;
  const cy = (ay + by) / 2 + dx * 0.18;
  return (
    <path
      d={`M ${ax} ${ay} Q ${cx} ${cy} ${bx} ${by}`}
      fill="none" stroke={LIMB} strokeWidth={2} strokeDasharray="4 3"
      markerEnd={`url(#${markerId})`} opacity={0.9}
    />
  );
}

/* ───────────── Composant public ───────────── */
export interface ExerciseAnimationProps {
  exerciseId: string;
  className?: string;
  showControls?: boolean;
  mirror?: boolean;
}

export function ExerciseAnimation({ exerciseId, className = '', showControls = true }: ExerciseAnimationProps) {
  const exercise = getExercise(exerciseId);
  const reduced = usePrefersReducedMotion();
  const [manual, setManual] = useState<boolean | null>(null);
  const markerId = `arrow${useId().replace(/:/g, '')}`;
  const tempo = exercise?.defaultTempo ?? '2-0-1-0';
  const tl = useMemo(() => buildTimeline(tempo), [tempo]);

  if (!exercise) {
    return (
      <div className="card text-sm text-white/60">
        Animation indisponible : exercice « {exerciseId} » introuvable.
      </div>
    );
  }

  const spec = ANIMS[exercise.anim];
  const play = manual ?? !reduced;

  return (
    <figure className={`rounded-2xl border border-ink-700 bg-ink-900 p-3 ${className}`}>
      <svg
        key={`${exerciseId}-${play}`}
        viewBox="0 0 200 130"
        role="img"
        aria-label={`Démonstration animée : ${exercise.name}`}
        className="h-auto w-full"
      >
        <defs>
          <marker id={markerId} viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 L6 3 L0 6 z" fill={LIMB} />
          </marker>
        </defs>
        {spec.scene.map((s, i) =>
          s.k === 'r' ? (
            <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={2} fill="#252a33" stroke="#343b47" />
          ) : (
            <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} stroke="#4b5563" strokeWidth={3} strokeLinecap="round" />
          ),
        )}
        <line x1={10} y1={118} x2={190} y2={118} stroke="#343b47" strokeWidth={2} />
        <Figure from={spec.a} to={spec.a} play={false} tl={tl} ghost mirror={spec.mirror === true} />
        <Trajectory spec={spec} markerId={markerId} />
        <Figure
          from={spec.a} to={spec.b} play={play} tl={tl}
          mirror={spec.mirror === true} muscle={exercise.muscleGroup}
        />
        <Load spec={spec} play={play} tl={tl} />
      </svg>
      <figcaption className="mt-2 flex items-center justify-between gap-3 text-xs text-white/60">
        <span>
          {exercise.isometric
            ? 'Tiens la position, corps aligné.'
            : 'Fantôme : départ · Plein : contraction · Flèche : trajectoire'}
        </span>
        {showControls && (
          <button
            type="button"
            className="btn-ghost min-h-0 px-3 py-2 text-xs"
            aria-label={play ? 'Mettre l’animation en pause' : 'Lancer l’animation'}
            onClick={() => setManual(!play)}
          >
            {play ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
