/**
 * @file Dessins sur canevas 2D : icônes des post-it et texte ajusté à la
 * place disponible.
 *
 * Aucune dépendance (ni Three.js ni document) : ces fonctions reçoivent un
 * contexte de dessin. Les icônes sont des formes simples et pleines, au trait
 * épais, lisibles de loin.
 */

/** Famille de police : sans empattement, comme la page d'accueil et les boutons 3D. */
const FAMILLE_POLICE = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

/**
 * Police CSS pour le canevas.
 *
 * @param {number} taille - Taille en pixels.
 * @param {string} [graisse='bold'] - Graisse (« bold », « 600 », « normal »…).
 * @returns {string}
 */
export function police(taille, graisse = 'bold') {
  return `${graisse} ${taille}px ${FAMILLE_POLICE}`;
}

/**
 * Écrit une ligne de texte centrée, en réduisant la taille jusqu'à ce qu'elle
 * tienne dans la largeur disponible.
 *
 * @param {CanvasRenderingContext2D} contexte - Contexte de dessin.
 * @param {string} texte - Texte à écrire.
 * @param {object} options
 * @param {number} options.x - Centre horizontal.
 * @param {number} options.y - Ligne de base au milieu du texte (`textBaseline = 'middle'`).
 * @param {number} options.largeurMaximale - Largeur disponible, en pixels.
 * @param {number} options.tailleMaximale - Taille de départ, en pixels.
 * @param {string} options.couleur - Couleur du texte.
 * @param {string} [options.graisse='bold'] - Graisse de la police.
 * @returns {number} Taille finalement utilisée.
 */
export function ecrireTexteAjuste(contexte, texte, { x, y, largeurMaximale, tailleMaximale, couleur, graisse = 'bold' }) {
  let taille = tailleMaximale;
  contexte.font = police(taille, graisse);
  const largeur = contexte.measureText(texte).width;
  if (largeur > largeurMaximale) {
    taille = Math.floor(taille * (largeurMaximale / largeur));
    contexte.font = police(taille, graisse);
  }
  contexte.fillStyle = couleur;
  contexte.textAlign = 'center';
  contexte.textBaseline = 'middle';
  contexte.fillText(texte, x, y);
  return taille;
}

/**
 * Coupe un texte en deux lignes, à l'espace le plus proche du milieu (les
 * deux lignes ont ainsi des longueurs voisines).
 *
 * @param {string} texte - Texte à couper.
 * @returns {[string, string] | null} Les deux lignes, ou `null` si le texte n'a pas d'espace.
 */
export function couperEnDeuxLignes(texte) {
  const milieu = texte.length / 2;
  let meilleur = -1;
  for (let indice = texte.indexOf(' '); indice !== -1; indice = texte.indexOf(' ', indice + 1)) {
    if (meilleur === -1 || Math.abs(indice - milieu) < Math.abs(meilleur - milieu)) {
      meilleur = indice;
    }
  }
  return meilleur === -1 ? null : [texte.slice(0, meilleur), texte.slice(meilleur + 1)];
}

/**
 * Prépare le trait et le remplissage d'une icône.
 *
 * @param {CanvasRenderingContext2D} contexte - Contexte de dessin.
 * @param {string} couleur - Couleur du trait et du remplissage.
 * @param {number} taille - Taille de l'icône (côté du carré qui la contient).
 */
function preparerTrait(contexte, couleur, taille) {
  contexte.strokeStyle = couleur;
  contexte.fillStyle = couleur;
  contexte.lineWidth = taille * 0.08;
  contexte.lineCap = 'round';
  contexte.lineJoin = 'round';
}

/**
 * Icônes des activités, dessinées dans un carré de côté `taille` centré sur
 * (`centreX`, `centreY`). Les noms correspondent à `ICONES` (`activites.js`).
 *
 * @type {Readonly<Record<string, (contexte: CanvasRenderingContext2D, centreX: number, centreY: number, taille: number, couleur: string) => void>>}
 */
