/**
 * @file Tests des activités : validation du fichier, contraste des couleurs.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ICONES, contraste, validerActivites } from '../src/jeu/activites.js';
import { DESSINS_ICONES } from '../src/jeu/dessins.js';
import { CONFIG } from '../src/config.js';

const ACTIVITE = { id: 'repas', texte: 'Repas', couleur: '#ffe27a', icone: 'assiette' };

/** Contenu réel du fichier livré avec le jeu. */
const FICHIER = JSON.parse(readFileSync(new URL('../donnees/activites.json', import.meta.url), 'utf8'));

test('une activité bien écrite est acceptée et figée', () => {
  const [activite] = validerActivites([ACTIVITE]);
  assert.deepEqual(activite, ACTIVITE);
  assert.ok(Object.isFrozen(activite));
});

test('le texte est débarrassé des espaces autour', () => {
  assert.equal(validerActivites([{ ...ACTIVITE, texte: '  Repas ' }])[0].texte, 'Repas');
});

test('un fichier qui n’est pas une liste est refusé', () => {
  assert.throws(() => validerActivites({}), /liste/);
});

test('il faut assez d’activités pour remplir les cases', () => {
  assert.throws(() => validerActivites([ACTIVITE], 5), /au moins 5 activités/);
});

test('chaque erreur désigne l’activité fautive', () => {
  assert.throws(() => validerActivites([ACTIVITE, { ...ACTIVITE, id: 'lecture', couleur: 'vert' }]),
    /Activité n° 2 \(« lecture »\) : « couleur »/);
  assert.throws(() => validerActivites([{ ...ACTIVITE, icone: 'soleil' }]), /« icone » doit être l'une de/);
  assert.throws(() => validerActivites([{ ...ACTIVITE, texte: ' ' }]), /« texte »/);
  assert.throws(() => validerActivites([{ ...ACTIVITE, id: 'Mon repas' }]), /« id »/);
});

test('deux activités ne peuvent pas avoir le même identifiant', () => {
  assert.throws(() => validerActivites([ACTIVITE, ACTIVITE]), /déjà utilisé/);
});

test('le contraste suit la définition WCAG', () => {
  assert.equal(contraste('#000000', '#ffffff'), 21);
  assert.equal(contraste('#777777', '#777777'), 1);
});

test('le fichier livré est valide et remplit toutes les cases', () => {
  const activites = validerActivites(FICHIER, CONFIG.planning.creneaux.length);
  assert.ok(activites.length >= CONFIG.planning.creneaux.length);
});

test('le texte des post-it contraste d’au moins 7:1 avec chaque couleur', () => {
  for (const activite of FICHIER) {
    const rapport = contraste(activite.couleur, CONFIG.planning.couleurTexte);
    assert.ok(rapport >= 7, `${activite.id} : contraste ${rapport.toFixed(1)}:1`);
  }
});

test('chaque icône acceptée a son dessin', () => {
  assert.deepEqual(Object.keys(DESSINS_ICONES).sort(), [...ICONES].sort());
});
