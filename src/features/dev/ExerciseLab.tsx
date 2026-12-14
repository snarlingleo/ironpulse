import { useState } from 'react';
import { ExerciseAnimation } from '../../components/ExerciseAnimation';
import { ZONE_LABEL } from '../../data/bodyZones';
import {
  ENV_LABEL, EXERCISES, MUSCLE_GROUPS, MUSCLE_LABEL, getExercise, validateExercises,
} from '../../data/exercises';

const PROBLEMS = validateExercises();

export function ExerciseLab() {
  const [id, setId] = useState<string>(EXERCISES.at(0)?.id ?? '');
  const ex = getExercise(id);

  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <h2 className="font-bold">Contrôle de la base : {EXERCISES.length} exercices</h2>
        {PROBLEMS.length === 0 ? (
          <p className="text-sm font-semibold text-priority">Aucune anomalie détectée.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm text-injury">
            {PROBLEMS.map((p) => <li key={p}>{p}</li>)}
          </ul>
        )}
        <p className="text-xs text-white/60">
          {MUSCLE_GROUPS.map((g) => `${MUSCLE_LABEL[g]} : ${EXERCISES.filter((e) => e.muscleGroup === g).length}`).join(' · ')}
        </p>
      </div>

      <select className="field" value={id} onChange={(e) => setId(e.target.value)}>
        {MUSCLE_GROUPS.map((g) => (
          <optgroup key={g} label={MUSCLE_LABEL[g]}>
            {EXERCISES.filter((e) => e.muscleGroup === g).map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </optgroup>
        ))}
      </select>

      {ex && (
        <>
          <ExerciseAnimation exerciseId={ex.id} />
          <div className="flex flex-wrap gap-2">
            <span className="chip">{ex.level}</span>
            <span className="chip">{ex.movementPattern}</span>
            <span className="chip">tempo {ex.defaultTempo}</span>
            {ex.environment.map((e) => <span key={e} className="chip">{ENV_LABEL[e]}</span>)}
          </div>
          <div className="card space-y-3 text-sm">
            <Block title="3 secondes avant de pousser" items={ex.guide.checklist} />
            <Block title="Exécution" items={ex.guide.steps} />
            <p><b>Respiration :</b> {ex.guide.breathing}</p>
            <Block title="3 points clés" items={ex.guide.keyPoints} />
            <div>
              <b>Diagnostic d’erreurs</b>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {ex.guide.errors.map(([symptom, fix]) => (
                  <li key={symptom}><i>{symptom}</i> → {fix}</li>
                ))}
              </ul>
            </div>
            <p className="text-white/60">
              <b>Contre-indications :</b> {ex.contraindications.map((z) => ZONE_LABEL[z] ?? z).join(', ') || 'aucune'}
            </p>
            <p className="text-white/60">
              <b>Substituts :</b> {ex.substitutes.map((s) => getExercise(s)?.name ?? `⚠ ${s}`).join(' · ')}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function Block({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div>
      <b>{title}</b>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        {items.map((i) => <li key={i}>{i}</li>)}
      </ul>
    </div>
  );
}
