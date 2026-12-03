/**
 * @file Réglages centralisés du jeu.
 *
 * Unités : mètres pour les distances, millisecondes pour les durées,
 * couleurs au format hexadécimal Three.js. Le joueur est assis à l'origine,
 * face à la zone de jeu (vers -z).
 *
 * Les sections communes (session, mains, saisie, sons, qualité…) viennent des
 * jeux « construction » et « market » ; la section `demo` est propre à la
 * démonstration du socle et sera remplacée par celle du nouveau jeu.
 */

export const CONFIG = Object.freeze({
  /** Textes de la page qui ne figurent pas dans `index.html`. */
  textes: Object.freeze({
    /** Description de l'aperçu 3D pour les lecteurs d'écran. */
    descriptionApercu: 'Aperçu de la scène : une table en bois dans une pièce lumineuse',
  }),

  /** Décor photographié tout autour (Poly Haven, CC0). */
  ambiance: Object.freeze({
    /**
     * Décors possibles : un est tiré au hasard à chaque chargement, jamais
     * deux fois de suite le même. `?place=<nom>` dans l'adresse en impose un
     * (pratique pour les réglages). Avec un seul décor, c'est toujours lui.
     *
     * - `hauteurPrise` : hauteur de l'appareil photo lors de la prise de vue
     *   (calage du sol : trop petite, la table s'enfonce ; trop grande, elle flotte).
     * - `rotation` : rotation du décor autour du joueur, en radians.
     */
    places: Object.freeze([
      Object.freeze({
        nom: 'lebombo',
        photoFond: './ressources/environnements/lebombo_4k.jpg',
        eclairageHdr: './ressources/environnements/lebombo_1k.hdr',
        hauteurPrise: 1.6,
        rotation: 2.2,
      }),
    ]),
    /** Clé du navigateur qui retient le dernier décor affiché (à renommer pour chaque jeu). */
    cleDernierePlace: 'planning.dernierePlace',
    /** Rayon approximatif du décor. */
    rayonPiece: 9,
    /** Intensité des reflets et de la lumière ambiante venant de la photo. */
    intensiteEnvironnement: 0.6,
    /** Couleur de secours si la photo ne se charge pas. */
    couleurSecours: 0xd8d2c8,
    /** Opacité des ombres projetées sur le sol de la photo. */
    opaciteOmbreSol: 0.35,
  }),

  /** Lumière principale : ombres douces sur la zone de jeu. */
  soleil: Object.freeze({
    couleur: 0xfff4e6,
    intensite: 1.4,
    position: Object.freeze({ x: -1.5, y: 4, z: 2 }),
    /** Point visé : centre de la zone de jeu (les ombres y sont les plus fines). */
    cible: Object.freeze({ x: 0, y: 0.72, z: -0.45 }),
    resolutionOmbre: 1024,
    /** Résolution après une première baisse de qualité (affichage lent). */
    resolutionOmbreReduite: 512,
    flouOmbre: 4,
    etendueOmbre: 1.5,
  }),

  /** Lumière d'ambiance de secours (ciel et sol), en plus de la photo du décor. */
  ciel: Object.freeze({
    couleurHaut: 0xdfe8f0,
    couleurBas: 0x8a7f72,
    intensite: 0.5,
  }),

  /**
   * Caméra de l'aperçu et du mode sans casque (en VR, c'est le casque qui
   * fournit la position et le regard).
   */
  camera: Object.freeze({
    position: Object.freeze({ x: 0, y: 1.3, z: 0.35 }),
    visee: Object.freeze({ x: 0, y: 0.72, z: -0.45 }),
    champDeVision: 60,
  }),

  mains: Object.freeze({
    /** « mesh » : mains réalistes, modèles copiés localement (licence MIT). */
    profilAffichage: 'mesh',
    cheminModeles: './vendor/webxr-input-profiles/generic-hand/',
    /**
     * Seuils de pincement (distance pouce–index), plus tolérants que ceux de
     * Three.js (1,5 cm / 2,5 cm). L'écart entre les deux absorbe les tremblements.
     */
    pincement: Object.freeze({
      seuilFermeture: 0.025,
      seuilOuverture: 0.04,
    }),
  }),

  sons: Object.freeze({
    /**
     * Volume général (0 à 1). Crête mesurée vers -7 dB : audible sur les
     * haut-parleurs d'un portable comme dans le casque, sans saturer.
     */
    volume: 0.85,
  }),

  /** Mode « Essayer sans casque » : la souris remplace la main. */
  souris: Object.freeze({
    /** Pendant une prise, l'objet survole la surface visée à cette hauteur. */
    hauteurLevee: 0.06,
    /** Noms des objets que le curseur traverse (décor, ombres, aides visuelles). */
    nomsIgnores: Object.freeze(['piece', 'sol-ombres', 'ombre-contact']),
  }),

  saisie: Object.freeze({
    /**
     * Distance maximale entre le point de pincement et la surface d'un objet
     * pour pouvoir le saisir : zone volontairement généreuse.
     */
    rayonSaisie: 0.06,
    /** Grossissement d'un objet que la main peut prendre (retour de survol). */
    grossissementSurvol: 1.12,
    /** Durée d'un déplacement en douceur (retour à sa place, pose), en ms. */
    dureeRetour: 700,
    /** Hauteur de l'arc décrit pendant le déplacement, en m. */
    hauteurArcRetour: 0.08,
  }),

  /** Boutons 3D posés dans la scène (dimensions communes). */
  bouton: Object.freeze({
    largeur: 0.24,
    profondeur: 0.12,
    hauteur: 0.03,
    /** Inclinaison vers le joueur, en radians (environ 20°). */
    inclinaison: 0.35,
    /** Marge autour du bouton dans laquelle un pincement l'active. */
    margeVisee: 0.03,
    /** Enfoncement visuel lors de l'appui, et sa durée. */
    enfoncement: 0.008,
    dureeAppui: 180,
  }),

  /** Ombre douce au pied des objets posés. */
  ombreContact: Object.freeze({
    /** Débord de l'ombre autour de l'objet (1 = taille exacte). */
    debord: 1.35,
    opacite: 0.7,
  }),

  /** Dossier des modèles glTF (voir `src/objets/modeles3D.js`). */
  dossierModeles: './ressources/modeles/',

  session: Object.freeze({
    mode: 'immersive-vr',
    typeReferentiel: 'local-floor',
    fonctionnalitesRequises: Object.freeze(['local-floor']),
    /** Optionnel : la session démarre même si le suivi des mains est désactivé. */
    fonctionnalitesOptionnelles: Object.freeze(['hand-tracking']),
  }),

  /** Qualité adaptative (voir `src/coeur/qualiteAdaptative.js`). */
  qualite: Object.freeze({
    imagesAIgnorer: 120,
    imagesParMesure: 90,
    seuilMoyenMs: 18,
    ecartMaximalMs: 120,
  }),

  /**
   * Démonstration du socle : une table à portée de main du joueur assis et
   * quelques blocs à déplacer. À remplacer par les réglages du nouveau jeu.
   */
  demo: Object.freeze({
    table: Object.freeze({
      largeur: 1.0,
      profondeur: 0.6,
      hauteur: 0.72,
      epaisseurPlateau: 0.04,
      /** Centre de la table (z négatif : devant le joueur). */
      centreZ: -0.45,
      couleur: 0xb08a5e,
    }),
    /** Blocs posés sur la table : position (x, z) et couleur pastel. */
    blocs: Object.freeze([
      Object.freeze({ x: -0.22, z: -0.35, couleur: 0xe8907e }),
      Object.freeze({ x: 0, z: -0.3, couleur: 0x9cc9a8 }),
      Object.freeze({ x: 0.22, z: -0.35, couleur: 0x8fb4e3 }),
    ]),
    /** Côté d'un bloc, en m. */
    tailleBloc: 0.07,
    /** Position du bouton « Accueil » sur la table (fond, à droite). */
    positionBoutonAccueil: Object.freeze({ x: 0.32, z: -0.62 }),
  }),
});
