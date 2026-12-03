/**
 * @file Tests du tirage du planning et du mélange de la réserve.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { melanger, tirerPlanning } from '../src/jeu/tirage.js';

/** Générateur pseudo-aléatoire reproductible (pour des tests stables). */
function generateur(graine) {
  let etat = graine;
  return () => {
    etat = (etat * 1664525 + 1013904223) % 4294967296;
    return etat / 4294967296;
  };
}

const ACTIVITES = ['repas', 'lecture', 'promenade', 'medicaments', 'telephone', 'sieste'].map((id) => ({ id }));

test('le mélange garde tous les éléments et ne modifie pas la liste d’origine', () => {
  const liste = [1, 2, 3, 4, 5];
  const melange = melanger(liste, generateur(7));
  assert.deepEqual([...melange].sort(), liste);
  assert.deepEqual(liste, [1, 2, 3, 4, 5]);
});

test('le planning a le bon nombre de post-it, activités et cases toutes différentes', () => {
  for (let graine = 1; graine <= 50; graine++) {
    const planning = tirerPlanning(ACTIVITES, 5, 4, generateur(graine));
    assert.equal(planning.length, 4);
    assert.equal(new Set(planning.map((element) => element.activite.id)).size, 4);
    assert.equal(new Set(planning.map((element) => element.indiceCreneau)).size, 4);
    for (const { indiceCreneau } of planning) {
      assert.ok(indiceCreneau >= 0 && indiceCreneau < 5);
    }
  }
});

test('le planning est rangé dans l’ordre des heures', () => {
  const planning = tirerPlanning(ACTIVITES, 5, 5, generateur(3));
  const cases = planning.map((element) => element.indiceCreneau);
  assert.deepEqual(cases, [0, 1, 2, 3, 4]);
});

test('le hasard varie les plannings', () => {
  const signatures = new Set();
  for (let graine = 1; graine <= 20; graine++) {
    signatures.add(JSON.stringify(tirerPlanning(ACTIVITES, 5, 3, generateur(graine))));
  }
  assert.ok(signatures.size > 10);
});

test('un nombre impossible de post-it est refusé', () => {
  assert.throws(() => tirerPlanning(ACTIVITES, 5, 6), RangeError);
  assert.throws(() => tirerPlanning(ACTIVITES.slice(0, 2), 5, 3), RangeError);
  assert.throws(() => tirerPlanning(ACTIVITES, 5, 0), RangeError);
});
