/**
 * @file Pupitre incliné de la journée : les heures d'un seul jour, en rangées
 * de sept cases (8 h à 14 h en haut, 15 h à 21 h en dessous), chaque rangée
 * surmontée de ses heures écrites en gros. La consigne (qui nomme le jour)
 * est écrite en haut du pupitre.
 *
 * Aides à la lecture, pour un public âgé :
 * - rangées alternées (fond clair, fond un peu plus foncé), heure écrite
 *   au-dessus de chaque case ;
 * - cases en pointillés : on voit où poser un post-it.
 *
 * L'indice montre une case : contour épais et plein et nom de l'activité
 * attendue écrit dedans. L'information ne repose donc jamais sur la couleur seule.
 */

import * as THREE from 'three';

import {
  abscissesColonnes, casesJournee, dimensionsPlanche, distanceBandeHeures, distanceEnTete, distanceRangee,
  nombreRangees, normalePupitre, pasGrille, placeCreneau,
} from './disposition.js';
import { ecrireTexteAjuste } from './dessins.js';

/** Pixels par mètre des canevas (cases et étiquettes). */
const PIXELS_PAR_METRE = 2000;

/** Couleurs du pupitre (contrastes mesurés avec `contraste()` sur les deux fonds de rangée). */
const COULEURS = Object.freeze({
  /** Fonds des rangées, en alternance (première rangée : clair). */
  fondsRangees: Object.freeze(['#fbfaf6', '#ebe8df']),
  /** Pointillés d'une case vide : 5,5:1 au moins. */
  contour: '#5c5c5c',
  /** Contour de l'indice : 5,9:1 au moins. */
  contourIndice: '#8a4300',
  /** Nom de l'activité dans la case montrée : 7,2:1 au moins. */
  texteDiscret: '#4a4a4a',
});

/** Hauteur au-dessus de la planche des cases et étiquettes (évite le scintillement). */
const DECOLLEMENT = 0.0006;

/**
 * @typedef {object} SurfaceDessinee
 * @property {THREE.Mesh} maillage - Plan couché sur la planche.
 * @property {HTMLCanvasElement} canevas - Dessin appliqué sur le plan.
 * @property {THREE.CanvasTexture} texture - Texture tirée du canevas.
 */

/**
 * Le pupitre de la journée.
 */
export class Pupitre {
  /** @type {(SurfaceDessinee & { indiceCreneau: number })[]} Dessins des cases. */
  #dessinsCases = [];
  /** @type {THREE.Group} Repère local de la planche (x latéral, y normal, -z le long de la pente). */
  #planche;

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
    /** @type {import('./disposition.js').CaseTableau[]} Cases, centres sur la surface (repère de la scène). */
    this.cases = casesJournee(creneaux.length, pupitre, table.hauteur);
    const { x, y, z } = normalePupitre(pupitre.angle);
    this.normale = new THREE.Vector3(x, y, z);

    /** @type {{ indiceCreneau: number, texte: string } | null} Indice affiché. */
    this.indiceAffiche = null;

