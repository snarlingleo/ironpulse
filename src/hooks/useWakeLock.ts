import { useEffect, useState } from 'react';

/** Maintient l'écran allumé tant que `active` est vrai. Renvoie true si le verrou est actif. */
export function useWakeLock(active: boolean): boolean {
  const [on, setOn] = useState(false);

  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    const holder: { s: WakeLockSentinel | null } = { s: null };
    let cancelled = false;

    const acquire = async (): Promise<void> => {
      try {
        const s = await navigator.wakeLock.request('screen');
        if (cancelled) {
          void s.release();
          return;
        }
        holder.s = s;
        setOn(true);
        s.addEventListener('release', () => setOn(false));
      } catch {
        setOn(false);
      }
    };

    const onVisible = (): void => {
      if (document.visibilityState === 'visible' && (holder.s === null || holder.s.released)) void acquire();
    };

    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      if (holder.s) void holder.s.release();
      setOn(false);
    };
  }, [active]);

  return on;
}
