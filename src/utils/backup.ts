import { db, DB_SCHEMA_VERSION } from '../db/db';
import type { BackupFile } from '../types';

export async function buildBackup(): Promise<BackupFile> {
  const data: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    data[table.name] = await table.toArray();
  }
  return {
    app: 'IronPulse',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function downloadBackup(): Promise<string> {
  const backup = await buildBackup();
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const name = `ironpulse-backup-${backup.exportedAt.slice(0, 10)}.json`;
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5_000);
  return name;
}

function isBackupFile(value: unknown): value is BackupFile {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<BackupFile>;
  return (
    v.app === 'IronPulse' &&
    typeof v.schemaVersion === 'number' &&
    typeof v.data === 'object' &&
    v.data !== null
  );
}

/** Restaure une sauvegarde en remplaçant intégralement les données locales. */
export async function restoreBackup(file: File): Promise<{ tables: number; rows: number }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('Fichier illisible : ce n’est pas un JSON valide.');
  }
  if (!isBackupFile(parsed)) {
    throw new Error('Fichier invalide : ce n’est pas une sauvegarde IronPulse.');
  }
  if (parsed.schemaVersion > DB_SCHEMA_VERSION) {
    throw new Error('Sauvegarde issue d’une version plus récente de l’application.');
  }

  const backup = parsed;
  let tables = 0;
  let rows = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const items = backup.data[table.name];
      await table.clear();
      if (Array.isArray(items) && items.length > 0) {
        await table.bulkPut(items);
        tables += 1;
        rows += items.length;
      }
    }
  });

  return { tables, rows };
}
