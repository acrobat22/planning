/**
 * @file Tests de « Ma semaine » (planning personnel fixe).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { validerSemaine } from '../src/jeu/semaine.js';
import { validerActivites } from '../src/jeu/activites.js';
import { CONFIG } from '../src/config.js';

const { creneaux: CRENEAUX, jours: JOURS } = CONFIG.planning;
const lire = (nom) => JSON.parse(readFileSync(new URL(`../donnees/${nom}`, import.meta.url), 'utf8'));
const ACTIVITES = validerActivites(lire('activites.json'), CRENEAUX);

/** Raccourci : valide une semaine avec les réglages du jeu. */
const valider = (donnees) => validerSemaine(donnees, ACTIVITES, CRENEAUX, JOURS);

test('la semaine livrée en exemple est valide et rangée jour par jour, puis par heure', () => {
  const semaine = valider(lire('ma-semaine.json'));
  assert.ok(semaine.length >= 1);
  const rangs = semaine.map(({ indiceJour, indiceCreneau }) => indiceJour * CRENEAUX.length + indiceCreneau);
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b));
});

test('une ligne devient une activité dans sa case (jour et heure)', () => {
  const [ligne] = valider([{ jour: 'mardi', heure: 20, activite: 'repas' }]);
  assert.equal(ligne.activite.id, 'repas');
  assert.equal(JOURS[ligne.indiceJour].id, 'mardi');
  assert.equal(CRENEAUX[ligne.indiceCreneau], 20);
});

test('la même activité peut revenir plusieurs jours, ou deux fois le même jour', () => {
  const semaine = valider([
    { jour: 'lundi', heure: 12, activite: 'repas' },
    { jour: 'lundi', heure: 20, activite: 'repas' },
    { jour: 'mardi', heure: 12, activite: 'repas' },
  ]);
  assert.equal(semaine.length, 3);
});

test('les heures possibles ne s’appliquent pas : c’est la vraie semaine qui compte', () => {
  const [ligne] = valider([{ jour: 'jeudi', heure: 12, activite: 'sieste' }]);
  assert.equal(CRENEAUX[ligne.indiceCreneau], 12);
});

test('chaque erreur désigne la ligne fautive', () => {
  const lundi = { jour: 'lundi', heure: 12, activite: 'repas' };
  assert.throws(() => valider([lundi, { jour: 'lundi', heure: 15, activite: 'kine' }]),
    /ligne n° 2 : activité « kine » inconnue/);
  assert.throws(() => valider([{ ...lundi, jour: 'Lundi' }]), /le jour doit être/);
  assert.throws(() => valider([{ ...lundi, heure: 22 }]), /l'heure doit être/);
  assert.throws(() => valider([lundi, { ...lundi, activite: 'lecture' }]), /déjà une activité lundi à 12 h/);
});

test('une semaine vide ou mal formée est refusée', () => {
  assert.throws(() => valider([]), /au moins une activité/);
  assert.throws(() => valider({}), /liste/);
});

test('une semaine pleine (une activité dans chaque case) est acceptée', () => {
  const pleine = JOURS.flatMap((jour) => CRENEAUX.map((heure) => ({ jour: jour.id, heure, activite: 'repas' })));
  assert.equal(valider(pleine).length, JOURS.length * CRENEAUX.length);
});
