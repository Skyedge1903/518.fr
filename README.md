# 518 — Computational Frontier

## Aperçu local

[Ouvrir 518](http://127.0.0.1:5180/). L’accueil est unique. Galaxy et Metal sont deux scènes du même observatoire. Le pointeur modifie le point de vue. La scène change toutes les six secondes de visibilité. La pause interrompt le calcul et le cycle.

Depuis PowerShell à la racine du projet, avec l’environnement existant, lancer la préversion actualisée automatiquement avec cette commande.

```powershell
.venv/Scripts/python -m flask --app main run --port 5180 --reload
```

Le lanceur LANCER-WINDOWS.bat permet aussi un démarrage classique avec installation des dépendances Python. Sur un nouvel environnement, installer requirements.txt. Le site fonctionne sans compilation JavaScript ni installation de Node. Pour Docker, le point d’entrée reste main:app.

## Diagnostic du 18 décembre 2026

Le [dépôt dd0e59b](https://github.com/Skyedge1903/518.fr/tree/dd0e59b) et [518.fr](https://518.fr/) présentent sept documents embarqués à l’accueil. Les animations accompagnent directement les destinations. La version du Bureau reprend le violet #623ce8, Roboto Mono, la grille, le titre en contour, le ruban et la mascotte. À 1440 × 900 le premier cadre sous les rubriques commençait à 2105 px. Plusieurs scènes prévues pour 450 ou 500 px étaient coupées dans les cadres de 300 px.

L’accueil associe le globe à Services, A* à Algorithmie, les fluides à Articles, la spirale à Simulations et l’automate à Économie. Les portes restent des vignettes jusqu’au survol par la souris. Au toucher et au clavier, le bouton d’agrandissement ouvre une scène à la demande. Les flèches permettent de parcourir les expériences et Échap ferme la fenêtre.

## Organisation

- main.py sert les six pages responsive et les ressources publiques. Le navigateur se recharge en mode Flask --reload.
- templates/base.html assemble les éléments communs. Les textes des rubriques restent dans leurs gabarits. templates/showcase.html présente les projets d’Algorithmie, de Simulations et d’Économie.
- projects.json contient les titres, descriptions, liens, catégories et identifiants de scènes des 25 projets. L’ordre des entrées définit l’ordre de lecture. Le champ live signale un site dédié sous 518.fr et ne vérifie pas sa disponibilité. Chaque slug ouvre directement sa fiche, par exemple [RoboticHand](http://127.0.0.1:5180/pages/algorithmie.html#robotichand).
- scenes.json contient la sélection du lecteur par page. Les fichiers de simulation et les vignettes portent le même identifiant dans desktop/experiments et desktop/images. Les anciennes expériences de caméra, de pendule et de gravitation N-body ne sont plus au catalogue. La présentation de Janus conserve ses liens.
- desktop/styles/sky.js partage un contexte WebGL entre horizon.js et metal.js. Le premier intègre une trajectoire lumineuse simplifiée, avec un disque de matière et des couleurs stylisées. Le second contient le fragment shader de la première refonte, conservé à l’identique. Deux images fixes prennent le relais en l’absence de WebGL.
- desktop/styles/catalog.js pilote la sélection, la pagination, les filtres et le défilement tactile. lab.js organise le lecteur et le ruban. Chaque scène utilise un seul facteur d’échelle pour les deux axes. Les cadres hors champ sont démontés. Le mouvement réduit laisse les simulations au lancement manuel.
- desktop/experiments/hand.js articule le maillage hand.stl extrait de la version originale. thumb.bin indique les sommets du pouce. Les pivots et amplitudes sont estimés sur le maillage. La carte utilise une projection conique conforme de Lambert centrée sur la France métropolitaine.
- desktop/styles/frontier.js gère le menu et les transitions. Les styles se répartissent entre frontier.css, lab.css, catalog.css et details.css.
- quotes.json reprend les trois citations de la page Économie d’origine. Elles apparaissent dans le même ordre sur la page et dans le chat.
- archive/references conserve le clone GitHub, le HTML public et l’export initial. archive/first, archive/previous-tests, archive/pass2 et archive/retired regroupent les anciennes versions, anciens tests et expériences retirées. Les archives et .audit restent hors du serveur, de Git et de Docker.

## Illustrations des articles

La spirale ASCII garde le cadre 800 × 450 du lecteur. Sa vignette correspond au premier état de la scène. Le lecteur conserve le canevas de la spirale hors champ et suspend l’animation. La Galerie des curiosités ouvre les trois œuvres dans une fenêtre modale. Le voile violet et le recadrage de la bibliothèque ne s’appliquent qu’à la vignette. Les flèches permettent de parcourir les œuvres et Échap ferme la galerie.

La rose reprend le plan d’ouverture de l’épisode 008, avec sa trajectoire de caméra parcourue dans les deux sens pour fermer la boucle. Glisser pour tourner, cliquer ou appuyer sur Espace pour suspendre et reprendre. Les flèches permettent un réglage fixe. La préférence de mouvement réduit démarre en pause. Sans WebGL 2, le portrait fixe reste visible.

Le fichier `desktop/images/rose.bin` contient les 13 pièces du modèle de Clément. Chaque bloc commence par trois entiers uint32 little-endian (identifiant, nombre de coordonnées, nombre d’indices), puis les coordonnées float32 et les indices uint32. `desktop/styles/gallery.js` associe matériaux et éclairages au maillage. Le chargement de Three.js 0.185.1, distribué localement sous licence MIT dans `desktop/experiments/vendor/three-r185`, se déclenche à proximité de la rose. Les anciennes expériences gardent leur version de Three.js.

Le maillage de l’horloge est extrait de `horloge_steampunk.3mf`. Les coordonnées du fichier `desktop/images/horloge.bin` sont centrées sur le cadran, avec les axes du modèle transformés en (y, z, x) et une échelle de 1/100. Les blocs 0 à 9 correspondent aux matériaux du 3MF, 10 à 14 aux roues, 15 et 16 aux aiguilles et 17 aux deux contours du boîtier sans indices. Le mouvement des pièces est illustratif. Les deux modèles partagent les mêmes commandes de rotation et de pause. Chaque vue conserve son état pendant l’agrandissement.

## Interactions locales

Le Chat du Cheshire fonctionne dans le navigateur. inference.js classe les phrases par pondération de termes, contexte, proximité orthographique et recherche dans les descriptions du catalogue. wonderland.js gère les énigmes, les choix et les calculs simples. cheshire.js construit les réponses et applique les actions prévues. Les messages ne sont transmis à aucun service. Les 18 derniers messages et le sujet restent dans sessionStorage jusqu’à effacement par le bouton ↺ ou fermeture de l’onglet. La navigation charge les pages normalement. Les services tiers restent des destinations externes.

Essayer « montre le métal », « inverse le bit 5 », « explique la main robotique », « sa source », « une citation », « encore » ou « surprends-moi ». Les actions sont limitées aux commandes du site.

Dans desktop/experiments, puzzle.js découpe localement l’image en 256 pièces. coloring.js propose un défi classique de coloration en trois couleurs. lenia.js calcule une convolution annulaire et une croissance continue sur une grille périodique de 88 × 88. La carte lit departements.json, sans serveur de tuiles ni clé API.

## Vérification

```powershell
.venv/Scripts/python -m unittest -v
```

Huit tests couvrent les routes, les ressources, le rendu initial des fiches, les cinq portes, les citations et les trois groupes de services. Les contrôles dans Brave ont porté sur les six pages de 320 à 1440 px, les proportions des canevas en vue agrandie, les filtres, la navigation mobile et le mouvement réduit. Deux relevés courts de requestAnimationFrame sur l’accueil à 1440 × 900 ont donné environ 60 Hz en Galaxy et Metal. Cette mesure ne garantit pas la cadence réelle du GPU ni celle d’autres appareils.

## Ressources locales

- Orbium unicaudatus O2u, paramètres et état initial du [catalogue Lenia de Bert Chan](https://github.com/Chakazul/Lenia/blob/master/Python/animals.json).

- [Contours administratifs des départements 2024 à 1 km](https://etalab-datasets.geo.data.gouv.fr/contours-administratifs/2024/geojson/departements-1000m.geojson), Etalab, IGN, Licence Ouverte. La carte charge uniquement les départements.
- [Three.js r128](https://github.com/mrdoob/three.js/tree/r128) et STLLoader, licence MIT dans desktop/experiments/vendor/THREE-LICENSE.txt.
- [Image du puzzle EdgePuzzle](https://github.com/Skyedge1903/EdgePuzzle/blob/main/img_double_set/partial_solution_480_without_marks.jpg) du projet d’origine.



## Publier les applications intégrées

Avant le commit du site, lancer `python tools/sync_lives.py --refresh`. La commande récupère les trois branches GitHub et exige la correspondance avec les commits locaux validés dans les dépôts voisins PolynomialSolver, GeomService et RandomCondorcet. Seuls les fichiers listés dans le script sont intégrés. Les archives, identifiants Git et données de cache restent hors de l’image.

Vérifier le diff et versionner les fichiers avec `lives.lock.json`. Le build Docker vérifie automatiquement les empreintes avec `python tools/sync_lives.py`. Un retour à un commit du site restaure aussi les versions des trois applications. Le volume geomservice-cache conserve le cache des données publiques entre déploiements.

Tests locaux avec `python -m unittest test_lab`, puis `node test_graph.cjs`.
