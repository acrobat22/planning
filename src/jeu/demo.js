/**
 * @file Démonstration du socle : une table et quelques blocs à déplacer.
 *
 * Ce dossier `src/jeu/` est propre à chaque jeu : on le remplace par le
 * contenu du nouveau projet. La démonstration montre seulement que toute la
 * chaîne fonctionne (décor, mains ou souris, saisie, sons, boutons).
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

import { ObjetDeplacable } from '../objets/objetDeplacable.js';

/** Épaisseur des pieds de la table, en m. */
const COTE_PIED = 0.05;

/**
 * Construit une table simple (plateau et quatre pieds), centrée en x = 0.
 *
 * @param {typeof import('../config.js').CONFIG.demo.table} reglages - Dimensions et couleur.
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

/**
 * Crée les blocs posés sur la table, prêts à être saisis.
 *
 * @param {typeof import('../config.js').CONFIG} config - Configuration globale.
 * @param {THREE.Scene} scene - Scène qui accueille les blocs.
 * @returns {ObjetDeplacable[]}
 */
export function creerBlocs(config, scene) {
  const { blocs, tailleBloc, table } = config.demo;
  // Géométrie partagée par tous les blocs (une seule en mémoire).
  const geometrie = new RoundedBoxGeometry(tailleBloc, tailleBloc, tailleBloc, 3, 0.008);
  return blocs.map((bloc, indice) => {
    const maillage = new THREE.Mesh(
      geometrie,
      new THREE.MeshStandardMaterial({ color: bloc.couleur, roughness: 0.55 }),
    );
    maillage.position.set(bloc.x, table.hauteur + tailleBloc / 2, bloc.z);
    maillage.castShadow = true;
    maillage.receiveShadow = true;
    maillage.name = `bloc-${indice + 1}`;
    scene.add(maillage);
    return new ObjetDeplacable(maillage, maillage.name, scene, config.saisie);
  });
}
