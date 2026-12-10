/**
 * @file Déroulé d'une partie : niveaux, phases, post-it posés.
 *
 * - Niveau « placer » (découverte) : une consigne à la fois, jour par jour
 *   dans l'ordre des heures ; on pose le post-it sur la bonne case.
 *
 * Une même activité peut revenir plusieurs fois dans une journée (le repas
 * à midi et le soir, dans « Ma semaine ») : on suit donc les cases remplies,
 * et un post-it « Repas » va dans n'importe quelle case « Repas » encore vide
 * du jour en cours.
 *
 * Réserve par paquets : seuls `taillePaquet` post-it tiennent devant le
 * pupitre. Le planning est découpé jour par jour (un paquet ne mélange jamais
 * deux jours : le pupitre ne montre qu'une journée), puis par `taillePaquet`
 * dans l'ordre des heures ; quand tous les post-it d'un paquet sont posés, le
 * suivant arrive. Le jour en cours est celui du paquet en cours.
 * - Niveau « retenir » (mémoire) : le planning complet est d'abord montré
 *   (phase de mémorisation, aussi longue que voulu), puis les post-it
 *   reviennent dans la réserve et on les replace de mémoire.
 *
 * Aucun échec : un post-it posé sur une mauvaise case est simplement refusé
 * (il retourne dans la réserve).
 *
 * Logique pure (sans Three.js), testable avec `node --test`.
 */

/** Niveaux de jeu (valeurs des boutons radio de l'accueil). */
export const NIVEAUX = Object.freeze({ placer: 'placer', retenir: 'retenir' });

/** Phases d'une partie. */
export const PHASES = Object.freeze({
  memorisation: 'memorisation',
  placement: 'placement',
  terminee: 'terminee',
});

/**
 * Une partie : un planning à reconstituer.
 */
export class Partie {
  /** @type {Set<number>} Rangs (dans `affectations`) des cases déjà remplies. */
  #remplies = new Set();
  /** @type {string[]} Activités des post-it du paquet courant déjà posés. */
  #posesDuPaquet = [];
  /** @type {Required<import('./tirage.js').Affectation>[][]} Paquets, jour par jour. */
  #paquets = [];

  /**
   * @param {string} niveau - L'un de `NIVEAUX`.
   * @param {readonly Required<import('./tirage.js').Affectation>[]} affectations - Planning à reconstituer (jour par jour, ordre des heures).
   * @param {number} [taillePaquet=Infinity] - Nombre de post-it tenant à la fois dans la réserve.
   * @throws {RangeError} Si le niveau est inconnu ou le planning vide.
   */
  constructor(niveau, affectations, taillePaquet = Infinity) {
    if (!Object.values(NIVEAUX).includes(niveau)) {
      throw new RangeError(`Niveau inconnu : « ${niveau} ».`);
    }
    if (affectations.length === 0) {
      throw new RangeError('Le planning doit contenir au moins un post-it.');
    }
    this.niveau = niveau;
    this.affectations = affectations;
    this.taillePaquet = taillePaquet;
    this.#paquets = decouperEnPaquets(affectations, taillePaquet);
    /** Rang du paquet dans la réserve (0 = premier). */
    this.rangPaquet = 0;
    /** Phase en cours : la mémorisation n'existe qu'au niveau « retenir ». */
    this.phase = niveau === NIVEAUX.retenir ? PHASES.memorisation : PHASES.placement;
  }

  /** Fin de la mémorisation (« J'ai retenu ») : on passe au placement. */
  commencerPlacement() {
    if (this.phase === PHASES.memorisation) {
      this.phase = PHASES.placement;
    }
  }

