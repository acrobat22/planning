/**
 * @file Tests des dessins : découpe d'un texte sur deux lignes.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { couperEnDeuxLignes } from '../src/jeu/dessins.js';

test('un texte de deux mots est coupé entre les deux', () => {
  assert.deepEqual(couperEnDeuxLignes('Petit déjeuner'), ['Petit', 'déjeuner']);
});

test('la coupe se fait à l’espace le plus proche du milieu', () => {
  assert.deepEqual(couperEnDeuxLignes('Visite de ma fille'), ['Visite de', 'ma fille']);
});

test('un mot seul ne se coupe pas', () => {
  assert.equal(couperEnDeuxLignes('Médicaments'), null);
});
