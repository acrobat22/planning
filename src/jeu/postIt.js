/**
 * @file Post-it : un carré de papier coloré, avec une icône et le nom de
 * l'activité écrits en noir (la couleur n'est jamais la seule information).
 *
 * Le post-it est créé à plat (face écrite vers le haut, le haut du texte vers
 * le fond de la table) ; son origine est au centre de son épaisseur.
 */

import * as THREE from 'three';

import { DESSINS_ICONES, ecrireTexteAjuste } from './dessins.js';

/** Côté du canevas de la face écrite, en pixels. */
const TAILLE_CANEVAS = 512;

/**
 * Dessine la face écrite d'un post-it.
 *
 * @param {import('./activites.js').Activite} activite - Activité du post-it.
 * @param {string} couleurTexte - Couleur de l'icône et du texte.
 * @returns {HTMLCanvasElement}
 */
function dessinerFace(activite, couleurTexte) {
  const canevas = document.createElement('canvas');
  canevas.width = TAILLE_CANEVAS;
  canevas.height = TAILLE_CANEVAS;
  const contexte = canevas.getContext('2d');

  contexte.fillStyle = activite.couleur;
  contexte.fillRect(0, 0, TAILLE_CANEVAS, TAILLE_CANEVAS);
  // Bande adhésive en haut, à peine plus sombre, comme sur un vrai post-it.
  contexte.fillStyle = 'rgba(0, 0, 0, 0.06)';
  contexte.fillRect(0, 0, TAILLE_CANEVAS, TAILLE_CANEVAS * 0.16);

  DESSINS_ICONES[activite.icone](contexte, TAILLE_CANEVAS / 2, TAILLE_CANEVAS * 0.38, TAILLE_CANEVAS * 0.34, couleurTexte);
  ecrireTexteAjuste(contexte, activite.texte, {
    x: TAILLE_CANEVAS / 2,
    y: TAILLE_CANEVAS * 0.77,
    largeurMaximale: TAILLE_CANEVAS * 0.94,
    tailleMaximale: TAILLE_CANEVAS * 0.24,
    couleur: couleurTexte,
  });
  return canevas;
}

/**
 * Crée un post-it.
 *
 * @param {import('./activites.js').Activite} activite - Activité du post-it.
 * @param {{ taille: number, epaisseur: number }} reglages - Dimensions.
 * @param {string} couleurTexte - Couleur de l'icône et du texte.
 * @returns {THREE.Group}
 */
export function creerPostIt(activite, reglages, couleurTexte) {
  const postIt = new THREE.Group();
  postIt.name = `post-it-${activite.id}`;

  const papier = new THREE.Mesh(
    new THREE.BoxGeometry(reglages.taille, reglages.epaisseur, reglages.taille),
    new THREE.MeshStandardMaterial({ color: activite.couleur, roughness: 0.85 }),
  );
  papier.castShadow = true;
  postIt.add(papier);

  const texture = new THREE.CanvasTexture(dessinerFace(activite, couleurTexte));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(reglages.taille, reglages.taille),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85 }),
  );
  // Le plan regarde +z : couché, il regarde vers le haut, le haut du texte vers le fond.
  face.rotation.x = -Math.PI / 2;
  face.position.y = reglages.epaisseur / 2 + 0.0004;
  postIt.add(face);
  return postIt;
}

/**
 * Libère la mémoire graphique d'un post-it retiré de la scène.
 *
 * @param {THREE.Object3D} postIt - Post-it créé par `creerPostIt`.
 */
export function libererPostIt(postIt) {
  postIt.traverse((objet) => {
    if (!objet.isMesh) {
      return;
    }
    objet.geometry.dispose();
    objet.material.map?.dispose();
    objet.material.dispose();
  });
}
