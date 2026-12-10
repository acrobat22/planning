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
    descriptionApercu: 'Aperçu de la scène : le tableau incliné de la semaine et des post-it sur une table, dans une pièce lumineuse',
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
    // Un peu en retrait de la chaise : on voit d'un seul regard la réserve, le pupitre et le tableau mural.
    position: Object.freeze({ x: 0, y: 1.3, z: 0.35 }),
    visee: Object.freeze({ x: 0, y: 0.66, z: -1.6 }),
    champDeVision: 76,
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
   * Le jeu : le planning de la semaine sur un tableau incliné, des post-it à
   * y placer. Tout est à portée de main du joueur assis (vérifié par
   * `tests/disposition.test.js`).
   */
  planning: Object.freeze({
    /** Jours de la semaine, colonnes du tableau de gauche à droite (l'identifiant sert dans « Ma semaine »). */
    jours: Object.freeze([
      Object.freeze({ id: 'lundi', nom: 'Lundi' }),
      Object.freeze({ id: 'mardi', nom: 'Mardi' }),
      Object.freeze({ id: 'mercredi', nom: 'Mercredi' }),
      Object.freeze({ id: 'jeudi', nom: 'Jeudi' }),
      Object.freeze({ id: 'vendredi', nom: 'Vendredi' }),
      Object.freeze({ id: 'samedi', nom: 'Samedi', weekEnd: true }),
      Object.freeze({ id: 'dimanche', nom: 'Dimanche', weekEnd: true }),
    ]),
    /**
     * Heures de la journée, de 8 h à 21 h (une plage par heure). Le pupitre
     * n'en montre qu'une journée à la fois, en deux rangées de sept (matin,
     * puis après-midi et soir) ; le tableau mural montre toute la semaine.
     * Avec les 4 lignes de l'ancien tableau de la semaine, une cinquième
     * aurait obligé à lever les bras au-dessus de l'épaule.
     */
    creneaux: Object.freeze([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]),
    /** Fichier des activités (modifiable sans toucher au code). */
    fichierActivites: './donnees/activites.json',
    /** Semaine personnelle fixe (« Ma semaine ») ; facultative : sans elle, seul le hasard est proposé. */
    fichierSemaine: './donnees/ma-semaine.json',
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
     * Pupitre de la journée, incliné comme un chevalet et posé sur la table :
     * les heures d'un seul jour, en rangées de `casesParRangee` cases, chaque
     * rangée surmontée de ses heures écrites. La consigne est écrite en haut
     * du pupitre. Très incliné plutôt que vertical : la rangée du haut reste
     * sous l'épaule.
     */
    pupitre: Object.freeze({
      /** Inclinaison par rapport à l'horizontale (environ 55°). */
      angle: 0.96,
      /** Bord avant, posé sur la table. */
      avantZ: -0.28,
      /** Épaisseur de la planche. */
      epaisseur: 0.015,
      /** Cases : côté et écart entre elles. */
      tailleCase: 0.105,
      ecartCases: 0.012,
      /** Cases par rangée : 7, donc deux rangées pour les 14 heures (8 h à 14 h, 15 h à 21 h). */
      casesParRangee: 7,
      /** Bande des heures écrites, au-dessus de chaque rangée de cases. */
      hauteurBandeHeures: 0.035,
      /** Bande sous la dernière rangée, et au-dessus de la consigne. */
      margeBas: 0.02,
      margeHaut: 0.01,
      /** Consigne (texte clair sur fond sombre), en haut du pupitre. */
      hauteurEnTete: 0.09,
      /** Marge latérale de la planche. */
      marge: 0.012,
      couleur: 0xf2f0eb,
    }),

    /**
     * Tableau mural de la semaine, debout derrière le pupitre : seulement à
     * regarder (on n'y pose rien), il peut donc être hors de portée de main.
     * Une colonne par jour, une ligne par heure, heures écrites à gauche et à
     * droite. Il commence au-dessus du bord haut du pupitre vu depuis la
     * chaise (vérifié par `tests/disposition.test.js`).
     */
    mur: Object.freeze({
      /** Surface du tableau (z négatif : devant le joueur). */
      z: -1.6,
      /** Hauteur du bord bas du tableau (au-dessus du pupitre vu par des yeux à 1,15 m). */
      bas: 0.95,
      /** Cases : une étiquette par case, plus large que haute. */
      largeurCase: 0.21,
      hauteurCase: 0.052,
      ecart: 0.006,
      /** Colonnes des heures (à gauche et à droite) et bande des noms des jours. */
      largeurHeures: 0.12,
      hauteurEnTete: 0.07,
      /** Marge tout autour, à l'intérieur du cadre. */
      marge: 0.02,
      couleur: 0xf2f0eb,
      couleurCadre: 0x8a6a45,
      /** Durée de l'envol des post-it d'une journée terminée vers le tableau (lent, en ms). */
      dureeEnvol: 1800,
    }),

    /** Post-it un peu plus grands que nature (7,6 cm), mais plus petits que les cases. */
    postIt: Object.freeze({
      taille: 0.09,
      epaisseur: 0.003,
    }),

    /** Réserve : une rangée de post-it à plat sur la table, devant le tableau. */
    reserve: Object.freeze({
      z: -0.215,
      pas: 0.11,
      /** Post-it à la fois dans la réserve : taille d'un paquet (au-delà, la rangée touche les boutons). */
      maximum: 7,
    }),

    partie: Object.freeze({
      /**
       * Étapes au hasard, de la plus facile à la plus longue : on passe à la
       * suivante après chaque réussite. D'abord un seul jour, puis deux, trois,
       * enfin toute la semaine (au plus `reserve.maximum` post-it).
       */
      etapes: Object.freeze([
        Object.freeze({ jours: 1, postIts: 3 }),
        Object.freeze({ jours: 1, postIts: 4 }),
        Object.freeze({ jours: 2, postIts: 5 }),
        Object.freeze({ jours: 3, postIts: 6 }),
        Object.freeze({ jours: 7, postIts: 7 }),
      ]),
      /** Distance entre le centre d'un post-it lâché et celui d'une case pour qu'il s'y colle (généreuse). */
      distanceAccrochage: 0.075,
    }),

    indice: Object.freeze({
      /** Sans post-it posé pendant ce délai, la bonne case est montrée d'elle-même (ms). */
      delaiCoupDePouce: 30000,
    }),

    /** Boutons posés sur la table, de part et d'autre de la réserve, devant le tableau. */
    boutons: Object.freeze({
      accueil: Object.freeze({ x: -0.52, z: -0.21 }),
      action: Object.freeze({ x: 0.52, z: -0.21 }),
    }),
  }),
});
