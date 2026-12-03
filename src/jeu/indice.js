/**
 * @file Indice : quand montrer la bonne case ?
 *
 * - Sur demande (bouton « Un indice ») : l'indice reste visible jusqu'au
 *   prochain post-it bien posé.
 * - Coup de pouce : si aucun post-it n'est posé au bout d'un délai, l'indice
 *   s'allume de lui-même.
 *
 * Inspiré de `aideEmplacement.js` (jeu « construction »), sans interrupteur.
 * Logique pure (sans Three.js), testable avec `node --test`.
 */

/**
 * Décide de la visibilité de l'indice au fil du temps.
 */
export class Indice {
  /** @type {number | null} Début de l'étape en cours, ou `null` hors étape. */
  #debutEtape = null;
  /** Indice demandé par le joueur pendant l'étape en cours. */
  #estDemande = false;

  /**
   * @param {{ delaiCoupDePouce: number }} reglages - Délai avant le coup de pouce, en ms.
   */
  constructor(reglages) {
    this.reglages = reglages;
  }

  /**
   * Un nouveau post-it est à poser : l'indice s'éteint et le délai repart.
   *
   * @param {number} temps - Instant présent, en ms.
   */
  nouvelleEtape(temps) {
    this.#debutEtape = temps;
    this.#estDemande = false;
  }

  /** Plus rien à poser (mémorisation, partie terminée) : indice masqué. */
  terminer() {
    this.#debutEtape = null;
    this.#estDemande = false;
  }

  /** Le joueur demande un indice (sans effet hors étape). */
  demander() {
    if (this.#debutEtape !== null) {
      this.#estDemande = true;
    }
  }

  /**
   * @param {number} temps - Instant présent, en ms.
   * @returns {boolean} `true` si la bonne case doit être montrée.
   */
  estVisible(temps) {
    if (this.#debutEtape === null) {
      return false;
    }
    return this.#estDemande || temps - this.#debutEtape >= this.reglages.delaiCoupDePouce;
  }
}