    this.rangees = nombreRangees(creneaux.length, pupitre);
    const dimensions = dimensionsPlanche(this.rangees, pupitre);
    /** Place disponible pour la consigne, en haut du pupitre. */
    this.tailleEnTete = { largeur: dimensions.largeur - 2 * pupitre.marge, hauteur: pupitre.hauteurEnTete };
    this.#construirePlanche(dimensions);
    this.#construireSupport(dimensions);
    this.#redessinerCases();
  }

  /**
   * Position du centre d'un post-it posé sur une case.
   *
   * @param {number} indiceCreneau - Heure de la case.
   * @returns {THREE.Vector3}
   */
  positionPose(indiceCreneau) {
    const { centre } = this.cases[indiceCreneau];
    const decalage = this.reglages.postIt.epaisseur / 2 + DECOLLEMENT * 3;
    return new THREE.Vector3(centre.x, centre.y, centre.z).addScaledVector(this.normale, decalage);
  }

  /**
   * Pose un objet plat (créé debout, face à +z) à la place de la consigne,
   * en haut du pupitre.
   *
   * @param {THREE.Object3D} objet3D - Objet à poser (le panneau des consignes).
   */
  poserEnTete(objet3D) {
    const { pupitre } = this.reglages;
    objet3D.rotation.x = -Math.PI / 2;
    objet3D.position.set(0, pupitre.epaisseur + DECOLLEMENT * 2, -distanceEnTete(this.rangees, pupitre));
    this.#planche.add(objet3D);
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
    this.#redessinerCases();
  }

  /** Redessine les cases (indice). */
  #redessinerCases() {
    const indice = this.indiceAffiche;
    for (const dessin of this.#dessinsCases) {
      this.#dessinerCase(dessin, indice?.indiceCreneau === dessin.indiceCreneau ? indice.texte : null);
    }
  }

  /**
   * Planche inclinée, rebord avant, cases et heures écrites.
   *
   * @param {{ largeur: number, longueurPente: number }} dimensions - Dimensions de la planche.
   */
  #construirePlanche({ largeur, longueurPente }) {
    const { pupitre, creneaux, table } = this.reglages;
    // Repère local de la planche : x latéral, y normal à la surface, -z le long de la pente.
    const planche = new THREE.Group();
    planche.position.set(0, table.hauteur, pupitre.avantZ);
    planche.rotation.x = pupitre.angle;
    this.objet3D.add(planche);
    this.#planche = planche;

    const fond = new THREE.Mesh(
      new THREE.BoxGeometry(largeur, pupitre.epaisseur, longueurPente),
      new THREE.MeshStandardMaterial({ color: pupitre.couleur, roughness: 0.8 }),
    );
    fond.position.set(0, pupitre.epaisseur / 2, -longueurPente / 2);
    fond.castShadow = true;
    fond.receiveShadow = true;
    planche.add(fond);

    // Petit rebord en bois au bas de la planche, comme sur un vrai pupitre.
    const rebord = new THREE.Mesh(
      new THREE.BoxGeometry(largeur, 0.018, 0.012),
      new THREE.MeshStandardMaterial({ color: table.couleur, roughness: 0.7 }),
    );
    rebord.position.set(0, pupitre.epaisseur + 0.009, -0.006);
    rebord.castShadow = true;
    planche.add(rebord);

    /**
     * Pose un plan sur la planche.
     *
     * @param {THREE.Mesh} maillage - Plan à poser.
     * @param {number} x - Position latérale.
     * @param {number} s - Distance le long de la pente.
     */
    const poser = (maillage, x, s) => {
      maillage.position.set(x, pupitre.epaisseur + DECOLLEMENT * 2, -s);
      planche.add(maillage);
    };

    const abscisses = abscissesColonnes(pupitre.casesParRangee, pupitre);
    this.#dessinsCases = this.cases.map(({ indiceCreneau }) => {
      const { rangee, colonne } = placeCreneau(indiceCreneau, pupitre);
      const dessin = this.#creerSurfaceDessinee(pupitre.tailleCase, pupitre.tailleCase);
      poser(dessin.maillage, abscisses[colonne], distanceRangee(rangee, this.rangees, pupitre));
      return { ...dessin, indiceCreneau };
    });

    // Heures écrites au-dessus de chaque rangée, une bande par rangée (sur le fond de la rangée).
    const largeurBande = pupitre.casesParRangee * pasGrille(pupitre);
    for (let rangee = 0; rangee < this.rangees; rangee++) {
      const bande = this.#creerSurfaceDessinee(largeurBande, pupitre.hauteurBandeHeures);
      poser(bande.maillage, 0, distanceBandeHeures(rangee, this.rangees, pupitre));
      const { canevas, texture } = bande;
      const contexte = canevas.getContext('2d');
      contexte.fillStyle = COULEURS.fondsRangees[rangee % 2];
      contexte.fillRect(0, 0, canevas.width, canevas.height);
      const pixelsParColonne = canevas.width / pupitre.casesParRangee;
      creneaux.forEach((heure, indiceCreneau) => {
        const place = placeCreneau(indiceCreneau, pupitre);
        if (place.rangee !== rangee) {
          return;
        }
        ecrireTexteAjuste(contexte, `${heure} h`, {
          x: (place.colonne + 0.5) * pixelsParColonne,
          y: canevas.height / 2,
          largeurMaximale: pixelsParColonne * 0.9,
          tailleMaximale: canevas.height * 0.8,
          couleur: this.reglages.couleurTexte,
        });
      });
      texture.needsUpdate = true;
    }
  }

  /**
   * Support du pupitre : une planchette verticale sous son bord haut.
   *
   * @param {{ largeur: number, longueurPente: number }} dimensions - Dimensions de la planche.
   */
  #construireSupport({ largeur, longueurPente }) {
    const { pupitre, table } = this.reglages;
    const distance = longueurPente - 0.02;
    const hauteur = distance * Math.sin(pupitre.angle);
    const support = new THREE.Mesh(
      new THREE.BoxGeometry(largeur * 0.8, hauteur, 0.02),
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
   * @returns {SurfaceDessinee}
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
   * @param {SurfaceDessinee & { indiceCreneau: number }} dessin - Case à dessiner.
   * @param {string | null} texteIndice - Nom de l'activité attendue, ou `null`.
   */
  #dessinerCase({ canevas, texture, indiceCreneau }, texteIndice) {
    const contexte = canevas.getContext('2d');
    const { width: largeur, height: hauteur } = canevas;
    contexte.fillStyle = COULEURS.fondsRangees[placeCreneau(indiceCreneau, this.reglages.pupitre).rangee % 2];
    contexte.fillRect(0, 0, largeur, hauteur);

    if (texteIndice !== null) {
      contexte.strokeStyle = COULEURS.contourIndice;
      contexte.lineWidth = 16;
      contexte.strokeRect(10, 10, largeur - 20, hauteur - 20);
      ecrireTexteAjuste(contexte, texteIndice, {
        x: largeur / 2,
        y: hauteur / 2,
        largeurMaximale: largeur * 0.8,
        tailleMaximale: hauteur * 0.2,
        couleur: COULEURS.texteDiscret,
      });
    } else {
      contexte.strokeStyle = COULEURS.contour;
      contexte.lineWidth = 5;
      contexte.setLineDash([14, 10]);
      contexte.strokeRect(12, 12, largeur - 24, hauteur - 24);
      contexte.setLineDash([]);
    }
    texture.needsUpdate = true;
  }
}
