import { useMemo, useState } from 'react';
import { PhaseTimer, type Phase } from './PhaseTimer';
import { Stepper } from './Stepper';

type Mode = 'emom' | 'amrap' | 'tabata' | 'iso';

const MODES: { key: Mode; label: string }[] = [
  { key: 'emom', label: 'EMOM' },
  { key: 'amrap', label: 'AMRAP' },
  { key: 'tabata', label: 'Tabata' },
  { key: 'iso', label: 'Gainage' },
];

const PREP: Phase = { label: 'Prépare-toi', sec: 5, kind: 'prep' };

function build(mode: Mode, value: number): Phase[] {
  switch (mode) {
    case 'emom':
      return [PREP, ...Array.from({ length: value }, (_, i): Phase => ({ label: `Minute ${i + 1}`, sec: 60, kind: 'work' }))];
    case 'amrap':
      return [PREP, { label: `AMRAP ${value} minutes, c’est parti`, sec: value * 60, kind: 'work' }];
    case 'tabata': {
      const rounds: Phase[] = [];
      for (let r = 1; r <= value; r++) {
        rounds.push({ label: `Round ${r}, travail`, sec: 20, kind: 'work' });
        if (r < value) rounds.push({ label: 'Repos', sec: 10, kind: 'rest' });
      }
      return [PREP, ...rounds];
    }
    case 'iso':
      return [PREP, { label: 'Tiens la position', sec: value, kind: 'work' }];
  }
}

const DEFAULTS: Record<Mode, { value: number; step: number; min: number; max: number; unit: string }> = {
  emom: { value: 10, step: 1, min: 2, max: 60, unit: 'min' },
  amrap: { value: 10, step: 1, min: 1, max: 60, unit: 'min' },
  tabata: { value: 8, step: 1, min: 1, max: 16, unit: 'rounds' },
  iso: { value: 30, step: 5, min: 10, max: 300, unit: 's' },
};

export function Chronos({ voice }: { voice: boolean }) {
  const [mode, setMode] = useState<Mode>('emom');
  const [values, setValues] = useState<Record<Mode, number>>({
    emom: DEFAULTS.emom.value, amrap: DEFAULTS.amrap.value, tabata: DEFAULTS.tabata.value, iso: DEFAULTS.iso.value,
  });
  const cfg = DEFAULTS[mode];
  const value = values[mode];
  const phases = useMemo(() => build(mode, value), [mode, value]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {MODES.map((m) => (
          <button key={m.key} type="button" className={`${mode === m.key ? 'btn-primary' : 'btn-ghost'} px-1 text-sm`} onClick={() => setMode(m.key)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="card flex items-center justify-between">
        <span className="text-sm text-white/70">
          {mode === 'tabata' ? '20 s travail / 10 s repos' : mode === 'iso' ? 'Compte à rebours de 5 s avant le maintien' : 'Durée'}
        </span>
        <Stepper
          value={value} step={cfg.step} min={cfg.min} max={cfg.max} unit={cfg.unit}
          onChange={(v) => setValues({ ...values, [mode]: v })}
        />
      </div>
      <div className="card">
        <PhaseTimer key={`${mode}-${value}`} phases={phases} voice={voice} />
      </div>
    </div>
  );
}
