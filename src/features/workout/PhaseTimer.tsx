import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { speak, vibrate } from '../../utils/feedback';

export interface Phase { label: string; sec: number; kind: 'prep' | 'work' | 'rest' }

export interface PhaseTimerProps {
  phases: Phase[];
  voice: boolean;
  onFinish?: () => void;
}

const KIND_CLASS: Record<Phase['kind'], string> = {
  prep: 'text-gene', work: 'text-pulse', rest: 'text-white/70',
};

function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function PhaseTimer({ phases, voice, onFinish }: PhaseTimerProps) {
  const first = (phases.length > 0 ? phases[0].sec : 0) * 1000;
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(first);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const idxRef = useRef(0);
  const endRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      const rem = endRef.current - Date.now();
      if (rem > 0) {
        setLeft(rem);
        return;
      }
      const next = idxRef.current + 1;
      if (next >= phases.length) {
        window.clearInterval(t);
        setRunning(false);
        setFinished(true);
        setLeft(0);
        vibrate([400, 150, 400]);
        if (voice) speak('Terminé');
        onFinish?.();
        return;
      }
      idxRef.current = next;
      setIdx(next);
      endRef.current += phases[next].sec * 1000;
      setLeft(Math.max(0, endRef.current - Date.now()));
      vibrate(phases[next].kind === 'work' ? [250] : [120, 80, 120]);
      if (voice) speak(phases[next].label);
    }, 200);
    return () => window.clearInterval(t);
  }, [running, phases, voice, onFinish]);

  const toggle = (): void => {
    if (running) {
      setRunning(false);
      return;
    }
    if (finished || phases.length === 0) return;
    endRef.current = Date.now() + left;
    setRunning(true);
    if (voice && idx === 0) speak(phases[0].label);
  };

  const reset = (): void => {
    setRunning(false);
    setFinished(false);
    idxRef.current = 0;
    setIdx(0);
    setLeft(first);
  };

  const phase = phases.length > 0 ? phases[Math.min(idx, phases.length - 1)] : undefined;

  return (
    <div className="space-y-3 text-center">
      <p className={`text-sm font-semibold uppercase tracking-wide ${phase ? KIND_CLASS[phase.kind] : ''}`}>
        {finished ? 'Terminé' : phase?.label ?? '—'}
      </p>
      <p className="text-6xl font-extrabold tabular-nums">{clock(left)}</p>
      <p className="text-xs text-white/50">Phase {Math.min(idx + 1, phases.length)} / {phases.length}</p>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button type="button" className="btn-primary" onClick={toggle} disabled={finished}>
          {running ? <Pause size={20} /> : <Play size={20} />}
          {running ? 'Pause' : 'Démarrer'}
        </button>
        <button type="button" className="btn-ghost" aria-label="Réinitialiser" onClick={reset}>
          <RotateCcw size={20} />
        </button>
      </div>
    </div>
  );
}
