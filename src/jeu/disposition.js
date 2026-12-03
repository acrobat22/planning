/**
 * @file Disposition à portée de main d'un joueur assis : tableau incliné de
 * la semaine (une colonne par jour, une ligne par heure), réserve de post-it,
 * cases visées.
 *
 * Repère : joueur assis à l'origine, face à -z, y vers le haut. Le tableau
 * repose sur la table par son bord avant et monte en s'éloignant du joueur :
 * un point du tableau est repéré par `x` et par sa distance `s` le long de la
 * pente, depuis le bord avant.
 *
 * Le long de la pente, de bas en haut : marge, lignes des heures (la première
 * heure, 8 h, tout en haut, comme dans un agenda), bande des noms des jours.
 *
 * Logique pure : fonctionne avec des objets `{ x, y, z }`, testable avec
 * `node --test` (vérification de la portée dans `tests/disposition.test.js`).
 */

/**
 * @typedef {object} Point3D
 * @property {number} x
 * @property {number} y
 * @property {number} z
 */

/**
 * @typedef {object} CaseTableau
 * @property {number} indiceJour - Colonne (0 = lundi).
 * @property {number} indiceCreneau - Ligne (0 = première heure, en haut).
 * @property {Point3D} centre - Centre de la case, sur la surface du tableau.
 */

/**
 * Normale du tableau (vers le haut et vers le joueur).
 *
 * @param {number} angle - Inclinaison par rapport à l'horizontale, en radians.
 * @returns {Point3D}
 */
export function normalePupitre(angle) {
  return { x: 0, y: Math.cos(angle), z: Math.sin(angle) };
}

/**
 * Point de la surface du tableau.
 *
 * @param {number} x - Position latérale.
 * @param {number} s - Distance le long de la pente, depuis le bord avant.
 * @param {object} pupitre - Réglages du tableau (`angle`, `avantZ`, `epaisseur`).
 * @param {number} hauteurTable - Hauteur du dessus de la table.
 * @returns {Point3D}
 */
export function pointPupitre(x, s, pupitre, hauteurTable) {
  const normale = normalePupitre(pupitre.angle);
  return {
    x,
    y: hauteurTable + s * Math.sin(pupitre.angle) + normale.y * pupitre.epaisseur,
    z: pupitre.avantZ - s * Math.cos(pupitre.angle) + normale.z * pupitre.epaisseur,
  };
}

/**
 * Pas de la grille : côté d'une case plus l'écart entre deux cases.
 *
 * @param {{ tailleCase: number, ecartCases: number }} pupitre - Réglages du tableau.
 * @returns {number}
 */
export function pasGrille(pupitre) {
  return pupitre.tailleCase + pupitre.ecartCases;
}

/**
 * Position latérale (x) du centre de chaque colonne (jour), centrées sur le joueur.
 *
 * @param {number} nombreJours - Nombre de colonnes.
 * @param {object} pupitre - Réglages du tableau.
 * @returns {number[]}
 */
export function abscissesJours(nombreJours, pupitre) {
  const pas = pasGrille(pupitre);
  return [...Array(nombreJours).keys()].map((indice) => (indice - (nombreJours - 1) / 2) * pas);
}

/**
 * Distance le long de la pente du centre d'une ligne (heure). La première
 * heure est en haut.
 *
 * @param {number} indiceCreneau - Ligne (0 = première heure).
 * @param {number} nombreCreneaux - Nombre de lignes.
 * @param {object} pupitre - Réglages du tableau.
 * @returns {number}
 */
export function distanceLigne(indiceCreneau, nombreCreneaux, pupitre) {
  return pupitre.margeBas + pupitre.tailleCase / 2 + (nombreCreneaux - 1 - indiceCreneau) * pasGrille(pupitre);
}

/**
 * Distance le long de la pente du centre de la bande des noms des jours.
 *
 * @param {number} nombreCreneaux - Nombre de lignes.
 * @param {object} pupitre - Réglages du tableau.
 * @returns {number}
 */