export const DESSINS_ICONES = Object.freeze({
  /** Tasse fumante (petit déjeuner) sur sa soucoupe. */
  tasse(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    // Corps de la tasse, plein.
    const haut = centreY - taille * 0.05;
    const demiLargeur = taille * 0.24;
    contexte.beginPath();
    contexte.moveTo(centreX - demiLargeur, haut);
    contexte.lineTo(centreX + demiLargeur, haut);
    contexte.quadraticCurveTo(centreX + demiLargeur, centreY + taille * 0.3, centreX, centreY + taille * 0.3);
    contexte.quadraticCurveTo(centreX - demiLargeur, centreY + taille * 0.3, centreX - demiLargeur, haut);
    contexte.fill();
    // Anse, à droite.
    contexte.beginPath();
    contexte.arc(centreX + demiLargeur + taille * 0.04, centreY + taille * 0.07, taille * 0.09, -Math.PI / 2, Math.PI / 2);
    contexte.stroke();
    // Soucoupe.
    contexte.beginPath();
    contexte.moveTo(centreX - taille * 0.38, centreY + taille * 0.38);
    contexte.lineTo(centreX + taille * 0.38, centreY + taille * 0.38);
    contexte.stroke();
    // Deux volutes de vapeur.
    for (const decalage of [-0.08, 0.08]) {
      const x = centreX + taille * decalage;
      contexte.beginPath();
      contexte.moveTo(x, haut - taille * 0.06);
      contexte.bezierCurveTo(x - taille * 0.06, haut - taille * 0.14, x + taille * 0.06, haut - taille * 0.2, x, haut - taille * 0.3);
      contexte.stroke();
    }
  },

  /** Assiette vue de dessus, entre une fourchette et un couteau. */
  assiette(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    const rayon = taille * 0.3;
    contexte.beginPath();
    contexte.arc(centreX, centreY, rayon, 0, Math.PI * 2);
    contexte.stroke();
    contexte.beginPath();
    contexte.arc(centreX, centreY, rayon * 0.55, 0, Math.PI * 2);
    contexte.stroke();
    // Fourchette (à gauche) et couteau (à droite).
    const ecart = taille * 0.45;
    for (const sens of [-1, 1]) {
      contexte.beginPath();
      contexte.moveTo(centreX + sens * ecart, centreY - taille * 0.35);
      contexte.lineTo(centreX + sens * ecart, centreY + taille * 0.35);
      contexte.stroke();
    }
    for (const decalage of [-0.06, 0.06]) {
      contexte.beginPath();
      contexte.moveTo(centreX - ecart + taille * decalage, centreY - taille * 0.35);
      contexte.lineTo(centreX - ecart + taille * decalage, centreY - taille * 0.15);
      contexte.stroke();
    }
  },

  /** Livre ouvert. */
  livre(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    const demiLargeur = taille * 0.42;
    const demiHauteur = taille * 0.28;
    for (const sens of [-1, 1]) {
      contexte.beginPath();
      contexte.moveTo(centreX, centreY - demiHauteur + taille * 0.06);
      contexte.quadraticCurveTo(centreX + sens * demiLargeur * 0.5, centreY - demiHauteur - taille * 0.06,
        centreX + sens * demiLargeur, centreY - demiHauteur);
      contexte.lineTo(centreX + sens * demiLargeur, centreY + demiHauteur);
      contexte.quadraticCurveTo(centreX + sens * demiLargeur * 0.5, centreY + demiHauteur - taille * 0.06,
        centreX, centreY + demiHauteur + taille * 0.06);
      contexte.closePath();
      contexte.stroke();
    }
  },

  /** Arbre (promenade) : feuillage rond plein sur un tronc. */
  arbre(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    contexte.beginPath();
    contexte.arc(centreX, centreY - taille * 0.12, taille * 0.27, 0, Math.PI * 2);
    contexte.fill();
    contexte.fillRect(centreX - taille * 0.05, centreY, taille * 0.1, taille * 0.38);
    contexte.beginPath();
    contexte.moveTo(centreX - taille * 0.32, centreY + taille * 0.4);
    contexte.lineTo(centreX + taille * 0.32, centreY + taille * 0.4);
    contexte.stroke();
  },

  /** Gélule (médicaments) : moitié pleine, moitié en contour. */
  pilule(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    contexte.save();
    contexte.translate(centreX, centreY);
    contexte.rotate(-Math.PI / 4);
    const demiLongueur = taille * 0.38;
    const rayon = taille * 0.16;
    // Contour complet de la gélule.
    contexte.beginPath();
    contexte.arc(-demiLongueur + rayon, 0, rayon, Math.PI / 2, Math.PI * 1.5);
    contexte.arc(demiLongueur - rayon, 0, rayon, -Math.PI / 2, Math.PI / 2);
    contexte.closePath();
    contexte.stroke();
    // Moitié gauche pleine.
    contexte.beginPath();
    contexte.arc(-demiLongueur + rayon, 0, rayon, Math.PI / 2, Math.PI * 1.5);
    contexte.lineTo(0, -rayon);
    contexte.lineTo(0, rayon);
    contexte.closePath();
    contexte.fill();
    contexte.restore();
  },

  /** Combiné de téléphone, en diagonale. */
  telephone(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    contexte.save();
    contexte.translate(centreX, centreY);
    contexte.rotate(-Math.PI / 4);
    const demiLongueur = taille * 0.36;
    // Poignée.
    contexte.lineWidth = taille * 0.12;
    contexte.beginPath();
    contexte.moveTo(-demiLongueur * 0.7, -taille * 0.04);
    contexte.quadraticCurveTo(0, -taille * 0.16, demiLongueur * 0.7, -taille * 0.04);
    contexte.stroke();
    // Écouteur et micro, pleins.
    for (const sens of [-1, 1]) {
      contexte.beginPath();
      contexte.ellipse(sens * demiLongueur * 0.82, taille * 0.04, taille * 0.11, taille * 0.15, 0, 0, Math.PI * 2);
      contexte.fill();
    }
    contexte.restore();
  },

  /** Croissant de lune (sieste), avec une petite étoile. */
  lune(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    const rayon = taille * 0.32;
    contexte.beginPath();
    contexte.arc(centreX, centreY, rayon, Math.PI * 0.35, Math.PI * 1.65);
    contexte.arc(centreX + rayon * 0.45, centreY - rayon * 0.05, rayon * 0.78, Math.PI * 1.55, Math.PI * 0.45, true);
    contexte.closePath();
    contexte.fill();
    // Petite étoile à quatre branches, en haut à droite.
    const etoileX = centreX + taille * 0.3;
    const etoileY = centreY - taille * 0.28;
    const branche = taille * 0.1;
    contexte.beginPath();
    contexte.moveTo(etoileX - branche, etoileY);
    contexte.lineTo(etoileX + branche, etoileY);
    contexte.moveTo(etoileX, etoileY - branche);
    contexte.lineTo(etoileX, etoileY + branche);
    contexte.stroke();
  },

  /** Micro sur pied (conférence) : tête pleine, support en arc, pied et socle. */
  micro(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    // Tête du micro : une gélule debout, pleine.
    const demiLargeur = taille * 0.11;
    const haut = centreY - taille * 0.4;
    const bas = centreY + taille * 0.02;
    contexte.beginPath();
    contexte.arc(centreX, haut + demiLargeur, demiLargeur, Math.PI, 0);
    contexte.arc(centreX, bas - demiLargeur, demiLargeur, 0, Math.PI);
    contexte.closePath();
    contexte.fill();
    // Support en arc autour du bas de la tête.
    contexte.beginPath();
    contexte.arc(centreX, centreY - taille * 0.08, taille * 0.2, 0, Math.PI);
    contexte.stroke();
    // Pied et socle.
    contexte.beginPath();
    contexte.moveTo(centreX, centreY + taille * 0.12);
    contexte.lineTo(centreX, centreY + taille * 0.38);
    contexte.moveTo(centreX - taille * 0.18, centreY + taille * 0.38);
    contexte.lineTo(centreX + taille * 0.18, centreY + taille * 0.38);
    contexte.stroke();
  },

  /** Dé à jouer (jeux de société) : carré aux coins arrondis, cinq points pleins. */
  de(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    const demiCote = taille * 0.34;
    const arrondi = taille * 0.08;
    contexte.beginPath();
    contexte.roundRect(centreX - demiCote, centreY - demiCote, demiCote * 2, demiCote * 2, arrondi);
    contexte.stroke();
    const ecart = taille * 0.17;
    const points = [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]];
    for (const [x, y] of points) {
      contexte.beginPath();
      contexte.arc(centreX + x * ecart, centreY + y * ecart, taille * 0.055, 0, Math.PI * 2);
      contexte.fill();
    }
  },

  /** Clap de cinéma (film) : ardoise en contour, claquette rayée entrouverte au-dessus. */
  clap(contexte, centreX, centreY, taille, couleur) {
    preparerTrait(contexte, couleur, taille);
    const gauche = centreX - taille * 0.38;
    const largeur = taille * 0.76;
    const hautArdoise = centreY - taille * 0.08;
    // Ardoise.
    contexte.strokeRect(gauche, hautArdoise, largeur, taille * 0.44);
    // Bande rayée en haut de l'ardoise.
    contexte.fillRect(gauche, hautArdoise, largeur, taille * 0.1);
    // Claquette, entrouverte autour de sa charnière (à gauche), avec des rayures.
    contexte.save();
    contexte.translate(gauche, hautArdoise - taille * 0.04);
    contexte.rotate(-0.3);
    contexte.fillRect(0, -taille * 0.1, largeur, taille * 0.1);
    contexte.globalCompositeOperation = 'destination-out';
    for (let x = taille * 0.1; x < largeur; x += taille * 0.17) {
      contexte.beginPath();
      contexte.moveTo(x, -taille * 0.1);
      contexte.lineTo(x + taille * 0.07, -taille * 0.1);
      contexte.lineTo(x + taille * 0.02, 0);
      contexte.lineTo(x - taille * 0.05, 0);
      contexte.closePath();
      contexte.fill();
    }
    contexte.restore();
  },
});
