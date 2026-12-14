import { getExercise } from '../data/exercises';
import type { SetLog, WorkoutSession } from '../types';

export interface CardInput {
  session: WorkoutSession;
  label: string;
  sets: SetLog[];
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderSessionCard(input: CardInput): Promise<Blob> {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas non supporté.');

  ctx.fillStyle = '#0b0d10';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#12151a';
  rounded(ctx, 40, 40, W - 80, H - 80, 40);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText('Iron', 90, 140);
  const w = ctx.measureText('Iron').width;
  ctx.fillStyle = '#c6f432';
  ctx.fillText('Pulse', 90 + w, 140);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 34px system-ui, sans-serif';
  ctx.fillText(input.session.date.split('-').reverse().join('/'), 90, 200);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 52px system-ui, sans-serif';
  ctx.fillText(input.label.slice(0, 30), 90, 280);

  const stats: [string, string][] = [
    ['Durée', `${Math.max(1, Math.round(input.session.durationSec / 60))} min`],
    ['Tonnage', `${Math.round(input.session.tonnageKg)} kg`],
    ['Séries', String(input.sets.filter((s) => !s.isWarmup).length)],
  ];
  stats.forEach(([k, v], i) => {
    const x = 90 + i * 300;
    ctx.fillStyle = '#1f242c';
    rounded(ctx, x, 330, 270, 140, 24);
    ctx.fill();
    ctx.fillStyle = '#c6f432';
    ctx.font = '800 50px system-ui, sans-serif';
    ctx.fillText(v, x + 24, 400);
    ctx.fillStyle = '#9ca3af';
    ctx.font = '500 28px system-ui, sans-serif';
    ctx.fillText(k, x + 24, 445);
  });

  const byEx = new Map<string, SetLog[]>();
  for (const s of input.sets) if (!s.isWarmup) byEx.set(s.exerciseId, [...(byEx.get(s.exerciseId) ?? []), s]);
  let y = 560;
  let shown = 0;
  for (const [id, list] of byEx) {
    if (shown >= 8) break;
    shown += 1;
    const ex = getExercise(id);
    const best = list.reduce((m, s) => (s.loadKg > m.loadKg || (s.loadKg === m.loadKg && s.reps > m.reps) ? s : m), list[0]);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 38px system-ui, sans-serif';
    ctx.fillText((ex?.name ?? id).slice(0, 28), 90, y);
    ctx.fillStyle = '#c6f432';
    ctx.font = '700 36px system-ui, sans-serif';
    const txt = `${list.length} × ${best.reps}${best.loadKg > 0 ? ` @ ${String(best.loadKg).replace('.', ',')} kg` : ''}`;
    ctx.textAlign = 'right';
    ctx.fillText(txt, W - 90, y);
    ctx.textAlign = 'left';
    y += 82;
  }

  ctx.fillStyle = '#6b7280';
  ctx.font = '500 28px system-ui, sans-serif';
  ctx.fillText('Suivi avec IronPulse · 100 % hors-ligne', 90, H - 90);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export PNG impossible.'))), 'image/png');
  });
}

/** Partage natif si disponible, sinon téléchargement. */
export async function shareOrDownload(blob: Blob, name: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], name, { type: 'image/png' });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Ma séance IronPulse' });
      return 'shared';
    } catch {
      /* annulé : on retombe sur le téléchargement */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
