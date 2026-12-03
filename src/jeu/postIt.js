/**
 * @file Post-it : un carré de papier coloré, avec une icône et le nom de
 * l'activité écrits en noir (la couleur n'est jamais la seule information).
 *
 * Le post-it est créé à plat (face écrite vers le haut, le haut du texte vers
 * le fond de la table) ; son origine est au centre de son épaisseur.
 */

import * as THREE from 'three';

import { DESSINS_ICONES, couperEnDeuxLignes, ecrireTexteAjuste, police } from './dessins.js';

/** Côté du canevas de la face écrite, en pixels. */
const TAILLE_CANEVAS = 512;

/** Taille du texte sur une ligne, et taille en dessous de laquelle on passe à deux lignes (fractions du côté). */
const TAILLE_TEXTE = 0.24;
const TAILLE_TEXTE_MINIMALE = 0.2;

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

  const largeurMaximale = TAILLE_CANEVAS * 0.94;
  // Sur une ligne, le texte serait-il assez gros ? Sinon (« Petit déjeuner »), deux lignes.
  contexte.font = police(TAILLE_CANEVAS * TAILLE_TEXTE);
  const tailleSurUneLigne = TAILLE_TEXTE * Math.min(1, largeurMaximale / contexte.measureText(activite.texte).width);
  const lignes = tailleSurUneLigne < TAILLE_TEXTE_MINIMALE ? couperEnDeuxLignes(activite.texte) : null;

  if (lignes === null) {
    DESSINS_ICONES[activite.icone](contexte, TAILLE_CANEVAS / 2, TAILLE_CANEVAS * 0.38, TAILLE_CANEVAS * 0.34, couleurTexte);
    ecrireTexteAjuste(contexte, activite.texte, {
      x: TAILLE_CANEVAS / 2,
      y: TAILLE_CANEVAS * 0.77,
      largeurMaximale,
      tailleMaximale: TAILLE_CANEVAS * TAILLE_TEXTE,
      couleur: couleurTexte,
    });
  } else {
    // Icône un peu plus petite et plus haute, pour laisser la place aux deux lignes.
    DESSINS_ICONES[activite.icone](contexte, TAILLE_CANEVAS / 2, TAILLE_CANEVAS * 0.3, TAILLE_CANEVAS * 0.26, couleurTexte);
    // Même taille pour les deux lignes : la plus petite des deux.
    contexte.font = police(TAILLE_CANEVAS * TAILLE_TEXTE_MINIMALE);
    const largeurLaPlusGrande = Math.max(...lignes.map((ligne) => contexte.measureText(ligne).width));
    const taille = TAILLE_CANEVAS * TAILLE_TEXTE_MINIMALE * Math.min(1, largeurMaximale / largeurLaPlusGrande);
    lignes.forEach((ligne, rang) => {
      ecrireTexteAjuste(contexte, ligne, {
        x: TAILLE_CANEVAS / 2,
        y: TAILLE_CANEVAS * (rang === 0 ? 0.64 : 0.85),
        largeurMaximale,
        tailleMaximale: taille,
        couleur: couleurTexte,
      });
    });
  }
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