export function distanceEnTete(nombreCreneaux, pupitre) {
  return pupitre.margeBas + nombreCreneaux * pasGrille(pupitre) + pupitre.hauteurEnTete / 2;
}

/**
 * Dimensions de la planche : assez large pour les colonnes des jours et les
 * deux colonnes des heures, assez longue pour les lignes et les noms des jours.
 *
 * @param {number} nombreJours - Nombre de colonnes.
 * @param {number} nombreCreneaux - Nombre de lignes.
 * @param {object} pupitre - Réglages du tableau.
 * @returns {{ largeur: number, longueurPente: number }}
 */
export function dimensionsPlanche(nombreJours, nombreCreneaux, pupitre) {
  const pas = pasGrille(pupitre);
  return {
    largeur: nombreJours * pas + 2 * (pupitre.largeurHeure + pupitre.marge),
    longueurPente: pupitre.margeBas + nombreCreneaux * pas + pupitre.hauteurEnTete + pupitre.margeHaut,
  };
}

/**
 * Position latérale (x) des colonnes des heures, à gauche et à droite des cases.
 *
 * @param {number} nombreJours - Nombre de colonnes de cases.
 * @param {object} pupitre - Réglages du tableau.
 * @returns {[number, number]} Abscisses gauche et droite.
 */
export function abscissesHeures(nombreJours, pupitre) {
  const bord = (nombreJours * pasGrille(pupitre)) / 2 + pupitre.largeurHeure / 2;
  return [-bord, bord];
}

/**
 * Toutes les cases du tableau, jour par jour (lundi d'abord), chaque jour de
 * la première à la dernière heure.
 *
 * @param {number} nombreJours - Nombre de colonnes.
 * @param {number} nombreCreneaux - Nombre de lignes.
 * @param {object} pupitre - Réglages du tableau.
 * @param {number} hauteurTable - Hauteur du dessus de la table.
 * @returns {CaseTableau[]}
 */
export function casesTableau(nombreJours, nombreCreneaux, pupitre, hauteurTable) {
  return abscissesJours(nombreJours, pupitre).flatMap((x, indiceJour) =>
    [...Array(nombreCreneaux).keys()].map((indiceCreneau) => ({
      indiceJour,
      indiceCreneau,
      centre: pointPupitre(x, distanceLigne(indiceCreneau, nombreCreneaux, pupitre), pupitre, hauteurTable),
    })));
}

/**
 * Places des post-it dans la réserve : une rangée à plat sur la table,
 * devant le tableau, centrée sur le joueur.
 *
 * @param {number} nombre - Nombre de post-it.
 * @param {{ z: number, pas: number }} reserve - Profondeur de la rangée et écart entre post-it.
 * @param {number} hauteurTable - Hauteur du dessus de la table.
 * @param {number} epaisseurPostIt - Épaisseur d'un post-it (son centre est à mi-épaisseur).
 * @returns {Point3D[]}
 */
export function positionsReserve(nombre, reserve, hauteurTable, epaisseurPostIt) {
  return [...Array(nombre).keys()].map((indice) => ({
    x: (indice - (nombre - 1) / 2) * reserve.pas,
    y: hauteurTable + epaisseurPostIt / 2,
    z: reserve.z,
  }));
}

/**
 * Case la plus proche d'un point (centre d'un post-it lâché), dans la limite
 * d'une distance d'accrochage.
 *
 * @param {Point3D} point - Centre du post-it lâché.
 * @param {readonly CaseTableau[]} cases - Cases du tableau.
 * @param {number} distanceMaximale - Distance d'accrochage (incluse), en m.
 * @returns {CaseTableau | null} La case, ou `null` si aucune n'est assez proche.
 */
export function caseLaPlusProche(point, cases, distanceMaximale) {
  let meilleure = null;
  let distanceLaPlusCourte = distanceMaximale;
  for (const caseTableau of cases) {
    const { centre } = caseTableau;
    const distance = Math.hypot(point.x - centre.x, point.y - centre.y, point.z - centre.z);
    if (distance <= distanceLaPlusCourte) {
      distanceLaPlusCourte = distance;
      meilleure = caseTableau;
    }
  }
  return meilleure;
}
