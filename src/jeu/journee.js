/**
 * @file « Ma journée » : planning personnel fixe, qui reprend la vraie
 * journée de la personne, lu dans `donnees/ma-journee.json`.
 *
 * Le fichier est rempli par un proche ou un soignant ; chaque erreur est
 * signalée avec un message qui désigne la ligne fautive. Les heures possibles
 * des activités ne s'appliquent pas ici : c'est la vraie journée qui compte.
 *
 * Logique pure (sans Three.js ni navigateur), testable avec `node --test`.
 */

/**
 * Vérifie la journée personnelle et la convertit en planning.
 *
 * @param {unknown} donnees - Contenu JSON lu : `[{ "activite": "repas", "heure": 12 }, …]`.
 * @param {readonly import('./activites.js').Activite[]} activites - Activités connues.
 * @param {readonly number[]} creneaux - Heures des cases du planning.
 * @returns {readonly import('./tirage.js').Affectation[]} Planning rangé dans l'ordre des heures.
 * @throws {Error} Avec un message clair si le fichier est mal écrit.
 */
export function validerJournee(donnees, activites, creneaux) {
  if (!Array.isArray(donnees)) {
    throw new Error('« Ma journée » doit contenir une liste : [ { "activite": …, "heure": … }, … ].');
  }
  if (donnees.length === 0 || donnees.length > creneaux.length) {
    throw new Error(`« Ma journée » doit contenir de 1 à ${creneaux.length} activités (il y en a ${donnees.length}).`);
  }
  const activitesVues = new Set();
  const heuresVues = new Set();
  const planning = donnees.map((ligne, indice) => {
    const nom = `« Ma journée », ligne n° ${indice + 1}`;
    const activite = activites.find((connue) => connue.id === ligne?.activite);
    if (!activite) {
      throw new Error(`${nom} : activité « ${ligne?.activite} » inconnue (voir donnees/activites.json).`);
    }
    if (!creneaux.includes(ligne.heure)) {
      throw new Error(`${nom} : l'heure doit être l'une de : ${creneaux.join(', ')}.`);
    }
    if (activitesVues.has(activite.id)) {
      throw new Error(`${nom} : « ${activite.texte} » figure déjà dans la journée.`);
    }
    if (heuresVues.has(ligne.heure)) {
      throw new Error(`${nom} : il y a déjà une activité à ${ligne.heure} h.`);
    }
    activitesVues.add(activite.id);
    heuresVues.add(ligne.heure);
    return Object.freeze({ activite, indiceCreneau: creneaux.indexOf(ligne.heure) });
  });
  return Object.freeze(planning.sort((a, b) => a.indiceCreneau - b.indiceCreneau));
}
