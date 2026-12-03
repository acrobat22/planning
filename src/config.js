/**
 * @file Réglages centralisés du jeu.
 *
 * Unités : mètres pour les distances, millisecondes pour les durées,
 * couleurs au format hexadécimal Three.js. Le joueur est assis à l'origine,
 * face à la zone de jeu (vers -z).
 *
 * Les sections communes (session, mains, saisie, sons, qualité…) viennent des
 * jeux « construction » et « market » (via le socle) ; la section `planning`
 * est propre à ce jeu.
 */

export const CONFIG = Object.freeze({
  /** Textes de la page qui ne figurent pas dans `index.html`. */
  textes: Object.freeze({
    /** Description de l'aperçu 3D pour les lecteurs d'écran. */
    descriptionApercu: 'Aperçu de la scène : un planning de la journée et des post-it sur une table, dans une pièce lumineuse',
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
    position: Object.freeze({ x: 0, y: 1.6, z: 0.18 }),
    visee: Object.freeze({ x: 0, y: 0.7, z: -0.36 }),
    champDeVision: 66,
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
   * Le jeu : un planning de la journée sur un pupitre incliné, des post-it à
   * y placer. Tout est à portée de main du joueur assis (vérifié par
   * `tests/disposition.test.js`).
   */
  planning: Object.freeze({
    /** Heures des cases du planning, de gauche à droite. */
    creneaux: Object.freeze([8, 12, 15, 18, 20]),
    /** Fichier des activités (modifiable sans toucher au code). */
    fichierActivites: './donnees/activites.json',
    /** Journée personnelle fixe (« Ma journée ») ; facultative : sans elle, seul le hasard est proposé. */
    fichierJournee: './donnees/ma-journee.json',
    /** Couleur du texte des post-it et des étiquettes (contraste ≥ 7:1 vérifié par les tests). */
    couleurTexte: '#1a1a1a',

    table: Object.freeze({
      largeur: 1.3,
      profondeur: 0.6,
      hauteur: 0.72,
      epaisseurPlateau: 0.04,
      /** Centre de la table (z négatif : devant le joueur). */
      centreZ: -0.45,
      couleur: 0xb08a5e,
    }),

    /**
     * Pupitre incliné posé sur la table : il porte une rangée de cases (une
     * par heure), avec l'heure écrite au-dessus de chaque case. Incliné plutôt
     * que vertical : les bras restent bas.
     */
    pupitre: Object.freeze({
      /** Inclinaison par rapport à l'horizontale (environ 34°). */
      angle: 0.6,
      /** Bord avant, posé sur la table. */
      avantZ: -0.31,
      /** Longueur le long de la pente, et épaisseur de la planche. */
      longueurPente: 0.3,
      epaisseur: 0.015,
      /** Cases : taille, écart entre elles, distance de leur centre au bord avant. */
      largeurCreneau: 0.14,
      hauteurCreneau: 0.15,
      ecartCreneaux: 0.02,
      distanceCreneau: 0.11,
      /** Étiquettes des heures, au-dessus des cases. */
      distanceEtiquette: 0.235,
      hauteurEtiquette: 0.06,
      /** Marge de la planche autour des cases. */
      marge: 0.03,
      couleur: 0xf2f0eb,
    }),

    /** Post-it un peu plus grands que nature (7,6 cm), pour un texte très gros. */
    postIt: Object.freeze({
      taille: 0.12,
      epaisseur: 0.003,
    }),

    /** Réserve : une rangée de post-it à plat sur la table, devant le pupitre. */
    reserve: Object.freeze({
      z: -0.22,
      pas: 0.14,
    }),

    /** Panneau des consignes, au-dessus du pupitre (texte clair sur fond sombre). */
    panneau: Object.freeze({
      largeur: 0.72,
      hauteur: 0.2,
      position: Object.freeze({ x: 0, y: 1.12, z: -0.66 }),
      /** Inclinaison vers le haut (vers les yeux du joueur), en radians. */
      inclinaison: -0.2,
    }),

    partie: Object.freeze({
      /** Post-it de la première partie ; un de plus après chaque réussite, jusqu'au nombre de cases. */
      nombreDepart: 3,
      /** Distance entre le centre d'un post-it lâché et celui d'une case pour qu'il s'y colle (généreuse). */
      distanceAccrochage: 0.09,
    }),

    indice: Object.freeze({
      /** Sans post-it posé pendant ce délai, la bonne case est montrée d'elle-même (ms). */
      delaiCoupDePouce: 30000,
    }),

    /** Boutons posés sur la table, de part et d'autre de la réserve. */
    boutons: Object.freeze({
      accueil: Object.freeze({ x: -0.52, z: -0.24 }),
      action: Object.freeze({ x: 0.52, z: -0.24 }),
    }),
  }),
});
