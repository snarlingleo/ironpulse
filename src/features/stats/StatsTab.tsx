import { useState } from 'react';
import { Progress } from './Progress';
import { Settings } from './Settings';
import { Share } from './Share';
import { Weekly } from './Weekly';

type Sub = 'week' | 'progress' | 'share' | 'settings';

const SUBS: { key: Sub; label: string }[] = [
  { key: 'week', label: 'Bilan' },
  { key: 'progress', label: 'Courbes' },
  { key: 'share', label: 'Partage' },
  { key: 'settings', label: 'Réglages' },
];

export function StatsTab({ initial = 'week' }: { initial?: Sub }) {
  const [sub, setSub] = useState<Sub>(initial);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-2">
        {SUBS.map((s) => (
          <button key={s.key} type="button" className={`${sub === s.key ? 'btn-primary' : 'btn-ghost'} px-1 text-sm`} onClick={() => setSub(s.key)}>
            {s.label}
          </button>
        ))}
      </div>
      {sub === 'week' && <Weekly />}
      {sub === 'progress' && <Progress />}
      {sub === 'share' && <Share />}
      {sub === 'settings' && <Settings />}
    </div>
  );
}
