import { Minus, Plus } from 'lucide-react';

export interface StepperProps {
  value: number;
  step: number;
  min?: number;
  max?: number;
  unit: string;
  onChange: (v: number) => void;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

export function Stepper({ value, step, min = 0, max = 9999, unit, onChange }: StepperProps) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Diminuer"
        className="btn-ghost h-12 min-h-0 w-12 px-0"
        onClick={() => onChange(Math.max(min, round2(value - step)))}
      >
        <Minus size={18} />
      </button>
      <span className="min-w-[4.5rem] text-center text-lg font-bold">
        {String(round2(value)).replace('.', ',')}
        <span className="ml-0.5 text-xs font-normal text-white/50">{unit}</span>
      </span>
      <button
        type="button"
        aria-label="Augmenter"
        className="btn-ghost h-12 min-h-0 w-12 px-0"
        onClick={() => onChange(Math.min(max, round2(value + step)))}
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
