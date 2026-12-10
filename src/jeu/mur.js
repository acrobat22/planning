/**
 * @file Tableau mural de la semaine, debout derrière le pupitre : une colonne
 * par jour, une ligne par heure (8 h à 21 h), heures écrites à gauche et à
 * droite, noms des jours en haut. On ne fait que le regarder : il n'est pas
 * à portée de main.
 *
 * Les activités y apparaissent en étiquettes (couleur du post-it, icône et
 * nom). Quand une journée est finie sur le pupitre, ses post-it s'envolent
 * lentement jusqu'à leur case et deviennent des étiquettes.
 *
 * Aides à la lecture, pour un public âgé :
 * - lignes alternées (fond clair, fond un peu plus foncé) ;
 * - jours de la partie : nom en gras ; jour en cours (celui du pupitre) :
 *   colonne entourée d'un contour épais ; week-end : hachures derrière son
 *   nom. L'information ne repose jamais sur la couleur seule.
 * - matières sans éclairage : couleurs et contrastes exacts, de loin aussi.
 */

import * as THREE from 'three';

import { DESSINS_ICONES, ecrireTexteAjuste } from './dessins.js';
import { repereMur } from './disposition.js';
import { adoucir, interpoler } from '../objets/mouvement.js';

/** Pixels par mètre du tableau et des étiquettes. */
const PIXELS_PAR_METRE = 1200;

/** Couleurs du tableau (mêmes valeurs que l'ancien tableau de la semaine). */
const COULEURS = Object.freeze({
  /** Fonds des lignes, en alternance (première heure : clair). */
  fondsLignes: Object.freeze(['#fbfaf6', '#ebe8df']),
  /** Traits fins entre les cases. */
  trait: '#c9c4b8',
  /** Nom d'un jour hors de la partie : 7,2:1 au moins. */
  texteDiscret: '#4a4a4a',
  /** Contour épais du jour en cours : 7,1:1 au moins. */
  contourJour: '#1f4e79',
  /** Hachures du week-end, derrière le nom du jour (décor : le texte garde son contraste). */
  hachures: 'rgba(31, 78, 121, 0.16)',
});

/** Une étiquette occupe presque toute sa case. */
const REMPLISSAGE_ETIQUETTE = Object.freeze({ largeur: 0.94, hauteur: 0.86 });

/** Décollement des étiquettes et des post-it devant le tableau (évite le scintillement). */
const DECOLLEMENT = 0.002;

/** Hauteur de l'arc décrit par un post-it qui s'envole (m). */
const ARC_ENVOL = 0.12;

/**
 * @typedef {object} Envol
 * @property {THREE.Object3D} objet3D - Post-it qui s'envole.
 * @property {import('./activites.js').Activite} activite - Son activité.
 * @property {number} indiceJour - Colonne d'arrivée.
 * @property {number} indiceCreneau - Ligne d'arrivée.
 * @property {number} debut - Instant de départ (ms).
 * @property {{ position: THREE.Vector3, orientation: THREE.Quaternion, echelle: number } | null} depart - Pose au départ (relevée au premier pas).
 */

/**
 * Le tableau mural de la semaine.
 */
export class Mur {
  /** @type {Map<string, THREE.Mesh>} Étiquettes affichées, par case (« jour/heure »). */
  #etiquettes = new Map();
  /** @type {Envol[]} Post-it en train de s'envoler vers le tableau. */
  #envols = [];
  /** @type {number[]} Jours de la partie (noms en gras). */
  #joursPartie = [];
  /** @type {number | null} Jour en cours (colonne entourée), ou `null` : tous les jours de la partie entourés. */
  #jourEnCours = null;

  /**
   * @param {typeof import('../config.js').CONFIG.planning} reglages - Réglages du jeu.
   */
  constructor(reglages) {
    this.reglages = reglages;
    const { mur, jours, creneaux } = reglages;
    this.repere = repereMur(jours.length, creneaux.length, mur);
    /** Orientation d'un post-it collé au tableau (face vers le joueur, texte à l'endroit). */
    this.orientation = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    /** Taille d'une étiquette. */
    this.tailleEtiquette = {
      largeur: mur.largeurCase * REMPLISSAGE_ETIQUETTE.largeur,
      hauteur: mur.hauteurCase * REMPLISSAGE_ETIQUETTE.hauteur,
    };

    this.objet3D = new THREE.Group();
    this.objet3D.name = 'mur';
    this.#construire();
    this.#dessiner();
  }

