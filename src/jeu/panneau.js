/**
 * @file Panneau des consignes, posé en haut du pupitre : texte clair très
 * gros sur fond sombre opaque (contraste ≥ 7:1). Placé en haut du pupitre
 * plutôt qu'au-dessus, il ne cache pas le tableau mural de la semaine.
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
   * Le panneau est créé debout, face à +z, centré sur son origine : celui qui
   * l'utilise le place (en haut du pupitre).
   *
   * @param {{ largeur: number, hauteur: number }} taille - Dimensions, en m.
   */
  constructor({ largeur, hauteur }) {
    this.objet3D = new THREE.Group();
    this.objet3D.name = 'panneau-consigne';

    this.canevas = document.createElement('canvas');
    this.canevas.width = Math.round(largeur * PIXELS_PAR_METRE);
    this.canevas.height = Math.round(hauteur * PIXELS_PAR_METRE);
    this.texture = new THREE.CanvasTexture(this.canevas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;

    // Matière sans éclairage : les couleurs (donc le contraste) restent exactes.
    const panneau = new THREE.Mesh(
      new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }),
    );
    this.objet3D.add(panneau);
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
