/**
 * @file Tests du tirage du planning (heures possibles respectées) et du mélange.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { melanger, nombreMaximal, tirerPlanning } from '../src/jeu/tirage.js';
import { validerActivites } from '../src/jeu/activites.js';
import { CONFIG } from '../src/config.js';

/** Générateur pseudo-aléatoire reproductible (pour des tests stables). */
function generateur(graine) {
  let etat = graine;
  return () => {
    etat = (etat * 1664525 + 1013904223) % 4294967296;
    return etat / 4294967296;
  };
}

const CRENEAUX = CONFIG.planning.creneaux;
/** Activités du fichier livré avec le jeu. */
const ACTIVITES = validerActivites(
  JSON.parse(readFileSync(new URL('../donnees/activites.json', import.meta.url), 'utf8')), CRENEAUX,
);

test('le mélange garde tous les éléments et ne modifie pas la liste d’origine', () => {
  const liste = [1, 2, 3, 4, 5];
  const melange = melanger(liste, generateur(7));
  assert.deepEqual([...melange].sort(), liste);
  assert.deepEqual(liste, [1, 2, 3, 4, 5]);
});

test('avec le fichier livré, une journée peut remplir toutes les cases', () => {
  assert.equal(nombreMaximal(ACTIVITES, CRENEAUX), CRENEAUX.length);
});

test('chaque activité tirée est à l’une de ses heures possibles, une seule par case', () => {
  for (let nombre = 1; nombre <= CRENEAUX.length; nombre++) {
    for (let graine = 1; graine <= 60; graine++) {
      const planning = tirerPlanning(ACTIVITES, CRENEAUX, nombre, generateur(graine));
      assert.equal(planning.length, nombre);
      assert.equal(new Set(planning.map((element) => element.activite.id)).size, nombre);
      assert.equal(new Set(planning.map((element) => element.indiceCreneau)).size, nombre);
      for (const { activite, indiceCreneau } of planning) {
        assert.ok(activite.heures.includes(CRENEAUX[indiceCreneau]), `${activite.id} à ${CRENEAUX[indiceCreneau]} h`);
      }
    }
  }
});

test('le planning est rangé dans l’ordre des heures', () => {
  const cases = tirerPlanning(ACTIVITES, CRENEAUX, 5, generateur(3)).map((element) => element.indiceCreneau);
  assert.deepEqual(cases, [0, 1, 2, 3, 4]);
});

test('le hasard varie les plannings', () => {
  const signatures = new Set();
  for (let graine = 1; graine <= 20; graine++) {
    signatures.add(JSON.stringify(tirerPlanning(ACTIVITES, CRENEAUX, 3, generateur(graine))));
  }
  assert.ok(signatures.size > 10);
});

test('le maximum tient compte des heures possibles', () => {
  const seulementQuinzeHeures = ['a', 'b', 'c'].map((id) => ({ id, heures: [15] }));
  assert.equal(nombreMaximal(seulementQuinzeHeures, CRENEAUX), 1);
  // Deux activités se disputent 12 h : l'une doit céder sa place à l'autre (chemin augmentant).
  const disputees = [{ id: 'a', heures: [12, 20] }, { id: 'b', heures: [12] }];
  assert.equal(nombreMaximal(disputees, CRENEAUX), 2);
});

test('un nombre impossible de post-it est refusé', () => {
  assert.throws(() => tirerPlanning(ACTIVITES, CRENEAUX, 6), RangeError);
  assert.throws(() => tirerPlanning(ACTIVITES, CRENEAUX, 0), RangeError);
  assert.throws(() => tirerPlanning([{ id: 'a', heures: [15] }, { id: 'b', heures: [15] }], CRENEAUX, 2), RangeError);
});