  /**
   * Met en valeur les jours de la partie (noms en gras) et entoure le jour
   * en cours. Ne redessine que si quelque chose change.
   *
   * @param {readonly number[]} joursPartie - Jours de la partie.
   * @param {number | null} jourEnCours - Jour du pupitre, ou `null` (mémorisation, fin de partie).
   */
  montrerJours(joursPartie, jourEnCours) {
    const memesJours = joursPartie.length === this.#joursPartie.length
      && joursPartie.every((jour, rang) => jour === this.#joursPartie[rang]);
    if (memesJours && jourEnCours === this.#jourEnCours) {
      return;
    }
    this.#joursPartie = [...joursPartie];
    this.#jourEnCours = jourEnCours;
    this.#dessiner();
  }

  /**
   * Affiche l'étiquette d'une activité dans sa case.
   *
   * @param {import('./activites.js').Activite} activite - Activité.
   * @param {number} indiceJour - Colonne.
   * @param {number} indiceCreneau - Ligne.
   */
  afficherEtiquette(activite, indiceJour, indiceCreneau) {
    const cle = `${indiceJour}/${indiceCreneau}`;
    this.#retirerEtiquette(cle);
    const { largeur, hauteur } = this.tailleEtiquette;
    const canevas = document.createElement('canvas');
    canevas.width = Math.round(largeur * PIXELS_PAR_METRE * 2);
    canevas.height = Math.round(hauteur * PIXELS_PAR_METRE * 2);
    dessinerEtiquette(canevas.getContext('2d'), canevas, activite, this.reglages.couleurTexte);
    const texture = new THREE.CanvasTexture(canevas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const etiquette = new THREE.Mesh(
      new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    etiquette.position.copy(this.#centreCase(indiceJour, indiceCreneau));
    etiquette.name = `etiquette-${activite.id}`;
    this.objet3D.add(etiquette);
    this.#etiquettes.set(cle, etiquette);
  }

  /** Retire toutes les étiquettes et arrête les envols en cours (nouvelle partie). */
  vider() {
    for (const cle of [...this.#etiquettes.keys()]) {
      this.#retirerEtiquette(cle);
    }
    this.#envols = [];
  }

  /**
   * Fait s'envoler un post-it du pupitre vers sa case du tableau, où il
   * devient une étiquette. Le départ peut être différé (le temps que le
   * post-it finisse de se coller sur le pupitre).
   *
   * @param {THREE.Object3D} objet3D - Post-it à faire s'envoler.
   * @param {import('./activites.js').Activite} activite - Son activité.
   * @param {number} indiceJour - Colonne d'arrivée.
   * @param {number} indiceCreneau - Ligne d'arrivée.
   * @param {number} debut - Instant de départ (ms).
   */
  recevoir(objet3D, activite, indiceJour, indiceCreneau, debut) {
    this.#envols.push({ objet3D, activite, indiceJour, indiceCreneau, debut, depart: null });
  }

  /** @returns {boolean} `true` tant qu'un post-it s'envole vers le tableau. */
  get envolEnCours() {
    return this.#envols.length > 0;
  }

  /**
   * Fait avancer les envols. À appeler une fois par image.
   *
   * @param {number} temps - Instant courant, en ms.
   */
  mettreAJour(temps) {
    const { dureeEnvol } = this.reglages.mur;
    const echelleArrivee = this.tailleEtiquette.hauteur / this.reglages.postIt.taille;
    this.#envols = this.#envols.filter((envol) => {
      if (temps < envol.debut) {
        return true;
      }
      const { objet3D } = envol;
      envol.depart ??= {
        position: objet3D.position.clone(),
        orientation: objet3D.quaternion.clone(),
        echelle: objet3D.scale.x,
      };
      const progression = adoucir((temps - envol.debut) / dureeEnvol);
      const arrivee = this.#centreCase(envol.indiceJour, envol.indiceCreneau);
      const point = interpoler(envol.depart.position, arrivee, progression);
      // Trajet en arc : le post-it monte un peu, puis rejoint sa case.
      objet3D.position.set(point.x, point.y + Math.sin(progression * Math.PI) * ARC_ENVOL, point.z);
      objet3D.quaternion.slerpQuaternions(envol.depart.orientation, this.orientation, progression);
      objet3D.scale.setScalar(envol.depart.echelle + (echelleArrivee - envol.depart.echelle) * progression);
      if (progression < 1) {
        return true;
      }
      // Arrivé : le post-it laisse la place à son étiquette.
      objet3D.visible = false;
      this.afficherEtiquette(envol.activite, envol.indiceJour, envol.indiceCreneau);
      return false;
    });
  }

  /**
   * Centre d'une case, juste devant la surface du tableau (repère de la scène).
   *
   * @param {number} indiceJour - Colonne.
   * @param {number} indiceCreneau - Ligne.
   * @returns {THREE.Vector3}
   */
  #centreCase(indiceJour, indiceCreneau) {
    return new THREE.Vector3(
      this.repere.xJours[indiceJour],
      this.repere.yCreneaux[indiceCreneau],
      this.reglages.mur.z + DECOLLEMENT,
    );
  }

  /**
   * Retire une étiquette et libère sa mémoire graphique.
   *
   * @param {string} cle - Case (« jour/heure »).
   */
  #retirerEtiquette(cle) {
    const etiquette = this.#etiquettes.get(cle);
    if (!etiquette) {
      return;
    }
    this.objet3D.remove(etiquette);
    etiquette.geometry.dispose();
    etiquette.material.map.dispose();
    etiquette.material.dispose();
    this.#etiquettes.delete(cle);
  }

  /** Surface dessinée, cadre en bois et deux pieds jusqu'au sol. */
  #construire() {
    const { mur } = this.reglages;
    const { largeur, hauteur, centre } = this.repere;

    this.canevas = document.createElement('canvas');
    this.canevas.width = Math.round(largeur * PIXELS_PAR_METRE);
    this.canevas.height = Math.round(hauteur * PIXELS_PAR_METRE);
    this.texture = new THREE.CanvasTexture(this.canevas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    const surface = new THREE.Mesh(
      new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }),
    );
    surface.position.set(centre.x, centre.y, centre.z);
    this.objet3D.add(surface);

