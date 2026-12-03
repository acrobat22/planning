/**
 * @file « Ma semaine » : planning personnel fixe, qui reprend la vraie
 * semaine de la personne (rendez-vous d'un jour, habitudes de tous les
 * jours), lu dans `donnees/ma-semaine.json`.
 *
 * Le fichier est rempli par un proche ou un soignant ; chaque erreur est
 * signalée avec un message qui désigne la ligne fautive. Les heures possibles
 * des activités ne s'appliquent pas ici : c'est la vraie semaine qui compte.
 *
 * Logique pure (sans Three.js ni navigateur), testable avec `node --test`.
 */

/**
 * Vérifie la semaine personnelle et la convertit en planning.
 *
 * @param {unknown} donnees - Contenu JSON lu : `[{ "jour": "mardi", "heure": 15, "activite": "promenade" }, …]`.
 * @param {readonly import('./activites.js').Activite[]} activites - Activités connues.
 * @param {readonly number[]} creneaux - Heures des lignes du planning.
 * @param {readonly { id: string }[]} jours - Jours de la semaine (colonnes du planning).
 * @param {number} maximum - Nombre maximal de lignes (post-it tenant dans la réserve).
 * @returns {readonly Required<import('./tirage.js').Affectation>[]} Planning rangé jour par jour, puis dans l'ordre des heures.
 * @throws {Error} Avec un message clair si le fichier est mal écrit.
 */
export function validerSemaine(donnees, activites, creneaux, jours, maximum) {
  if (!Array.isArray(donnees)) {
    throw new Error('« Ma semaine » doit contenir une liste : [ { "jour": …, "heure": …, "activite": … }, … ].');
  }
  if (donnees.length === 0 || donnees.length > maximum) {
    throw new Error(`« Ma semaine » doit contenir de 1 à ${maximum} activités (il y en a ${donnees.length}).`);
  }
  const casesPrises = new Set();
  const planning = donnees.map((ligne, indice) => {
    const nom = `« Ma semaine », ligne n° ${indice + 1}`;
    const indiceJour = jours.findIndex((jour) => jour.id === ligne?.jour);
    if (indiceJour === -1) {
      throw new Error(`${nom} : le jour doit être l'un de : ${jours.map((jour) => jour.id).join(', ')}.`);
    }
    const activite = activites.find((connue) => connue.id === ligne.activite);
    if (!activite) {
      throw new Error(`${nom} : activité « ${ligne.activite} » inconnue (voir donnees/activites.json).`);
    }
    if (!creneaux.includes(ligne.heure)) {
      throw new Error(`${nom} : l'heure doit être l'une de : ${creneaux.join(', ')}.`);
    }
    const indiceCreneau = creneaux.indexOf(ligne.heure);
    const cle = `${indiceJour}/${indiceCreneau}`;
    if (casesPrises.has(cle)) {
      throw new Error(`${nom} : il y a déjà une activité ${ligne.jour} à ${ligne.heure} h.`);
    }
    casesPrises.add(cle);
    return Object.freeze({ activite, indiceJour, indiceCreneau });
  });
  return Object.freeze(planning.sort((a, b) => a.indiceJour - b.indiceJour || a.indiceCreneau - b.indiceCreneau));
}
