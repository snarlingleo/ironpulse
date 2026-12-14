import { blockStatus, getExercise, validateExercises } from '../src/data/exercises';
import { platesPerSide, suggestOverload, warmupSets } from '../src/utils/workoutMath';
import { addDaysISO, buildShoppingList, mondayOf, rollingAverage, weeklyTotals } from '../src/utils/coachMath';
import {
  computeBMR, computeNutrition, deloadRule, estimateStartLoad, evaluatePain, isDeloadWeek, rampUpState,
} from '../src/utils/physiology';
import {
  CROWDED_IDS, generateCrossEducationSession, generateProgram, generateRecoverySession, regenerateDay,
} from '../src/utils/programGenerator';
import { pushPullBalance, weeklyVolume, zoneOf } from '../src/utils/statsMath';
import { decodeProgram, encodeProgram } from '../src/utils/share';
import type { UserProfile, ZoneMark } from '../src/types';

let failures = 0;
const pending: Promise<void>[] = [];
function test(name: string, fn: () => void | Promise<void>): void {
  const report = (e: unknown): void => {
    failures += 1;
    console.log(`  ✘ ${name}\n      ${e instanceof Error ? e.message : String(e)}`);
  };
  try {
    const r = fn();
    if (r instanceof Promise) pending.push(r.then(() => console.log(`  ✔ ${name}`), report));
    else console.log(`  ✔ ${name}`);
  } catch (e) {
    report(e);
  }
}
function check(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

function profile(over: Partial<UserProfile> = {}): UserProfile {
  return {
    id: 1, onboardingDone: true, sex: 'male', age: 30, heightCm: 180, weightKg: 80, morphology: [],
    goal: 'muscle', level: 'beginner', environment: 'gym', daysPerWeek: 4, durationMin: 60,
    crowdedMode: false, zones: [], healthStatus: 'active', voiceEnabled: true, createdAt: 0, updatedAt: 0,
    ...over,
  };
}

const LEFT_UPPER: ZoneMark[] = [
  { zone: 'shoulder_l', severity: 'red' },
  { zone: 'chest_l', severity: 'red' },
  { zone: 'ribs_l', severity: 'red' },
];

console.log('Base d’exercices');
test('aucune anomalie d’intégrité', () => {
  const problems = validateExercises();
  check(problems.length === 0, problems.join(' | '));
});

console.log('Physiologie');
test('BMR homme 80 kg / 180 cm / 30 ans = 1780', () => {
  check(computeBMR({ sex: 'male', age: 30, heightCm: 180, weightKg: 80 }) === 1780, 'attendu 1780');
});
test('BMR femme 60 kg / 165 cm / 25 ans = 1345', () => {
  check(computeBMR({ sex: 'female', age: 25, heightCm: 165, weightKg: 60 }) === 1345, 'attendu 1345');
});
test('jour ON > jour OFF', () => {
  const n = computeNutrition(profile({ level: 'intermediate' }));
  check(n.on.kcal > n.off.kcal, `${n.on.kcal} <= ${n.off.kcal}`);
});
test('protéines : 1,8 g/kg actif, 2,0 g/kg blessé', () => {
  check(computeNutrition(profile()).on.proteinG === 144, 'actif : 144 g attendus');
  const injured = computeNutrition(profile({ zones: LEFT_UPPER, healthStatus: 'medical_leave' }));
  check(injured.on.proteinG === 160 && injured.healing, 'blessé : 160 g attendus');
  check(injured.on.waterMl > computeNutrition(profile()).on.waterMl, 'hydratation non augmentée');
});
test('charge de départ : femme < homme', () => {
  const lp = getExercise('leg_press');
  check(lp !== undefined, 'leg_press introuvable');
  if (!lp) return;
  const m = estimateStartLoad(lp, { sex: 'male', weightKg: 80, age: 30, level: 'beginner' });
  const f = estimateStartLoad(lp, { sex: 'female', weightKg: 60, age: 30, level: 'beginner' });
  check(f < m && f > 0, `f=${f} m=${m}`);
});
test('deload selon l’âge', () => {
  check(deloadRule(25).everyWeeks === 8 && deloadRule(55).everyWeeks === 4, 'fréquences inattendues');
  check(isDeloadWeek(4, 55) && !isDeloadWeek(4, 25), 'semaines de décharge incorrectes');
});
test('ramp-up : 55 % puis 75 % puis terminé', () => {
  check(rampUpState('2026-01-01', '2026-01-03').factor === 0.55, 'semaine 1');
  check(rampUpState('2026-01-01', '2026-01-09').factor === 0.75, 'semaine 2');
  check(rampUpState('2026-01-01', '2026-01-20').completed, 'terminé');
});
test('douleur > 3/10 désactive l’exercice', () => {
  check(evaluatePain(4).disable && !evaluatePain(3).disable, 'seuil incorrect');
});

console.log('Générateur');
test('splits : 2→FB, 3→FB, 4→U/L, 5→PPL, 6→PPL', () => {
  const expect: Array<[2 | 3 | 4 | 5 | 6, string, number]> = [
    [2, 'full_body', 2], [3, 'full_body', 3], [4, 'upper_lower', 4], [5, 'ppl', 5], [6, 'ppl', 6],
  ];
  for (const [d, split, n] of expect) {
    const p = generateProgram(profile({ daysPerWeek: d }));
    check(p.split === split && p.days.length === n, `${d} jours → ${p.split}/${p.days.length}`);
  }
});
test('zones rouges strictement exclues', () => {
  const p = generateProgram(profile({ level: 'intermediate', daysPerWeek: 5, zones: LEFT_UPPER }));
  for (const day of p.days) {
    for (const e of day.exercises) {
      const ex = getExercise(e.exerciseId);
      check(ex !== undefined, `exercice inconnu ${e.exerciseId}`);
      if (ex) check(blockStatus(ex, LEFT_UPPER) !== 'red', `${ex.id} interdit mais présent`);
    }
  }
});
test('zone orange : variante prudente signalée', () => {
  const zones: ZoneMark[] = [{ zone: 'knee_r', severity: 'orange' }];
  const p = generateProgram(profile({ daysPerWeek: 4, zones }));
  for (const day of p.days) {
    for (const e of day.exercises) {
      const ex = getExercise(e.exerciseId);
      if (ex && ex.contraindications.includes('knee_r')) check(e.caution === true, `${ex.id} sans drapeau caution`);
    }
  }
});
test('zone verte : +1 série sur le muscle prioritaire', () => {
  const sets = (zones: ZoneMark[]): number =>
    generateProgram(profile({ durationMin: 90, daysPerWeek: 3, zones })).days
      .flatMap((d) => d.exercises)
      .filter((e) => getExercise(e.exerciseId)?.muscleGroup === 'biceps')
      .reduce((a, e) => a + e.sets, 0);
  check(sets([{ zone: 'biceps_l', severity: 'green' }]) > sets([]), 'pas de série supplémentaire');
});
test('durée respectée et supersets à 30/45 min uniquement', () => {
  for (const d of [30, 45, 60, 90] as const) {
    const p = generateProgram(profile({ durationMin: d, daysPerWeek: 3 }));
    for (const day of p.days) {
      check(day.estimatedMinutes <= d || day.exercises.length <= 3, `${d} min : ${day.label} = ${day.estimatedMinutes} min`);
    }
    const hasSuperset = p.days.some((day) => day.exercises.some((e) => e.supersetGroup !== undefined));
    check(hasSuperset === (d <= 45), `${d} min : supersets ${hasSuperset ? 'présents' : 'absents'}`);
  }
});
test('supersets : exactement 2 exercices par groupe', () => {
  const p = generateProgram(profile({ durationMin: 30, daysPerWeek: 3 }));
  for (const day of p.days) {
    const count = new Map<string, number>();
    for (const e of day.exercises) if (e.supersetGroup) count.set(e.supersetGroup, (count.get(e.supersetGroup) ?? 0) + 1);
    for (const [g, n] of count) check(n === 2, `groupe ${g} : ${n} membres`);
  }
});
test('ramp-up : charges ≈ 55 % de la charge normale', () => {
  const today = '2026-01-03';
  const normal = generateProgram(profile({ environment: 'gym' }), { today });
  const ramp = generateProgram(profile({ healthStatus: 'ramp_up', rampUpStart: '2026-01-01' }), { today });
  check(ramp.rampFactor === 0.55, `rampFactor ${ramp.rampFactor}`);
  const base = new Map<string, number>();
  for (const e of normal.days.flatMap((d) => d.exercises)) if (e.targetLoadKg !== undefined) base.set(e.exerciseId, e.targetLoadKg);
  let compared = 0;
  for (const e of ramp.days.flatMap((d) => d.exercises)) {
    const b = base.get(e.exerciseId);
    if (b !== undefined && b >= 40 && e.targetLoadKg !== undefined) {
      compared += 1;
      check(Math.abs(e.targetLoadKg / b - 0.55) <= 0.07, `${e.exerciseId} : ${e.targetLoadKg}/${b}`);
    }
  }
  check(compared > 0, 'aucune charge comparable');
});
test('maison et extérieur : au moins 3 exercices par séance', () => {
  for (const env of ['home', 'outdoor'] as const) {
    for (const days of [2, 4, 6] as const) {
      const p = generateProgram(profile({ environment: env, daysPerWeek: days }));
      for (const day of p.days) check(day.exercises.length >= 3, `${env}/${days}j ${day.label} : ${day.exercises.length}`);
    }
  }
});
test('coin unique : uniquement le matériel du kit', () => {
  for (const kit of ['dumbbell', 'cable'] as const) {
    const day = regenerateDay(profile({ daysPerWeek: 3 }), 'fb_a', kit);
    check(day !== undefined && day.exercises.length >= 3, `${kit} : séance trop courte`);
    if (!day) return;
    for (const e of day.exercises) check(CROWDED_IDS[kit].has(e.exerciseId), `${kit} : ${e.exerciseId} hors kit`);
  }
});

console.log('Convalescence');
test('séance de reprise : bas du corps, sans côtes ni pectoraux', () => {
  const day = generateRecoverySession(profile({ zones: LEFT_UPPER, healthStatus: 'medical_leave' }));
  check(day.exercises.length >= 3, `${day.exercises.length} exercices`);
  for (const e of day.exercises) {
    const ex = getExercise(e.exerciseId);
    check(ex !== undefined && ex.movementPattern === 'legs', `${e.exerciseId} n’est pas du bas du corps`);
    if (ex) check(!ex.contraindications.some((z) => z.startsWith('ribs') || z.startsWith('chest')), `${ex.id} sollicite le thorax`);
    check(e.sets === 2, 'séries non réduites');
  }
});
test('Cross-Education : côté droit sain, sans pectoraux', () => {
  const day = generateCrossEducationSession(profile({ zones: LEFT_UPPER, healthStatus: 'medical_leave' }));
  check(day !== null && day.exercises.length > 0, 'séance absente');
  if (!day) return;
  for (const e of day.exercises) {
    const ex = getExercise(e.exerciseId);
    check(e.side === 'right', `${e.exerciseId} : mauvais côté`);
    check(ex !== undefined && ex.muscleGroup !== 'chest', 'pectoraux interdits');
    if (ex) check(blockStatus(ex, [{ zone: 'ribs_l', severity: 'red' }]) !== 'red', `${ex.id} sollicite les côtes`);
  }
});
test('Cross-Education : null si blessure non latéralisée', () => {
  check(generateCrossEducationSession(profile({ zones: [{ zone: 'neck', severity: 'red' }] })) === null, 'devrait être null');
});
console.log('Séance en direct');
test('disques : 100 kg = 25 + 15 de chaque côté, 62,5 kg = 20 + 1,25', () => {
  const a = platesPerSide(100);
  check(a.perSide.join(',') === '25,15' && a.achieved === 100, `100 kg : ${a.perSide.join(',')}`);
  const b = platesPerSide(62.5);
  check(b.perSide.join(',') === '20,1.25' && b.achieved === 62.5, `62,5 kg : ${b.perSide.join(',')}`);
});
test('échauffement : charges croissantes et inférieures à la charge de travail', () => {
  const w = warmupSets(100, { bar: 20 });
  check(w.length === 4, `${w.length} séries`);
  check(w.every((s, i) => s.loadKg < 100 && (i === 0 || s.loadKg > w[i - 1].loadKg)), 'progression incorrecte');
});
test('surcharge : +2,5 kg quand la fourchette haute est validée', () => {
  const bench = getExercise('bench_press');
  check(bench !== undefined, 'bench_press introuvable');
  if (!bench) return;
  const top = [{ reps: 8, loadKg: 60 }, { reps: 8, loadKg: 60 }, { reps: 8, loadKg: 60 }];
  const sg = suggestOverload(bench, top, 5, 8);
  check(sg !== null && sg.loadKg === 62.5 && sg.label === '+2,5 kg', 'suggestion de charge incorrecte');
  check(suggestOverload(bench, [{ reps: 7, loadKg: 60 }], 5, 8) === null, 'suggestion à tort');
});
console.log('Coach');
test('dates : addDaysISO et mondayOf', () => {
  check(addDaysISO('2026-12-31', 1) === '2027-01-01', 'passage d’année');
  check(mondayOf('2026-12-16') === '2026-12-14' && mondayOf('2026-12-14') === '2026-12-14', 'lundi incorrect');
  check(mondayOf('2026-12-20') === '2026-12-14', 'dimanche → lundi précédent');
});
test('moyenne glissante sur 7 jours', () => {
  const r = rollingAverage([
    { date: '2026-12-01', value: 80 }, { date: '2026-12-02', value: 82 }, { date: '2026-12-20', value: 90 },
  ]);
  check(r[1].avg === 81, `jour 2 : ${r[1].avg}`);
  check(r[2].avg === 90, `fenêtre hors période : ${r[2].avg}`);
});
test('liste de courses : articles uniques et totaux hebdomadaires', () => {
  const plan = computeNutrition(profile());
  const list = buildShoppingList(plan, 4, '2026-12-14');
  check(new Set(list.map((i) => i.id)).size === list.length && list.length >= 10, 'identifiants non uniques');
  check(list.every((i) => i.quantity.length > 0 && !i.checked), 'quantité vide');
  check(weeklyTotals(plan, 4).proteinG === plan.on.proteinG * 4 + plan.off.proteinG * 3, 'total protéines incorrect');
});
console.log('Stats');
const mk = (exerciseId: string, n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: i, sessionId: 1, exerciseId, date: '2026-12-14', setIndex: i, reps: 8, loadKg: 60, isWarmup: false,
  }));
