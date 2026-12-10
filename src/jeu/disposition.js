/**
 * @file Disposition à portée de main d'un joueur assis : pupitre incliné de
 * la journée (les heures d'un jour, en rangées), réserve de post-it, cases
 * visées ; et tableau mural de la semaine, seulement regardé.
 *
 * Repère : joueur assis à l'origine, face à -z, y vers le haut. Le pupitre
 * repose sur la table par son bord avant et monte en s'éloignant du joueur :
 * un point du pupitre est repéré par `x` et par sa distance `s` le long de la
 * pente, depuis le bord avant.
 *
 * Le long de la pente, de bas en haut : marge, puis pour chaque rangée (la
 * dernière en bas) ses cases et la bande de ses heures écrites, enfin la
 * consigne. La première rangée (8 h à 14 h) est en haut, comme dans un agenda.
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
 * @property {number} indiceCreneau - Heure (0 = première heure, en haut à gauche).
 * @property {Point3D} centre - Centre de la case, sur la surface du pupitre.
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
 * Pas de la grille entre deux colonnes : côté d'une case plus l'écart entre deux cases.
 *
 * @param {{ tailleCase: number, ecartCases: number }} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function pasGrille(pupitre) {
  return pupitre.tailleCase + pupitre.ecartCases;
}

/**
 * Pas entre deux rangées, le long de la pente : une case, la bande de ses
 * heures écrites et l'écart.
 *
 * @param {{ tailleCase: number, ecartCases: number, hauteurBandeHeures: number }} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function pasRangee(pupitre) {
  return pupitre.tailleCase + pupitre.hauteurBandeHeures + pupitre.ecartCases;
}

/**
 * Nombre de rangées du pupitre pour une journée.
 *
 * @param {number} nombreCreneaux - Nombre d'heures de la journée.
 * @param {{ casesParRangee: number }} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function nombreRangees(nombreCreneaux, pupitre) {
  return Math.ceil(nombreCreneaux / pupitre.casesParRangee);
}

/**
 * Position latérale (x) du centre de chaque colonne, centrées sur le joueur.
 *
 * @param {number} nombreColonnes - Nombre de colonnes.
 * @param {object} pupitre - Réglages du pupitre.
 * @returns {number[]}
 */
export function abscissesColonnes(nombreColonnes, pupitre) {
  const pas = pasGrille(pupitre);
  return [...Array(nombreColonnes).keys()].map((indice) => (indice - (nombreColonnes - 1) / 2) * pas);
}

/**
 * Distance le long de la pente du centre des cases d'une rangée. La première
 * rangée (le matin) est en haut, comme dans un agenda.
 *
 * @param {number} rangee - Rangée (0 = première, en haut).
 * @param {number} rangees - Nombre de rangées.
 * @param {object} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function distanceRangee(rangee, rangees, pupitre) {
  return pupitre.margeBas + pupitre.tailleCase / 2 + (rangees - 1 - rangee) * pasRangee(pupitre);
}

/**
 * Distance le long de la pente du centre de la bande des heures d'une rangée
 * (juste au-dessus de ses cases).
 *
 * @param {number} rangee - Rangée (0 = première, en haut).
 * @param {number} rangees - Nombre de rangées.
 * @param {object} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function distanceBandeHeures(rangee, rangees, pupitre) {
  return distanceRangee(rangee, rangees, pupitre) + pupitre.tailleCase / 2 + pupitre.hauteurBandeHeures / 2;
}

/**
 * Distance le long de la pente du centre de la consigne, en haut du pupitre.
 *
 * @param {number} rangees - Nombre de rangées.
 * @param {object} pupitre - Réglages du pupitre.
 * @returns {number}
 */
export function distanceEnTete(rangees, pupitre) {
  return pupitre.margeBas + rangees * pasRangee(pupitre) + pupitre.hauteurEnTete / 2;
}

/**
 * Dimensions de la planche : assez large pour une rangée de cases, assez
 * longue pour les rangées, leurs heures et la consigne.
 *
 * @param {number} rangees - Nombre de rangées.
 * @param {object} pupitre - Réglages du pupitre.
 * @returns {{ largeur: number, longueurPente: number }}
 */
