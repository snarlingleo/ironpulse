import { both, defineExercise as ex, type Exercise } from './exerciseTypes';

/** Pour les exercices isométriques, defaultReps est exprimé en SECONDES. */
export const LOWER_EXERCISES: Exercise[] = [
  /* ───────────── QUADRICEPS ───────────── */
  ex({
    id: 'back_squat', name: 'Squat barre arrière', muscleGroup: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings', 'core'], environment: ['gym'],
    equipment: ['barbell', 'rack'], level: 'intermediate', movementPattern: 'legs',
    contraindications: [...both('knee'), ...both('hip'), 'lower_back', ...both('shoulder'), ...both('ribs')],
    substitutes: ['goblet_squat', 'leg_press', 'bulgarian_split_squat'],
    defaultTempo: '3-1-1-0', defaultReps: [5, 8], loadRatio: 0.6, anim: 'squat',
    morphTips: {
      long_femurs: 'Écarte les pieds, ouvre-les à 30° et accepte un buste plus incliné (barre basse). Le squat gobelet ou la presse sont de bonnes alternatives.',
      stiff_ankles: 'Cale les talons sur des disques de 2,5 kg ou porte des chaussures à talon surélevé.',
    },
    guide: {
      checklist: ['Barre posée sur les trapèzes, coudes sous la barre', 'Pieds largeur d’épaules, pointes légèrement ouvertes', 'Respire dans le ventre et gaine avant de descendre'],
      steps: ['Décroche la barre et recule de deux pas.', 'Descends en poussant les genoux dans l’axe des orteils.', 'Atteins au moins la parallèle des cuisses si ton dos reste neutre.', 'Remonte en poussant le sol, poitrine haute.'],
      breathing: 'Inspire profondément en haut et gaine. Expire en passant la zone difficile, ou en haut de la remontée.',
      keyPoints: ['Genoux dans l’axe des pieds', 'Dos neutre, pas d’arrondi en bas', 'Poids réparti sur tout le pied'],
      errors: [
        ['Tu sens le bas du dos', 'Réduis la profondeur, gaine davantage et vérifie que le dos ne s’arrondit pas en bas.'],
        ['Tu sens l’avant des genoux', 'Répartis le poids sur le milieu du pied et ralentis la descente.'],
        ['Tu sens l’avant de l’épaule', 'Descends la barre sur les trapèzes ou passe au squat gobelet.'],
      ],
    },
  }),
  ex({
    id: 'goblet_squat', name: 'Squat gobelet (ou poids du corps)', muscleGroup: 'quads',
    secondaryMuscles: ['glutes', 'core'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['dumbbell', 'bodyweight'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('knee'), 'lower_back', ...both('ribs'), ...both('chest')],
    substitutes: ['leg_press', 'bulgarian_split_squat', 'walking_lunge'],
    defaultTempo: '3-1-1-0', defaultReps: [10, 15], loadRatio: 0.2, anim: 'squat',
    morphTips: {
      long_femurs: 'Écarte davantage les pieds et ouvre les pointes à 30° pour garder le buste droit.',
      stiff_ankles: 'Pose les talons sur une cale de 2 à 3 cm.',
    },
    guide: {
      checklist: ['Haltère tenu contre la poitrine, coudes sous lui', 'Pieds un peu plus larges que les épaules', 'Poitrine haute, regard devant'],
      steps: ['Descends entre les jambes en poussant les genoux vers l’extérieur.', 'Garde le buste droit, coudes entre les genoux.', 'Marque une courte pause en bas.', 'Remonte en poussant dans les talons et le milieu du pied.'],
      breathing: 'Inspire à la descente, expire à la remontée.',
      keyPoints: ['Buste droit grâce à la charge devant', 'Genoux ouverts', 'Talons au sol'],
      errors: [
        ['Tu sens le bas du dos', 'Redresse la poitrine et réduis la profondeur.'],
        ['Les talons décollent', 'Cale les talons sur un petit disque et ouvre davantage les pieds.'],
      ],
    },
  }),
  ex({
    id: 'leg_press', name: 'Presse à cuisses', muscleGroup: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings'], environment: ['gym'],
    equipment: ['machine'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('knee'), 'lower_back', ...both('hip')],
    substitutes: ['goblet_squat', 'leg_extension', 'bulgarian_split_squat'],
    defaultTempo: '3-1-1-0', defaultReps: [8, 12], loadRatio: 1, anim: 'leg_press',
    morphTips: {
      long_femurs: 'Place les pieds plus haut et plus larges sur la plateforme pour garder le bassin collé au dossier.',
    },
    guide: {
      checklist: ['Bas du dos et fessiers collés au siège', 'Pieds largeur d’épaules au milieu de la plateforme', 'Note le réglage du siège dans le mémo machine'],
      steps: ['Déverrouille les sécurités.', 'Descends jusqu’à ~90° de genou sans décoller le bassin.', 'Pousse sans verrouiller brutalement les genoux.'],
      breathing: 'Inspire à la descente, expire à la poussée.',
      keyPoints: ['Le bassin ne décolle jamais', 'Genoux dans l’axe des pieds', 'Extension sans verrouillage violent'],
      errors: [
        ['Tu sens le bas du dos', 'Réduis la profondeur : le bassin bascule en fin de descente.'],
        ['Tu sens les genoux', 'Remonte les pieds sur la plateforme et allège.'],
      ],
    },
  }),
  ex({
    id: 'leg_extension', name: 'Leg extension', muscleGroup: 'quads',
    secondaryMuscles: [], environment: ['gym'],
    equipment: ['machine'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('knee')],
    substitutes: ['leg_press', 'goblet_squat', 'step_up'],
    defaultTempo: '2-1-1-1', defaultReps: [10, 15], loadRatio: 0.3, anim: 'leg_extension',
    guide: {
      checklist: ['Axe du genou aligné avec l’axe de la machine', 'Dos calé, mains sur les poignées', 'Coussin sur le bas du tibia'],
      steps: ['Tends les jambes jusqu’à l’extension complète.', 'Serre le quadriceps une seconde.', 'Redescends en 2 s sans lâcher la charge.'],
      breathing: 'Expire en tendant, inspire en redescendant.',
      keyPoints: ['Aucun à-coup', 'Contraction maximale en haut', 'Amplitude indolore'],
      errors: [
        ['Tu sens l’avant du genou', 'Réduis l’amplitude basse et allège la charge.'],
        ['Le bassin décolle', 'Cale mieux le dos et ralentis le mouvement.'],
      ],
    },
  }),
  ex({
    id: 'bulgarian_split_squat', name: 'Squat bulgare', muscleGroup: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['dumbbell', 'bench', 'bodyweight'], level: 'intermediate', movementPattern: 'legs',
    contraindications: [...both('knee'), ...both('hip'), ...both('ankle')],
    substitutes: ['walking_lunge', 'step_up', 'goblet_squat'],
    defaultTempo: '3-0-1-0', defaultReps: [8, 12], loadRatio: 0.1, unilateral: true, anim: 'lunge',
    morphTips: {
      long_femurs: 'Avance le pied d’appui un peu plus loin pour garder le tibia vertical.',
      stiff_ankles: 'Place une petite cale sous le talon avant.',
    },
    guide: {
      checklist: ['Pied arrière posé sur un banc, lacets vers le bas', 'Pied avant assez loin pour garder le tibia vertical', 'Buste légèrement penché, haltères le long du corps'],
      steps: ['Descends en pliant le genou avant jusqu’à la cuisse parallèle.', 'Garde le poids sur le talon et le milieu du pied avant.', 'Remonte en poussant dans le pied avant.'],
      breathing: 'Inspire en descendant, expire en remontant.',
      keyPoints: ['Le travail vient de la jambe avant', 'Genou aligné avec le deuxième orteil', 'Buste stable'],
      errors: [
        ['Tu sens l’avant du genou', 'Avance le pied avant et garde le tibia plus vertical.'],
        ['Tu perds l’équilibre', 'Tiens-toi à un support et allège.'],
      ],
    },
  }),
  ex({
    id: 'walking_lunge', name: 'Fentes marchées', muscleGroup: 'quads',
    secondaryMuscles: ['glutes', 'hamstrings'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['dumbbell', 'bodyweight'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('knee'), ...both('hip'), ...both('ankle')],
    substitutes: ['bulgarian_split_squat', 'step_up', 'goblet_squat'],
    defaultTempo: '2-0-1-0', defaultReps: [10, 16], loadRatio: 0.1, unilateral: true, anim: 'lunge',
    guide: {
      checklist: ['Pas assez long pour que le tibia reste vertical', 'Buste droit, regard devant', 'Haltères le long du corps'],
      steps: ['Fais un grand pas en avant.', 'Descends le genou arrière vers le sol sans le poser.', 'Pousse dans le pied avant pour ramener l’autre jambe.', 'Enchaîne sur l’autre jambe.'],
      breathing: 'Inspire en descendant, expire en poussant.',
      keyPoints: ['Pas long et stable', 'Genou avant dans l’axe', 'Pas de rebond au sol'],
      errors: [
        ['Tu sens l’avant du genou', 'Allonge le pas et ralentis la descente.'],
        ['Tu sens le bas du dos', 'Gaine, redresse le buste et allège.'],
      ],
    },
  }),

  /* ───────────── ISCHIO-JAMBIERS ───────────── */
  ex({
    id: 'romanian_deadlift', name: 'Soulevé de terre roumain', muscleGroup: 'hamstrings',
    secondaryMuscles: ['glutes', 'back'], environment: ['gym', 'home'],
    equipment: ['barbell', 'dumbbell'], level: 'intermediate', movementPattern: 'legs',
    contraindications: ['lower_back', ...both('hamstring')],
    substitutes: ['single_leg_rdl', 'lying_leg_curl', 'hip_thrust'],
    defaultTempo: '3-1-1-0', defaultReps: [8, 12], loadRatio: 0.5, anim: 'hinge',
    morphTips: {
      long_arms: 'Les bras longs réduisent la course : tu peux descendre plus bas avant que le dos ne s’arrondisse.',
    },
    guide: {
      checklist: ['Genoux légèrement fléchis et fixes', 'Dos plat, omoplates serrées', 'Barre proche des jambes'],
      steps: ['Pousse les fesses vers l’arrière, charge le long des cuisses.', 'Descends jusqu’à sentir l’étirement des ischios, dos plat.', 'Remonte en poussant les hanches vers l’avant.', 'Serre les fessiers en haut sans cambrer.'],
      breathing: 'Inspire en haut et gaine, expire en remontant.',
      keyPoints: ['Mouvement de charnière de la hanche', 'Dos neutre en permanence', 'Barre collée aux jambes'],
      errors: [
        ['Tu sens le bas du dos', 'Réduis l’amplitude, rapproche la barre et gaine davantage.'],
        ['Tu sens surtout les genoux', 'Fige les genoux et recule davantage les hanches.'],
      ],
    },
  }),
  ex({
    id: 'lying_leg_curl', name: 'Leg curl allongé', muscleGroup: 'hamstrings',
    secondaryMuscles: ['calves'], environment: ['gym'],
    equipment: ['machine'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('hamstring'), ...both('knee')],
    substitutes: ['nordic_curl', 'romanian_deadlift', 'glute_bridge'],
    defaultTempo: '2-1-2-0', defaultReps: [8, 12], loadRatio: 0.25, anim: 'leg_curl',
    guide: {
      checklist: ['Genoux alignés avec l’axe de la machine', 'Hanches plaquées sur le banc', 'Rouleau juste au-dessus des talons'],
      steps: ['Fléchis les jambes en amenant les talons vers les fessiers.', 'Serre une seconde en haut.', 'Redescends en 2 s sans relâcher.'],
      breathing: 'Expire en fléchissant, inspire en redescendant.',
      keyPoints: ['Hanches collées au banc', 'Contrôle de la phase négative', 'Pas d’élan'],
      errors: [
        ['Tu sens le bas du dos', 'Plaque les hanches et allège la charge.'],
        ['Crampe dans le mollet', 'Pointe de pied relâchée, baisse la charge.'],
      ],
    },
  }),
  ex({
    id: 'single_leg_rdl', name: 'Soulevé de terre unijambiste', muscleGroup: 'hamstrings',
    secondaryMuscles: ['glutes', 'core'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['dumbbell', 'bodyweight'], level: 'intermediate', movementPattern: 'legs',
    contraindications: ['lower_back', ...both('hamstring'), ...both('ankle')],
    substitutes: ['romanian_deadlift', 'glute_bridge', 'lying_leg_curl'],
    defaultTempo: '3-0-1-0', defaultReps: [8, 12], loadRatio: 0.1, unilateral: true, anim: 'hinge',
    guide: {
      checklist: ['Regard fixé sur un point au sol', 'Genou d’appui légèrement fléchi', 'Hanches de niveau'],
      steps: ['Bascule le buste vers l’avant en envoyant la jambe libre en arrière.', 'Garde le dos plat et les hanches parallèles au sol.', 'Remonte en contractant fessier et ischio de la jambe d’appui.'],
      breathing: 'Inspire en descendant, expire en remontant.',
      keyPoints: ['Hanches de niveau', 'Dos plat', 'Contrôle de l’équilibre avant la charge'],
      errors: [
        ['Tu sens le bas du dos', 'Réduis l’amplitude et garde les hanches de niveau.'],
        ['Tu perds l’équilibre', 'Pose une main sur un support ou travaille sans charge.'],
      ],
    },
  }),
  ex({
    id: 'nordic_curl', name: 'Nordic curl', muscleGroup: 'hamstrings',
    secondaryMuscles: ['glutes', 'core'], environment: ['home', 'outdoor', 'gym'],
    equipment: ['bodyweight'], level: 'advanced', movementPattern: 'legs',
    contraindications: [...both('hamstring'), ...both('knee')],
    substitutes: ['lying_leg_curl', 'single_leg_rdl', 'romanian_deadlift'],
    defaultTempo: '5-0-1-0', defaultReps: [3, 8], loadRatio: 0, anim: 'leg_curl',
    guide: {
      checklist: ['Chevilles bloquées (partenaire, sangle ou barre basse)', 'Genoux sur un coussin', 'Corps gainé du genou à la tête'],
      steps: ['Descends lentement vers l’avant en gardant les hanches ouvertes.', 'Retiens la chute le plus longtemps possible.', 'Rattrape-toi avec les mains, puis repousse légèrement pour revenir.'],
      breathing: 'Expire pendant la descente contrôlée, inspire en remontant.',
      keyPoints: ['La descente est le vrai exercice', 'Hanches alignées avec le tronc', 'Progression très graduelle'],
      errors: [
        ['Tu sens l’arrière de la cuisse se crisper', 'Arrête et reviens à des leg curls : ton volume est trop élevé.'],
        ['Tu sens le bas du dos', 'Serre les fessiers pour garder le corps gainé.'],
      ],
    },
  }),

  /* ───────────── FESSIERS ───────────── */
  ex({
    id: 'hip_thrust', name: 'Hip thrust', muscleGroup: 'glutes',
    secondaryMuscles: ['hamstrings', 'quads'], environment: ['gym', 'home'],
    equipment: ['barbell', 'bench'], level: 'beginner', movementPattern: 'legs',
    contraindications: ['lower_back', ...both('hamstring'), ...both('hip')],
    substitutes: ['glute_bridge', 'cable_kickback', 'romanian_deadlift'],
    defaultTempo: '2-1-1-1', defaultReps: [8, 12], loadRatio: 0.6, anim: 'hip_thrust',
    morphTips: {
      long_femurs: 'Rapproche légèrement les pieds des fessiers : l’angle du genou doit rester proche de 90° en haut.',
    },
    guide: {
      checklist: ['Haut des omoplates sur le banc', 'Menton rentré, regard vers l’avant', 'Pieds à plat, tibias verticaux en haut'],
      steps: ['Pousse dans les talons pour monter les hanches.', 'Termine en alignant genoux, hanches et épaules.', 'Serre les fessiers une seconde.', 'Redescends en contrôle sans reposer le bassin.'],
      breathing: 'Expire à la montée, inspire à la descente.',
      keyPoints: ['Côtes rentrées, pas de cambrure', 'Tibias verticaux au sommet', 'Contraction maximale en haut'],
      errors: [
        ['Tu sens le bas du dos', 'Rentre les côtes, serre les abdos et arrête-toi à l’alignement.'],
        ['Tu sens surtout les ischios', 'Rapproche les pieds des fessiers.'],
      ],
    },
  }),
  ex({
    id: 'glute_bridge', name: 'Pont fessier', muscleGroup: 'glutes',
    secondaryMuscles: ['hamstrings', 'core'], environment: ['home', 'outdoor', 'gym'],
    equipment: ['bodyweight', 'dumbbell'], level: 'beginner', movementPattern: 'legs',
    contraindications: ['lower_back', ...both('hip')],
    substitutes: ['hip_thrust', 'cable_kickback', 'single_leg_rdl'],
    defaultTempo: '2-2-1-1', defaultReps: [12, 20], loadRatio: 0, anim: 'hip_thrust',
    guide: {
      checklist: ['Allongé sur le dos, genoux fléchis', 'Pieds à plat, largeur de hanches', 'Bras le long du corps'],
      steps: ['Pousse dans les talons et lève le bassin.', 'Serre les fessiers en haut.', 'Redescends lentement sans poser complètement le bassin.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Poussée par les talons', 'Pas de cambrure', 'Pause de 2 s en haut'],
      errors: [
        ['Tu sens le bas du dos', 'Rentre les côtes et réduis la hauteur.'],
        ['Crampe dans l’arrière de la cuisse', 'Rapproche légèrement les pieds des fessiers.'],
      ],
    },
  }),
  ex({
    id: 'step_up', name: 'Montée sur banc (step-up)', muscleGroup: 'glutes',
    secondaryMuscles: ['quads', 'hamstrings'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['step', 'dumbbell', 'bodyweight'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('knee'), ...both('hip'), ...both('ankle')],
    substitutes: ['bulgarian_split_squat', 'walking_lunge', 'goblet_squat'],
    defaultTempo: '2-0-1-0', defaultReps: [8, 12], loadRatio: 0.1, unilateral: true, anim: 'lunge',
    guide: {
      checklist: ['Marche stable à hauteur de genou', 'Pied entier posé sur la marche', 'Buste légèrement incliné vers l’avant'],
      steps: ['Pousse dans le pied d’appui pour monter.', 'Termine debout, hanche étendue.', 'Redescends lentement sans te laisser tomber.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Le pied d’appui fait le travail', 'Contrôle à la descente', 'Genou dans l’axe'],
      errors: [
        ['Tu sens l’avant du genou', 'Utilise une marche plus basse et monte le pied entier.'],
        ['Tu pousses avec la jambe arrière', 'Laisse le pied arrière en l’air jusqu’au sommet.'],
      ],
    },
  }),
  ex({
    id: 'cable_kickback', name: 'Kickback fessier à la poulie', muscleGroup: 'glutes',
    secondaryMuscles: ['hamstrings'], environment: ['gym'],
    equipment: ['cable'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('hip'), 'lower_back'],
    substitutes: ['glute_bridge', 'hip_thrust', 'step_up'],
    defaultTempo: '2-1-1-1', defaultReps: [10, 15], loadRatio: 0.08, unilateral: true, anim: 'hinge',
    guide: {
      checklist: ['Sangle à la cheville, poulie basse', 'Appui des deux mains sur la machine', 'Dos plat, abdos serrés'],
      steps: ['Envoie la jambe vers l’arrière en gardant le genou presque tendu.', 'Serre le fessier en haut.', 'Reviens lentement sans poser la jambe.'],
      breathing: 'Expire en poussant, inspire au retour.',
      keyPoints: ['Le mouvement vient de la hanche', 'Pas de cambrure', 'Amplitude contrôlée'],
      errors: [
        ['Tu sens le bas du dos', 'Réduis l’amplitude : la cambrure remplace la hanche.'],
        ['Tu sens surtout l’ischio', 'Plie légèrement le genou et ralentis.'],
      ],
    },
  }),

  /* ───────────── MOLLETS ───────────── */
  ex({
    id: 'standing_calf_raise', name: 'Mollets debout', muscleGroup: 'calves',
    secondaryMuscles: [], environment: ['gym', 'home', 'outdoor'],
    equipment: ['machine', 'dumbbell', 'step'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('calf'), ...both('ankle')],
    substitutes: ['seated_calf_raise', 'single_leg_calf_raise'],
    defaultTempo: '2-1-1-2', defaultReps: [10, 15], loadRatio: 0.5, anim: 'calf_raise',
    morphTips: {
      stiff_ankles: 'Fais des montées sans charge, amplitude progressive, et ajoute 30 s d’étirement du mollet après la série.',
    },
    guide: {
      checklist: ['Avant-pieds sur la marche, talons dans le vide', 'Jambes tendues sans verrouiller', 'Gainage léger'],
      steps: ['Descends les talons pour étirer le mollet.', 'Monte le plus haut possible sur la pointe des pieds.', 'Marque 2 s de pause en haut.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Amplitude complète', 'Pause en haut', 'Pas de rebond'],
      errors: [
        ['Tu sens la cheville vaciller', 'Appuie-toi sur un support et réduis la charge.'],
        ['Tu sens le tendon d’Achille', 'Réduis l’amplitude basse et la charge.'],
      ],
    },
  }),
  ex({
    id: 'seated_calf_raise', name: 'Mollets assis', muscleGroup: 'calves',
    secondaryMuscles: [], environment: ['gym', 'home'],
    equipment: ['machine', 'dumbbell'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('calf'), ...both('ankle')],
    substitutes: ['standing_calf_raise', 'single_leg_calf_raise'],
    defaultTempo: '2-1-1-2', defaultReps: [12, 20], loadRatio: 0.3, anim: 'calf_raise',
    guide: {
      checklist: ['Genoux à 90°, coussin sur le bas des cuisses', 'Avant-pieds sur la plateforme', 'Dos droit'],
      steps: ['Descends les talons en étirant le mollet.', 'Monte haut sur les orteils.', 'Pause d’une seconde en haut.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Cible le soléaire (genou fléchi)', 'Amplitude complète', 'Mouvement lent'],
      errors: [
        ['Tu sens les genoux', 'Rembourre le coussin et ajuste la hauteur.'],
        ['Tu sens une crampe', 'Étire le mollet 30 s et réduis la charge.'],
      ],
    },
  }),
  ex({
    id: 'single_leg_calf_raise', name: 'Mollet unijambiste', muscleGroup: 'calves',
    secondaryMuscles: [], environment: ['home', 'outdoor', 'gym'],
    equipment: ['bodyweight', 'step'], level: 'beginner', movementPattern: 'legs',
    contraindications: [...both('calf'), ...both('ankle')],
    substitutes: ['standing_calf_raise', 'seated_calf_raise'],
    defaultTempo: '3-1-1-1', defaultReps: [10, 20], loadRatio: 0, unilateral: true, anim: 'calf_raise',
    guide: {
      checklist: ['Un pied sur une marche, main sur un support', 'Jambe libre croisée derrière', 'Talon dans le vide'],
      steps: ['Descends lentement le talon sous la marche.', 'Monte au maximum sur l’orteil.', 'Pause d’une seconde en haut.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Un seul pied travaille', 'Lent à la descente', 'Appuie-toi pour la stabilité seulement'],
      errors: [
        ['Tu sens la cheville osciller', 'Utilise un support et élargis légèrement l’appui.'],
        ['Tu sens l’avant du pied', 'Répartis la pression sur la base du gros orteil.'],
      ],
    },
  }),

  /* ───────────── ABDOS / GAINAGE ───────────── */
  ex({
    id: 'plank', name: 'Planche (gainage frontal)', muscleGroup: 'core',
    secondaryMuscles: ['shoulders', 'glutes'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['bodyweight'], level: 'beginner', movementPattern: 'core',
    contraindications: ['abs', ...both('shoulder'), ...both('ribs')],
    substitutes: ['dead_bug', 'side_plank', 'cable_crunch'],
    defaultTempo: '0-0-0-0', defaultReps: [20, 60], loadRatio: 0, isometric: true, anim: 'plank',
    guide: {
      checklist: ['Coudes sous les épaules', 'Fessiers et abdos serrés', 'Nuque neutre, regard vers le sol'],
      steps: ['Aligne tête, épaules, hanches et talons.', 'Serre les fessiers et rentre légèrement le bassin.', 'Tiens la position sans retenir ta respiration.'],
      breathing: 'Respire calmement et régulièrement, sans bloquer.',
      keyPoints: ['Corps en ligne droite', 'Bassin en légère rétroversion', 'Qualité avant durée'],
      errors: [
        ['Tu sens le bas du dos', 'Rentre le bassin, serre les fessiers ou raccourcis la durée.'],
        ['Tu sens l’avant de l’épaule', 'Écarte légèrement les coudes et repousse le sol.'],
      ],
    },
  }),
  ex({
    id: 'side_plank', name: 'Planche latérale', muscleGroup: 'core',
    secondaryMuscles: ['shoulders', 'glutes'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['bodyweight'], level: 'beginner', movementPattern: 'core',
    contraindications: [...both('shoulder'), ...both('ribs'), ...both('hip')],
    substitutes: ['plank', 'dead_bug'],
    defaultTempo: '0-0-0-0', defaultReps: [15, 45], loadRatio: 0, isometric: true, unilateral: true, anim: 'plank',
    guide: {
      checklist: ['Coude sous l’épaule', 'Pieds empilés ou décalés pour plus de stabilité', 'Hanches hautes'],
      steps: ['Soulève le bassin pour aligner le corps.', 'Garde l’épaule loin de l’oreille.', 'Tiens, puis change de côté.'],
      breathing: 'Respire calmement par le nez, sans bloquer.',
      keyPoints: ['Alignement oreille-hanche-cheville', 'Épaule active', 'Pas de rotation du buste'],
      errors: [
        ['Tu sens l’épaule d’appui', 'Repousse le sol et grandis-toi, ou fléchis les genoux.'],
        ['Tu sens le bas du dos', 'Serre les fessiers et remonte les hanches.'],
      ],
    },
  }),
  ex({
    id: 'dead_bug', name: 'Dead bug', muscleGroup: 'core',
    secondaryMuscles: ['quads'], environment: ['gym', 'home', 'outdoor'],
    equipment: ['bodyweight'], level: 'beginner', movementPattern: 'core',
    contraindications: ['abs'],
    substitutes: ['plank', 'side_plank', 'cable_crunch'],
    defaultTempo: '3-0-3-0', defaultReps: [8, 12], loadRatio: 0, anim: 'crunch',
    guide: {
      checklist: ['Bas du dos plaqué au sol', 'Genoux à 90° au-dessus des hanches', 'Bras tendus vers le plafond'],
      steps: ['Étends lentement un bras et la jambe opposée.', 'Garde le bas du dos collé au sol.', 'Reviens au centre puis change de côté.'],
      breathing: 'Expire en étendant, inspire en revenant.',
      keyPoints: ['Le bas du dos ne décolle jamais', 'Mouvement lent et opposé', 'Amplitude réduite si besoin'],
      errors: [
        ['Tu sens le bas du dos se creuser', 'Réduis l’amplitude : seule la jambe bouge, ou garde les talons proches du sol.'],
        ['Tu retiens ta respiration', 'Expire pendant l’extension.'],
      ],
    },
  }),
  ex({
    id: 'hanging_leg_raise', name: 'Relevé de jambes suspendu', muscleGroup: 'core',
    secondaryMuscles: ['back', 'quads'], environment: ['outdoor', 'gym'],
    equipment: ['pullup_bar'], level: 'intermediate', movementPattern: 'core',
    contraindications: [...both('shoulder'), ...both('ribs'), 'abs', ...both('wrist'), ...both('elbow')],
    substitutes: ['cable_crunch', 'dead_bug', 'plank'],
    defaultTempo: '2-0-1-1', defaultReps: [8, 12], loadRatio: 0, anim: 'leg_raise',
    guide: {
      checklist: ['Épaules basses et actives', 'Corps stable, sans balancement', 'Jambes serrées'],
      steps: ['Monte les jambes en basculant le bassin vers l’avant.', 'Pause en haut.', 'Redescends en contrôle sans te balancer.'],
      breathing: 'Expire en montant, inspire en descendant.',
      keyPoints: ['Le bassin bascule en haut', 'Aucun élan', 'Jambes fléchies pour faciliter'],
      errors: [
        ['Tu sens le bas du dos', 'Plie les genoux et bascule le bassin au lieu de lever uniquement les jambes.'],
        ['Tu sens l’avant de l’épaule', 'Abaisse les omoplates avant de lever.'],
      ],
    },
  }),
  ex({
    id: 'cable_crunch', name: 'Crunch à la poulie haute', muscleGroup: 'core',
    secondaryMuscles: [], environment: ['gym'],
    equipment: ['cable'], level: 'beginner', movementPattern: 'core',
    contraindications: ['abs', ...both('ribs'), 'neck'],
    substitutes: ['hanging_leg_raise', 'dead_bug', 'plank'],
    defaultTempo: '2-1-1-1', defaultReps: [10, 15], loadRatio: 0.25, anim: 'crunch',
    guide: {
      checklist: ['À genoux, corde tenue près du front', 'Hanches fixes', 'Dos légèrement arrondi, nuque détendue'],
      steps: ['Enroule la colonne en rapprochant les côtes du bassin.', 'Serre les abdos en bas.', 'Reviens lentement en gardant la tension.'],
      breathing: 'Expire en enroulant, inspire au retour.',
      keyPoints: ['Le mouvement vient du tronc, pas des bras', 'Hanches immobiles', 'Contrôle du retour'],
      errors: [
        ['Tu sens le bas du dos', 'Garde les hanches fixes et enroule la colonne au lieu de te pencher.'],
        ['Tu sens la nuque', 'Relâche le cou et tiens la corde sans tirer avec la tête.'],
      ],
    },
  }),
];
