/**
 * @file Tirage au hasard d'un planning (quelles activités, à quelles heures)
 * et mélange de la réserve de post-it.
 *
 * Logique pure, testable avec `node --test`. Le générateur de hasard est
 * injectable pour des tests reproductibles.
 */

/**
 * @typedef {object} Affectation
 * @property {import('./activites.js').Activite} activite - Activité du post-it.
 * @property {number} indiceCreneau - Case du planning où elle va (0 = première heure).
 */

/**
 * Renvoie une copie mélangée d'une liste (algorithme de Fisher-Yates).
 *
 * @template T
 * @param {readonly T[]} liste - Liste d'origine (non modifiée).
 * @param {() => number} [hasard=Math.random] - Renvoie un nombre dans [0, 1[.
 * @returns {T[]}
 */
export function melanger(liste, hasard = Math.random) {
  const copie = [...liste];
  for (let indice = copie.length - 1; indice > 0; indice--) {
    const autre = Math.floor(hasard() * (indice + 1));
    [copie[indice], copie[autre]] = [copie[autre], copie[indice]];
  }
  return copie;
}

/**
 * Tire un planning : `nombre` activités différentes, chacune dans une case
 * différente. Le résultat est rangé dans l'ordre des heures (les consignes
 * suivent ainsi le fil de la journée).
 *
 * @param {readonly import('./activites.js').Activite[]} activites - Activités possibles.
 * @param {number} nombreCreneaux - Nombre de cases du planning.
 * @param {number} nombre - Nombre de post-it à placer.
 * @param {() => number} [hasard=Math.random] - Renvoie un nombre dans [0, 1[.
 * @returns {Affectation[]}
 * @throws {RangeError} S'il n'y a pas assez d'activités ou de cases.
 */
export function tirerPlanning(activites, nombreCreneaux, nombre, hasard = Math.random) {
  if (nombre < 1 || nombre > activites.length || nombre > nombreCreneaux) {
    throw new RangeError(
      `Impossible de placer ${nombre} post-it avec ${activites.length} activités et ${nombreCreneaux} cases.`,
    );
  }
  const activitesTirees = melanger(activites, hasard).slice(0, nombre);
  const creneauxTires = melanger([...Array(nombreCreneaux).keys()], hasard).slice(0, nombre);
  return activitesTirees
    .map((activite, indice) => ({ activite, indiceCreneau: creneauxTires[indice] }))
    .sort((a, b) => a.indiceCreneau - b.indiceCreneau);
}
