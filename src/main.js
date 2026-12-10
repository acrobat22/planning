/**
 * @file Point d'entrée : crée les modules et les relie entre eux.
 *
 * C'est le seul endroit qui connaît tous les modules (inversion des
 * dépendances) : chaque module reçoit ici ce dont il a besoin.
 *
 * « Mon planning » : des post-it (« Repas », « Lecture »…) à placer sur le
 * pupitre de la journée (les heures d'un jour, de 8 h à 21 h), incliné devant
 * le joueur ; le tableau mural, derrière, montre toute la semaine.
 * - Niveau « placer » : une consigne à la fois (« Mardi, 12 heures : placez « Repas ». »).
 * - Niveau « retenir » : le planning complet est montré sur le tableau mural ;
 *   après « J'ai retenu », les post-it arrivent dans la réserve, jour par
 *   jour, et on les replace de mémoire sur le pupitre.
 * Un post-it posé sur la mauvaise case retourne doucement dans la réserve ;
 * « Un indice » (ou 30 secondes sans réussite) montre la bonne case.
 * Quand une journée est finie, ses post-it s'envolent lentement vers le
 * tableau mural, puis le pupitre passe au jour suivant.
 * Chaque partie réussie passe à l'étape suivante : un jour, puis deux, trois,
 * enfin toute la semaine (jours mis en valeur sur le tableau mural).
 * La réserve reçoit les post-it par paquets (un jour à la fois, 7 au plus
 * devant le pupitre) : quand un paquet est posé, le suivant descend
 * doucement sur la table.
 * « Ma semaine » propose à la place la vraie semaine de la personne (fichier
 * `donnees/ma-semaine.json`), toujours la même.
 */

import { Box3, Vector3 } from 'three';

import { CONFIG } from './config.js';
import { creerEnvironnement, creerRendu } from './coeur/scene.js';
import { ajouterSolOmbres, chargerAmbiance } from './coeur/ambiance.js';
import { choisirPlace } from './coeur/choixPlace.js';
import { SurveillantFluidite } from './coeur/qualiteAdaptative.js';
import { SessionXR } from './coeur/sessionXR.js';
import { Mains } from './entrees/mains.js';
import { DetecteurPincement } from './entrees/detecteurPincement.js';
import { Souris } from './entrees/souris.js';
import { GestionnaireSaisie } from './objets/saisie.js';
import { ObjetDeplacable } from './objets/objetDeplacable.js';
import { Bouton3D } from './interface/bouton3D.js';
import { dessinerLecture, dessinerMaison, dessinerOeil } from './interface/icones.js';
import { ModeSansCasque } from './interface/modeSansCasque.js';
import { Sons } from './interface/sons.js';
import { validerActivites } from './jeu/activites.js';
import { caseLaPlusProche, positionsReserve } from './jeu/disposition.js';
import { Indice } from './jeu/indice.js';
import { Mur } from './jeu/mur.js';
import { PanneauConsigne } from './jeu/panneau.js';
import { NIVEAUX, PHASES, Partie, nombreSuivant } from './jeu/partie.js';
import { creerPostIt, libererPostIt } from './jeu/postIt.js';
import { Pupitre } from './jeu/pupitre.js';
import { validerSemaine } from './jeu/semaine.js';
import { construireTable } from './jeu/table.js';
import { melanger, tirerSemaine } from './jeu/tirage.js';

// ───────────────────────────── Socle ─────────────────────────────

const zoneMessage = document.getElementById('message-statut');

const { scene, camera, soleil } = creerEnvironnement(CONFIG);
const renderer = creerRendu(document.getElementById('scene'), camera, CONFIG.textes.descriptionApercu);
ajouterSolOmbres(scene, CONFIG.ambiance);

/**
 * Lit le dernier décor affiché, retenu par le navigateur.
 * La mémoire du navigateur peut être indisponible (navigation privée,
 * données bloquées) : on renvoie alors `null` (simple tirage au hasard).
 *
 * @returns {?string} Nom du dernier décor, ou `null`.
 */
