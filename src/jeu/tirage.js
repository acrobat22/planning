/**
 * @file Tirage au hasard d'un planning (quels jours, quelles activités, à
 * quelles heures) et mélange de la réserve de post-it.
 *
 * Chaque activité n'est placée qu'à l'une de ses heures possibles (le repas à
 * 12 h ou 20 h, la sieste à 15 h…) : les journées tirées restent réalistes.
 * Une semaine est tirée jour par jour : chaque jour retenu reçoit au moins un
 * post-it, et une activité au plus une fois par jour.
 *
 * Logique pure, testable avec `node --test`. Le générateur de hasard est
 * injectable pour des tests reproductibles.
 */

/**
 * @typedef {object} Affectation
 * @property {import('./activites.js').Activite} activite - Activité du post-it.
 * @property {number} indiceCreneau - Ligne du planning où elle va (0 = première heure).
 * @property {number} [indiceJour] - Colonne du planning (0 = lundi) ; absente pour une seule journée.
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
 * Cases possibles d'une activité (indices dans le planning).
 *
 * @param {import('./activites.js').Activite} activite - Activité.
 * @param {readonly number[]} creneaux - Heures des cases du planning.
 * @returns {number[]}
 */
function casesPossibles(activite, creneaux) {
  return activite.heures.map((heure) => creneaux.indexOf(heure)).filter((indice) => indice >= 0);
}

/**
 * Nombre maximal de post-it qu'une journée peut contenir : chaque activité à
 * l'une de ses heures, une seule activité par case (couplage maximal, par
 * chemins augmentants).
 *
 * @param {readonly import('./activites.js').Activite[]} activites - Activités possibles.
 * @param {readonly number[]} creneaux - Heures des cases du planning.
 * @returns {number}
 */
export function nombreMaximal(activites, creneaux) {
  /** Activité occupant chaque case, ou -1. */
  const occupant = new Array(creneaux.length).fill(-1);

  /**
   * Cherche une case pour une activité, en déplaçant au besoin les autres.
   *
   * @param {number} indiceActivite - Activité à placer.
   * @param {Set<number>} visitees - Cases déjà essayées pendant cette recherche.
   * @returns {boolean}
   */
  function placer(indiceActivite, visitees) {
    for (const indiceCase of casesPossibles(activites[indiceActivite], creneaux)) {
      if (visitees.has(indiceCase)) {
        continue;
      }
      visitees.add(indiceCase);
      if (occupant[indiceCase] === -1 || placer(occupant[indiceCase], visitees)) {
        occupant[indiceCase] = indiceActivite;
        return true;
      }
    }
    return false;
  }

  return activites.reduce((total, _activite, indice) => total + (placer(indice, new Set()) ? 1 : 0), 0);
}

/**
 * Tire un planning : `nombre` activités différentes, chacune à l'une de ses
 * heures possibles, une seule par case. Le résultat est rangé dans l'ordre des
 * heures (les consignes suivent ainsi le fil de la journée).
 *
 * Recherche en profondeur dans un ordre tiré au hasard : la première journée
 * complète trouvée est gardée (peu d'activités : la recherche est immédiate).
 *
 * @param {readonly import('./activites.js').Activite[]} activites - Activités possibles.
 * @param {readonly number[]} creneaux - Heures des cases du planning.
 * @param {number} nombre - Nombre de post-it à placer.
 * @param {() => number} [hasard=Math.random] - Renvoie un nombre dans [0, 1[.
 * @returns {Affectation[]}
 * @throws {RangeError} Si aucune journée de cette taille n'est possible.
 */
export function tirerPlanning(activites, creneaux, nombre, hasard = Math.random) {
  if (nombre < 1 || nombre > nombreMaximal(activites, creneaux)) {
    throw new RangeError(
      `Impossible de placer ${nombre} post-it avec ces activités et leurs heures possibles.`,
    );
  }
  const ordre = melanger(activites, hasard);
  /** @type {Affectation[]} */
  const choisies = [];
  const casesPrises = new Set();

  /**
   * Essaie de compléter la journée à partir de la n-ième activité (dans l'ordre tiré).
   *
   * @param {number} rang - Rang de la prochaine activité à considérer.
   * @returns {boolean} `true` si la journée est complète.
   */
  function completer(rang) {
    if (choisies.length === nombre) {
      return true;
    }
    // Plus assez d'activités restantes pour atteindre le nombre voulu.
    if (ordre.length - rang < nombre - choisies.length) {
      return false;
    }
    const activite = ordre[rang];
    for (const indiceCreneau of melanger(casesPossibles(activite, creneaux), hasard)) {
      if (casesPrises.has(indiceCreneau)) {
        continue;
      }
      choisies.push({ activite, indiceCreneau });
      casesPrises.add(indiceCreneau);
      if (completer(rang + 1)) {
        return true;
      }
      choisies.pop();
      casesPrises.delete(indiceCreneau);
    }
    // Cette activité ne fait pas partie de la journée.
    return completer(rang + 1);
  }

  completer(0);
  return choisies.sort((a, b) => a.indiceCreneau - b.indiceCreneau);
}

/**
 * Tire un planning de la semaine : `etape.jours` jours qui se suivent (tirés
 * au hasard dans la semaine), `etape.postIts` post-it répartis au hasard
 * entre eux, chaque jour en recevant au moins un. Chaque journée est tirée
 * avec `tirerPlanning`. Le résultat est rangé jour par jour, puis dans
 * l'ordre des heures.
 *
 * @param {readonly import('./activites.js').Activite[]} activites - Activités possibles.
 * @param {readonly number[]} creneaux - Heures des lignes du planning.
 * @param {number} nombreJours - Nombre de jours de la semaine (colonnes).
 * @param {{ jours: number, postIts: number }} etape - Nombre de jours et de post-it.
 * @param {() => number} [hasard=Math.random] - Renvoie un nombre dans [0, 1[.
 * @returns {Required<Affectation>[]}
 * @throws {RangeError} Si cette étape est impossible avec ces activités.
 */
export function tirerSemaine(activites, creneaux, nombreJours, etape, hasard = Math.random) {
  const maximumParJour = nombreMaximal(activites, creneaux);
  const { jours, postIts } = etape;
  if (jours < 1 || jours > nombreJours || postIts < jours || postIts > jours * maximumParJour) {
    throw new RangeError(`Impossible de placer ${postIts} post-it sur ${jours} jour(s) avec ces activités.`);
  }
  const premierJour = Math.floor(hasard() * (nombreJours - jours + 1));

  // Un post-it par jour, puis les autres un à un, chacun sur un jour tiré parmi ceux qui ont encore de la place.
  const nombreParJour = new Array(jours).fill(1);
  for (let reste = postIts - jours; reste > 0; reste--) {
    const joursLibres = [...nombreParJour.keys()].filter((rang) => nombreParJour[rang] < maximumParJour);
    nombreParJour[joursLibres[Math.floor(hasard() * joursLibres.length)]]++;
  }

  return nombreParJour.flatMap((nombre, rang) =>
    tirerPlanning(activites, creneaux, nombre, hasard)
      .map(({ activite, indiceCreneau }) => ({ activite, indiceCreneau, indiceJour: premierJour + rang })));
}
