import type { BodyZoneId } from '../types';

export interface BodyZoneInfo {
  id: BodyZoneId;
  label: string;
  /** Faces sur lesquelles la zone est visible dans la Body Map */
  view: 'front' | 'back';
}

type Sided = [string, string, 'front' | 'back'];

const sided: Sided[] = [
  ['shoulder', 'Épaule', 'front'],
  ['chest', 'Pectoral', 'front'],
  ['ribs', 'Côtes', 'front'],
  ['biceps', 'Biceps', 'front'],
  ['elbow', 'Coude', 'front'],
  ['forearm', 'Avant-bras', 'front'],
  ['wrist', 'Poignet', 'front'],
  ['hip', 'Hanche', 'front'],
  ['quad', 'Quadriceps', 'front'],
  ['knee', 'Genou', 'front'],
  ['ankle', 'Cheville', 'front'],
  ['triceps', 'Triceps', 'back'],
  ['glute', 'Fessier', 'back'],
  ['hamstring', 'Ischio-jambiers', 'back'],
  ['calf', 'Mollet', 'back'],
];

const unsided: BodyZoneInfo[] = [
  { id: 'neck', label: 'Cou / cervicales', view: 'front' },
  { id: 'abs', label: 'Abdominaux', view: 'front' },
  { id: 'upper_back', label: 'Haut du dos', view: 'back' },
  { id: 'lower_back', label: 'Bas du dos (lombaires)', view: 'back' },
];

/**
 * « Gauche / droite » désignent le côté ANATOMIQUE de la personne
 * (côté gauche du corps = `_l`), et non le côté gauche de l'écran.
 */
export const BODY_ZONES: BodyZoneInfo[] = [
  ...unsided,
  ...sided.flatMap(([base, label, view]): BodyZoneInfo[] => [
    { id: `${base}_l` as BodyZoneId, label: `${label} gauche`, view },
    { id: `${base}_r` as BodyZoneId, label: `${label} droit`, view },
  ]),
];

export const ZONE_LABEL: Record<string, string> = Object.fromEntries(
  BODY_ZONES.map((z) => [z.id, z.label]),
);

/** Renvoie le côté opposé (utile pour le travail unilatéral Cross-Education). */
export function oppositeZone(zone: BodyZoneId): BodyZoneId | null {
  if (zone.endsWith('_l')) return zone.replace(/_l$/, '_r') as BodyZoneId;
  if (zone.endsWith('_r')) return zone.replace(/_r$/, '_l') as BodyZoneId;
  return null;
}
