# Mon planning (WebXR) — nom provisoire

Jeu de **mémoire** en réalité virtuelle pour des **personnes âgées** : assis,
on déplace des **post-it** (« Repas », « Lecture »…) sur un **planning
horaire** de la journée, dans le navigateur du **Meta Quest 3**, sans
installation.

> **État** : projet créé à partir du socle (`../socle`) le 2026-12-03. La
> démonstration du socle (blocs sur une table) est encore en place ; le jeu
> est en cours de conception (voir `CONTEXTE.md`, en local).

## Créer un nouveau jeu

```sh
cd /Users/nathalie/Documents/sites/virtuelle
cp -R socle mon-jeu
cd mon-jeu
git init -b main          # .gitignore est déjà prêt : le relire AVANT le premier commit
```

Puis, dans le nouveau dossier :

1. **Fichiers privés** : décider si `CLAUDE.md`, `CONTEXTE.md` et `CHANGELOG.md`
   restent hors du dépôt (c'est le réglage par défaut du `.gitignore`, utile
   pour un dépôt public). Décider **avant le premier commit**.
2. **Identité** : titre et textes de `index.html`, `manifest.webmanifest`
   (nom, description), `CONFIG.textes.descriptionApercu`,
   `CONFIG.ambiance.cleDernierePlace` (nom du jeu), titulaire de `LICENSE`.
3. **Contenu** : remplacer `src/jeu/` (démonstration) par le jeu, la section
   `demo` de `src/config.js`, et la partie « Démonstration » de `src/main.js`.
   Supprimer `tests/zoneTable.test.js` avec la démonstration.
4. **Décor** : garder la pièce « Lebombo » ou ajouter des places 360° dans
   `CONFIG.ambiance.places` (photo 4k + HDR 1k de Poly Haven). Avec plusieurs
   places, une est tirée au hasard à chaque chargement (`?place=<nom>` en
   impose une pour les réglages).
5. **Icônes** : remplacer les icônes provisoires de `ressources/icones/`
   (192, 512, 512 « maskable »), idéalement par un rendu du jeu.
6. **Documentation** : compléter `CONTEXTE.md` (objectif, décisions datées),
   ce `README.md` et `CHANGELOG.md`.

## Structure

```
index.html                 Page d'accueil : bouton VR, sons doux, « Essayer sans casque »
styles/accueil.css         Styles de la page (contraste ≥ 7:1)
manifest.webmanifest       Application web installable (nom, icônes, couleurs)
serveur.py                 Serveur local sans cache
vendor/three/              Three.js 0.186.1 (copie locale, licence MIT)
vendor/webxr-input-profiles/  Modèles 3D des mains (licence MIT)
ressources/environnements/ Pièce photographiée « Lebombo » (photo + HDR, Poly Haven, CC0)
ressources/icones/         Icônes provisoires (à remplacer)
ressources/modeles/        Modèles glTF du jeu (vide)
src/
  main.js                  Crée les modules et les relie (seul point d'assemblage)
  config.js                Tous les réglages ajustables
  coeur/scene.js           Scène, caméra, rendu « appareil photo », soleil voilé, lumière de secours
  coeur/ambiance.js        Décor photographié (photo projetée au sol + éclairage HDR)
  coeur/choixPlace.js      Logique pure : choix du décor (au hasard, jamais deux fois de suite)
  coeur/sessionXR.js       Démarrage et fin de la session WebXR
  coeur/qualiteAdaptative.js  Logique pure : baisse la qualité si l'affichage ralentit
  entrees/mains.js         Suivi et affichage des mains, signalement des pincements
  entrees/detecteurPincement.js  Logique pure du pincement (deux seuils anti-tremblement)
  entrees/souris.js        Souris à la place des mains (mode « Essayer sans casque »)
  interface/bouton3D.js    Bouton 3D générique (libellés longs sur deux lignes)
  interface/icones.js      Icônes dessinées (retour, œil, lecture, maison, tourner)
  interface/modeSansCasque.js  Bascule accueil ↔ mode souris (Échap pour revenir)
  interface/sons.js        Sons doux (Web Audio, sans fichier)
  objets/saisie.js         Saisie, déplacement et relâchement des objets
  objets/objetDeplacable.js  Objet saisissable : survol, déplacement en douceur, retour à sa place
  objets/mouvement.js      Logique pure : adoucissement, interpolation, distance d'accrochage
  objets/modeles3D.js      Chargement glTF (tentatives, textures vérifiées, éléments séparables)
  objets/ombreContact.js   Ombre douce au pied des objets
  jeu/demo.js              Démonstration : table et blocs (à remplacer)
  jeu/zoneTable.js         Démonstration, logique pure : un objet lâché est-il sur la table ?
tests/                     Tests des fonctions pures (node --test)
```

## Provenance des modules

Pour reporter une correction d'un jeu vers le socle (ou l'inverse), comparer
avec `diff` les fichiers indiqués.

| Fichier du socle | Repris de | Modifications |
|---|---|---|
| `serveur.py`, `LICENSE`, `vendor/` | identiques dans les deux jeux | — |
| `coeur/qualiteAdaptative.js`, `entrees/mains.js`, `entrees/detecteurPincement.js`, `interface/sons.js`, `interface/modeSansCasque.js` | identiques dans les deux jeux | — |
| `coeur/sessionXR.js` | `market` | — (contient `terminer()`, absent de `construction`) |
| `coeur/ambiance.js`, `coeur/choixPlace.js` | `market` | en-tête de `choixPlace.js` |
| `coeur/scene.js` | `market` | cible du soleil dans `CONFIG.soleil.cible` (au lieu de l'étal), description de l'aperçu en paramètre, soleil renvoyé (qualité adaptative) |
| `entrees/souris.js` | `market` | noms ignorés par le curseur dans `CONFIG.souris.nomsIgnores` (au lieu d'une liste en dur) |
| `interface/bouton3D.js`, `interface/icones.js` | `construction` | — (version la plus récente) |
| `objets/saisie.js` | `market/src/jeu/` | — |
| `objets/mouvement.js` | `market/src/jeu/` (ex `construction/…/accrochage.js`) | — |
| `objets/objetDeplacable.js` | `market/src/jeu/exemplaire.js` | classe renommée `ObjetDeplacable`, `identifiant` au lieu de `idArticle`, sans `estDansPanier` (propre au marché) |
| `objets/modeles3D.js`, `objets/ombreContact.js` | `market/src/marche/` | — |
| `index.html`, `styles/accueil.css`, `manifest.webmanifest` | `market` | textes génériques |
| tests | `market` | chemin de `mouvement.js` |

Les commentaires des modules repris tels quels parlent encore de « briques »
ou d'« articles » : ils ont été laissés identiques aux originaux, pour que
`diff` ne montre que les vraies différences.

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