    const bois = new THREE.MeshStandardMaterial({ color: mur.couleurCadre, roughness: 0.7 });
    const epaisseurCadre = 0.03;
    const cadre = new THREE.Mesh(
      new THREE.BoxGeometry(largeur + 2 * epaisseurCadre, hauteur + 2 * epaisseurCadre, 0.03),
      bois,
    );
    cadre.position.set(centre.x, centre.y, centre.z - 0.016);
    cadre.castShadow = true;
    this.objet3D.add(cadre);

    // Deux pieds, du sol au bas du cadre.
    const hauteurPied = mur.bas - epaisseurCadre;
    for (const sens of [-1, 1]) {
      const pied = new THREE.Mesh(new THREE.BoxGeometry(0.04, hauteurPied, 0.04), bois);
      pied.position.set(sens * (largeur / 2 - 0.15), hauteurPied / 2, centre.z - 0.03);
      pied.castShadow = true;
      this.objet3D.add(pied);
    }
  }

  /** Dessine la grille : lignes alternées, heures, noms des jours, jour en cours. */
  #dessiner() {
    const { mur, jours, creneaux } = this.reglages;
    const { largeur, hauteur, centre, xJours, yCreneaux, xHeures, yEnTete } = this.repere;
    const contexte = this.canevas.getContext('2d');
    // Conversion du repère de la scène (m) vers le canevas (px, y vers le bas).
    const versX = (x) => (x - centre.x + largeur / 2) * PIXELS_PAR_METRE;
    const versY = (y) => (centre.y + hauteur / 2 - y) * PIXELS_PAR_METRE;
    const pasX = (mur.largeurCase + mur.ecart) * PIXELS_PAR_METRE;
    const pasY = (mur.hauteurCase + mur.ecart) * PIXELS_PAR_METRE;

    contexte.fillStyle = `#${new THREE.Color(mur.couleur).getHexString()}`;
    contexte.fillRect(0, 0, this.canevas.width, this.canevas.height);

    // Lignes alternées sur toute la largeur (heures comprises), heures à gauche et à droite.
    const gaucheLignes = versX(xHeures[0] - mur.largeurHeures / 2);
    const largeurLignes = versX(xHeures[1] + mur.largeurHeures / 2) - gaucheLignes;
    creneaux.forEach((heure, indiceCreneau) => {
      const milieu = versY(yCreneaux[indiceCreneau]);
      contexte.fillStyle = COULEURS.fondsLignes[indiceCreneau % 2];
      contexte.fillRect(gaucheLignes, milieu - pasY / 2, largeurLignes, pasY);
      for (const x of xHeures) {
        ecrireTexteAjuste(contexte, `${heure} h`, {
          x: versX(x),
          y: milieu,
          largeurMaximale: mur.largeurHeures * PIXELS_PAR_METRE * 0.9,
          tailleMaximale: pasY * 0.62,
          couleur: this.reglages.couleurTexte,
        });
      }
    });

    // Traits fins entre les colonnes des jours.
    contexte.strokeStyle = COULEURS.trait;
    contexte.lineWidth = 2;
    const hautCases = versY(yCreneaux[0]) - pasY / 2;
    const basCases = versY(yCreneaux.at(-1)) + pasY / 2;
    for (let indice = 0; indice <= jours.length; indice++) {
      const x = versX(xJours[0]) - pasX / 2 + indice * pasX;
      contexte.beginPath();
      contexte.moveTo(x, hautCases);
      contexte.lineTo(x, basCases);
      contexte.stroke();
    }

    // Noms des jours : hachures du week-end, gras pour les jours de la partie.
    const hauteurEnTete = mur.hauteurEnTete * PIXELS_PAR_METRE;
    jours.forEach((jour, indiceJour) => {
      const milieuX = versX(xJours[indiceJour]);
      const milieuY = versY(yEnTete);
      if (jour.weekEnd) {
        contexte.save();
        contexte.beginPath();
        contexte.rect(milieuX - pasX / 2, milieuY - hauteurEnTete / 2, pasX, hauteurEnTete);
        contexte.clip();
        contexte.strokeStyle = COULEURS.hachures;
        contexte.lineWidth = 6;
        contexte.beginPath();
        for (let x = milieuX - pasX / 2 - hauteurEnTete; x < milieuX + pasX / 2; x += 18) {
          contexte.moveTo(x, milieuY + hauteurEnTete / 2);
          contexte.lineTo(x + hauteurEnTete, milieuY - hauteurEnTete / 2);
        }
        contexte.stroke();
        contexte.restore();
      }
      const estDeLaPartie = this.#joursPartie.includes(indiceJour);
      ecrireTexteAjuste(contexte, jour.nom, {
        x: milieuX,
        y: milieuY,
        largeurMaximale: pasX * 0.92,
        tailleMaximale: hauteurEnTete * 0.6,
        couleur: estDeLaPartie ? this.reglages.couleurTexte : COULEURS.texteDiscret,
        graisse: estDeLaPartie ? 'bold' : 'normal',
      });
    });

    // Contour épais du jour en cours (ou de tous les jours de la partie, s'il n'y en a pas).
    const entoures = this.#jourEnCours === null ? this.#joursPartie : [this.#jourEnCours];
    contexte.strokeStyle = COULEURS.contourJour;
    contexte.lineWidth = 10;
    for (const indiceJour of entoures) {
      const gauche = versX(xJours[indiceJour]) - pasX / 2;
      const haut = versY(yEnTete) - hauteurEnTete / 2;
      contexte.strokeRect(gauche + 5, haut + 5, pasX - 10, basCases - haut - 10);
    }
    this.texture.needsUpdate = true;
  }
}

