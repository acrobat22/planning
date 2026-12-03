/**
 * @file Tests du déroulé d'une partie.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { NIVEAUX, PHASES, Partie, nombreSuivant } from '../src/jeu/partie.js';

const PLANNING = [
  { activite: { id: 'repas' }, indiceCreneau: 1 },
  { activite: { id: 'lecture' }, indiceCreneau: 2 },
  { activite: { id: 'sieste' }, indiceCreneau: 4 },
];

test('au niveau « placer », on commence directement à placer', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.phase, PHASES.placement);
});

test('au niveau « retenir », on commence par regarder : aucun post-it ne se pose', () => {
  const partie = new Partie(NIVEAUX.retenir, PLANNING);
  assert.equal(partie.phase, PHASES.memorisation);
  assert.equal(partie.affectationAttendue, null);
  assert.equal(partie.poser('repas', 1), false);
  partie.commencerPlacement();
  assert.equal(partie.phase, PHASES.placement);
  assert.equal(partie.poser('repas', 1), true);
});

test('un post-it sur la bonne case reste ; sur une autre, il est refusé', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.poser('lecture', 1), false);
  assert.equal(partie.estPose('lecture'), false);
  assert.equal(partie.poser('lecture', 2), true);
  assert.equal(partie.estPose('lecture'), true);
});

test('un post-it déjà posé ne se pose pas une seconde fois', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  partie.poser('repas', 1);
  assert.equal(partie.poser('repas', 1), false);
});

test('la consigne suit l’ordre des heures, en sautant les post-it déjà posés', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  assert.equal(partie.affectationAttendue.activite.id, 'repas');
  partie.poser('lecture', 2);
  assert.equal(partie.affectationAttendue.activite.id, 'repas');
  partie.poser('repas', 1);
  assert.equal(partie.affectationAttendue.activite.id, 'sieste');
});

test('la partie se termine quand tous les post-it sont posés', () => {
  const partie = new Partie(NIVEAUX.placer, PLANNING);
  partie.poser('repas', 1);
  partie.poser('lecture', 2);
  assert.equal(partie.estTerminee, false);
  partie.poser('sieste', 4);
  assert.equal(partie.estTerminee, true);
  assert.equal(partie.affectationAttendue, null);
});

test('un niveau inconnu ou un planning vide sont refusés', () => {
  assert.throws(() => new Partie('difficile', PLANNING), RangeError);
  assert.throws(() => new Partie(NIVEAUX.placer, []), RangeError);
});

test('après une réussite, un post-it de plus, sans dépasser le nombre de cases', () => {
  assert.equal(nombreSuivant(3, 5), 4);
  assert.equal(nombreSuivant(5, 5), 5);
});
