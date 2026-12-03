/**
 * @file Point d'entrée : crée les modules et les relie entre eux.
 *
 * C'est le seul endroit qui connaît tous les modules (inversion des
 * dépendances) : chaque module reçoit ici ce dont il a besoin.
 *
 * Démonstration du socle : des blocs posés sur une table se prennent par
 * pincement (VR) ou à la souris (sans casque). Lâché au-dessus de la table, un
 * bloc s'y pose doucement ; ailleurs, il retourne à sa place. Un bouton
 * « Accueil » sur la table ramène à la page d'accueil.
 *
 * Pour un nouveau jeu : garder la partie « socle » ci-dessous, et remplacer
 * la partie « démonstration » (et le dossier `src/jeu/`).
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
import { Bouton3D } from './interface/bouton3D.js';
import { dessinerMaison } from './interface/icones.js';
import { ModeSansCasque } from './interface/modeSansCasque.js';
import { Sons } from './interface/sons.js';
import { construireTable, creerBlocs } from './jeu/demo.js';
import { estAuDessusDeLaTable } from './jeu/zoneTable.js';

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
let tempsCourant = 0;

const saisie = new GestionnaireSaisie(CONFIG.saisie);

// ───────────────────────── Démonstration ─────────────────────────
// À remplacer par le contenu du nouveau jeu.

scene.add(construireTable(CONFIG.demo.table));
const blocs = creerBlocs(CONFIG, scene);
for (const bloc of blocs) {
  saisie.ajouterObjet(bloc);
}

/**
 * Lâché au-dessus de la table, un bloc s'y pose doucement ; sinon, il
 * retourne à sa place d'origine.
 *
 * @param {import('./objets/objetDeplacable.js').ObjetDeplacable} bloc - Bloc qui vient d'être lâché.
 */
function surBlocLache(bloc) {
  const centre = new Box3().setFromObject(bloc.objet3D).getCenter(new Vector3());
  if (!estAuDessusDeLaTable(centre, CONFIG.demo.table)) {
    bloc.renvoyer(tempsCourant);
    return;
  }
  const appui = new Vector3(centre.x, CONFIG.demo.table.hauteur, centre.z);
  bloc.deplacerVers(bloc.positionPourPoserSur(appui), tempsCourant);
  sons.jouerAccrochage();
}

/** Remet les blocs à leur place d'origine (au retour à l'accueil). */
function remettreBlocsEnPlace() {
  for (const bloc of blocs) {
    bloc.renvoyer(tempsCourant);
  }
}

// Bouton « Accueil » posé sur la table : quitte la VR (ou le mode souris).
const boutonAccueil = new Bouton3D(CONFIG.bouton, {
  libelle: 'Accueil',
  dessinerIcone: dessinerMaison,
  surAppui: () => revenirAAccueil(),
});
const { positionBoutonAccueil, table } = CONFIG.demo;
boutonAccueil.objet3D.position.set(
  positionBoutonAccueil.x,
  table.hauteur + CONFIG.bouton.hauteur / 2,
  positionBoutonAccueil.z,
);
scene.add(boutonAccueil.objet3D);
const boutons = [boutonAccueil];

/**
 * Retour à la page d'accueil : en VR, la session est fermée ; sans casque, le
 * mode souris est quitté.
 */
function revenirAAccueil() {
  if (renderer.xr.isPresenting) {
    sessionXR.terminer();
  } else {
    modeSansCasque.desactiver();
  }
}

// ─────────────────────── Entrées et session ──────────────────────

/**
 * Réactions aux pincements, partagées par les mains (VR) et la souris (sans casque).
 * @type {import('./entrees/mains.js').EcouteursPincement}
 */
const ecouteursPincement = {
  surDebutPincement: (cote, point, options) => {
    // Un pincement sur un bouton l'active ; ailleurs, il saisit un objet.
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
      // Pendant son déplacement, l'objet ne peut pas être repris.
      saisie.retirerObjet(objet);
      surBlocLache(objet);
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
  // Pas de plan de glissement : l'objet tenu suit la surface sous le curseur.
  hauteurCible: () => null,
  reglages: CONFIG.souris,
});

const modeSansCasque = new ModeSansCasque({
  panneauAccueil: document.querySelector('.panneau'),
  barreAide: document.getElementById('barre-aide'),
  boutonEssayer: document.getElementById('bouton-souris'),
  boutonRetour: document.getElementById('bouton-retour'),
}, souris, () => remettreBlocsEnPlace());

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
});
// Retour à l'accueil après la VR : la scène repart de zéro.
renderer.xr.addEventListener('sessionend', () => remettreBlocsEnPlace());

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
  for (const bloc of blocs) {
    // Arrivé à destination : le bloc peut de nouveau être pris.
    if (bloc.mettreAJour(temps)) {
      saisie.ajouterObjet(bloc);
    }
  }
  renderer.render(scene, camera);
});
