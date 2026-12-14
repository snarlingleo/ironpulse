import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useRegisterSW } from 'virtual:pwa-register/react';
import {
  Activity, CalendarDays, CheckCircle2, Database, Download, Dumbbell, HeartPulse, LineChart,
  Upload, Wifi, WifiOff,
} from 'lucide-react';
import { db, getProfile, upsertDailyMetric } from './db/db';
import { downloadBackup, restoreBackup } from './utils/backup';
import { todayISO } from './utils/date';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { WorkoutTab } from './features/workout/WorkoutTab';
import { Onboarding } from './features/onboarding/Onboarding';
import { CoachTab } from './features/coach/CoachTab';
import { StatsTab } from './features/stats/StatsTab';
import { TodayTab } from './features/today/TodayTab';

type TabKey = 'today' | 'workout' | 'coach' | 'stats';

const TABS: { key: TabKey; label: string; Icon: typeof Dumbbell }[] = [
  { key: 'today', label: 'Aujourd’hui', Icon: CalendarDays },
  { key: 'workout', label: 'Séance', Icon: Dumbbell },
  { key: 'coach', label: 'Coach', Icon: HeartPulse },
  { key: 'stats', label: 'Stats', Icon: LineChart },
];

export default function App() {
  const [tab, setTab] = useState<TabKey>('today');
  const online = useOnlineStatus();
  const { offlineReady: [offlineReady], needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();
  const profile = useLiveQuery(async () => (await getProfile()) ?? null, []);

  if (profile === undefined) {
    return <div className="flex h-full items-center justify-center text-white/60">Chargement…</div>;
  }
  if (profile === null || !profile.onboardingDone) {
    return <Onboarding />;
  }

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col bg-ink-950">
      <header
        className="flex items-center justify-between border-b border-ink-700 px-4 pb-3"
        style={{ paddingTop: 'calc(var(--safe-top) + 0.75rem)' }}
      >
        <div className="flex items-center gap-2">
          <Activity className="text-pulse" />
          <h1 className="text-xl font-extrabold tracking-tight">
            Iron<span className="text-pulse">Pulse</span>
          </h1>
        </div>
        <span className="chip gap-1.5">
          {online ? <Wifi size={14} /> : <WifiOff size={14} />}
          {online ? 'En ligne' : 'Hors-ligne'}
        </span>
      </header>

      {(offlineReady || needRefresh) && (
        <div className="m-3 flex items-center justify-between gap-3 rounded-2xl bg-pulse-soft p-3 text-sm">
          <span>{needRefresh ? 'Nouvelle version disponible.' : 'Application prête : elle fonctionne désormais hors-ligne.'}</span>
          {needRefresh && (
            <button className="btn-primary min-h-0 py-2" onClick={() => void updateServiceWorker(true)}>
              Mettre à jour
            </button>
          )}
        </div>
      )}

      <main className="flex-1 overflow-y-auto px-4 py-4">
        {tab === 'today' && <TodayTab profile={profile} />}
        <div className={tab === 'workout' ? '' : 'hidden'}>
  <WorkoutTab profile={profile} />
</div>
        {tab === 'coach' && <CoachTab profile={profile} />}
        {tab === 'stats' && <StatsTab />}
      </main>

      <nav className="grid grid-cols-4 border-t border-ink-700 bg-ink-900" style={{ paddingBottom: 'var(--safe-bottom)' }}>
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex min-h-tap flex-col items-center justify-center gap-0.5 text-xs font-semibold ${
              tab === key ? 'text-pulse' : 'text-white/60'
            }`}
          >
            <Icon size={22} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Diagnostic({ tab }: { tab: TabKey }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string>('');
  const counts = useLiveQuery(async () => ({
    metrics: await db.dailyMetrics.count(),
    sessions: await db.sessions.count(),
    programs: await db.programs.count(),
  }), []);
  const today = useLiveQuery(() => db.dailyMetrics.get(todayISO()), []);
  const swActive = 'serviceWorker' in navigator;

  const run = async (fn: () => Promise<string>) => {
    try {
      setMsg(await fn());
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Erreur inconnue');
    }
  };

  return (
    <div className="space-y-4">
      <div className="card">
        <p className="text-sm text-white/60">Onglet actif</p>
        <p className="text-lg font-bold">
          {TABS.find((t) => t.key === tab)?.label}{' '}
          <span className="text-sm font-normal text-white/50">(contenu livré au Lot 6)</span>
        </p>
      </div>

      <div className="card space-y-2">
        <h2 className="flex items-center gap-2 font-bold"><CheckCircle2 className="text-pulse" size={18} />Validation du socle</h2>
        <Row label="Service Worker supporté" ok={swActive} />
        <Row label="IndexedDB (Dexie) opérationnelle" ok={counts !== undefined} />
        <p className="text-sm text-white/60">
          Séances : {counts?.sessions ?? '…'} · Programmes : {counts?.programs ?? '…'} · Check-ins : {counts?.metrics ?? '…'}
        </p>
        <p className="text-sm text-white/60">Eau aujourd’hui : {today?.waterMl ?? 0} ml</p>
        <button
          className="btn-primary w-full"
          onClick={() =>
            void run(async () => {
              await upsertDailyMetric(todayISO(), { waterMl: (today?.waterMl ?? 0) + 500 });
              return '+500 ml écrits dans IndexedDB.';
            })
          }
        >
          Test d’écriture : +500 ml d’eau
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="flex items-center gap-2 font-bold"><Database size={18} className="text-pulse" />Sauvegarde</h2>
        <button className="btn-ghost w-full" onClick={() => void run(async () => `Exporté : ${await downloadBackup()}`)}>
          <Download size={20} /> Exporter en JSON
        </button>
        <button className="btn-ghost w-full" onClick={() => fileRef.current?.click()}>
          <Upload size={20} /> Importer un JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.item(0);
            e.target.value = '';
            if (!file) return;
            void run(async () => {
              const r = await restoreBackup(file);
              return `Import réussi : ${r.rows} enregistrements dans ${r.tables} tables.`;
            });
          }}
        />
        {msg && <p className="rounded-xl bg-ink-800 p-3 text-sm">{msg}</p>}
      </div>
    </div>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>{label}</span>
      <span className={ok ? 'font-semibold text-priority' : 'font-semibold text-injury'}>{ok ? 'OK' : 'KO'}</span>
    </div>
  );
}
