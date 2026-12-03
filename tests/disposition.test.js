/**
 * @file Tests de la disposition : tout doit être à portée de main d'un
 * joueur assis, sans lever les bras, et les objets ne doivent pas se
 * chevaucher.
 *
 * Portée assise retenue : 0,65 m au plus depuis l'épaule (leçon du jeu
 * « market » : au-delà, les objets du fond étaient impossibles à attraper).
 * Bras bas : la rangée la plus haute ne dépasse pas l'épaule (1,02 m) de plus
 * de 8 cm (bras levés = fatigue rapide).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG } from '../src/config.js';
import {
  abscissesHeures, abscissesJours, caseLaPlusProche, casesTableau, dimensionsPlanche, distanceEnTete,
  distanceLigne, normalePupitre, pasGrille, pointPupitre, positionsReserve,
} from '../src/jeu/disposition.js';

const { planning } = CONFIG;
const { pupitre } = planning;
const HAUTEUR_TABLE = planning.table.hauteur;
const NOMBRE_JOURS = planning.jours.length;
const NOMBRE_HEURES = planning.creneaux.length;
const CASES = casesTableau(NOMBRE_JOURS, NOMBRE_HEURES, pupitre, HAUTEUR_TABLE);

/** Épaules d'une personne assise (mêmes valeurs que les tests de « market »). */
const EPAULES = [{ x: -0.18, y: 1.02, z: 0.05 }, { x: 0.18, y: 1.02, z: 0.05 }];
const PORTEE_MAXIMALE = 0.65;
const HAUTEUR_MAXIMALE = 1.02 + 0.08;

/** Distance à l'épaule la plus proche. */
function distanceEpaule(point) {
  return Math.min(...EPAULES.map((epaule) =>
    Math.hypot(point.x - epaule.x, point.y - epaule.y, point.z - epaule.z)));
}

