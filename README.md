# Mon planning (WebXR) — nom provisoire

Jeu de **mémoire** en réalité virtuelle pour des **personnes âgées** : assis,
on place des **post-it** (« Repas », « Lecture »…) sur le **planning de la
semaine**, de 8 h à 21 h, dans le navigateur du **Meta Quest 3**, sans
installation.

- Un seul geste : le **pincement** (pouce + index) ; à l'ordinateur, la souris
  remplace la main (« Essayer sans casque »).
- Devant soi, le **pupitre de la journée**, incliné (environ 55°, comme un
  chevalet) : les 14 heures d'un seul jour, en deux rangées de sept cases
  (8 h à 14 h en haut, 15 h à 21 h en dessous), l'heure écrite au-dessus de
  chaque case, la consigne en haut. Tout est à portée de main en restant
  assis, et la rangée du haut reste sous l'épaule (vérifié par les tests).
- Derrière la table, le **tableau mural de la semaine** : une colonne par
  jour, du lundi au dimanche, une ligne par heure. On ne fait que le
  regarder (il n'a pas besoin d'être à portée de main) ; il se voit en entier
  au-dessus du pupitre, sans trop lever la tête (vérifié par les tests).
- Dès qu'un post-it est posé à la bonne place, son **étiquette apparaît
  aussitôt** sur le tableau mural. Quand la journée est finie, ses post-it
  **s'envolent lentement** se fondre dans leur étiquette ; le pupitre passe
  au jour suivant.
- Aides à la lecture : jours écrits en entier, heures rappelées à gauche et à
  droite du tableau mural, lignes alternées (clair / un peu plus foncé), jour
  en cours entouré d'un contour épais, jours de la partie en gras, week-end
  hachuré ; la consigne nomme toujours le jour.
- Ni chrono ni échec : un post-it posé sur la mauvaise case retourne
  doucement devant soi, sans son d'erreur.

## Comment jouer

Deux exercices, au choix sur la page d'accueil :

| Exercice | Déroulé |
|---|---|
| **Placer** (découverte) | Le panneau donne une consigne à la fois, jour par jour dans l'ordre des heures : « Mardi, 12 heures : placez « Repas ». » |
| **Retenir** (mémoire) | Le planning complet est montré sur le tableau mural, aussi longtemps que voulu. Après « J'ai retenu », le tableau se vide et les post-it arrivent devant soi, jour par jour : on les replace de mémoire sur le pupitre. |

- **Un indice** : la bonne case s'entoure d'un contour épais et le nom de
  l'activité y apparaît. Il s'allume aussi de lui-même après 30 secondes sans
  post-it posé.
- Chaque partie réussie passe à l'étape suivante : un jour et 3 post-it, un
  jour et 4, deux jours et 5, trois jours et 6, enfin toute la semaine et 7
  (réglable : `planning.partie.etapes` dans `src/config.js`). Les jours tirés
  se suivent. « Accueil » ramène à la page d'accueil et repart du début.
- **Quelle semaine ?** « Ma semaine » reprend la vraie semaine de la personne
  (toujours la même, voir plus bas) ; « Au hasard » tire un nouveau planning
  à chaque partie, en respectant les heures possibles de chaque activité
  (le repas à 12, 13, 19 ou 20 h, la sieste à 14 ou 15 h…), une activité au
  plus une fois par jour. Le choix n'apparaît que s'il existe une semaine personnelle.
- **Réserve par paquets** : la réserve reçoit les post-it **un jour à la
  fois** (celui du pupitre), 7 au plus devant soi. Quand ils sont tous posés,
  les suivants descendent doucement sur la table ; ceux du jour suivant
  arrivent après l'envol de la journée vers le tableau mural.

## État d'avancement

| Étape | Contenu | État |
|---|---|---|
| 1 | Projet créé à partir du socle | ✅ |
| 2 | Niveaux « Placer » et « Retenir », indice, journées de plus en plus longues | ✅ à valider en casque |
| 2 bis | Petit déjeuner (case 8 h), heures possibles par activité, « Ma journée » | ✅ à valider en casque |
| 2 ter | Tableau de la semaine (7 jours × 4 moments), progression par jours, « Ma semaine » | ✅ à vérifier dans Chrome et en casque |
| 2 quater | Plages de 8 h à 21 h : pupitre d'une journée, tableau mural de la semaine, envol des journées | ✅ vérifié dans Chrome, à valider en casque |
| 3 | Niveau « Se souvenir » (questions sur le planning) | à faire |

