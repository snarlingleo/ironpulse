import type { BodyZoneId } from '../types';

export interface MobStep { name: string; cue: string; sec: number; zones?: BodyZoneId[] }

export interface Routine {
  id: string;
  title: string;
  kind: 'warmup' | 'offday';
  intro: string;
  steps: MobStep[];
}

export const ROUTINES: Routine[] = [
  {
    id: 'warm_upper', title: 'Échauffement haut du corps', kind: 'warmup',
    intro: 'Active les épaules, le haut du dos et les coudes avant les poussées et les tirages.',
    steps: [
      { name: 'Rotations de nuque', cue: 'Cercles lents et petits, sans forcer.', sec: 30, zones: ['neck'] },
      { name: 'Cercles d’épaules', cue: 'Grands cercles, vers l’avant puis vers l’arrière.', sec: 40, zones: ['shoulder_l', 'shoulder_r'] },
      { name: 'Chat-vache', cue: 'À quatre pattes, dos rond puis creux, au rythme de la respiration.', sec: 45 },
      { name: 'Rotations thoraciques', cue: 'À quatre pattes, une main derrière la tête, ouvre le coude vers le plafond.', sec: 50, zones: ['ribs_l', 'ribs_r'] },
      { name: 'Ouverture de bras', cue: 'Bras en croix, ramène-les devant la poitrine puis ouvre, sans cambrer.', sec: 40, zones: ['shoulder_l', 'shoulder_r', 'chest_l', 'chest_r'] },
      { name: 'Pompes inclinées lentes', cue: 'Mains sur un banc ou un mur, 8 à 10 répétitions faciles.', sec: 40, zones: ['shoulder_l', 'shoulder_r', 'chest_l', 'chest_r', 'wrist_l', 'wrist_r'] },
      { name: 'Planche courte', cue: 'Corps aligné, abdos serrés.', sec: 30, zones: ['abs'] },
    ],
  },
  {
    id: 'warm_lower', title: 'Échauffement bas du corps', kind: 'warmup',
    intro: 'Réveille hanches, genoux et chevilles avant squats, presses et charnières.',
    steps: [
      { name: 'Cercles de chevilles', cue: 'Un pied après l’autre, cercles lents.', sec: 40, zones: ['ankle_l', 'ankle_r'] },
      { name: 'Balancés de jambe', cue: 'Appuie-toi à un mur, jambe tendue d’avant en arrière.', sec: 45, zones: ['hip_l', 'hip_r'] },
      { name: 'Squats poids du corps', cue: 'Descente de 3 s, talons au sol, dos droit.', sec: 45, zones: ['knee_l', 'knee_r'] },
      { name: 'Fentes dynamiques', cue: 'Alterne les jambes, genou avant dans l’axe du pied.', sec: 45, zones: ['knee_l', 'knee_r', 'hip_l', 'hip_r'] },
      { name: 'Pont fessier', cue: 'Serre les fessiers une seconde en haut.', sec: 40, zones: ['lower_back'] },
      { name: 'Montées de genoux lentes', cue: 'Sur place, buste grand.', sec: 35 },
    ],
  },
  {
    id: 'warm_full', title: 'Échauffement corps entier', kind: 'warmup',
    intro: 'Pour les séances Full Body : un peu de chaque région.',
    steps: [
      { name: 'Marche active sur place', cue: 'Monte progressivement le rythme.', sec: 40 },
      { name: 'Cercles d’épaules', cue: 'Grands cercles, dans les deux sens.', sec: 35, zones: ['shoulder_l', 'shoulder_r'] },
      { name: 'Chat-vache', cue: 'Mobilité douce de toute la colonne.', sec: 40 },
      { name: 'Squats poids du corps', cue: 'Descente lente, poitrine haute.', sec: 45, zones: ['knee_l', 'knee_r'] },
      { name: 'Fentes dynamiques', cue: 'Alterne, buste droit.', sec: 45, zones: ['knee_l', 'knee_r', 'hip_l', 'hip_r'] },
      { name: 'Rotations thoraciques', cue: 'À quatre pattes, ouvre le coude vers le plafond.', sec: 45, zones: ['ribs_l', 'ribs_r'] },
      { name: 'Pont fessier', cue: 'Serre les fessiers en haut.', sec: 40, zones: ['lower_back'] },
    ],
  },
  {
    id: 'thoracic', title: 'Mobilité thoracique douce', kind: 'offday',
    intro: 'Relâche le haut du dos et la cage thoracique. Reste dans une amplitude confortable.',
    steps: [
      { name: 'Respiration costale', cue: 'Mains sur les côtes, gonfle le thorax sur 4 s, souffle sur 6 s.', sec: 60, zones: ['ribs_l', 'ribs_r'] },
      { name: 'Chat-vache lent', cue: 'À quatre pattes, mouvement très lent.', sec: 50 },
      { name: 'Livre ouvert, côté gauche', cue: 'Allongé sur le côté, ouvre le bras vers l’arrière.', sec: 45, zones: ['shoulder_l', 'shoulder_r', 'ribs_l', 'ribs_r'] },
      { name: 'Livre ouvert, côté droit', cue: 'Même mouvement de l’autre côté.', sec: 45, zones: ['shoulder_l', 'shoulder_r', 'ribs_l', 'ribs_r'] },
      { name: 'Posture de l’enfant, bras allongés', cue: 'Fesses vers les talons, respire dans le dos.', sec: 60 },
    ],
  },
  {
    id: 'decompress', title: 'Décompression du dos', kind: 'offday',
    intro: 'Soulage le bas du dos après une journée assise ou une séance de charges.',
    steps: [
      { name: 'Genoux contre la poitrine', cue: 'Allongé, ramène les genoux doucement.', sec: 50 },
      { name: 'Bascule du bassin', cue: 'Allongé, aplatis puis creuse légèrement le bas du dos.', sec: 45 },
      { name: 'Torsion allongée, côté gauche', cue: 'Genoux basculés à gauche, épaules au sol.', sec: 45, zones: ['ribs_l', 'ribs_r'] },
      { name: 'Torsion allongée, côté droit', cue: 'Même mouvement de l’autre côté.', sec: 45, zones: ['ribs_l', 'ribs_r'] },
      { name: 'Posture de l’enfant', cue: 'Détends le dos, respire lentement.', sec: 60 },
    ],
  },
  {
    id: 'hips', title: 'Ouverture des hanches', kind: 'offday',
    intro: 'Gagne en amplitude pour les squats et fentes. Aucune douleur vive : tension douce uniquement.',
    steps: [
      { name: 'Fente basse, jambe gauche devant', cue: 'Bassin vers le bas, buste droit.', sec: 45, zones: ['knee_l', 'knee_r', 'hip_l', 'hip_r'] },
      { name: 'Fente basse, jambe droite devant', cue: 'Même position de l’autre côté.', sec: 45, zones: ['knee_l', 'knee_r', 'hip_l', 'hip_r'] },
      { name: 'Papillon', cue: 'Assis, plantes de pieds jointes, genoux vers le sol.', sec: 50, zones: ['hip_l', 'hip_r'] },
      { name: 'Squat profond tenu', cue: 'Coudes poussent les genoux, talons au sol (appuie-toi si besoin).', sec: 50, zones: ['knee_l', 'knee_r', 'ankle_l', 'ankle_r'] },
      { name: 'Pigeon allongé', cue: 'Cheville sur le genou opposé, tire la cuisse vers toi.', sec: 50, zones: ['hip_l', 'hip_r', 'knee_l', 'knee_r'] },
    ],
  },
];
