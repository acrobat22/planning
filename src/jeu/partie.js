/**
 * @file Déroulé d'une partie : niveaux, phases, post-it posés.
 *
 * - Niveau « placer » (découverte) : une consigne à la fois, dans l'ordre des
 *   heures ; on pose le post-it sur la bonne case.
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
  /** @type {Set<string>} Identifiants des activités déjà posées. */
  #poses = new Set();

  /**
   * @param {string} niveau - L'un de `NIVEAUX`.
   * @param {readonly import('./tirage.js').Affectation[]} affectations - Planning à reconstituer (ordre des heures).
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
   * @param {number} indiceCreneau - Case visée.
   * @returns {boolean} `true` si c'est la bonne case (le post-it y reste).
   */
  poser(idActivite, indiceCreneau) {
    if (this.phase !== PHASES.placement || this.#poses.has(idActivite)) {
      return false;
    }
    const affectation = this.affectations.find((element) => element.activite.id === idActivite);
    if (!affectation || affectation.indiceCreneau !== indiceCreneau) {
      return false;
    }
    this.#poses.add(idActivite);
    if (this.#poses.size === this.affectations.length) {
      this.phase = PHASES.terminee;
    }
    return true;
  }

  /**
   * Indique si un post-it est déjà posé à sa place.
   *
   * @param {string} idActivite - Activité du post-it.
   * @returns {boolean}
   */
  estPose(idActivite) {
    return this.#poses.has(idActivite);
  }

  /**
   * Prochaine activité à poser, dans l'ordre des heures : c'est la consigne du
   * niveau « placer », et la case montrée par l'indice.
   *
   * @returns {import('./tirage.js').Affectation | null} `null` hors placement.
   */
  get affectationAttendue() {
    if (this.phase !== PHASES.placement) {
      return null;
    }
    return this.affectations.find((element) => !this.#poses.has(element.activite.id)) ?? null;
  }

  /** @returns {boolean} `true` quand tous les post-it sont posés. */
  get estTerminee() {
    return this.phase === PHASES.terminee;
  }
}

/**
 * Nombre de post-it de la partie suivante : un de plus après chaque réussite,
 * sans dépasser le maximum (nombre de cases).
 *
 * @param {number} nombre - Nombre de la partie qui vient d'être réussie.
 * @param {number} maximum - Nombre maximal de post-it.
 * @returns {number}
 */
export function nombreSuivant(nombre, maximum) {
  return Math.min(nombre + 1, maximum);
}
