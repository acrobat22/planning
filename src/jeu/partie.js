/**
 * @file Déroulé d'une partie : niveaux, phases, post-it posés.
 *
 * - Niveau « placer » (découverte) : une consigne à la fois, jour par jour
 *   dans l'ordre des heures ; on pose le post-it sur la bonne case.
 *
 * Une même activité peut revenir plusieurs fois dans la semaine (le repas
 * lundi et mardi) : on suit donc les cases remplies, et un post-it « Repas »
 * va dans n'importe quelle case « Repas » encore vide.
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

  /**
   * @param {string} niveau - L'un de `NIVEAUX`.
   * @param {readonly Required<import('./tirage.js').Affectation>[]} affectations - Planning à reconstituer (jour par jour, ordre des heures).
   * @throws {RangeError} Si le niveau est inconnu ou le planning vide.
   */
  constructor(niveau, affectations) {
    if (!Object.values(NIVEAUX).includes(niveau)) {
      throw new RangeError(`Niveau inconnu : « ${niveau} ».`);
    }
    if (affectations.length === 0) {
      throw new RangeError('Le planning doit contenir au moins un post-it.');
    }
    this.niveau = niveau;
    this.affectations = affectations;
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
   * @returns {boolean} `true` si cette case attend cette activité et est encore vide (le post-it y reste).
   */
  poser(idActivite, indiceJour, indiceCreneau) {
    if (this.phase !== PHASES.placement) {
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
    if (this.#remplies.size === this.affectations.length) {
      this.phase = PHASES.terminee;
    }
    return true;
  }

  /** @returns {number[]} Jours (colonnes) du planning à reconstituer, sans doublon, dans l'ordre. */
  get jours() {
    return [...new Set(this.affectations.map((element) => element.indiceJour))].sort((a, b) => a - b);
  }

  /**
   * Prochaine case à remplir, jour par jour dans l'ordre des heures : c'est la
   * consigne du niveau « placer », et la case montrée par l'indice.
   *
   * @returns {import('./tirage.js').Affectation | null} `null` hors placement.
   */
  get affectationAttendue() {
    if (this.phase !== PHASES.placement) {
      return null;
    }
    return this.affectations.find((_element, indice) => !this.#remplies.has(indice)) ?? null;
  }

  /** @returns {boolean} `true` quand tous les post-it sont posés. */
  get estTerminee() {
    return this.phase === PHASES.terminee;
  }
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