function lireDernierePlace() {
  try {
    return localStorage.getItem(CONFIG.ambiance.cleDernierePlace);
  } catch {
    return null;
  }
}

/**
 * Retient le décor affiché, pour en changer au prochain chargement.
 * Sans mémoire du navigateur, on ne retient rien (sans conséquence).
 *
 * @param {string} nom - Nom du décor affiché.
 */
function retenirPlace(nom) {
  try {
    localStorage.setItem(CONFIG.ambiance.cleDernierePlace, nom);
  } catch {
    // Mémoire indisponible : le prochain tirage pourra redonner ce décor.
  }
}

// Un décor différent à chaque chargement (s'il y en a plusieurs) ; `?place=<nom>` en impose un.
const place = choisirPlace(CONFIG.ambiance.places, {
  nomDemande: new URLSearchParams(location.search).get('place'),
  nomPrecedent: lireDernierePlace(),
});
retenirPlace(place.nom);

/**
 * Charge le décor photographié, avec quelques nouvelles tentatives en cas
 * d'échec. La scène reste visible sans lui (lumière d'ambiance de secours).
 *
 * @param {number} [tentativesRestantes=3] - Nombre d'essais.
 * @returns {Promise<void>}
 */
async function chargerPlace(tentativesRestantes = 3) {
  try {
    await chargerAmbiance(scene, CONFIG.ambiance, place);
  } catch (erreur) {
    if (tentativesRestantes > 1) {
      await new Promise((resoudre) => setTimeout(resoudre, 500));
      return chargerPlace(tentativesRestantes - 1);
    }
    console.error('[main] Chargement du décor impossible :', erreur);
  }
}
chargerPlace();

// Sons doux : le contexte audio est réveillé au premier clic sur la page
// (exigence des navigateurs), et la case « Sons doux » les active ou les coupe.
const sons = new Sons(CONFIG.sons);
const caseSons = document.getElementById('case-sons');
sons.definirActifs(caseSons.checked);
const boutonEcouter = document.getElementById('bouton-ecouter');
caseSons.addEventListener('change', () => {
  sons.definirActifs(caseSons.checked);
  // « Écouter » n'a de sens que si les sons sont activés.
  boutonEcouter.disabled = !caseSons.checked;
  sons.reveiller();
});
boutonEcouter.disabled = !caseSons.checked;
// Fait entendre la mélodie de réussite pour régler le volume avant la VR.
boutonEcouter.addEventListener('click', () => {
  sons.reveiller();
  sons.jouerReussite();
});
document.addEventListener('click', () => sons.reveiller());

// Temps de la dernière image, utilisé lors des pincements.
// Même horloge que la boucle de rendu (`performance.now()`), dès le départ.
let tempsCourant = performance.now();

const saisie = new GestionnaireSaisie(CONFIG.saisie);

// ───────────────────────────── Le jeu ─────────────────────────────

const { planning } = CONFIG;

/**
 * Lit et vérifie le fichier des activités.
 *
 * @returns {Promise<readonly import('./jeu/activites.js').Activite[]>}
 */
async function chargerActivites() {
  const reponse = await fetch(planning.fichierActivites);
  if (!reponse.ok) {
    throw new Error(`fichier ${planning.fichierActivites} introuvable (${reponse.status})`);
  }
  return validerActivites(await reponse.json(), planning.creneaux);
}

/**
 * Lit « Ma semaine », si le fichier existe. Une erreur d'écriture est
 * expliquée sur l'accueil ; le hasard reste alors seul proposé.
 *
 * @returns {Promise<readonly Required<import('./jeu/tirage.js').Affectation>[] | null>}
 */
