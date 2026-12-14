import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import QRCode from 'qrcode';
import { Copy, DownloadCloud } from 'lucide-react';
import { getActiveProgram } from '../../db/db';
import { saveProgram } from '../../db/programRepo';
import { codeFromLocation, decodeProgram, encodeProgram, shareUrl } from '../../utils/share';

export function Share() {
  const program = useLiveQuery(async () => (await getActiveProgram()) ?? null, []);
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const url = code ? shareUrl(code) : '';

  useEffect(() => {
    if (!program) return;
    let alive = true;
    void encodeProgram(program).then((c) => { if (alive) setCode(c); });
    return () => { alive = false; };
  }, [program]);

  useEffect(() => {
    if (!url || !canvas.current) return;
    QRCode.toCanvas(canvas.current, url, { width: 280, margin: 1, errorCorrectionLevel: 'L' }).catch(() => {
      setMsg('Programme trop volumineux pour un QR code : utilise le lien.');
    });
  }, [url]);

  useEffect(() => {
    const c = codeFromLocation();
    if (c) setInput(c);
  }, []);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setMsg('Lien copié.');
    } catch {
      setMsg('Copie impossible : sélectionne le lien manuellement.');
    }
  };

  const importCode = async (): Promise<void> => {
    try {
      const p = await decodeProgram(input);
      if (!window.confirm(`Importer « ${p.name} » et le rendre actif ?`)) return;
      await saveProgram({ name: p.name, split: p.split, days: p.days, createdAt: Date.now(), rampFactor: 1, isActive: 1 });
      setMsg(`Programme « ${p.name} » importé.`);
      setInput('');
      history.replaceState(null, '', location.pathname);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Import impossible.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h3 className="font-bold">Partager mon programme</h3>
        {!program ? (
          <p className="text-sm text-white/60">Aucun programme actif.</p>
        ) : (
          <>
            <p className="text-sm text-white/70">{program.name}</p>
            <canvas ref={canvas} className="mx-auto rounded-xl bg-white" />
            <p className="text-center text-xs text-white/50">Ton ami scanne le QR code avec son téléphone. Le lien ouvre IronPulse, qui propose l’import.</p>
            <button type="button" className="btn-ghost w-full" disabled={!url} onClick={() => void copy()}>
              <Copy size={18} />Copier le lien
            </button>
          </>
        )}
      </div>

      <div className="card space-y-3">
        <h3 className="font-bold">Importer un programme</h3>
        <textarea
          className="field min-h-[7rem]" placeholder="Colle ici le lien ou le code reçu"
          value={input} onChange={(e) => setInput(e.target.value)}
        />
        <button type="button" className="btn-primary w-full" disabled={input.trim() === ''} onClick={() => void importCode()}>
          <DownloadCloud size={18} />Importer
        </button>
      </div>
      {msg && <p className="rounded-xl bg-ink-800 p-3 text-sm">{msg}</p>}
    </div>
  );
}
