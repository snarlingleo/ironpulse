import { useRef, useState } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { resetDatabase } from '../../db/db';
import { downloadBackup, restoreBackup } from '../../utils/backup';

export function Settings() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const run = async (fn: () => Promise<string>): Promise<void> => {
    try {
      setMsg(await fn());
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Erreur inconnue');
    }
  };

  return (
    <div className="card space-y-3">
      <h3 className="font-bold">Sauvegarde</h3>
      <p className="text-sm text-white/70">Tout est stocké sur cet appareil. Exporte régulièrement un fichier JSON.</p>
      <button type="button" className="btn-ghost w-full" onClick={() => void run(async () => `Exporté : ${await downloadBackup()}`)}>
        <Download size={20} />Exporter en JSON
      </button>
      <button type="button" className="btn-ghost w-full" onClick={() => fileRef.current?.click()}>
        <Upload size={20} />Importer un JSON
      </button>
      <input
        ref={fileRef} type="file" accept="application/json,.json" className="hidden"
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
      <button
        type="button" className="btn-ghost w-full text-injury"
        onClick={() => {
          if (window.confirm('Effacer TOUTES les données de cet appareil ? Action irréversible.')) {
            void resetDatabase().then(() => window.location.reload());
          }
        }}
      >
        <Trash2 size={20} />Tout effacer
      </button>
      {msg && <p className="rounded-xl bg-ink-800 p-3 text-sm">{msg}</p>}
    </div>
  );
}
