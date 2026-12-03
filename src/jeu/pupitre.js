/**
 * @file Pupitre incliné portant le planning : une case par heure, l'heure
 * écrite en gros au-dessus de chaque case.
 *
 * L'indice montre une case : contour épais et plein (au lieu de pointillés)
 * et nom de l'activité attendue écrit dedans, en gris. L'information ne
 * repose donc jamais sur la couleur seule.
 */

import * as THREE from 'three';

import { abscissesCreneaux, centresCreneaux, normalePupitre } from './disposition.js';
import { ecrireTexteAjuste } from './dessins.js';

/** Pixels par mètre des canevas (cases et étiquettes). */
const PIXELS_PAR_METRE = 2000;

/** Couleurs des cases (contrastes mesurés sur le fond `#fbfaf6`). */
const COULEURS = Object.freeze({
  fondCase: '#fbfaf6',
  /** Pointillés d'une case vide : 6,4:1. */
  contour: '#5c5c5c',
  /** Contour de l'indice : 7,0:1. */
  contourIndice: '#8a4300',
  /** Nom de l'activité dans la case montrée : 7,1:1. */
  texteIndice: '#555555',
});

/** Hauteur au-dessus de la planche des cases et étiquettes (évite le scintillement). */
const DECOLLEMENT = 0.0006;

/**
 * Le pupitre et son planning.
 */
export class Pupitre {
  /**
   * @param {typeof import('../config.js').CONFIG.planning} reglages - Réglages du jeu.
   */
  constructor(reglages) {
    const { pupitre, creneaux, table } = reglages;
    this.reglages = reglages;
    this.objet3D = new THREE.Group();
    this.objet3D.name = 'pupitre';

    /** Orientation de la surface : un post-it posé dessus prend cette orientation. */
    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(pupitre.angle, 0, 0));
    /** Centres des cases, sur la surface (repère de la scène). */
    this.centres = centresCreneaux(creneaux.length, pupitre, table.hauteur)
      .map(({ x, y, z }) => new THREE.Vector3(x, y, z));
    const { x, y, z } = normalePupitre(pupitre.angle);
    this.normale = new THREE.Vector3(x, y, z);

    /** @type {{ indiceCreneau: number, texte: string } | null} Indice affiché. */
    this.indiceAffiche = null;

