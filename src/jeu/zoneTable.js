/**
 * @file Démonstration du socle : un objet lâché est-il au-dessus de la table ?
 *
 * Logique pure : fonctionne avec tout objet `{ x, y, z }` (y compris les
 * `Vector3` de Three.js), testable avec `node --test`.
 */

/** Tolérance sous le plateau : un objet lâché un peu bas compte encore (m). */
const TOLERANCE_SOUS_PLATEAU = 0.02;

/**
 * Indique si un point (le centre d'un objet lâché) est au-dessus du plateau.
 *
 * @param {{ x: number, y: number, z: number }} point - Centre de l'objet lâché.
 * @param {{ largeur: number, profondeur: number, hauteur: number, centreZ: number }} table - Table (centrée en x = 0).
 * @returns {boolean}
 */
export function estAuDessusDeLaTable(point, table) {
  return Math.abs(point.x) <= table.largeur / 2
    && Math.abs(point.z - table.centreZ) <= table.profondeur / 2
    && point.y >= table.hauteur - TOLERANCE_SOUS_PLATEAU;
}
