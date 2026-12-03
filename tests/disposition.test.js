/**
 * @file Tests de la disposition : tout doit être à portée de main d'un
 * joueur assis, et les objets ne doivent pas se chevaucher.
 *
 * Portée assise retenue : 0,65 m au plus depuis l'épaule (leçon du jeu
 * « market » : au-delà, les objets du fond étaient impossibles à attraper).
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG } from '../src/config.js';
import {
  abscissesCreneaux, centresCreneaux, creneauLePlusProche, normalePupitre, pointPupitre, positionsReserve,
} from '../src/jeu/disposition.js';

const { planning } = CONFIG;
const HAUTEUR_TABLE = planning.table.hauteur;
const NOMBRE_CASES = planning.creneaux.length;

/** Épaules d'une personne assise (mêmes valeurs que les tests de « market »). */
const EPAULES = [{ x: -0.18, y: 1.02, z: 0.05 }, { x: 0.18, y: 1.02, z: 0.05 }];
const PORTEE_MAXIMALE = 0.65;

/** Distance à l'épaule la plus proche. */
function distanceEpaule(point) {
  return Math.min(...EPAULES.map((epaule) =>
    Math.hypot(point.x - epaule.x, point.y - epaule.y, point.z - epaule.z)));
}

test('chaque case du planning est à portée de main', () => {
  for (const centre of centresCreneaux(NOMBRE_CASES, planning.pupitre, HAUTEUR_TABLE)) {
    assert.ok(distanceEpaule(centre) <= PORTEE_MAXIMALE, `case à ${distanceEpaule(centre).toFixed(2)} m`);
  }
});

test('chaque post-it de la réserve est à portée de main', () => {
  const places = positionsReserve(NOMBRE_CASES, planning.reserve, HAUTEUR_TABLE, planning.postIt.epaisseur);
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
  const places = positionsReserve(NOMBRE_CASES, planning.reserve, HAUTEUR_TABLE, planning.postIt.epaisseur);
  const demiPostIt = planning.postIt.taille / 2;
  const demiBouton = CONFIG.bouton.largeur / 2;
  assert.ok(planning.reserve.pas > planning.postIt.taille, 'les post-it se chevauchent');
  assert.ok(places.at(-1).x + demiPostIt < planning.boutons.action.x - demiBouton, 'un post-it touche un bouton');
  assert.ok(places[0].x - demiPostIt > planning.boutons.accueil.x + demiBouton, 'un post-it touche un bouton');
  const avantTable = planning.table.centreZ + planning.table.profondeur / 2;
  assert.ok(planning.reserve.z + demiPostIt < avantTable, 'la réserve déborde de la table');
});

test('la réserve est devant le pupitre (on ne la cache pas sous la planche)', () => {
  assert.ok(planning.reserve.z - planning.postIt.taille / 2 > planning.pupitre.avantZ);
});

test('les cases sont plus grandes qu’un post-it et ne se chevauchent pas', () => {
  const { pupitre, postIt } = planning;
  assert.ok(pupitre.largeurCreneau > postIt.taille && pupitre.hauteurCreneau > postIt.taille);
  const abscisses = abscissesCreneaux(NOMBRE_CASES, pupitre);
  for (let indice = 1; indice < abscisses.length; indice++) {
    assert.ok(abscisses[indice] - abscisses[indice - 1] >= pupitre.largeurCreneau);
  }
  // Les étiquettes des heures sont au-dessus des cases, sur la planche.
  const hautCase = pupitre.distanceCreneau + pupitre.hauteurCreneau / 2;
  const basEtiquette = pupitre.distanceEtiquette - pupitre.hauteurEtiquette / 2;
  assert.ok(basEtiquette >= hautCase);
  assert.ok(pupitre.distanceEtiquette + pupitre.hauteurEtiquette / 2 <= pupitre.longueurPente);
});

test('la surface du pupitre monte en s’éloignant du joueur, normale tournée vers lui', () => {
  const bas = pointPupitre(0, 0, planning.pupitre, HAUTEUR_TABLE);
  const haut = pointPupitre(0, planning.pupitre.longueurPente, planning.pupitre, HAUTEUR_TABLE);
  assert.ok(haut.y > bas.y && haut.z < bas.z);
  const normale = normalePupitre(planning.pupitre.angle);
  assert.ok(normale.y > 0 && normale.z > 0);
  assert.ok(Math.abs(Math.hypot(normale.x, normale.y, normale.z) - 1) < 1e-12);
});

test('un post-it lâché près d’une case s’y rattache, loin de tout il ne se rattache pas', () => {
  const centres = centresCreneaux(NOMBRE_CASES, planning.pupitre, HAUTEUR_TABLE);
  const pres = { x: centres[3].x + 0.03, y: centres[3].y + 0.05, z: centres[3].z };
  assert.equal(creneauLePlusProche(pres, centres, planning.partie.distanceAccrochage), 3);
  const loin = { x: 0, y: HAUTEUR_TABLE, z: planning.reserve.z };
  assert.equal(creneauLePlusProche(loin, centres, planning.partie.distanceAccrochage), null);
});

test('la distance d’accrochage ne fait jamais hésiter entre deux cases voisines', () => {
  const pas = planning.pupitre.largeurCreneau + planning.pupitre.ecartCreneaux;
  // La moitié du pas est la frontière : la case la plus proche l'emporte toujours.
  assert.ok(planning.partie.distanceAccrochage > pas / 2);
  const centres = centresCreneaux(NOMBRE_CASES, planning.pupitre, HAUTEUR_TABLE);
  const entreDeux = { x: (centres[1].x + centres[2].x) / 2 + 0.001, y: centres[1].y, z: centres[1].z };
  assert.equal(creneauLePlusProche(entreDeux, centres, planning.partie.distanceAccrochage), 2);
});
