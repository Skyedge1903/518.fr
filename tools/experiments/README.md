# Expériences de 518.fr

Les aperçus du catalogue utilisent directement les moteurs rangés dans `desktop/experiments`. Le fichier HTML, le moteur JavaScript et la vignette PNG partagent le même nom. Les routes antérieures sont conservées dans `asset-aliases.json`.

Depuis la racine du dépôt avec Node.js, sans installation de paquets, lancer les commandes suivantes.

```sh
node tools/experiments/solve-cube.cjs 3 R F U
node tools/experiments/leg-trajectory.cjs > angles.csv
node --test tools/experiments/*.test.cjs
```

- **Rubik’s Cube** explore les permutations des faces externes par recherche bidirectionnelle, jusqu’à six quarts de tour. Le solveur accepte aussi un état issu du programme avec `3 --state CHAINE`.
- **Arachnide** calcule les angles des huit pattes par cinématique inverse. Le CSV contient deux secondes à 60 Hz. Les angles sont en radians et les longueurs en unités du modèle.
- **Janus** illustre deux populations de particules. La simulation à deux dimensions utilise des forces symétriques adoucies à courte distance.

Le [laboratoire Polynomial Solver](../../desktop/experiments/polynomial-lab.html) peut être ouvert dans un navigateur. Les méthodes de coloration et les recherches sur les reines sont dans [Polynomial Solver](https://github.com/Skyedge1903/PolynomialSolver/tree/master/spectral-color).