## Modifier les activités

Les activités sont dans [donnees/activites.json](donnees/activites.json),
modifiable sans toucher au code :

```json
[
  { "id": "repas", "texte": "Repas", "couleur": "#ffe27a", "icone": "assiette", "heures": [12, 20] }
]
```

- `id` : mot en minuscules, sans espace ni accent, unique.
- `texte` : ce qui est écrit sur le post-it (court ; un texte long de deux mots
  ou plus, « Petit déjeuner », passe sur deux lignes).
- `couleur` : couleur claire au format `#rrggbb` (le texte noir doit garder un
  contraste d'au moins 7:1 : `node --test` le vérifie).
- `icone` : `tasse`, `assiette`, `livre`, `arbre`, `pilule`, `telephone`, `lune`,
  `micro` (conférence), `de` (jeux de société) ou `clap` (film).
- `heures` (facultatif) : heures où l'activité peut tomber dans un planning au
  hasard, de 8 à 21 (toutes si absent).

Un fichier mal écrit est refusé avec un message qui désigne l'activité
fautive (affiché sur la page d'accueil). Les tests vérifient que toutes les
activités tiennent dans une même journée, que chaque heure peut recevoir une
activité, et que chaque étape de la progression est possible.

## Ma semaine (planning personnel)

La vraie semaine de la personne, dans [donnees/ma-semaine.json](donnees/ma-semaine.json) :

```json
[
  { "jour": "lundi", "heure": 8, "activite": "medicaments" },
  { "jour": "mardi", "heure": 15, "activite": "promenade" },
  { "jour": "dimanche", "heure": 12, "activite": "repas" }
]
```

- `jour` : `lundi`, `mardi`, `mercredi`, `jeudi`, `vendredi`, `samedi` ou `dimanche`.

- `activite` : l'`id` d'une activité de `activites.json` (pour une activité
  propre à la personne, « Kiné » par exemple, l'ajouter d'abord dans
  `activites.json` avec une des icônes existantes).
- `heure` : de 8 à 21 ; une seule activité par case (jour et heure) ;
  une même activité peut revenir plusieurs fois.
- Autant de lignes que voulu, jusqu'à remplir les 98 cases : la réserve
  reçoit un jour à la fois, par paquets de 7 au plus.
- Les heures possibles ne s'appliquent pas ici : c'est la vraie semaine qui compte.
- Sans ce fichier, seul le hasard est proposé. Une erreur d'écriture est
  expliquée sur la page d'accueil.

## Structure

```
index.html                 Page d'accueil : choix de l'exercice et de la semaine, bouton VR, sons doux, « Essayer sans casque »
styles/accueil.css         Styles de la page (contraste ≥ 7:1)
manifest.webmanifest       Application web installable (nom, icônes, couleurs)
serveur.py                 Serveur local sans cache
donnees/activites.json     Activités des post-it (texte, couleur, icône, heures possibles)
donnees/ma-semaine.json    Semaine personnelle (facultative)
vendor/three/              Three.js 0.186.1 (copie locale, licence MIT)
vendor/webxr-input-profiles/  Modèles 3D des mains (licence MIT)
ressources/environnements/ Pièce photographiée « Lebombo » (photo + HDR, Poly Haven, CC0)
ressources/icones/         Icônes provisoires (à remplacer)
src/
  main.js                  Crée les modules et les relie (seul point d'assemblage)
  config.js                Tous les réglages ajustables (section `planning` pour le jeu)
  coeur/                   Scène, décor, session WebXR, qualité adaptative (socle)
  entrees/                 Mains, détecteur de pincement, souris (socle)
  interface/               Boutons 3D, icônes, sons, mode sans casque (socle)
  objets/                  Saisie, objet déplaçable, mouvements, chargement glTF (socle)
  jeu/activites.js         Logique pure : validation du fichier des activités, contraste
  jeu/tirage.js            Logique pure : journée et semaine au hasard (heures possibles), nombre maximal, mélange
  jeu/semaine.js           Logique pure : validation de « Ma semaine »
  jeu/partie.js            Logique pure : niveaux, phases, cases remplies, paquets jour par jour, jour en cours, consigne attendue
  jeu/indice.js            Logique pure : quand montrer la bonne case
  jeu/disposition.js       Logique pure : grille du pupitre (une journée), repère du tableau mural, réserve, case visée (portée, hauteur et vue testées)
  jeu/dessins.js           Icônes des activités, texte ajusté, découpe sur deux lignes (canevas 2D)
  jeu/table.js             Table
  jeu/pupitre.js           Pupitre incliné de la journée : cases, heures écrites, place de la consigne, indice
  jeu/mur.js               Tableau mural de la semaine : grille, jour en cours, étiquettes, envol des journées
  jeu/postIt.js            Post-it (papier coloré, icône, texte)
  jeu/panneau.js           Panneau des consignes (posé en haut du pupitre)
tests/                     Tests des fonctions pures (node --test)
```

## Modules repris du socle

Les dossiers `coeur/`, `entrees/`, `interface/` et `objets/` viennent du socle
(`../socle`, version 0.1.0 ; voir son README, « Provenance des modules »).
Une seule modification, à reporter dans le socle si elle sert à d'autres jeux :

- `objets/objetDeplacable.js` : `deplacerVers()` accepte une orientation
  d'arrivée (post-it collé sur le pupitre incliné) et `definirOrigine()`
  change la place de retour (réserve remélangée au niveau « Retenir »).

## Lancer le projet en local

Les modules JavaScript ne se chargent pas en ouvrant le fichier directement
(`file://`) : il faut un petit serveur local. Python 3 suffit :

```sh
python3 serveur.py          # port 8000 (ou : python3 serveur.py 8080)
```

Ouvrir ensuite <http://localhost:8000>, puis **« Essayer sans casque »** : la
souris remplace la main (cliquer, glisser, relâcher ; `Échap` pour revenir).

### Tester sur le Meta Quest 3 (câble USB)

D'après la [documentation de Meta](https://developers.meta.com/horizon/documentation/web/browser-remote-debugging/) :

1. Activer le mode développeur du casque et installer `adb` (*Android Platform Tools*).
2. Brancher le casque, vérifier qu'il apparaît avec `adb devices`.
3. `adb reverse tcp:8000 tcp:8000`, puis ouvrir <http://localhost:8000> dans le navigateur du casque.

Le **suivi des mains** doit être activé dans les réglages du Quest. WebXR
exige une adresse sécurisée : `localhost` ou HTTPS.

### Émulateur

L'extension **Immersive Web Emulator** (Meta, Chrome ou Edge) permet de
vérifier l'entrée en VR sans casque ; l'émulation des mains y reste limitée.

## Publier et installer

- **GitHub Pages** : *Settings → Pages*, branche `main`, dossier racine. Le
  fichier `.nojekyll` fait servir tous les fichiers tels quels.
- **APK (facultatif)** : avec `@meta-quest/bubblewrap-cli` (Node.js 18+,
  JDK 17), mode *immersive*. La vérification Digital Asset Links impose un
  `assetlinks.json` à la **racine du domaine** : ajouter l'empreinte de la clé
  du nouveau jeu au fichier du dépôt `acrobat22.github.io`, commun à tous les
  jeux. Procédure détaillée : README de `construction` ou de `market`.

## Tests

```sh
node --test
```

Aucun paquet à installer : seules les fonctions pures (sans Three.js) sont
testées.

## Règles d'accessibilité à garder

Joueur assis, tout ce qu'on touche à portée de main (0,65 m au plus), rangée
la plus haute à 8 cm au plus au-dessus de l'épaule ; ce qu'on ne fait que
regarder (tableau mural) visible en entier au-dessus du pupitre, sans lever
la tête de plus de 25° ni la tourner de plus de 30° ; un seul geste ; zone de
saisie généreuse ; pas de chrono, pas d'échec, pas de son d'erreur ; texte
très gros, contraste ≥ 7:1 ; information jamais portée par la couleur seule ;
animations lentes, sans clignotement ; sons doux désactivables.

## Licences

- Code : [MIT](LICENSE).
- Three.js : MIT, voir [vendor/three/LICENSE](vendor/three/LICENSE).
- Modèles des mains (`@webxr-input-profiles/assets` 1.0.20) : MIT, voir
  [vendor/webxr-input-profiles/LICENSE.md](vendor/webxr-input-profiles/LICENSE.md).
- Pièce « Lebombo » (Greg Zaal) : [Poly Haven](https://polyhaven.com/license),
  CC0 (domaine public), photo réduite en 4096 × 2048 pour la mémoire du casque.
