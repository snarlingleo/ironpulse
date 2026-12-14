import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Link2 } from 'lucide-react';
import { ExerciseAnimation } from '../../components/ExerciseAnimation';
import { getExercise } from '../../data/exercises';
import type { PlannedExercise, ProgramDay } from '../../types';

function Row({ item }: { item: PlannedExercise }) {
  const [open, setOpen] = useState(false);
  const ex = getExercise(item.exerciseId);
  if (!ex) return null;
  const unit = ex.isometric ? ' s' : '';

  return (
    <li className="rounded-2xl border border-ink-700 bg-ink-800">
      <button type="button" onClick={() => setOpen(!open)} className="flex min-h-tap w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span>
          <span className="block font-semibold">{ex.name}</span>
          <span className="block text-xs text-white/60">
            {item.sets} × {item.repMin}–{item.repMax}{unit}
            {item.targetLoadKg !== undefined ? ` · ${item.targetLoadKg} kg` : ''} · repos {item.restSec} s · tempo {item.tempo}
          </span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            {item.supersetGroup && <span className="chip gap-1"><Link2 size={12} />Superset</span>}
            {item.caution && <span className="chip gap-1 text-gene"><AlertTriangle size={12} />Prudence</span>}
            {item.side && <span className="chip">Côté {item.side === 'right' ? 'droit' : 'gauche'}</span>}
          </span>
        </span>
        {open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </button>
      {open && (
        <div className="space-y-3 px-4 pb-4 text-sm">
          <ExerciseAnimation exerciseId={ex.id} />
          <div>
            <b>3 secondes avant de pousser</b>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-white/80">
              {ex.guide.checklist.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <div>
            <b>3 points clés</b>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-white/80">
              {ex.guide.keyPoints.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <div>
            <b>Diagnostic</b>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-white/80">
              {ex.guide.errors.map(([s, f]) => <li key={s}><i>{s}</i> → {f}</li>)}
            </ul>
          </div>
        </div>
      )}
    </li>
  );
}

export function DayCard({ day }: { day: ProgramDay }) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="text-lg font-bold">{day.label}</h3>
        <span className="chip">≈ {day.estimatedMinutes} min</span>
      </div>
      <ul className="space-y-2">
        {day.exercises.map((e) => <Row key={e.exerciseId} item={e} />)}
      </ul>
    </div>
  );
}