export function dimensionsPlanche(rangees, pupitre) {
  return {
    largeur: pupitre.casesParRangee * pasGrille(pupitre) + 2 * pupitre.marge,
    longueurPente: pupitre.margeBas + rangees * pasRangee(pupitre) + pupitre.hauteurEnTete + pupitre.margeHaut,
  };
}

/**
 * Rangée et colonne d'une heure sur le pupitre : les heures se suivent de
 * gauche à droite, puis à la rangée suivante.
 *
 * @param {number} indiceCreneau - Heure (0 = première).
 * @param {{ casesParRangee: number }} pupitre - Réglages du pupitre.
 * @returns {{ rangee: number, colonne: number }}
 */
export function placeCreneau(indiceCreneau, pupitre) {
  return {
    rangee: Math.floor(indiceCreneau / pupitre.casesParRangee),
    colonne: indiceCreneau % pupitre.casesParRangee,
  };
}

/**
 * Toutes les cases du pupitre pour une journée, de la première à la dernière heure.
 *
 * @param {number} nombreCreneaux - Nombre d'heures de la journée.
 * @param {object} pupitre - Réglages du pupitre.
 * @param {number} hauteurTable - Hauteur du dessus de la table.
 * @returns {CaseTableau[]}
 */
export function casesJournee(nombreCreneaux, pupitre, hauteurTable) {
  const rangees = nombreRangees(nombreCreneaux, pupitre);
  const abscisses = abscissesColonnes(pupitre.casesParRangee, pupitre);
  return [...Array(nombreCreneaux).keys()].map((indiceCreneau) => {
    const { rangee, colonne } = placeCreneau(indiceCreneau, pupitre);
    return {
      indiceCreneau,
      centre: pointPupitre(abscisses[colonne], distanceRangee(rangee, rangees, pupitre), pupitre, hauteurTable),
    };
  });
}

/**
 * @typedef {object} RepereMur
 * @property {number} largeur - Largeur de la surface du tableau mural.
 * @property {number} hauteur - Hauteur de la surface.
 * @property {Point3D} centre - Centre de la surface.
 * @property {number[]} xJours - Centre de chaque colonne (jour).
 * @property {number[]} yCreneaux - Centre de chaque ligne (heure), de haut en bas.
 * @property {[number, number]} xHeures - Centre des colonnes des heures, à gauche et à droite.
 * @property {number} yEnTete - Centre de la bande des noms des jours.
 */

/**
 * Repère du tableau mural (debout, face au joueur, centré devant lui) : une
 * colonne par jour, une ligne par heure, heures à gauche et à droite, noms
 * des jours en haut.
 *
 * @param {number} nombreJours - Nombre de colonnes.
 * @param {number} nombreCreneaux - Nombre de lignes.
 * @param {object} mur - Réglages du tableau mural.
 * @returns {RepereMur}
 */
export function repereMur(nombreJours, nombreCreneaux, mur) {
  const pasX = mur.largeurCase + mur.ecart;
  const pasY = mur.hauteurCase + mur.ecart;
  const largeur = 2 * (mur.marge + mur.largeurHeures) + nombreJours * pasX;
  const hauteur = 2 * mur.marge + mur.hauteurEnTete + nombreCreneaux * pasY;
  const haut = mur.bas + hauteur;
  const gaucheCases = -largeur / 2 + mur.marge + mur.largeurHeures;
  const hautCases = haut - mur.marge - mur.hauteurEnTete;
  return {
    largeur,
    hauteur,
    centre: { x: 0, y: mur.bas + hauteur / 2, z: mur.z },
    xJours: [...Array(nombreJours).keys()].map((indice) => gaucheCases + (indice + 0.5) * pasX),
    yCreneaux: [...Array(nombreCreneaux).keys()].map((indice) => hautCases - (indice + 0.5) * pasY),
    xHeures: [gaucheCases - mur.largeurHeures / 2, -gaucheCases + mur.largeurHeures / 2],
    yEnTete: haut - mur.marge - mur.hauteurEnTete / 2,
  };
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
