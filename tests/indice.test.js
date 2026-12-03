/**
 * @file Tests de l'indice (bonne case montrée sur demande ou après un délai).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Indice } from '../src/jeu/indice.js';

const REGLAGES = { delaiCoupDePouce: 30000 };

test('l’indice est masqué au début d’une étape', () => {
  const indice = new Indice(REGLAGES);
  indice.nouvelleEtape(1000);
  assert.equal(indice.estVisible(1000), false);
  assert.equal(indice.estVisible(30999), false);
});

test('le coup de pouce s’allume après le délai', () => {
  const indice = new Indice(REGLAGES);
  indice.nouvelleEtape(1000);
  assert.equal(indice.estVisible(31000), true);
});

test('un indice demandé s’allume tout de suite et s’éteint à l’étape suivante', () => {
  const indice = new Indice(REGLAGES);
  indice.nouvelleEtape(0);
  indice.demander();
  assert.equal(indice.estVisible(10), true);
  indice.nouvelleEtape(5000);
  assert.equal(indice.estVisible(5010), false);
});

test('hors étape (mémorisation, fin de partie), rien ne s’allume', () => {
  const indice = new Indice(REGLAGES);
  indice.demander();
  assert.equal(indice.estVisible(100000), false);
  indice.nouvelleEtape(0);
  indice.terminer();
  assert.equal(indice.estVisible(100000), false);
});