/**
 * Dessine une étiquette : fond de la couleur du post-it, icône à gauche, nom
 * à droite (en noir : la couleur n'est jamais la seule information).
 *
 * @param {CanvasRenderingContext2D} contexte - Contexte de dessin.
 * @param {HTMLCanvasElement} canevas - Canevas de l'étiquette.
 * @param {import('./activites.js').Activite} activite - Activité.
 * @param {string} couleurTexte - Couleur de l'icône et du texte.
 */
function dessinerEtiquette(contexte, canevas, activite, couleurTexte) {
  const { width: largeur, height: hauteur } = canevas;
  contexte.fillStyle = activite.couleur;
  contexte.fillRect(0, 0, largeur, hauteur);
  contexte.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  contexte.lineWidth = 3;
  contexte.strokeRect(1.5, 1.5, largeur - 3, hauteur - 3);
  // Icône discrète à gauche : la place va surtout au nom, à lire de loin.
  const tailleIcone = hauteur * 0.62;
  DESSINS_ICONES[activite.icone](contexte, hauteur * 0.42, hauteur / 2, tailleIcone, couleurTexte);
  const debutTexte = hauteur * 0.8;
  ecrireTexteAjuste(contexte, activite.texte, {
    x: (debutTexte + largeur) / 2,
    y: hauteur / 2,
    largeurMaximale: (largeur - debutTexte) * 0.96,
    tailleMaximale: hauteur * 0.72,
    couleur: couleurTexte,
  });
}