    const largeurPlanche = creneaux.length * pupitre.largeurCreneau
      + (creneaux.length - 1) * pupitre.ecartCreneaux + 2 * pupitre.marge;
    this.#construirePlanche(largeurPlanche);
    this.#construireSupport(largeurPlanche);
  }

  /**
   * Position du centre d'un post-it posé sur une case.
   *
   * @param {number} indiceCreneau - Case visée.
   * @returns {THREE.Vector3}
   */
  positionPose(indiceCreneau) {
    const decalage = this.reglages.postIt.epaisseur / 2 + DECOLLEMENT * 2;
    return this.centres[indiceCreneau].clone().addScaledVector(this.normale, decalage);
  }

  /**
   * Montre une case (indice) ou n'en montre aucune. Ne redessine que si
   * l'indice change.
   *
   * @param {{ indiceCreneau: number, texte: string } | null} indice - Case et nom de l'activité attendue.
   */
  montrerIndice(indice) {
    const actuel = this.indiceAffiche;
    if (actuel?.indiceCreneau === indice?.indiceCreneau && actuel?.texte === indice?.texte) {
      return;
    }
    this.indiceAffiche = indice;
    this.cases.forEach((caseCreneau, indiceCreneau) => {
      this.#dessinerCase(caseCreneau, indice?.indiceCreneau === indiceCreneau ? indice.texte : null);
    });
  }

  /**
   * Planche inclinée, rebord avant, cases et étiquettes des heures.
   *
   * @param {number} largeurPlanche - Largeur de la planche.
   */
  #construirePlanche(largeurPlanche) {
    const { pupitre, creneaux, table } = this.reglages;
    // Repère local de la planche : x latéral, y normal à la surface, -z le long de la pente.
    const planche = new THREE.Group();
    planche.position.set(0, table.hauteur, pupitre.avantZ);
    planche.rotation.x = pupitre.angle;
    this.objet3D.add(planche);

    const fond = new THREE.Mesh(
      new THREE.BoxGeometry(largeurPlanche, pupitre.epaisseur, pupitre.longueurPente),
      new THREE.MeshStandardMaterial({ color: pupitre.couleur, roughness: 0.8 }),
    );
    fond.position.set(0, pupitre.epaisseur / 2, -pupitre.longueurPente / 2);
    fond.castShadow = true;
    fond.receiveShadow = true;
    planche.add(fond);

    // Petit rebord en bois au bas de la planche, comme sur un vrai pupitre.
    const rebord = new THREE.Mesh(
      new THREE.BoxGeometry(largeurPlanche, 0.018, 0.012),
      new THREE.MeshStandardMaterial({ color: table.couleur, roughness: 0.7 }),
    );
    rebord.position.set(0, pupitre.epaisseur + 0.009, -0.006);
    rebord.castShadow = true;
    planche.add(rebord);

    const abscisses = abscissesCreneaux(creneaux.length, pupitre);
    /** @type {{ canevas: HTMLCanvasElement, texture: THREE.CanvasTexture }[]} */
    this.cases = abscisses.map((x) => {
      const caseCreneau = this.#creerSurfaceDessinee(pupitre.largeurCreneau, pupitre.hauteurCreneau);
      caseCreneau.maillage.position.set(x, pupitre.epaisseur + DECOLLEMENT, -pupitre.distanceCreneau);
      planche.add(caseCreneau.maillage);
      this.#dessinerCase(caseCreneau, null);
      return caseCreneau;
    });

    abscisses.forEach((x, indice) => {
      const etiquette = this.#creerSurfaceDessinee(pupitre.largeurCreneau, pupitre.hauteurEtiquette);
      etiquette.maillage.position.set(x, pupitre.epaisseur + DECOLLEMENT, -pupitre.distanceEtiquette);
      planche.add(etiquette.maillage);
      const { canevas, texture } = etiquette;
      const contexte = canevas.getContext('2d');
      contexte.fillStyle = `#${new THREE.Color(pupitre.couleur).getHexString()}`;
      contexte.fillRect(0, 0, canevas.width, canevas.height);
      ecrireTexteAjuste(contexte, `${creneaux[indice]} h`, {
        x: canevas.width / 2,
        y: canevas.height / 2,
        largeurMaximale: canevas.width * 0.9,
        tailleMaximale: canevas.height * 0.8,
        couleur: this.reglages.couleurTexte,
      });
      texture.needsUpdate = true;
    });
  }

  /**
   * Support du pupitre : une planchette verticale sous son bord haut.
   *
   * @param {number} largeurPlanche - Largeur de la planche.
   */
  #construireSupport(largeurPlanche) {
    const { pupitre, table } = this.reglages;
    const distance = pupitre.longueurPente - 0.02;
    const hauteur = distance * Math.sin(pupitre.angle);
    const support = new THREE.Mesh(
      new THREE.BoxGeometry(largeurPlanche * 0.8, hauteur, 0.02),
      new THREE.MeshStandardMaterial({ color: table.couleur, roughness: 0.7 }),
    );
    support.position.set(0, table.hauteur + hauteur / 2, pupitre.avantZ - distance * Math.cos(pupitre.angle) - 0.01);
    support.castShadow = true;
    this.objet3D.add(support);
  }

  /**
   * Crée un plan couché sur la planche, avec un canevas comme texture.
   *
   * @param {number} largeur - Largeur, en m.
   * @param {number} hauteur - Hauteur (le long de la pente), en m.
   * @returns {{ maillage: THREE.Mesh, canevas: HTMLCanvasElement, texture: THREE.CanvasTexture }}
   */
  #creerSurfaceDessinee(largeur, hauteur) {
    const canevas = document.createElement('canvas');
    canevas.width = Math.round(largeur * PIXELS_PAR_METRE);
    canevas.height = Math.round(hauteur * PIXELS_PAR_METRE);
    const texture = new THREE.CanvasTexture(canevas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const maillage = new THREE.Mesh(
      new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }),
    );
    // Couché sur la planche, le haut du dessin vers le haut de la pente.
    maillage.rotation.x = -Math.PI / 2;
    maillage.receiveShadow = true;
    return { maillage, canevas, texture };
  }

  /**
   * Dessine une case : vide (pointillés) ou montrée par l'indice.
   *
   * @param {{ canevas: HTMLCanvasElement, texture: THREE.CanvasTexture }} caseCreneau - Case à dessiner.
   * @param {string | null} texteIndice - Nom de l'activité attendue, ou `null`.
   */
  #dessinerCase({ canevas, texture }, texteIndice) {
    const contexte = canevas.getContext('2d');
    const { width: largeur, height: hauteur } = canevas;
    contexte.fillStyle = COULEURS.fondCase;
    contexte.fillRect(0, 0, largeur, hauteur);

    if (texteIndice === null) {
      contexte.strokeStyle = COULEURS.contour;
      contexte.lineWidth = 6;
      contexte.setLineDash([18, 12]);
      contexte.strokeRect(10, 10, largeur - 20, hauteur - 20);
      contexte.setLineDash([]);
    } else {
      contexte.strokeStyle = COULEURS.contourIndice;
      contexte.lineWidth = 18;
      contexte.strokeRect(12, 12, largeur - 24, hauteur - 24);
      ecrireTexteAjuste(contexte, texteIndice, {
        x: largeur / 2,
        y: hauteur / 2,
        largeurMaximale: largeur * 0.8,
        tailleMaximale: hauteur * 0.22,
        couleur: COULEURS.texteIndice,
      });
    }
    texture.needsUpdate = true;
  }
}
