/**
 * @file Tests du déroulé d'une partie.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { NIVEAUX, PHASES, Partie, decouperEnPaquets, nombreSuivant } from '../src/jeu/partie.js';

/** Deux jours ; le repas revient le mardi. */
const PLANNING = [
  { activite: { id: 'repas' }, indiceJour: 1, indiceCreneau: 1 },
  { activite: { id: 'lecture' }, indiceJour: 1, indiceCreneau: 2 },
  { activite: { id: 'repas' }, indiceJour: 2, indiceCreneau: 1 },
  { activite: { id: 'sieste' }, indiceJour: 2, indiceCreneau: 2 },
];

test('au niveau « placer », on commence directement à placer', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.phase, PHASES.placement);
});

test('au niveau « retenir », on commence par regarder : aucun post-it ne se pose', () => {
  const partie = new Partie(NIVEAUX.retenir, PLANNING);
  assert.equal(partie.phase, PHASES.memorisation);
  assert.equal(partie.affectationAttendue, null);
  assert.equal(partie.poser('repas', 1, 1), false);
  partie.commencerPlacement();
  assert.equal(partie.phase, PHASES.placement);
  assert.equal(partie.poser('repas', 1, 1), true);
});

test('un post-it sur la bonne case reste ; à la bonne heure mais le mauvais jour, il est refusé', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.poser('lecture', 1, 1), false);
  assert.equal(partie.poser('lecture', 2, 2), false);
  assert.equal(partie.poser('lecture', 1, 2), true);
});

test('une case remplie ne reçoit pas un second post-it', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.poser('repas', 1, 1), true);
  assert.equal(partie.poser('repas', 1, 1), false);
});

test('deux post-it de la même activité, le même jour, vont chacun dans l’une de ses cases, dans n’importe quel ordre', () => {
  const deuxRepas = [
    { activite: { id: 'repas' }, indiceJour: 1, indiceCreneau: 4 },
    { activite: { id: 'repas' }, indiceJour: 1, indiceCreneau: 12 },
  ];
  const partie = new Partie(NIVEAUX.placer, deuxRepas);
  assert.equal(partie.poser('repas', 1, 12), true);
  assert.equal(partie.poser('repas', 1, 4), true);
  assert.equal(partie.estTerminee, true);
});

test('un post-it d’un autre jour que celui du pupitre est refusé, jusqu’à ce que son jour arrive', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.poser('repas', 2, 1), false);
  partie.poser('repas', 1, 1);
  partie.poser('lecture', 1, 2);
  assert.equal(partie.poser('repas', 2, 1), true);
});

test('la consigne suit les jours puis les heures, en sautant les cases déjà remplies', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.deepEqual(partie.affectationAttendue, PLANNING[0]);
  partie.poser('lecture', 1, 2);
  assert.deepEqual(partie.affectationAttendue, PLANNING[0]);
  partie.poser('repas', 1, 1);
  assert.deepEqual(partie.affectationAttendue, PLANNING[2]);
});

test('les jours du planning sont donnés sans doublon', () => {
  assert.deepEqual(new Partie(NIVEAUX.placer, PLANNING).jours, [1, 2]);
});

test('la partie se termine quand toutes les cases sont remplies', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  partie.poser('repas', 1, 1);
  partie.poser('lecture', 1, 2);
  partie.poser('repas', 2, 1);
  assert.equal(partie.estTerminee, false);
  partie.poser('sieste', 2, 2);
  assert.equal(partie.estTerminee, true);
  assert.equal(partie.affectationAttendue, null);
});

test('un niveau inconnu ou un planning vide sont refusés', () => {
  assert.throws(() => new Partie('difficile', PLANNING), RangeError);
  assert.throws(() => new Partie(NIVEAUX.placer, []), RangeError);
});

test('après une réussite, l’étape suivante, sans dépasser la dernière', () => {
  assert.equal(nombreSuivant(3, 4), 4);
  assert.equal(nombreSuivant(4, 4), 4);
});

/** Cinq post-it, réserve de deux : paquets [repas, lecture], [repas, sieste], [tasse]. */
const SEMAINE_CHARGEE = [
  ...PLANNING,
  { activite: { id: 'tasse' }, indiceJour: 3, indiceCreneau: 0 },
];

test('le planning est découpé en paquets, dans l’ordre', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 2);
  assert.equal(partie.nombrePaquets, 3);
  assert.deepEqual(partie.paquet(1), [PLANNING[2], PLANNING[3]]);
  assert.deepEqual(partie.paquet(2), [SEMAINE_CHARGEE[4]]);
});

test('le paquet suivant arrive quand tous les post-it du paquet sont posés', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 2);
  // La sieste est dans le paquet suivant : son post-it n'est pas encore dans la réserve.
  assert.equal(partie.poser('sieste', 2, 2), false);
  partie.poser('repas', 1, 1);
  assert.equal(partie.rangPaquet, 0);
  partie.poser('lecture', 1, 2);
  assert.equal(partie.rangPaquet, 1);
  assert.equal(partie.poser('sieste', 2, 2), true);
});

test('un repas du premier paquet ne peut pas remplir une case « Repas » d’un autre jour', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 2);
  assert.equal(partie.poser('repas', 2, 1), false);
  assert.equal(partie.poser('repas', 1, 1), true);
});

test('la consigne ne montre que des cases dont le post-it est dans la réserve', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 2);
  partie.poser('repas', 1, 1);
  // Le repas est posé : on demande la lecture, puis le jour suivant arrive.
  assert.deepEqual(partie.affectationAttendue, PLANNING[1]);
  partie.poser('lecture', 1, 2);
  assert.deepEqual(partie.affectationAttendue, PLANNING[2]);
});

test('le dernier post-it posé termine la partie, même au milieu des paquets', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 2);
  for (const { activite, indiceJour, indiceCreneau } of SEMAINE_CHARGEE) {
    assert.equal(partie.poser(activite.id, indiceJour, indiceCreneau), true);
  }
  assert.equal(partie.estTerminee, true);
});

test('un paquet ne mélange jamais deux jours, même quand la réserve a de la place', () => {
  // Trois post-it le mardi, un le mercredi, réserve de deux : [mardi, mardi], [mardi], [mercredi].
  const planning = [
    { activite: { id: 'a' }, indiceJour: 1, indiceCreneau: 0 },
    { activite: { id: 'b' }, indiceJour: 1, indiceCreneau: 3 },
    { activite: { id: 'c' }, indiceJour: 1, indiceCreneau: 9 },
    { activite: { id: 'd' }, indiceJour: 2, indiceCreneau: 4 },
  ];
  assert.deepEqual(decouperEnPaquets(planning, 2), [[planning[0], planning[1]], [planning[2]], [planning[3]]]);
  assert.deepEqual(decouperEnPaquets(planning, 7), [planning.slice(0, 3), [planning[3]]]);
});

test('le jour en cours suit les paquets, et reste le dernier une fois la partie finie', () => {
  const partie = new Partie(NIVEAUX.placer, SEMAINE_CHARGEE, 7);
  assert.equal(partie.nombrePaquets, 3);
  assert.equal(partie.jourEnCours, 1);
  partie.poser('repas', 1, 1);
  partie.poser('lecture', 1, 2);
  assert.equal(partie.jourEnCours, 2);
  partie.poser('repas', 2, 1);
  partie.poser('sieste', 2, 2);
  assert.equal(partie.jourEnCours, 3);
  partie.poser('tasse', 3, 0);
  assert.equal(partie.estTerminee, true);
  assert.equal(partie.jourEnCours, 3);
});