async function chargerSemaine() {
  const zoneMessageSemaine = document.getElementById('message-semaine');
  try {
    const reponse = await fetch(planning.fichierSemaine);
    if (!reponse.ok) {
      // Pas de semaine personnelle : rien d'anormal.
      return null;
    }
    return validerSemaine(await reponse.json(), activites, planning.creneaux, planning.jours);
  } catch (erreur) {
    console.error('[main] « Ma semaine » non chargée :', erreur);
    zoneMessageSemaine.textContent = `« Ma semaine » n’a pas pu être lue : ${erreur.message}`;
    return null;
  }
}

let activites;
try {
  activites = await chargerActivites();
} catch (erreur) {
  console.error('[main] Activités non chargées :', erreur);
  zoneMessage.textContent = `Les activités n’ont pas pu être chargées : ${erreur.message}`;
  throw erreur;
}
const semainePersonnelle = await chargerSemaine();

/** Étapes au hasard (un jour, deux, trois… la semaine) et rang de la dernière. */
const { etapes } = planning.partie;
const derniereEtape = etapes.length - 1;

// Choix de la semaine sur l'accueil : seulement s'il y a une semaine personnelle.
const choixSemaine = document.getElementById('choix-semaine');
choixSemaine.hidden = semainePersonnelle === null;

/** @returns {boolean} `true` si « Ma semaine » est choisie (et disponible). */
function estMaSemaine() {
  return semainePersonnelle !== null
    && choixSemaine.querySelector('input[name="semaine"]:checked')?.value === 'personnelle';
}

scene.add(construireTable(planning.table));
const pupitre = new Pupitre(planning);
scene.add(pupitre.objet3D);
// La consigne est écrite en haut du pupitre : au-dessus, elle cacherait le tableau mural.
const panneau = new PanneauConsigne(pupitre.tailleEnTete);
pupitre.poserEnTete(panneau.objet3D);
const mur = new Mur(planning);
scene.add(mur.objet3D);
const indice = new Indice(planning.indice);

/** Choix du niveau sur l'accueil (boutons radio). */
const listeNiveaux = document.getElementById('liste-niveaux');

/** @returns {string} Niveau coché sur l'accueil. */
function niveauChoisi() {
  return listeNiveaux.querySelector('input[name="niveau"]:checked')?.value ?? NIVEAUX.placer;
}

/**
 * @typedef {object} PostItEnJeu
 * @property {ObjetDeplacable} objet - Post-it saisissable.
 * @property {import('./jeu/activites.js').Activite} activite - Son activité.
 * @property {number} indiceJour - Jour de sa case dans le planning.
 * @property {number} indiceCreneau - Heure de sa case dans le planning.
 * @property {number} rangPaquet - Paquet avec lequel il arrive dans la réserve.
 */

/** Hauteur d'où descend un post-it qui arrive dans la réserve avec son paquet, en m. */
const HAUTEUR_ARRIVEE = 0.12;

/** Étape d'une semaine au hasard (avance après chaque réussite). */
let indiceEtape = 0;
/** @type {Partie | null} */
let partie = null;
/** @type {PostItEnJeu[]} */
let postIts = [];
/** @type {Map<ObjetDeplacable, { indiceJour: number, indiceCreneau: number }>} Post-it collés sur leur case (ils ne se reprennent plus). */
const postItsPoses = new Map();
/** @type {number | null} Paquet qui attend, pour arriver, la fin de l'envol de la journée précédente. */
let paquetEnAttente = null;

/**
 * Début d'une consigne : jour et heure (« Mardi, 12 heures »).
 *
 * @param {number} indiceJour - Colonne du tableau.
 * @param {number} indiceCreneau - Ligne du tableau.
 * @returns {string}
 */
function jourEtHeure(indiceJour, indiceCreneau) {
  return `${planning.jours[indiceJour].nom}, ${planning.creneaux[indiceCreneau]} heures`;
}

