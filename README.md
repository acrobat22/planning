# Mon planning (WebXR) — nom provisoire

Jeu de **mémoire** en réalité virtuelle pour des **personnes âgées** : assis,
on place des **post-it** (« Repas », « Lecture »…) sur le **planning horaire**
de la journée, dans le navigateur du **Meta Quest 3**, sans installation.

- Un seul geste : le **pincement** (pouce + index) ; à l'ordinateur, la souris
  remplace la main (« Essayer sans casque »).
- Le planning est posé sur un **pupitre incliné**, tout est à portée de main
  en restant assis ; cinq cases : 8 h, 12 h, 15 h, 18 h, 20 h.
- Ni chrono ni échec : un post-it posé sur la mauvaise case retourne
  doucement devant soi, sans son d'erreur.

## Comment jouer

Deux exercices, au choix sur la page d'accueil :

| Exercice | Déroulé |
|---|---|
| **Placer** (découverte) | Le panneau donne une consigne à la fois, dans l'ordre des heures : « Placez « Repas » à 12 heures ». |
| **Retenir** (mémoire) | Le planning complet est montré, aussi longtemps que voulu. Après « J'ai retenu », les post-it reviennent mélangés devant soi : on les replace de mémoire. |

- **Un indice** : la bonne case s'entoure d'un contour épais et le nom de
  l'activité y apparaît. Il s'allume aussi de lui-même après 30 secondes sans
  post-it posé.
- Chaque journée réussie ajoute un post-it (3, puis 4, puis 5). « Accueil »
  ramène à la page d'accueil et repart de 3.
- **Quelle journée ?** « Ma journée » reprend la vraie journée de la personne
  (toujours la même, voir plus bas) ; « Au hasard » tire une nouvelle journée
  à chaque partie, en respectant les heures possibles de chaque activité
  (le repas à 12 h ou 20 h, la sieste à 15 h…). Le choix n'apparaît que s'il
  existe une journée personnelle.

## État d'avancement

| Étape | Contenu | État |
|---|---|---|
| 1 | Projet créé à partir du socle | ✅ |
| 2 | Niveaux « Placer » et « Retenir », indice, journées de plus en plus longues | ✅ à valider en casque |
| 2 bis | Petit déjeuner (case 8 h), heures possibles par activité, « Ma journée » | ✅ à valider en casque |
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
- `texte` : ce qui est écrit sur le post-it (court : il doit tenir sur une ligne).
- `couleur` : couleur claire au format `#rrggbb` (le texte noir doit garder un
  contraste d'au moins 7:1 : `node --test` le vérifie).
- `icone` : `tasse`, `assiette`, `livre`, `arbre`, `pilule`, `telephone` ou `lune`.
- `heures` (facultatif) : heures où l'activité peut tomber dans une journée au
  hasard, parmi 8, 12, 15, 18, 20 (toutes si absent).

Un fichier mal écrit est refusé avec un message qui désigne l'activité
fautive (affiché sur la page d'accueil). Les tests vérifient qu'une journée au
hasard peut toujours remplir les cinq cases.

## Ma journée (planning personnel)

La vraie journée de la personne, dans [donnees/ma-journee.json](donnees/ma-journee.json) :

```json
[
  { "activite": "petit-dejeuner", "heure": 8 },
  { "activite": "repas", "heure": 12 },
  { "activite": "sieste", "heure": 15 }
]
```

- `activite` : l'`id` d'une activité de `activites.json` (pour une activité
  propre à la personne, « Kiné » par exemple, l'ajouter d'abord dans
  `activites.json` avec une des icônes existantes).
- `heure` : 8, 12, 15, 18 ou 20 ; une seule activité par heure ; de 1 à 5 lignes.
- Les heures possibles ne s'appliquent pas ici : c'est la vraie journée qui compte.
- Sans ce fichier, seul le hasard est proposé. Une erreur d'écriture est
  expliquée sur la page d'accueil.

## Structure

```
index.html                 Page d'accueil : choix de l'exercice et de la journée, bouton VR, sons doux, « Essayer sans casque »
styles/accueil.css         Styles de la page (contraste ≥ 7:1)
manifest.webmanifest       Application web installable (nom, icônes, couleurs)
serveur.py                 Serveur local sans cache
donnees/activites.json     Activités des post-it (texte, couleur, icône, heures possibles)
donnees/ma-journee.json    Journée personnelle (facultative)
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
  jeu/tirage.js            Logique pure : planning au hasard (heures possibles), nombre maximal, mélange
  jeu/journee.js           Logique pure : validation de « Ma journée »
  jeu/partie.js            Logique pure : niveaux, phases, post-it posés, consigne attendue
  jeu/indice.js            Logique pure : quand montrer la bonne case
  jeu/disposition.js       Logique pure : pupitre, cases, réserve, case visée (portée testée)
  jeu/dessins.js           Icônes des activités et texte ajusté (canevas 2D)
  jeu/table.js             Table
  jeu/pupitre.js           Pupitre incliné : cases, heures, indice
  jeu/postIt.js            Post-it (papier coloré, icône, texte)
  jeu/panneau.js           Panneau des consignes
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

Joueur assis, tout à portée de main (0,55 à 0,65 m) ; un seul geste ; zone de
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