test('le tableau a une case par jour et par heure', () => {
  assert.equal(CASES.length, 7 * 4);
  assert.deepEqual(planning.jours.map((jour) => jour.nom),
    ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']);
});

test('chaque case du tableau est à portée de main', () => {
  for (const { centre, indiceJour, indiceCreneau } of CASES) {
    assert.ok(distanceEpaule(centre) <= PORTEE_MAXIMALE,
      `case ${indiceJour}/${indiceCreneau} à ${distanceEpaule(centre).toFixed(2)} m`);
  }
});

test('la rangée du haut reste presque à hauteur d’épaule', () => {
  const hautes = CASES.filter((caseTableau) => caseTableau.indiceCreneau === 0);
  for (const { centre } of hautes) {
    assert.ok(centre.y <= HAUTEUR_MAXIMALE, `rangée du haut à ${centre.y.toFixed(2)} m`);
  }
});

test('la première heure est en haut, la dernière en bas (comme un agenda)', () => {
  const lundi = CASES.filter((caseTableau) => caseTableau.indiceJour === 0);
  for (let indice = 1; indice < lundi.length; indice++) {
    assert.ok(lundi[indice].centre.y < lundi[indice - 1].centre.y);
  }
});

test('chaque post-it de la réserve pleine est à portée de main', () => {
  const places = positionsReserve(planning.reserve.maximum, planning.reserve, HAUTEUR_TABLE, planning.postIt.epaisseur);
  for (const place of places) {
    assert.ok(distanceEpaule(place) <= PORTEE_MAXIMALE, `post-it à ${distanceEpaule(place).toFixed(2)} m`);
  }
});

test('les boutons sont à portée de main', () => {
  for (const { x, z } of Object.values(planning.boutons)) {
    const point = { x, y: HAUTEUR_TABLE, z };
    assert.ok(distanceEpaule(point) <= PORTEE_MAXIMALE, `bouton à ${distanceEpaule(point).toFixed(2)} m`);
  }
});

test('la réserve pleine tient sur la table, entre les deux boutons, sans chevauchement', () => {
  const places = positionsReserve(planning.reserve.maximum, planning.reserve, HAUTEUR_TABLE, planning.postIt.epaisseur);
  const demiPostIt = planning.postIt.taille / 2;
  const demiBouton = CONFIG.bouton.largeur / 2;
  assert.ok(planning.reserve.pas > planning.postIt.taille, 'les post-it se chevauchent');
  assert.ok(places.at(-1).x + demiPostIt < planning.boutons.action.x - demiBouton, 'un post-it touche un bouton');
  assert.ok(places[0].x - demiPostIt > planning.boutons.accueil.x + demiBouton, 'un post-it touche un bouton');
  const avantTable = planning.table.centreZ + planning.table.profondeur / 2;
  assert.ok(planning.reserve.z + demiPostIt < avantTable, 'la réserve déborde de la table');
});

test('les étapes ne dépassent jamais la réserve ni la semaine', () => {
  for (const { jours, postIts } of planning.partie.etapes) {
    assert.ok(postIts <= planning.reserve.maximum && jours <= NOMBRE_JOURS && postIts >= jours);
  }
});

test('la réserve et les boutons sont devant le tableau (rien sous la planche)', () => {
  assert.ok(planning.reserve.z - planning.postIt.taille / 2 > pupitre.avantZ);
  const { largeur } = dimensionsPlanche(NOMBRE_JOURS, NOMBRE_HEURES, pupitre);
  for (const { x, z } of Object.values(planning.boutons)) {
    const devantPlanche = z - CONFIG.bouton.profondeur / 2 > pupitre.avantZ;
    const aCotePlanche = Math.abs(x) - CONFIG.bouton.largeur / 2 > largeur / 2;
    assert.ok(devantPlanche || aCotePlanche, 'un bouton touche le tableau');
  }
});

test('le tableau tient sur la table', () => {
  const { largeur, longueurPente } = dimensionsPlanche(NOMBRE_JOURS, NOMBRE_HEURES, pupitre);
  assert.ok(largeur < planning.table.largeur);
  const fond = pointPupitre(0, longueurPente, pupitre, HAUTEUR_TABLE);
  assert.ok(fond.z > planning.table.centreZ - planning.table.profondeur / 2);
});

test('les cases sont plus grandes qu’un post-it et ne se chevauchent pas', () => {
  assert.ok(pupitre.tailleCase > planning.postIt.taille);
  const abscisses = abscissesJours(NOMBRE_JOURS, pupitre);
  for (let indice = 1; indice < abscisses.length; indice++) {
    assert.ok(abscisses[indice] - abscisses[indice - 1] >= pupitre.tailleCase);
  }
  // Les heures sont de part et d'autre des cases, sans les toucher.
  const [gauche, droite] = abscissesHeures(NOMBRE_JOURS, pupitre);
  assert.ok(gauche + pupitre.largeurHeure / 2 <= abscisses[0] - pupitre.tailleCase / 2);
  assert.ok(droite - pupitre.largeurHeure / 2 >= abscisses.at(-1) + pupitre.tailleCase / 2);
  // Les noms des jours sont au-dessus des cases, sur la planche.
  const hautCases = distanceLigne(0, NOMBRE_HEURES, pupitre) + pupitre.tailleCase / 2;
  const { longueurPente } = dimensionsPlanche(NOMBRE_JOURS, NOMBRE_HEURES, pupitre);
  assert.ok(distanceEnTete(NOMBRE_HEURES, pupitre) - pupitre.hauteurEnTete / 2 >= hautCases);
  assert.ok(distanceEnTete(NOMBRE_HEURES, pupitre) + pupitre.hauteurEnTete / 2 <= longueurPente);
  assert.ok(distanceLigne(NOMBRE_HEURES - 1, NOMBRE_HEURES, pupitre) - pupitre.tailleCase / 2 >= 0);
});

test('la surface du tableau monte en s’éloignant du joueur, normale tournée vers lui', () => {
  const bas = pointPupitre(0, 0, pupitre, HAUTEUR_TABLE);
  const haut = pointPupitre(0, 0.4, pupitre, HAUTEUR_TABLE);
  assert.ok(haut.y > bas.y && haut.z < bas.z);
  const normale = normalePupitre(pupitre.angle);
  assert.ok(normale.y > 0 && normale.z > 0);
  assert.ok(Math.abs(Math.hypot(normale.x, normale.y, normale.z) - 1) < 1e-12);
});

test('un post-it lâché près d’une case s’y rattache, loin de tout il ne se rattache pas', () => {
  const cible = CASES.find((caseTableau) => caseTableau.indiceJour === 3 && caseTableau.indiceCreneau === 2);
  const pres = { x: cible.centre.x + 0.03, y: cible.centre.y + 0.02, z: cible.centre.z + 0.03 };
  assert.equal(caseLaPlusProche(pres, CASES, planning.partie.distanceAccrochage), cible);
  const loin = { x: 0, y: HAUTEUR_TABLE, z: planning.reserve.z };
  assert.equal(caseLaPlusProche(loin, CASES, planning.partie.distanceAccrochage), null);
});

test('la distance d’accrochage ne fait jamais hésiter entre deux cases voisines', () => {
  // La moitié du pas est la frontière : la case la plus proche l'emporte toujours.
  assert.ok(planning.partie.distanceAccrochage > pasGrille(pupitre) / 2);
  const [a, b] = [CASES[4], CASES[8]]; // Mardi et mercredi, 8 h.
  const entreDeux = { x: (a.centre.x + b.centre.x) / 2 + 0.001, y: a.centre.y, z: a.centre.z };
  assert.equal(caseLaPlusProche(entreDeux, CASES, planning.partie.distanceAccrochage), b);
});
