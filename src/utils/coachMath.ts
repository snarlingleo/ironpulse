import type { ShoppingItem } from '../types';
import type { NutritionPlan } from './physiology';

/* ───────────── Dates (calcul en UTC, sans décalage horaire) ───────────── */
export function addDaysISO(iso: string, n: number): string {
  const p = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return dt.toISOString().slice(0, 10);
}

/** Lundi de la semaine contenant `iso`. */
export function mondayOf(iso: string): string {
  const p = iso.split('-').map(Number);
  const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return addDaysISO(iso, -((dow + 6) % 7));
}

/* ───────────── Moyenne glissante ───────────── */
export interface WeightPoint { date: string; value: number }
export interface AvgPoint extends WeightPoint { avg: number }

/** Moyenne des pesées de la fenêtre [date - 6 j ; date]. Données triées par date croissante. */
export function rollingAverage(points: readonly WeightPoint[], windowDays = 7): AvgPoint[] {
  return points.map((p) => {
    const from = addDaysISO(p.date, -(windowDays - 1));
    const win = points.filter((q) => q.date >= from && q.date <= p.date);
    const avg = win.reduce((a, q) => a + q.value, 0) / win.length;
    return { ...p, avg: Math.round(avg * 10) / 10 };
  });
}

/** Variation de la moyenne sur ~7 jours (kg). Null si l'historique est insuffisant. */
export function weeklyTrend(avgs: readonly AvgPoint[]): number | null {
  const last = avgs.at(-1);
  if (!last) return null;
  const ref = [...avgs].reverse().find((p) => p.date <= addDaysISO(last.date, -7));
  return ref ? Math.round((last.avg - ref.avg) * 10) / 10 : null;
}

/* ───────────── Liste de courses ───────────── */
export interface WeeklyTotals { kcal: number; proteinG: number; carbsG: number; fatG: number; waterMl: number }

export function weeklyTotals(plan: NutritionPlan, daysPerWeek: number): WeeklyTotals {
  const off = 7 - daysPerWeek;
  const sum = (f: (t: NutritionPlan['on']) => number): number => f(plan.on) * daysPerWeek + f(plan.off) * off;
  return {
    kcal: sum((t) => t.kcal),
    proteinG: sum((t) => t.proteinG),
    carbsG: sum((t) => t.carbsG),
    fatG: sum((t) => t.fatG),
    waterMl: sum((t) => t.waterMl),
  };
}

interface Source {
  key: string;
  category: string;
  label: string;
  /** Grammes de macro pour 100 g (ou pour 1 pièce si `piece`). */
  per: number;
  share: number;
  piece?: boolean;
}

const PROTEIN: Source[] = [
  { key: 'poulet', category: 'Viandes & poissons', label: 'Blanc de poulet / dinde', per: 23, share: 0.3 },
  { key: 'poisson', category: 'Viandes & poissons', label: 'Poisson (thon, saumon, cabillaud)', per: 22, share: 0.15 },
  { key: 'oeufs', category: 'Produits laitiers & œufs', label: 'Œufs', per: 6.5, share: 0.15, piece: true },
  { key: 'laitage', category: 'Produits laitiers & œufs', label: 'Skyr / fromage blanc 0 %', per: 10, share: 0.2 },
  { key: 'whey', category: 'Compléments', label: 'Whey (poudre)', per: 78, share: 0.2 },
];
const CARBS: Source[] = [
  { key: 'riz', category: 'Féculents', label: 'Riz (poids sec)', per: 77, share: 0.25 },
  { key: 'pates', category: 'Féculents', label: 'Pâtes (poids sec)', per: 72, share: 0.2 },
  { key: 'avoine', category: 'Féculents', label: 'Flocons d’avoine', per: 60, share: 0.2 },
  { key: 'pdt', category: 'Féculents', label: 'Pommes de terre', per: 17, share: 0.15 },
  { key: 'fruits', category: 'Fruits & légumes', label: 'Fruits (bananes, pommes)', per: 20, share: 0.2, piece: true },
];
const FATS: Source[] = [
  { key: 'huile', category: 'Matières grasses', label: 'Huile d’olive', per: 100, share: 0.35 },
  { key: 'noix', category: 'Matières grasses', label: 'Amandes / noix', per: 50, share: 0.35 },
  { key: 'avocat', category: 'Fruits & légumes', label: 'Avocats', per: 20, share: 0.3, piece: true },
];

const roundTo = (n: number, step: number): number => Math.max(step, Math.round(n / step) * step);

function grams(g: number): string {
  const r = roundTo(g, 50);
  return r >= 1000 ? `${(r / 1000).toFixed(1).replace('.', ',')} kg` : `${r} g`;
}

function quantity(src: Source, macroG: number): string {
  const amount = (macroG * src.share) / (src.per / (src.piece ? 1 : 100));
  return src.piece ? `${Math.max(1, Math.round(amount))} pièces` : grams(amount);
}

/** Courses d'une semaine, calculées d'après les macros jour ON / jour OFF (poids crus, arrondis à 50 g). */
export function buildShoppingList(plan: NutritionPlan, daysPerWeek: number, week: string): ShoppingItem[] {
  const t = weeklyTotals(plan, daysPerWeek);
  const item = (key: string, category: string, label: string, qty: string): ShoppingItem => ({
    id: `${week}:${key}`, week, category, label, quantity: qty, checked: false,
  });
  return [
    ...PROTEIN.map((s) => item(s.key, s.category, s.label, quantity(s, t.proteinG))),
    ...CARBS.map((s) => item(s.key, s.category, s.label, quantity(s, t.carbsG))),
    ...FATS.map((s) => item(s.key, s.category, s.label, quantity(s, t.fatG))),
    item('legumes', 'Fruits & légumes', 'Légumes variés', '2,8 kg'),
    item('eau', 'Boissons', 'Eau', `${Math.round(t.waterMl / 1000)} L`),
    item('creatine', 'Compléments', 'Créatine monohydrate (5 g / jour)', '35 g'),
  ];
}
