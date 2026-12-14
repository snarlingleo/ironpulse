import { useState } from 'react';
import type { UserProfile } from '../../types';
import { CheckIn } from './CheckIn';
import { Mobility } from './Mobility';
import { QuickLog } from './QuickLog';
import { Shopping } from './Shopping';

type Sub = 'day' | 'shop' | 'mobility';

const SUBS: { key: Sub; label: string }[] = [
  { key: 'day', label: 'Quotidien' },
  { key: 'shop', label: 'Courses' },
  { key: 'mobility', label: 'Mobilité' },
];

export function CoachTab({ profile }: { profile: UserProfile }) {
  const [sub, setSub] = useState<Sub>('day');
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {SUBS.map((s) => (
          <button key={s.key} type="button" className={sub === s.key ? 'btn-primary' : 'btn-ghost'} onClick={() => setSub(s.key)}>
            {s.label}
          </button>
        ))}
      </div>
      {sub === 'day' && (
        <>
          <CheckIn profile={profile} />
          <QuickLog profile={profile} />
        </>
      )}
      {sub === 'shop' && <Shopping profile={profile} />}
      {sub === 'mobility' && <Mobility profile={profile} />}
    </div>
  );
}
