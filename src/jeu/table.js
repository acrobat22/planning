/**
 * @file Table simple (plateau et quatre pieds), centrée en x = 0.
 *
 * Reprise de la démonstration du socle.
 */

import * as THREE from 'three';

/** Côté des pieds de la table, en m. */
const COTE_PIED = 0.05;

/**
 * Construit la table.
 *
 * @param {typeof import('../config.js').CONFIG.planning.table} reglages - Dimensions et couleur.
 * @returns {THREE.Group}
 */
export function construireTable(reglages) {
  const table = new THREE.Group();
  table.name = 'table';
  const matiere = new THREE.MeshStandardMaterial({ color: reglages.couleur, roughness: 0.7 });

  const plateau = new THREE.Mesh(
    new THREE.BoxGeometry(reglages.largeur, reglages.epaisseurPlateau, reglages.profondeur),
    matiere,
  );
  plateau.position.set(0, reglages.hauteur - reglages.epaisseurPlateau / 2, reglages.centreZ);
  plateau.receiveShadow = true;
  plateau.castShadow = true;
  table.add(plateau);

  const hauteurPied = reglages.hauteur - reglages.epaisseurPlateau;
  const geometriePied = new THREE.BoxGeometry(COTE_PIED, hauteurPied, COTE_PIED);
  const decalageX = reglages.largeur / 2 - COTE_PIED;
  const decalageZ = reglages.profondeur / 2 - COTE_PIED;
  for (const [sensX, sensZ] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const pied = new THREE.Mesh(geometriePied, matiere);
    pied.position.set(sensX * decalageX, hauteurPied / 2, reglages.centreZ + sensZ * decalageZ);
    pied.castShadow = true;
    table.add(pied);
  }
  return table;
}