/** Met à jour le panneau des consignes selon l'état de la partie. */
function afficherConsigne() {
  if (partie.phase === PHASES.memorisation) {
    panneau.afficher('Regardez bien votre semaine.', 'Pincez « J’ai retenu » quand vous voulez.');
  } else if (partie.estTerminee) {
    const suite = estMaSemaine() ? 'Pincez « Rejouer » pour la refaire.' : indiceEtape < derniereEtape
      ? 'Pincez « Rejouer » pour continuer.'
      : 'Pincez « Rejouer » : une autre semaine.';
    panneau.afficher('Bravo ! Votre planning est prêt.', suite);
  } else if (partie.niveau === NIVEAUX.placer) {
    const { activite, indiceJour, indiceCreneau } = partie.affectationAttendue;
    panneau.afficher(`${jourEtHeure(indiceJour, indiceCreneau)} : placez « ${activite.texte} ».`,
      'Besoin d’aide ? Pincez « Un indice ».');
  } else {
    panneau.afficher(`${planning.jours[partie.jourEnCours].nom} : replacez les post-it de mémoire.`,
      'Besoin d’aide ? Pincez « Un indice ».');
  }
}

/** Retire les post-it de la partie précédente et libère leur mémoire graphique. */
function retirerPostIts() {
  for (const { objet } of postIts) {
    saisie.retirerObjet(objet);
    scene.remove(objet.objet3D);
    libererPostIt(objet.objet3D);
  }
  postIts = [];
  postItsPoses.clear();
  paquetEnAttente = null;
  mur.vider();
}

/** Met en valeur sur le tableau mural les jours de la partie et le jour du pupitre. */
function montrerJoursAuMur() {
  const jourDuPupitre = partie.phase === PHASES.placement ? partie.jourEnCours : null;
  mur.montrerJours(partie.jours, jourDuPupitre);
}

/**
 * Prépare une nouvelle partie : planning tiré au hasard, post-it du premier
 * paquet mélangés dans la réserve, les autres cachés en attendant leur tour
 * (au niveau « retenir », tout le planning montré en étiquettes sur le
 * tableau mural), jours de la partie mis en valeur sur le tableau mural.
 */
function preparerPartie() {
  retirerPostIts();
  const affectations = estMaSemaine()
    ? semainePersonnelle
    : tirerSemaine(activites, planning.creneaux, planning.jours.length, etapes[indiceEtape]);
  partie = new Partie(niveauChoisi(), affectations, planning.reserve.maximum);
  montrerJoursAuMur();

  postIts = [...Array(partie.nombrePaquets).keys()].flatMap((rangPaquet) => {
    const paquet = partie.paquet(rangPaquet);
    const places = positionsReserve(paquet.length, planning.reserve, planning.table.hauteur, planning.postIt.epaisseur);
    return melanger(paquet).map(({ activite, indiceJour, indiceCreneau }, rang) => {
      const objet3D = creerPostIt(activite, planning.postIt, planning.couleurTexte);
      objet3D.position.set(places[rang].x, places[rang].y, places[rang].z);
      scene.add(objet3D);
      // La place d'origine (retour en cas d'erreur) est la place dans la réserve.
      const objet = new ObjetDeplacable(objet3D, activite.id, scene, CONFIG.saisie);
      if (partie.phase === PHASES.memorisation) {
        // Montré en étiquette sur le tableau mural, le temps de le mémoriser ; le post-it attend, caché.
        mur.afficherEtiquette(activite, indiceJour, indiceCreneau);
        objet3D.visible = false;
      } else if (rangPaquet === 0) {
        saisie.ajouterObjet(objet);
      } else {
        // Caché à sa place dans la réserve, en attendant son paquet.
        objet3D.visible = false;
      }
      return { objet, activite, indiceJour, indiceCreneau, rangPaquet };
    });
  });

  if (partie.phase === PHASES.placement) {
    indice.nouvelleEtape(tempsCourant);
  } else {
    indice.terminer();
  }
  afficherConsigne();
  afficherBoutons();
}

/**
 * « J'ai retenu » : le tableau mural se vide, les post-it du premier jour
 * descendent dans la réserve et deviennent saisissables à leur arrivée ; les
 * autres attendent, cachés, leur paquet.
 */
