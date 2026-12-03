/**
 * @file Tests de « Ma journée » (planning personnel fixe).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { validerJournee } from '../src/jeu/journee.js';
import { validerActivites } from '../src/jeu/activites.js';
import { CONFIG } from '../src/config.js';

const CRENEAUX = CONFIG.planning.creneaux;
const lire = (nom) => JSON.parse(readFileSync(new URL(`../donnees/${nom}`, import.meta.url), 'utf8'));
const ACTIVITES = validerActivites(lire('activites.json'), CRENEAUX);

test('la journée livrée en exemple est valide et rangée dans l’ordre des heures', () => {
  const journee = validerJournee(lire('ma-journee.json'), ACTIVITES, CRENEAUX);
  assert.ok(journee.length >= 1);
  const cases = journee.map((element) => element.indiceCreneau);
  assert.deepEqual(cases, [...cases].sort((a, b) => a - b));
});

test('une ligne devient une activité dans sa case', () => {
  const [ligne] = validerJournee([{ activite: 'repas', heure: 20 }], ACTIVITES, CRENEAUX);
  assert.equal(ligne.activite.id, 'repas');
  assert.equal(CRENEAUX[ligne.indiceCreneau], 20);
});

test('les heures possibles ne s’appliquent pas : c’est la vraie journée qui compte', () => {
  const [ligne] = validerJournee([{ activite: 'sieste', heure: 12 }], ACTIVITES, CRENEAUX);
  assert.equal(CRENEAUX[ligne.indiceCreneau], 12);
});

test('chaque erreur désigne la ligne fautive', () => {
  assert.throws(() => validerJournee([{ activite: 'repas', heure: 12 }, { activite: 'kine', heure: 15 }], ACTIVITES, CRENEAUX),
    /ligne n° 2 : activité « kine » inconnue/);
  assert.throws(() => validerJournee([{ activite: 'repas', heure: 13 }], ACTIVITES, CRENEAUX), /l'heure doit être/);
  assert.throws(() => validerJournee([{ activite: 'repas', heure: 12 }, { activite: 'lecture', heure: 12 }], ACTIVITES, CRENEAUX),
    /déjà une activité à 12 h/);
  assert.throws(() => validerJournee([{ activite: 'repas', heure: 12 }, { activite: 'repas', heure: 20 }], ACTIVITES, CRENEAUX),
    /figure déjà/);
});

test('une journée vide, trop longue ou mal formée est refusée', () => {
  assert.throws(() => validerJournee([], ACTIVITES, CRENEAUX), /de 1 à 5/);
  assert.throws(() => validerJournee({}, ACTIVITES, CRENEAUX), /liste/);
  const tropLongue = CRENEAUX.concat(8).map((heure, indice) => ({ activite: ACTIVITES[indice].id, heure }));
  assert.throws(() => validerJournee(tropLongue, ACTIVITES, CRENEAUX), /de 1 à 5/);
});