  /**
   * Propose de poser un post-it sur une case.
   *
   * @param {string} idActivite - Activité du post-it lâché.
   * @param {number} indiceJour - Colonne de la case visée.
   * @param {number} indiceCreneau - Ligne de la case visée.
   * @returns {boolean} `true` si cette case, du jour en cours, attend cette activité et est encore vide (le post-it y reste).
   */
  poser(idActivite, indiceJour, indiceCreneau) {
    // Seul le jour en cours est sur le pupitre : les autres jours attendent leur tour.
    if (this.phase !== PHASES.placement || indiceJour !== this.jourEnCours
      || !this.#resteDuPaquet().includes(idActivite)) {
      return false;
    }
    const rang = this.affectations.findIndex((element, indice) => !this.#remplies.has(indice)
      && element.activite.id === idActivite
      && element.indiceJour === indiceJour
      && element.indiceCreneau === indiceCreneau);
    if (rang === -1) {
      return false;
    }
    this.#remplies.add(rang);
    this.#posesDuPaquet.push(idActivite);
    if (this.#remplies.size === this.affectations.length) {
      this.phase = PHASES.terminee;
    } else if (this.#posesDuPaquet.length === this.paquet(this.rangPaquet).length) {
      // Paquet terminé : le suivant arrive dans la réserve.
      this.rangPaquet++;
      this.#posesDuPaquet = [];
    }
    return true;
  }

  /**
   * Affectations d'un paquet (ses post-it sont ensemble dans la réserve).
   *
   * @param {number} rang - Rang du paquet.
   * @returns {Required<import('./tirage.js').Affectation>[]}
   */
  paquet(rang) {
    return this.#paquets[rang];
  }

  /** @returns {number} Nombre de paquets. */
  get nombrePaquets() {
    return this.#paquets.length;
  }

  /** @returns {number} Jour montré sur le pupitre : celui du paquet en cours (le dernier une fois la partie finie). */
  get jourEnCours() {
    return this.#paquets[this.rangPaquet][0].indiceJour;
  }

  /**
   * Activités des post-it du paquet courant pas encore posés (avec répétitions).
   *
   * @returns {string[]}
   */
  #resteDuPaquet() {
    const reste = this.paquet(this.rangPaquet).map((element) => element.activite.id);
    for (const idPose of this.#posesDuPaquet) {
      reste.splice(reste.indexOf(idPose), 1);
    }
    return reste;
  }

  /** @returns {number[]} Jours (colonnes) du planning à reconstituer, sans doublon, dans l'ordre. */
  get jours() {
    return [...new Set(this.affectations.map((element) => element.indiceJour))].sort((a, b) => a - b);
  }

  /**
   * Prochaine case à remplir, jour par jour dans l'ordre des heures, parmi
   * celles dont un post-it est dans la réserve : c'est la consigne du niveau
   * « placer », et la case montrée par l'indice.
   *
   * @returns {import('./tirage.js').Affectation | null} `null` hors placement.
   */
  get affectationAttendue() {
    if (this.phase !== PHASES.placement) {
      return null;
    }
    const reste = this.#resteDuPaquet();
    return this.affectations.find((element, indice) =>
      !this.#remplies.has(indice) && reste.includes(element.activite.id)) ?? null;
  }

  /** @returns {boolean} `true` quand tous les post-it sont posés. */
  get estTerminee() {
    return this.phase === PHASES.terminee;
  }
}

/**
 * Découpe un planning (rangé jour par jour, puis par heure) en paquets : un
 * paquet par jour, coupé en plusieurs s'il dépasse la taille de la réserve.
 *
 * @param {readonly Required<import('./tirage.js').Affectation>[]} affectations - Planning rangé.
 * @param {number} taillePaquet - Nombre de post-it tenant à la fois dans la réserve.
 * @returns {Required<import('./tirage.js').Affectation>[][]}
 */
export function decouperEnPaquets(affectations, taillePaquet) {
  const paquets = [];
  for (const affectation of affectations) {
    const dernier = paquets.at(-1);
    if (dernier && dernier[0].indiceJour === affectation.indiceJour && dernier.length < taillePaquet) {
      dernier.push(affectation);
    } else {
      paquets.push([affectation]);
    }
  }
  return paquets;
}

/**
 * Étape de la partie suivante : une de plus après chaque réussite, sans
 * dépasser la dernière.
 *
 * @param {number} nombre - Étape de la partie qui vient d'être réussie.
 * @param {number} maximum - Dernière étape.
 * @returns {number}
 */
export function nombreSuivant(nombre, maximum) {
  return Math.min(nombre + 1, maximum);
}