function commencerPlacement() {
  partie.commencerPlacement();
  mur.vider();
  montrerJoursAuMur();
  amenerPaquet(0);
  indice.nouvelleEtape(tempsCourant);
  afficherConsigne();
  afficherBoutons();
}

/**
 * Fait arriver un paquet dans la réserve : ses post-it apparaissent un peu
 * au-dessus de leur place et y descendent doucement ; ils deviennent
 * saisissables à leur arrivée (boucle de rendu).
 *
 * @param {number} rangPaquet - Paquet qui arrive.
 */
function amenerPaquet(rangPaquet) {
  for (const { objet } of postIts.filter((postIt) => postIt.rangPaquet === rangPaquet)) {
    objet.objet3D.position.copy(objet.positionOrigine);
    objet.objet3D.position.y += HAUTEUR_ARRIVEE;
    objet.objet3D.quaternion.copy(objet.orientationOrigine);
    objet.objet3D.visible = true;
    objet.renvoyer(tempsCourant);
  }
}

/**
 * Libère le pupitre à la fin d'une journée : ses post-it s'envolent vers le
 * tableau mural et se fondent dans leur étiquette (déjà affichée à la pose),
 * une fois qu'ils ont fini de se coller sur le pupitre.
 *
 * @param {number} indiceJour - Journée terminée.
 */
function envoyerJourneeAuMur(indiceJour) {
  const depart = tempsCourant + CONFIG.saisie.dureeRetour + 200;
  for (const [objet, place] of postItsPoses) {
    if (place.indiceJour === indiceJour) {
      const { activite } = postIts.find((postIt) => postIt.objet === objet);
      mur.recevoir(objet.objet3D, activite, indiceJour, place.indiceCreneau, depart);
    }
  }
}

/**
 * Un post-it vient d'être lâché : sur une case du jour en cours qui l'attend,
 * il s'y colle et son étiquette apparaît aussitôt sur le tableau mural ;
 * ailleurs, il retourne doucement dans la réserve (sans son d'erreur). Le
 * dernier post-it d'un paquet fait arriver le suivant ; le dernier d'une
 * journée libère le pupitre (envol vers le tableau mural), et le jour
 * suivant n'arrive qu'après l'envol.
 *
 * @param {ObjetDeplacable} objet - Post-it lâché.
 */
function surPostItLache(objet) {
  const centre = new Box3().setFromObject(objet.objet3D).getCenter(new Vector3());
  const caseVisee = caseLaPlusProche(centre, pupitre.cases, planning.partie.distanceAccrochage);
  const paquetAvant = partie.rangPaquet;
  const jourAvant = partie.jourEnCours;
  if (caseVisee === null || !partie.poser(objet.identifiant, jourAvant, caseVisee.indiceCreneau)) {
    objet.renvoyer(tempsCourant);
    return;
  }
  postItsPoses.set(objet, { indiceJour: jourAvant, indiceCreneau: caseVisee.indiceCreneau });
  objet.deplacerVers(pupitre.positionPose(caseVisee.indiceCreneau), tempsCourant, pupitre.orientation);
  // Le post-it reste sur le pupitre, et son étiquette apparaît aussitôt sur le tableau mural de la semaine.
  const { activite } = postIts.find((postIt) => postIt.objet === objet);
  mur.afficherEtiquette(activite, jourAvant, caseVisee.indiceCreneau);
  const journeeFinie = partie.estTerminee || partie.jourEnCours !== jourAvant;
  if (journeeFinie) {
    envoyerJourneeAuMur(jourAvant);
  }
  if (partie.estTerminee) {
    indice.terminer();
    sons.jouerReussite();
  } else {
    indice.nouvelleEtape(tempsCourant);
    sons.jouerAccrochage();
    if (partie.rangPaquet !== paquetAvant) {
      if (journeeFinie) {
        // Le jour suivant arrive quand le pupitre est libre (boucle de rendu).
        paquetEnAttente = partie.rangPaquet;
      } else {
        amenerPaquet(partie.rangPaquet);
      }
    }
  }
  montrerJoursAuMur();
  afficherConsigne();
  afficherBoutons();
}

