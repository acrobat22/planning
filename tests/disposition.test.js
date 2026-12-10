/**
 * @file Tests de la disposition : tout doit être à portée de main d'un
 * joueur assis, sans lever les bras, et les objets ne doivent pas se
 * chevaucher.
 *
 * Portée assise retenue : 0,65 m au plus depuis l'épaule (leçon du jeu
 * « market » : au-delà, les objets du fond étaient impossibles à attraper).
 * Bras bas : la rangée la plus haute ne dépasse pas l'épaule (1,02 m) de plus
 * de 8 cm (bras levés = fatigue rapide).
 *
 * Le tableau mural n'est que regardé : il doit se voir en entier au-dessus
 * du pupitre depuis la chaise, sans trop lever la tête ni tourner le buste.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONFIG } from '../src/config.js';
import {
  abscissesColonnes, caseLaPlusProche, casesJournee, dimensionsPlanche, distanceBandeHeures, distanceEnTete,
  distanceRangee, nombreRangees, normalePupitre, pasGrille, pasRangee, placeCreneau, pointPupitre,
  positionsReserve, repereMur,
} from '../src/jeu/disposition.js';

const { planning } = CONFIG;
const { pupitre, mur } = planning;
const HAUTEUR_TABLE = planning.table.hauteur;
const NOMBRE_JOURS = planning.jours.length;
const NOMBRE_HEURES = planning.creneaux.length;
const RANGEES = nombreRangees(NOMBRE_HEURES, pupitre);
const CASES = casesJournee(NOMBRE_HEURES, pupitre, HAUTEUR_TABLE);

/** Épaules d'une personne assise (mêmes valeurs que les tests de « market »). */
const EPAULES = [{ x: -0.18, y: 1.02, z: 0.05 }, { x: 0.18, y: 1.02, z: 0.05 }];
const PORTEE_MAXIMALE = 0.65;
const HAUTEUR_MAXIMALE = 1.02 + 0.08;

/** Hauteurs des yeux d'une personne assise, de la plus petite à la plus grande (m). */
const HAUTEURS_YEUX = [1.15, 1.2, 1.25, 1.3];
/** Les yeux sont un peu en avant des épaules. */
const Z_YEUX = 0.05;
/** Angle maximal pour lever le regard vers le haut du mur, et pour le tourner sur le côté (degrés). */
const ANGLE_HAUT_MAXIMAL = 25;
const ANGLE_COTE_MAXIMAL = 30;

/** Distance à l'épaule la plus proche. */
function distanceEpaule(point) {
  return Math.min(...EPAULES.map((epaule) =>
    Math.hypot(point.x - epaule.x, point.y - epaule.y, point.z - epaule.z)));
}

