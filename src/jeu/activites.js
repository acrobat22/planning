/**
 * @file Activités du planning : lecture et validation du fichier
 * `donnees/activites.json`, et contraste des couleurs.
 *
 * Le fichier peut être modifié sans toucher au code (par un proche, un
 * soignant) : chaque erreur est signalée avec un message qui désigne
 * l'activité fautive.
 *
 * Logique pure (sans Three.js ni navigateur), testable avec `node --test`.
 */

/** Icônes disponibles pour les post-it (dessinées par `dessins.js`). */
export const ICONES = Object.freeze(['tasse', 'assiette', 'livre', 'arbre', 'pilule', 'telephone', 'lune', 'micro', 'de', 'clap']);

/** Format accepté pour les couleurs : `#rrggbb`. */
const FORMAT_COULEUR = /^#[0-9a-fA-F]{6}$/;

/**
 * @typedef {object} Activite
 * @property {string} id - Identifiant unique (sans espace), par exemple « repas ».
 * @property {string} texte - Texte écrit sur le post-it, par exemple « Repas ».
 * @property {string} couleur - Couleur du post-it, au format `#rrggbb`.
 * @property {string} icone - Nom de l'icône (voir `ICONES`).
 * @property {readonly number[]} heures - Heures possibles pour cette activité (toutes, si le
 *   fichier n'en donne pas) : le tirage au hasard ne la place qu'à l'une d'elles.
 */

/**
 * Vérifie le contenu du fichier des activités et le renvoie figé.
 *
 * @param {unknown} donnees - Contenu JSON lu.
 * @param {readonly number[]} creneaux - Heures des cases du planning.
 * @returns {readonly Activite[]}
 * @throws {Error} Avec un message clair si le fichier est mal écrit.
 */
export function validerActivites(donnees, creneaux) {
  if (!Array.isArray(donnees)) {
    throw new Error('Le fichier des activités doit contenir une liste : [ { … }, { … } ].');
  }
  if (donnees.length === 0) {
    throw new Error('Le fichier des activités est vide.');
  }
  const identifiants = new Set();
  return Object.freeze(donnees.map((activite, indice) => {
    const nom = `Activité n° ${indice + 1}`;
    if (typeof activite !== 'object' || activite === null) {
      throw new Error(`${nom} : il faut un objet { "id", "texte", "couleur", "icone" }.`);
    }
    const { id, texte, couleur, icone, heures = creneaux } = activite;
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id)) {
      throw new Error(`${nom} : « id » doit être un mot en minuscules sans espace ni accent (par exemple "repas").`);
    }
    if (identifiants.has(id)) {
      throw new Error(`${nom} : l'identifiant « ${id} » est déjà utilisé.`);
    }
    identifiants.add(id);
    if (typeof texte !== 'string' || texte.trim() === '') {
      throw new Error(`${nom} (« ${id} ») : « texte » doit être un texte non vide.`);
    }
    if (typeof couleur !== 'string' || !FORMAT_COULEUR.test(couleur)) {
      throw new Error(`${nom} (« ${id} ») : « couleur » doit être au format "#rrggbb".`);
    }
    if (!ICONES.includes(icone)) {
      throw new Error(`${nom} (« ${id} ») : « icone » doit être l'une de : ${ICONES.join(', ')}.`);
    }
    if (!Array.isArray(heures) || heures.length === 0 || !heures.every((heure) => creneaux.includes(heure))) {
      throw new Error(`${nom} (« ${id} ») : « heures » doit être une liste d'heures du planning, parmi : ${creneaux.join(', ')}.`);
    }
    return Object.freeze({ id, texte: texte.trim(), couleur, icone, heures: Object.freeze([...new Set(heures)]) });
  }));
}

/**
 * Luminance relative d'une couleur (définition WCAG 2.x).
 *
 * @param {string} couleur - Couleur `#rrggbb`.
 * @returns {number} Entre 0 (noir) et 1 (blanc).
 */
function luminance(couleur) {
  const [rouge, vert, bleu] = [1, 3, 5].map((debut) => {
    const canal = parseInt(couleur.slice(debut, debut + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rouge + 0.7152 * vert + 0.0722 * bleu;
}

/**
 * Rapport de contraste entre deux couleurs (WCAG : de 1 à 21).
 * https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio
 *
 * @param {string} couleur1 - Couleur `#rrggbb`.
 * @param {string} couleur2 - Couleur `#rrggbb`.
 * @returns {number}
 */
export function contraste(couleur1, couleur2) {
  const [claire, foncee] = [luminance(couleur1), luminance(couleur2)].sort((a, b) => b - a);
  return (claire + 0.05) / (foncee + 0.05);
}
