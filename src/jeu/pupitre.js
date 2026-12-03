/**
 * @file Tableau incliné de la semaine : une colonne par jour (nom écrit en
 * entier en haut), une ligne par heure (heure écrite en gros à gauche et à
 * droite, pour lire une ligne sans perdre l'heure).
 *
 * Aides à la lecture, pour un public âgé :
 * - lignes alternées (fond clair, fond un peu plus foncé) ;
 * - jours travaillés mis en valeur : colonne entourée d'un contour épais,
 *   nom en gras, cases en pointillés ; les autres jours restent visibles mais
 *   plus discrets (cases unies, nom en graisse normale) ;
 * - week-end distingué par des hachures derrière son nom (pas par la couleur seule).
 *
 * L'indice montre une case : contour épais et plein et nom de l'activité
 * attendue écrit dedans. L'information ne repose donc jamais sur la couleur seule.
 */

import * as THREE from 'three';

import {
  abscissesHeures, abscissesJours, casesTableau, dimensionsPlanche, distanceEnTete, distanceLigne,
  normalePupitre, pasGrille,
} from './disposition.js';
import { ecrireTexteAjuste } from './dessins.js';

/** Pixels par mètre des canevas (cases et étiquettes). */
const PIXELS_PAR_METRE = 2000;

/** Couleurs du tableau (contrastes mesurés avec `contraste()` sur les deux fonds de ligne). */
const COULEURS = Object.freeze({
  /** Fonds des lignes, en alternance (première heure : clair). */
  fondsLignes: Object.freeze(['#fbfaf6', '#ebe8df']),
  /** Pointillés d'une case vide d'un jour travaillé : 5,5:1 au moins. */
  contour: '#5c5c5c',
  /** Contour de l'indice : 5,9:1 au moins. */
  contourIndice: '#8a4300',
  /** Nom de l'activité dans la case montrée, nom d'un jour non travaillé : 7,2:1 au moins. */
  texteDiscret: '#4a4a4a',
  /** Contour épais des jours travaillés : 7,1:1 au moins. */
  contourJour: '#1f4e79',
  /** Hachures du week-end, derrière le nom du jour (décor : le texte garde son contraste). */
  hachures: 'rgba(31, 78, 121, 0.16)',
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
 * Le tableau de la semaine.
 */
export class Pupitre {
  /** @type {(SurfaceDessinee & { indiceJour: number, indiceCreneau: number })[]} Dessins des cases. */
  #dessinsCases = [];
  /** @type {SurfaceDessinee[]} Noms des jours, un par colonne. */
  #enTetes = [];
  /** @type {THREE.Mesh[]} Contours épais des colonnes, un par jour. */
  #contoursJours = [];
  /** @type {number[]} Jours mis en valeur. */
  #joursMontres = [];

  /**
   * @param {typeof import('../config.js').CONFIG.planning} reglages - Réglages du jeu.
   */
  constructor(reglages) {
    const { pupitre, creneaux, jours, table } = reglages;
    this.reglages = reglages;
    this.objet3D = new THREE.Group();
    this.objet3D.name = 'pupitre';

    /** Orientation de la surface : un post-it posé dessus prend cette orientation. */
    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(pupitre.angle, 0, 0));
    /** @type {import('./disposition.js').CaseTableau[]} Cases, centres sur la surface (repère de la scène). */
    this.cases = casesTableau(jours.length, creneaux.length, pupitre, table.hauteur);
    const { x, y, z } = normalePupitre(pupitre.angle);
    this.normale = new THREE.Vector3(x, y, z);

    /** @type {{ indiceJour: number, indiceCreneau: number, texte: string } | null} Indice affiché. */
    this.indiceAffiche = null;

    const dimensions = dimensionsPlanche(jours.length, creneaux.length, pupitre);
    this.#construirePlanche(dimensions);
    this.#construireSupport(dimensions);
    this.#redessiner();
  }

  /**
   * Position du centre d'un post-it posé sur une case.
   *
   * @param {number} indiceJour - Colonne.
   * @param {number} indiceCreneau - Ligne.
   * @returns {THREE.Vector3}
   */
  positionPose(indiceJour, indiceCreneau) {
    const { centre } = this.cases.find((caseTableau) =>
      caseTableau.indiceJour === indiceJour && caseTableau.indiceCreneau === indiceCreneau);
    const decalage = this.reglages.postIt.epaisseur / 2 + DECOLLEMENT * 3;
    return new THREE.Vector3(centre.x, centre.y, centre.z).addScaledVector(this.normale, decalage);
  }

  /**
   * Met en valeur les jours de la partie (contour épais, nom en gras, cases en
   * pointillés). Ne redessine que si la liste change.
   *
   * @param {readonly number[]} indicesJours - Jours à mettre en valeur.
   */
  montrerJours(indicesJours) {
    if (indicesJours.length === this.#joursMontres.length
      && indicesJours.every((jour, rang) => jour === this.#joursMontres[rang])) {
      return;
    }
    this.#joursMontres = [...indicesJours];
    this.#redessiner();
  }

  /**
   * Montre une case (indice) ou n'en montre aucune. Ne redessine que si
   * l'indice change.
   *
   * @param {{ indiceJour: number, indiceCreneau: number, texte: string } | null} indice - Case et nom de l'activité attendue.
   */
  montrerIndice(indice) {
    const actuel = this.indiceAffiche;
    if (actuel?.indiceJour === indice?.indiceJour && actuel?.indiceCreneau === indice?.indiceCreneau
      && actuel?.texte === indice?.texte) {
      return;
    }
    this.indiceAffiche = indice;
    this.#redessinerCases();
  }

  /** Redessine tout ce qui dépend des jours mis en valeur. */
  #redessiner() {
    this.#contoursJours.forEach((contour, indiceJour) => {
      contour.visible = this.#joursMontres.includes(indiceJour);
    });
    this.#enTetes.forEach((enTete, indiceJour) => this.#dessinerEnTete(enTete, indiceJour));
    this.#redessinerCases();
  }

  /** Redessine les cases (jours mis en valeur, indice). */
  #redessinerCases() {
    const indice = this.indiceAffiche;
    for (const dessin of this.#dessinsCases) {
      const estIndice = indice?.indiceJour === dessin.indiceJour && indice?.indiceCreneau === dessin.indiceCreneau;
      this.#dessinerCase(dessin, estIndice ? indice.texte : null);
    }
  }

  /**
   * Planche inclinée, rebord avant, cases, heures, noms des jours et contours des colonnes.
   *
   * @param {{ largeur: number, longueurPente: number }} dimensions - Dimensions de la planche.
   */
  #construirePlanche({ largeur, longueurPente }) {
    const { pupitre, creneaux, jours, table } = this.reglages;
    // Repère local de la planche : x latéral, y normal à la surface, -z le long de la pente.
    const planche = new THREE.Group();
    planche.position.set(0, table.hauteur, pupitre.avantZ);
    planche.rotation.x = pupitre.angle;
    this.objet3D.add(planche);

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
     * @param {number} niveau - Hauteur au-dessus de la planche, en multiples de `DECOLLEMENT`.
     */
    const poser = (maillage, x, s, niveau) => {
      maillage.position.set(x, pupitre.epaisseur + DECOLLEMENT * niveau, -s);
      planche.add(maillage);
    };

    const pas = pasGrille(pupitre);
    const abscisses = abscissesJours(jours.length, pupitre);
    const sEnTete = distanceEnTete(creneaux.length, pupitre);

    // Contour épais de chaque colonne : un plan foncé sous les cases, qui dépasse
    // de la moitié de l'écart tout autour (visible seulement pour les jours travaillés).
    const basColonne = pupitre.margeBas - pupitre.ecartCases / 2;
    const hautColonne = sEnTete + pupitre.hauteurEnTete / 2 + pupitre.ecartCases / 2;
    const matiereContour = new THREE.MeshStandardMaterial({ color: COULEURS.contourJour, roughness: 0.9 });
    this.#contoursJours = abscisses.map((x) => {
      const contour = new THREE.Mesh(new THREE.PlaneGeometry(pas, hautColonne - basColonne), matiereContour);
      contour.rotation.x = -Math.PI / 2;
      poser(contour, x, (basColonne + hautColonne) / 2, 1);
      return contour;
    });

    this.#dessinsCases = this.cases.map(({ indiceJour, indiceCreneau }) => {
      const dessin = this.#creerSurfaceDessinee(pupitre.tailleCase, pupitre.tailleCase);
      poser(dessin.maillage, abscisses[indiceJour], distanceLigne(indiceCreneau, creneaux.length, pupitre), 2);
      return { ...dessin, indiceJour, indiceCreneau };
    });

    this.#enTetes = abscisses.map((x) => {
      const enTete = this.#creerSurfaceDessinee(pupitre.tailleCase, pupitre.hauteurEnTete);
      poser(enTete.maillage, x, sEnTete, 2);
      return enTete;
    });

    // Heures, à gauche et à droite de chaque ligne, sur le fond de la ligne.
    for (const x of abscissesHeures(jours.length, pupitre)) {
      creneaux.forEach((heure, indiceCreneau) => {
        const etiquette = this.#creerSurfaceDessinee(pupitre.largeurHeure, pupitre.tailleCase);
        poser(etiquette.maillage, x, distanceLigne(indiceCreneau, creneaux.length, pupitre), 2);
        const { canevas, texture } = etiquette;
        const contexte = canevas.getContext('2d');
        contexte.fillStyle = COULEURS.fondsLignes[indiceCreneau % 2];
        contexte.fillRect(0, 0, canevas.width, canevas.height);
        ecrireTexteAjuste(contexte, `${heure} h`, {
          x: canevas.width / 2,
          y: canevas.height / 2,
          largeurMaximale: canevas.width * 0.9,
          tailleMaximale: canevas.height * 0.4,
          couleur: this.reglages.couleurTexte,
        });
        texture.needsUpdate = true;
      });
    }
  }

  /**
   * Support du tableau : une planchette verticale sous son bord haut.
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
   * Dessine le nom d'un jour : en gras s'il est mis en valeur, hachures derrière
   * s'il est du week-end.
   *
   * @param {SurfaceDessinee} enTete - Surface à dessiner.
   * @param {number} indiceJour - Jour.
   */
  #dessinerEnTete({ canevas, texture }, indiceJour) {
    const jour = this.reglages.jours[indiceJour];
    const estMontre = this.#joursMontres.includes(indiceJour);
    const contexte = canevas.getContext('2d');
    const { width: largeur, height: hauteur } = canevas;
    contexte.fillStyle = `#${new THREE.Color(this.reglages.pupitre.couleur).getHexString()}`;
    contexte.fillRect(0, 0, largeur, hauteur);
    if (jour.weekEnd) {
      contexte.strokeStyle = COULEURS.hachures;
      contexte.lineWidth = 6;
      contexte.beginPath();
      for (let x = -hauteur; x < largeur; x += 18) {
        contexte.moveTo(x, hauteur);
        contexte.lineTo(x + hauteur, 0);
      }
      contexte.stroke();
    }
    ecrireTexteAjuste(contexte, jour.nom, {
      x: largeur / 2,
      y: hauteur / 2,
      largeurMaximale: largeur * 0.92,
      tailleMaximale: hauteur * 0.55,
      couleur: estMontre ? this.reglages.couleurTexte : COULEURS.texteDiscret,
      graisse: estMontre ? 'bold' : 'normal',
    });
    texture.needsUpdate = true;
  }

  /**
   * Dessine une case : vide (pointillés si son jour est travaillé, unie sinon)
   * ou montrée par l'indice.
   *
   * @param {SurfaceDessinee & { indiceJour: number, indiceCreneau: number }} dessin - Case à dessiner.
   * @param {string | null} texteIndice - Nom de l'activité attendue, ou `null`.
   */
  #dessinerCase({ canevas, texture, indiceJour, indiceCreneau }, texteIndice) {
    const contexte = canevas.getContext('2d');
    const { width: largeur, height: hauteur } = canevas;
    contexte.fillStyle = COULEURS.fondsLignes[indiceCreneau % 2];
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
    } else if (this.#joursMontres.includes(indiceJour)) {
      contexte.strokeStyle = COULEURS.contour;
      contexte.lineWidth = 5;
      contexte.setLineDash([14, 10]);
      contexte.strokeRect(12, 12, largeur - 24, hauteur - 24);
      contexte.setLineDash([]);
    }
    texture.needsUpdate = true;
  }
}
