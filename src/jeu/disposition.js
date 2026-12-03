/**
 * @file Disposition à portée de main d'un joueur assis : pupitre incliné
 * portant le planning, réserve de post-it, cases visées.
 *
 * Repère : joueur assis à l'origine, face à -z, y vers le haut. Le pupitre
 * repose sur la table par son bord avant et monte en s'éloignant du joueur :
 * un point du pupitre est repéré par `x` et par sa distance `s` le long de la
 * pente, depuis le bord avant.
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
 * Normale du pupitre (vers le haut et vers le joueur).
 *
 * @param {number} angle - Inclinaison par rapport à l'horizontale, en radians.
 * @returns {Point3D}
 */
export function normalePupitre(angle) {
  return { x: 0, y: Math.cos(angle), z: Math.sin(angle) };
}

/**
 * Point de la surface du pupitre.
 *
 * @param {number} x - Position latérale.
 * @param {number} s - Distance le long de la pente, depuis le bord avant.
 * @param {object} pupitre - Réglages du pupitre (`angle`, `avantZ`, `epaisseur`).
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
 * Position latérale (x) des cases du planning, centrées sur le joueur.
 *
 * @param {number} nombre - Nombre de cases.
 * @param {{ largeurCreneau: number, ecartCreneaux: number }} pupitre - Réglages du pupitre.
 * @returns {number[]}
 */
export function abscissesCreneaux(nombre, pupitre) {
  const pas = pupitre.largeurCreneau + pupitre.ecartCreneaux;
  return [...Array(nombre).keys()].map((indice) => (indice - (nombre - 1) / 2) * pas);
}

/**
 * Centre de chaque case du planning, sur la surface du pupitre.
 *
 * @param {number} nombre - Nombre de cases.
 * @param {object} pupitre - Réglages du pupitre.
 * @param {number} hauteurTable - Hauteur du dessus de la table.
 * @returns {Point3D[]}
 */
export function centresCreneaux(nombre, pupitre, hauteurTable) {
  return abscissesCreneaux(nombre, pupitre)
    .map((x) => pointPupitre(x, pupitre.distanceCreneau, pupitre, hauteurTable));
}

/**
 * Places des post-it dans la réserve : une rangée à plat sur la table,
 * devant le pupitre, centrée sur le joueur.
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
 * @param {readonly Point3D[]} centres - Centres des cases.
 * @param {number} distanceMaximale - Distance d'accrochage (incluse), en m.
 * @returns {number | null} Indice de la case, ou `null` si aucune n'est assez proche.
 */
export function creneauLePlusProche(point, centres, distanceMaximale) {
  let meilleur = null;
  let distanceLaPlusCourte = distanceMaximale;
  centres.forEach((centre, indice) => {
    const distance = Math.hypot(point.x - centre.x, point.y - centre.y, point.z - centre.z);
    if (distance <= distanceLaPlusCourte) {
      distanceLaPlusCourte = distance;
      meilleur = indice;
    }
  });
  return meilleur;
}
