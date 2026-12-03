/**
 * @file Panneau des consignes, au-dessus du pupitre : texte clair très gros
 * sur fond sombre opaque (contraste ≥ 7:1), tenu par deux montants.
 */

import * as THREE from 'three';

import { ecrireTexteAjuste } from './dessins.js';

/** Pixels par mètre du canevas. */
const PIXELS_PAR_METRE = 2000;

/** Couleurs du panneau : texte `#f6f6f0` sur `#111418`, contraste 17:1. */
const COULEURS = Object.freeze({ fond: '#111418', texte: '#f6f6f0', bordure: '#f2d16b' });

/**
 * Panneau qui affiche une consigne (titre) et une précision (sous-titre).
 */
export class PanneauConsigne {
  /**
   * @param {typeof import('../config.js').CONFIG.planning.panneau} reglages - Taille, position, inclinaison.
   * @param {number} hauteurTable - Hauteur de la table (pied des montants).
   * @param {number} couleurMontants - Couleur du bois des montants.
   */
  constructor(reglages, hauteurTable, couleurMontants) {
    this.objet3D = new THREE.Group();
    this.objet3D.name = 'panneau-consigne';

    this.canevas = document.createElement('canvas');
    this.canevas.width = Math.round(reglages.largeur * PIXELS_PAR_METRE);
    this.canevas.height = Math.round(reglages.hauteur * PIXELS_PAR_METRE);
    this.texture = new THREE.CanvasTexture(this.canevas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    // Matière sans éclairage : les couleurs (donc le contraste) restent exactes.
    const panneau = new THREE.Mesh(
      new THREE.PlaneGeometry(reglages.largeur, reglages.hauteur),
      new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }),
    );
    const { x, y, z } = reglages.position;
    panneau.position.set(x, y, z);
    panneau.rotation.x = reglages.inclinaison;
    this.objet3D.add(panneau);

    // Deux montants en bois, de la table au bas du panneau.
    const basPanneau = y - (reglages.hauteur / 2) * Math.cos(reglages.inclinaison);
    const hauteurMontant = basPanneau - hauteurTable;
    const geometrieMontant = new THREE.BoxGeometry(0.02, hauteurMontant, 0.02);
    const matiereMontant = new THREE.MeshStandardMaterial({ color: couleurMontants, roughness: 0.7 });
    for (const sens of [-1, 1]) {
      const montant = new THREE.Mesh(geometrieMontant, matiereMontant);
      montant.position.set(x + sens * (reglages.largeur / 2 - 0.05), hauteurTable + hauteurMontant / 2, z - 0.01);
      montant.castShadow = true;
      this.objet3D.add(montant);
    }
  }

  /**
   * Affiche une consigne.
   *
   * @param {string} titre - Consigne principale (très gros).
   * @param {string} [sousTitre=''] - Précision (gros).
   */
  afficher(titre, sousTitre = '') {
    const contexte = this.canevas.getContext('2d');
    const { width: largeur, height: hauteur } = this.canevas;
    contexte.fillStyle = COULEURS.fond;
    contexte.fillRect(0, 0, largeur, hauteur);
    contexte.strokeStyle = COULEURS.bordure;
    contexte.lineWidth = 8;
    contexte.strokeRect(4, 4, largeur - 8, hauteur - 8);

    ecrireTexteAjuste(contexte, titre, {
      x: largeur / 2,
      y: hauteur * (sousTitre ? 0.36 : 0.5),
      largeurMaximale: largeur * 0.92,
      tailleMaximale: hauteur * 0.26,
      couleur: COULEURS.texte,
    });
    if (sousTitre) {
      ecrireTexteAjuste(contexte, sousTitre, {
        x: largeur / 2,
        y: hauteur * 0.72,
        largeurMaximale: largeur * 0.92,
        tailleMaximale: hauteur * 0.16,
        couleur: COULEURS.texte,
        graisse: '600',
      });
    }
    this.texture.needsUpdate = true;
  }
}