test('volume : séries principales + demi-séries secondaires', () => {
  const v = weeklyVolume(mk('bench_press', 4));
  check(v.chest === 4 && v.triceps === 2 && v.shoulders === 2, `chest=${v.chest} triceps=${v.triceps}`);
});
test('zones MEV/MAV/MRV', () => {
  check(zoneOf(2, 'chest') === 'low' && zoneOf(9, 'chest') === 'effective', 'bas');
  check(zoneOf(14, 'chest') === 'optimal' && zoneOf(23, 'chest') === 'high', 'haut');
});
test('équilibre poussée/tirage', () => {
  const b = pushPullBalance([...mk('bench_press', 6), ...mk('pullup', 2)]);
  check(b.push === 6 && b.pull === 2 && b.verdict.includes('poussée'), b.verdict);
});
test('partage : aller-retour du programme compressé', async () => {
  const days = generateProgram(profile({ daysPerWeek: 3 })).days;
  const code = await encodeProgram({ name: 'Test', split: 'full_body', days });
  const back = await decodeProgram(`https://x.test/#p=${code}`);
  check(back.name === 'Test' && back.days.length === 3, 'programme altéré');
});

await Promise.all(pending);
console.log(failures === 0 ? '\nTous les tests passent.' : `\n${failures} test(s) en échec.`);
process.exit(failures === 0 ? 0 : 1);