/** « Rejouer » : nouvelle semaine au hasard à l'étape suivante, ou « Ma semaine » à refaire. */
function rejouer() {
  if (!estMaSemaine()) {
    indiceEtape = nombreSuivant(indiceEtape, derniereEtape);
  }
  preparerPartie();
}

/** Retour à l'accueil (ou changement d'exercice, de semaine) : on repart de la première étape. */
function recommencer() {
  indiceEtape = 0;
  preparerPartie();
}

// Boutons sur la table : « Accueil » à gauche (toujours là) ; à droite, le
// bouton utile à ce moment (« J'ai retenu », « Un indice » ou « Rejouer »).
const boutonAccueil = new Bouton3D(CONFIG.bouton, {
  libelle: 'Accueil',
  dessinerIcone: dessinerMaison,
  surAppui: () => revenirAAccueil(),
});
const boutonRetenu = new Bouton3D(CONFIG.bouton, {
  libelle: 'J’ai retenu',
  dessinerIcone: dessinerLecture,
  surAppui: () => commencerPlacement(),
});
const boutonIndice = new Bouton3D(CONFIG.bouton, {
  libelle: 'Un indice',
  dessinerIcone: dessinerOeil,
  surAppui: () => indice.demander(),
});
const boutonRejouer = new Bouton3D(CONFIG.bouton, {
  libelle: 'Rejouer',
  dessinerIcone: dessinerLecture,
  surAppui: () => rejouer(),
});
const boutons = [boutonAccueil, boutonRetenu, boutonIndice, boutonRejouer];
for (const bouton of boutons) {
  const { x, z } = bouton === boutonAccueil ? planning.boutons.accueil : planning.boutons.action;
  bouton.objet3D.position.set(x, planning.table.hauteur + CONFIG.bouton.hauteur / 2, z);
  scene.add(bouton.objet3D);
}

/** Affiche, à droite, le seul bouton utile à ce moment de la partie. */
function afficherBoutons() {
  boutonRetenu.objet3D.visible = partie.phase === PHASES.memorisation;
  boutonIndice.objet3D.visible = partie.phase === PHASES.placement;
  boutonRejouer.objet3D.visible = partie.estTerminee;
}

/**
 * Retour à la page d'accueil : en VR, la session est fermée ; sans casque, le
 * mode souris est quitté. Une nouvelle partie se prépare ensuite
 * (écouteur « sessionend » ou retour du mode sans casque).
 */
function revenirAAccueil() {
  if (renderer.xr.isPresenting) {
    sessionXR.terminer();
  } else {
    modeSansCasque.desactiver();
  }
}

// Changer de niveau sur l'accueil prépare aussitôt la partie correspondante.
listeNiveaux.addEventListener('change', () => recommencer());
choixSemaine.addEventListener('change', () => recommencer());
preparerPartie();

// ─────────────────────── Entrées et session ──────────────────────

/**
 * Réactions aux pincements, partagées par les mains (VR) et la souris (sans casque).
 * @type {import('./entrees/mains.js').EcouteursPincement}
 */
const ecouteursPincement = {
  surDebutPincement: (cote, point, options) => {
    // Un pincement sur un bouton l'active ; ailleurs, il saisit un post-it.
    const boutonVise = boutons.find((bouton) => bouton.objet3D.visible && bouton.estVise(point));
    if (boutonVise) {
      boutonVise.appuyer(tempsCourant);
      sons.jouerSaisie();
    } else if (saisie.saisir(cote, point, options)) {
      sons.jouerSaisie();
    }
  },
  surFinPincement: (cote) => {
    const objet = saisie.relacher(cote);
    if (objet) {
      // Pendant son déplacement, le post-it ne peut pas être repris.
      saisie.retirerObjet(objet);
      surPostItLache(objet);
    }
  },
};

