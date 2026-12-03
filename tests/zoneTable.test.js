/**
 * @file Tests de la zone de pose de la démonstration (table).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { estAuDessusDeLaTable } from '../src/jeu/zoneTable.js';

const TABLE = { largeur: 1, profondeur: 0.6, hauteur: 0.72, centreZ: -0.45 };

test('un objet lâché au-dessus du plateau est sur la table', () => {
  assert.equal(estAuDessusDeLaTable({ x: 0.1, y: 0.8, z: -0.4 }, TABLE), true);
});

test('le bord du plateau est inclus', () => {
  // Bord en x (0,5 : valeur exacte en virgule flottante, contrairement à -0,15 + 0,45).
  assert.equal(estAuDessusDeLaTable({ x: 0.5, y: 0.75, z: -0.45 }, TABLE), true);
});

test('un objet lâché à côté de la table n’est pas sur la table', () => {
  assert.equal(estAuDessusDeLaTable({ x: 0.6, y: 0.8, z: -0.4 }, TABLE), false);
  assert.equal(estAuDessusDeLaTable({ x: 0, y: 0.8, z: 0 }, TABLE), false);
});

test('un objet lâché sous le plateau n’est pas sur la table', () => {
  assert.equal(estAuDessusDeLaTable({ x: 0, y: 0.6, z: -0.45 }, TABLE), false);
});
