import type { Program, ProgramDay } from '../types';

export interface SharedProgram { v: 1; name: string; split: Program['split']; days: ProgramDay[] }

const toB64 = (bytes: Uint8Array): string => {
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64 = (s: string): Uint8Array => {
  const std = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const blob = new Blob([data]);
  const out = blob.stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export const canCompress = (): boolean => typeof CompressionStream !== 'undefined';

export async function encodeProgram(p: Pick<Program, 'name' | 'split' | 'days'>): Promise<string> {
  const payload: SharedProgram = { v: 1, name: p.name, split: p.split, days: p.days };
  const raw = new TextEncoder().encode(JSON.stringify(payload));
  if (!canCompress()) return `r.${toB64(raw)}`;
  return `z.${toB64(await pipe(raw, new CompressionStream('deflate-raw')))}`;
}

function isShared(x: unknown): x is SharedProgram {
  if (typeof x !== 'object' || x === null) return false;
  const o = x as Record<string, unknown>;
  return o.v === 1 && typeof o.name === 'string' && typeof o.split === 'string' && Array.isArray(o.days);
}

export async function decodeProgram(code: string): Promise<SharedProgram> {
  const clean = code.trim().replace(/^.*[#&]p=/, '');
  const kind = clean.slice(0, 2);
  const body = fromB64(clean.slice(2));
  let raw: Uint8Array;
  if (kind === 'z.') {
    if (typeof DecompressionStream === 'undefined') throw new Error('Décompression non supportée par ce navigateur.');
    raw = await pipe(body, new DecompressionStream('deflate-raw'));
  } else if (kind === 'r.') {
    raw = body;
  } else {
    throw new Error('Code de partage invalide.');
  }
  const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
  if (!isShared(parsed)) throw new Error('Programme invalide ou version incompatible.');
  return parsed;
}

export function shareUrl(code: string): string {
  return `${location.origin}${location.pathname}#p=${code}`;
}

/** Code présent dans l'URL (ouverture d'un lien partagé), sinon null. */
export function codeFromLocation(): string | null {
  const m = /[#&]p=([^&]+)/.exec(location.hash);
  return m ? m[1] : null;
}