const mains = new Mains(
  renderer,
  scene,
  CONFIG.mains,
  () => new DetecteurPincement(CONFIG.mains.pincement),
  ecouteursPincement,
);

const souris = new Souris({
  canevas: renderer.domElement,
  camera,
  scene,
  objetsTenus: () => saisie.objetsTenus(),
  ecouteurs: ecouteursPincement,
  // Pas de plan de glissement : le post-it tenu suit la surface sous le curseur
  // (table, pupitre), à sa vraie distance.
  hauteurCible: () => null,
  reglages: CONFIG.souris,
});

const modeSansCasque = new ModeSansCasque({
  panneauAccueil: document.querySelector('.panneau'),
  barreAide: document.getElementById('barre-aide'),
  boutonEssayer: document.getElementById('bouton-souris'),
  boutonRetour: document.getElementById('bouton-retour'),
}, souris, () => recommencer());

const sessionXR = new SessionXR({
  renderer,
  bouton: document.getElementById('bouton-vr'),
  zoneMessage,
  reglages: CONFIG.session,
});
sessionXR.initialiser();

// Qualité adaptative : chaque lenteur persistante baisse la qualité d'un cran.
const surveillant = new SurveillantFluidite(CONFIG.qualite);
const baissesDeQualite = [
  () => {
    // Changer la résolution exige de libérer la carte d'ombres existante.
    soleil.shadow.mapSize.set(CONFIG.soleil.resolutionOmbreReduite, CONFIG.soleil.resolutionOmbreReduite);
    soleil.shadow.map?.dispose();
    soleil.shadow.map = null;
  },
  () => {
    soleil.castShadow = false;
  },
];

renderer.xr.addEventListener('sessionstart', () => {
  surveillant.reinitialiser();
  // En VR, ce sont les mains qui comptent : la souris est mise de côté.
  modeSansCasque.desactiver();
  // La partie commence vraiment maintenant (le délai de l'indice part d'ici).
  recommencer();
});
// Idem en entrant dans le mode souris.
document.getElementById('bouton-souris').addEventListener('click', () => recommencer());
// Retour à l'accueil après la VR : la prochaine partie repart de zéro.
renderer.xr.addEventListener('sessionend', () => recommencer());

// Boucle de rendu : `setAnimationLoop` est obligatoire en WebXR
// (elle suit la fréquence d'affichage du casque).
renderer.setAnimationLoop((temps) => {
  tempsCourant = temps;
  if (surveillant.enregistrerImage(temps) && baissesDeQualite.length > 0) {
    const baisserQualite = baissesDeQualite.shift();
    baisserQualite();
    console.info('[main] Affichage lent : qualité des ombres réduite.');
  }

  mains.mettreAJour();
  souris.mettreAJour();
  const pointsDePincement = new Map([...mains.pointsDePincement, ...souris.pointsDePincement]);
  saisie.mettreAJour(pointsDePincement);
  for (const bouton of boutons) {
    bouton.mettreAJour(pointsDePincement, temps);
  }
  for (const { objet } of postIts) {
    // Revenu dans la réserve : le post-it peut de nouveau être pris. Posé sur sa case, il y reste.
    if (objet.mettreAJour(temps) && partie.phase === PHASES.placement && !postItsPoses.has(objet)) {
      saisie.ajouterObjet(objet);
    }
  }
  // Envol des journées terminées ; le pupitre libéré, le jour suivant arrive dans la réserve.
  mur.mettreAJour(temps);
  if (paquetEnAttente !== null && !mur.envolEnCours) {
    amenerPaquet(paquetEnAttente);
    paquetEnAttente = null;
  }

  // Indice : la case du prochain post-it à poser, avec son nom (sur le pupitre, donc le jour en cours).
  const attendue = indice.estVisible(temps) ? partie.affectationAttendue : null;
  pupitre.montrerIndice(attendue && {
    indiceCreneau: attendue.indiceCreneau,
    texte: attendue.activite.texte,
  });

  renderer.render(scene, camera);
});