test('le pupitre a une case par heure, de 8 h à 21 h, en deux rangées de sept', () => {
  assert.equal(CASES.length, 14);
  assert.deepEqual([planning.creneaux[0], planning.creneaux.at(-1)], [8, 21]);
  assert.equal(RANGEES, 2);
  assert.deepEqual(placeCreneau(6, pupitre), { rangee: 0, colonne: 6 });
  assert.deepEqual(placeCreneau(7, pupitre), { rangee: 1, colonne: 0 });
  assert.deepEqual(planning.jours.map((jour) => jour.nom),
    ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']);
});

test('chaque case du pupitre est à portée de main', () => {
  for (const { centre, indiceCreneau } of CASES) {
    assert.ok(distanceEpaule(centre) <= PORTEE_MAXIMALE,
      `case ${planning.creneaux[indiceCreneau]} h à ${distanceEpaule(centre).toFixed(2)} m`);
  }
});

test('la rangée du haut reste presque à hauteur d’épaule', () => {
  for (const { centre } of CASES) {
    assert.ok(centre.y <= HAUTEUR_MAXIMALE, `rangée du haut à ${centre.y.toFixed(2)} m`);
  }
});

test('le matin est en haut, l’après-midi en dessous ; les heures se suivent de gauche à droite', () => {
  const [huitHeures, quatorzeHeures, quinzeHeures] = [CASES[0], CASES[6], CASES[7]];
  assert.ok(quinzeHeures.centre.y < huitHeures.centre.y);
  assert.ok(quatorzeHeures.centre.x > huitHeures.centre.x);
  assert.ok(Math.abs(quinzeHeures.centre.x - huitHeures.centre.x) < 1e-12);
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

test('la réserve et les boutons sont devant le pupitre (rien sous la planche)', () => {
  assert.ok(planning.reserve.z - planning.postIt.taille / 2 > pupitre.avantZ);
  const { largeur } = dimensionsPlanche(RANGEES, pupitre);
  for (const { x, z } of Object.values(planning.boutons)) {
    const devantPlanche = z - CONFIG.bouton.profondeur / 2 > pupitre.avantZ;
    const aCotePlanche = Math.abs(x) - CONFIG.bouton.largeur / 2 > largeur / 2;
    assert.ok(devantPlanche || aCotePlanche, 'un bouton touche le pupitre');
  }
});

test('le pupitre tient sur la table', () => {
  const { largeur, longueurPente } = dimensionsPlanche(RANGEES, pupitre);
  assert.ok(largeur < planning.table.largeur);
  const fond = pointPupitre(0, longueurPente, pupitre, HAUTEUR_TABLE);
  assert.ok(fond.z > planning.table.centreZ - planning.table.profondeur / 2);
});

test('les cases sont plus grandes qu’un post-it et ne touchent ni les heures ni la consigne', () => {
  assert.ok(pupitre.tailleCase > planning.postIt.taille);
  const abscisses = abscissesColonnes(pupitre.casesParRangee, pupitre);
  for (let indice = 1; indice < abscisses.length; indice++) {
    assert.ok(abscisses[indice] - abscisses[indice - 1] >= pupitre.tailleCase);
  }
  const { largeur, longueurPente } = dimensionsPlanche(RANGEES, pupitre);
  assert.ok(abscisses.at(-1) + pupitre.tailleCase / 2 <= largeur / 2);
  for (let rangee = 0; rangee < RANGEES; rangee++) {
    // La bande des heures est juste au-dessus de ses cases, sous la rangée précédente.
    const hautCases = distanceRangee(rangee, RANGEES, pupitre) + pupitre.tailleCase / 2;
    const hautBande = distanceBandeHeures(rangee, RANGEES, pupitre) + pupitre.hauteurBandeHeures / 2;
    assert.ok(distanceBandeHeures(rangee, RANGEES, pupitre) - pupitre.hauteurBandeHeures / 2 >= hautCases - 1e-12);
    if (rangee > 0) {
      assert.ok(hautBande <= distanceRangee(rangee - 1, RANGEES, pupitre) - pupitre.tailleCase / 2 + 1e-12);
    }
  }
  // La consigne est au-dessus de la première rangée, sur la planche.
  const hautPremiereBande = distanceBandeHeures(0, RANGEES, pupitre) + pupitre.hauteurBandeHeures / 2;
  assert.ok(distanceEnTete(RANGEES, pupitre) - pupitre.hauteurEnTete / 2 >= hautPremiereBande - 1e-12);
  assert.ok(distanceEnTete(RANGEES, pupitre) + pupitre.hauteurEnTete / 2 <= longueurPente);
  assert.ok(distanceRangee(RANGEES - 1, RANGEES, pupitre) - pupitre.tailleCase / 2 >= 0);
});

test('la surface du pupitre monte en s’éloignant du joueur, normale tournée vers lui', () => {
  const bas = pointPupitre(0, 0, pupitre, HAUTEUR_TABLE);
  const haut = pointPupitre(0, 0.4, pupitre, HAUTEUR_TABLE);
  assert.ok(haut.y > bas.y && haut.z < bas.z);
  const normale = normalePupitre(pupitre.angle);
  assert.ok(normale.y > 0 && normale.z > 0);
  assert.ok(Math.abs(Math.hypot(normale.x, normale.y, normale.z) - 1) < 1e-12);
});

test('un post-it lâché près d’une case s’y rattache, loin de tout il ne se rattache pas', () => {
  const cible = CASES[9]; // 17 h.
  const pres = { x: cible.centre.x + 0.03, y: cible.centre.y + 0.02, z: cible.centre.z + 0.03 };
  assert.equal(caseLaPlusProche(pres, CASES, planning.partie.distanceAccrochage), cible);
  const loin = { x: 0, y: HAUTEUR_TABLE, z: planning.reserve.z };
  assert.equal(caseLaPlusProche(loin, CASES, planning.partie.distanceAccrochage), null);
});

test('la distance d’accrochage ne fait jamais hésiter entre deux cases voisines', () => {
  // La moitié du pas est la frontière : la case la plus proche l'emporte toujours.
  assert.ok(planning.partie.distanceAccrochage > pasGrille(pupitre) / 2);
  // Entre deux rangées, c'est la bande des heures : un post-it lâché n'importe où sur une case s'y accroche.
  assert.ok(planning.partie.distanceAccrochage >= Math.hypot(pupitre.tailleCase / 2, pupitre.tailleCase / 2) - 0.0001);
  assert.ok(pasRangee(pupitre) > pasGrille(pupitre));
  const [a, b] = [CASES[3], CASES[4]]; // 11 h et midi.
  const entreDeux = { x: (a.centre.x + b.centre.x) / 2 + 0.001, y: a.centre.y, z: a.centre.z };
  assert.equal(caseLaPlusProche(entreDeux, CASES, planning.partie.distanceAccrochage), b);
});

// ───────────────────────────── Tableau mural ─────────────────────────────

const REPERE = repereMur(NOMBRE_JOURS, NOMBRE_HEURES, mur);

test('le tableau mural a une colonne par jour et une ligne par heure, sans chevauchement', () => {
  assert.equal(REPERE.xJours.length, 7);
  assert.equal(REPERE.yCreneaux.length, 14);
  for (let indice = 1; indice < REPERE.xJours.length; indice++) {
    assert.ok(REPERE.xJours[indice] - REPERE.xJours[indice - 1] >= mur.largeurCase);
  }
  for (let indice = 1; indice < REPERE.yCreneaux.length; indice++) {
    assert.ok(REPERE.yCreneaux[indice - 1] - REPERE.yCreneaux[indice] >= mur.hauteurCase);
  }
  // Heures à gauche et à droite des cases, noms des jours au-dessus.
  const [gauche, droite] = REPERE.xHeures;
  assert.ok(gauche + mur.largeurHeures / 2 <= REPERE.xJours[0] - mur.largeurCase / 2 + 1e-12);
  assert.ok(droite - mur.largeurHeures / 2 >= REPERE.xJours.at(-1) + mur.largeurCase / 2 - 1e-12);
  assert.ok(REPERE.yEnTete - mur.hauteurEnTete / 2 >= REPERE.yCreneaux[0] + mur.hauteurCase / 2 - 1e-12);
  assert.ok(Math.abs(REPERE.xHeures[0] + REPERE.xHeures[1]) < 1e-12, 'tableau centré devant le joueur');
});

test('le tableau mural est derrière la table, hors de portée de main (on ne fait que le regarder)', () => {
  assert.ok(mur.z < planning.table.centreZ - planning.table.profondeur / 2);
  assert.ok(distanceEpaule({ x: 0, y: mur.bas, z: mur.z }) > PORTEE_MAXIMALE);
});

test('depuis la chaise, le bas du tableau mural se voit au-dessus du pupitre', () => {
  const { longueurPente } = dimensionsPlanche(RANGEES, pupitre);
  const hautPupitre = pointPupitre(0, longueurPente, pupitre, HAUTEUR_TABLE);
  for (const yeux of HAUTEURS_YEUX) {
    // Hauteur, au droit du bord haut du pupitre, du regard qui va des yeux au bas du mur.
    const fraction = (Z_YEUX - hautPupitre.z) / (Z_YEUX - mur.z);
    const regard = yeux + (mur.bas - yeux) * fraction;
    assert.ok(regard >= hautPupitre.y, `yeux à ${yeux} m : bas du mur caché par le pupitre`);
  }
});

test('on lit tout le tableau mural sans trop lever la tête ni tourner le buste', () => {
  const distance = Z_YEUX - mur.z;
  const plusPetit = Math.min(...HAUTEURS_YEUX);
  const angleHaut = Math.atan2(mur.bas + REPERE.hauteur - plusPetit, distance) * 180 / Math.PI;
  assert.ok(angleHaut <= ANGLE_HAUT_MAXIMAL, `haut du mur à ${angleHaut.toFixed(0)}°`);
  const angleCote = Math.atan2(REPERE.largeur / 2, distance) * 180 / Math.PI;
  assert.ok(angleCote <= ANGLE_COTE_MAXIMAL, `bord du mur à ${angleCote.toFixed(0)}°`);
});
