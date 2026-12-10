/**
 * @file Tests du tirage du planning (heures possibles respectées) et du mélange.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { melanger, nombreMaximal, tirerPlanning, tirerSemaine } from '../src/jeu/tirage.js';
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
const NOMBRE_JOURS = CONFIG.planning.jours.length;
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

test('avec le fichier livré, toutes les activités tiennent dans une même journée', () => {
  assert.equal(nombreMaximal(ACTIVITES, CRENEAUX), Math.min(ACTIVITES.length, CRENEAUX.length));
});

test('avec le fichier livré, chaque heure de la journée peut recevoir une activité', () => {
  for (const heure of CRENEAUX) {
    assert.ok(ACTIVITES.some((activite) => activite.heures.includes(heure)), `aucune activité à ${heure} h`);
  }
});

test('chaque activité tirée est à l’une de ses heures possibles, une seule par case', () => {
  for (let nombre = 1; nombre <= nombreMaximal(ACTIVITES, CRENEAUX); nombre++) {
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
  const cases = tirerPlanning(ACTIVITES, CRENEAUX, nombreMaximal(ACTIVITES, CRENEAUX), generateur(3))
    .map((element) => element.indiceCreneau);
  assert.deepEqual(cases, [...cases].sort((a, b) => a - b));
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
  assert.throws(() => tirerPlanning(ACTIVITES, CRENEAUX, CRENEAUX.length + 1), RangeError);
  assert.throws(() => tirerPlanning(ACTIVITES, CRENEAUX, 0), RangeError);
  assert.throws(() => tirerPlanning([{ id: 'a', heures: [15] }, { id: 'b', heures: [15] }], CRENEAUX, 2), RangeError);
});

test('chaque étape de la semaine est possible avec le fichier livré', () => {
  for (const etape of CONFIG.planning.partie.etapes) {
    for (let graine = 1; graine <= 40; graine++) {
      const semaine = tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, etape, generateur(graine));
      assert.equal(semaine.length, etape.postIts);
      // Des jours qui se suivent, chacun avec au moins un post-it.
      const jours = [...new Set(semaine.map((element) => element.indiceJour))];
      assert.equal(jours.length, etape.jours);
      assert.equal(jours.at(-1) - jours[0], etape.jours - 1);
      assert.ok(jours[0] >= 0 && jours.at(-1) < NOMBRE_JOURS);
    }
  }
});

test('dans une semaine, une case et une activité par jour au plus, aux heures possibles', () => {
  const etape = { jours: 3, postIts: 7 };
  for (let graine = 1; graine <= 60; graine++) {
    const semaine = tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, etape, generateur(graine));
    const cases = semaine.map(({ indiceJour, indiceCreneau }) => `${indiceJour}/${indiceCreneau}`);
    assert.equal(new Set(cases).size, semaine.length);
    const activitesParJour = semaine.map(({ indiceJour, activite }) => `${indiceJour}/${activite.id}`);
    assert.equal(new Set(activitesParJour).size, semaine.length);
    for (const { activite, indiceCreneau } of semaine) {
      assert.ok(activite.heures.includes(CRENEAUX[indiceCreneau]));
    }
  }
});

test('la semaine est rangée jour par jour, puis dans l’ordre des heures', () => {
  const semaine = tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, { jours: 2, postIts: 6 }, generateur(5));
  const rangs = semaine.map(({ indiceJour, indiceCreneau }) => indiceJour * 10 + indiceCreneau);
  assert.deepEqual(rangs, [...rangs].sort((a, b) => a - b));
});

test('le hasard varie les jours retenus', () => {
  // Graines espacées : avec des graines qui se suivent, le premier tirage du générateur varie à peine.
  const premiers = new Set();
  for (let graine = 1; graine <= 30; graine++) {
    premiers.add(tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, { jours: 1, postIts: 3 }, generateur(graine * 104729))[0].indiceJour);
  }
  assert.ok(premiers.size >= 5);
});

test('une étape impossible est refusée', () => {
  assert.throws(() => tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, { jours: 3, postIts: 2 }), RangeError);
  assert.throws(() => tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, { jours: 8, postIts: 8 }), RangeError);
  assert.throws(() => tirerSemaine(ACTIVITES, CRENEAUX, NOMBRE_JOURS, { jours: 1, postIts: CRENEAUX.length + 1 }), RangeError);
});
