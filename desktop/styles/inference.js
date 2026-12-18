// Sparse linear classifier. Each feature is a word or a phrase, scored locally.
// Strong project names outrank general topics. Approximate hits never run commands.
export function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
const features = {
  help: [
    "aide",
    "commandes",
    "que sais tu faire",
    "que peux tu faire",
    "comment ca marche",
  ],
  hello: ["bonjour", "bonsoir", "salut", "hello", "coucou", "ca va", "miaou"],
  thanks: ["merci", "super", "bravo", "cool"],
  about: [
    "parle moi de toi",
    "qui es tu",
    "ton nom",
    "cheshire",
    "chat",
    "laboratoire",
    "518",
    "lab",
    "confidentialite",
    "modele local",
  ],
  home: ["accueil", "origine", "home"],
  services: ["service", "services", "serveur", "infra", "cloud"],
  sites: [
    "sites",
    "sites web",
    "game service",
    "3d recipes",
    "3t recipies",
    "battle map",
    "battle maps",
    "battlemap",
    "impression 3d",
  ],
  public: [
    "services utiles",
    "musique",
    "music",
    "photo",
    "partage",
    "drive",
    "markdown",
    "hedgedoc",
    "open webui",
    "pydio",
    "utiles",
    "publics",
  ],
  admin: [
    "services admin",
    "admin",
    "administration",
    "proxy",
    "docker",
    "jupyter",
    "ide python",
    "portainer",
  ],
  algorithmie: [
    "algo",
    "algorithmes",
    "algorithmie",
    "algorithme",
    "programmation",
  ],
  articles: [
    "article",
    "articles",
    "notes",
    "lire",
    "lecture",
    "blockchain",
    "theorie",
  ],
  simulations: ["simulations", "simulation", "physique"],
  economie: ["economie", "finance", "marche", "crypto", "ethereum"],
  quotes: [
    "citation financiere",
    "citations financieres",
    "citation",
    "citations",
    "proverbe",
    "sagesse",
    "phrase financiere",
  ],
  contact: ["linkedin", "contact", "createur", "clement"],
  metal: ["metal", "billes", "spheres", "boules", "metalliques"],
  horizon: [
    "black hole",
    "trou noir",
    "galaxie",
    "galaxy",
    "horizon",
    "accretion",
  ],
  pause: ["pause", "arrete", "stop", "fige", "suspends"],
  resume: [
    "reprends",
    "reprend",
    "redemarre",
    "relance",
    "lecture animation",
    "reprise",
    "reprendre",
  ],
  tape: [
    "machine a etat",
    "machine a etats",
    "machine de turing",
    "turing",
    "ruban",
    "bit",
    "bits",
    "binaire",
  ],
  tour: ["experiences", "experience", "animations", "galerie"],
  surprise: [
    "surprends moi",
    "surprise",
    "hasard",
    "aleatoire",
    "au hasard",
    "autre projet",
  ],
  globe: ["terre", "globe", "planete"],
  maze: ["a etoile", "labyrinthe", "maze"],
  life: ["jeu de la vie", "conway"],
  spiral: ["spirale", "tourbillon"],
  next: ["suivant", "suivante", "encore", "une autre", "un autre"],
  previous: ["precedent", "precedente", "avant"],
  reset: [
    "efface la discussion",
    "oublie tout",
    "efface tout",
    "reinitialise la discussion",
  ],
};
const aliases = {
  embeddedcode: ["lidar", "robot autonome", "robot explorateur"],
  robotichand: ["main", "main robotique", "robot", "pouce"],
  "polynomial-solver": [
    "wumpus",
    "polynomialwumpus",
    "polynomial solver",
    "spectral color",
    "spectral",
    "couleurs spectrales",
    "demineur",
    "reines",
  ],
  arbitrage: ["polymarket", "arbitrage"],
  edgepuzzle: ["puzzle", "edge puzzle", "eternity", "edge puzzle server"],
  geomservices: [
    "geo",
    "carte",
    "france",
    "carte de france",
    "geo service",
    "geoservice",
    "geomservice",
    "dpe",
    "data provider",
    "departements",
  ],
  machinelearning: [
    "neurones",
    "reseau",
    "machine learning",
    "reseau de neurones",
  ],
  "quantum-coloring": ["coloration", "graphe", "quantum", "quantum coloring"],
  navierstokes: ["fluide", "fluides", "navier stokes", "navier"],
  chromedino: ["dino", "dinosaure", "chrome dino"],
  lenia: ["orbium", "mini lenia", "automate continu"],
  dashboard: ["portefeuille", "bourse"],
  nodeviewer: ["validateur", "node viewer"],
};
function near(a, b) {
  if (a.length < 5 || b.length < 5 || Math.abs(a.length - b.length) > 1)
    return false;
  if (a.length > b.length) return near(b, a);
  let i = 0,
    j = 0,
    errors = 0;
  while (i < a.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++errors > 1) return false;
    if (a.length === b.length) i++;
    j++;
  }
  return errors + b.length - j <= 1;
}
export function classifier(projects) {
  const weights = {
    hello: 1.6,
    thanks: 1.7,
    about: 2.5,
    services: 2.8,
    admin: 4,
    public: 4,
    sites: 4,
    quotes: 4,
    pause: 6,
    resume: 6,
    reset: 8,
  };
  const labels = Object.entries(features).map(([id, keys]) => ({
    id,
    keys,
    weight: weights[id] ?? 3,
  }));
  // Project descriptions supply low-priority evidence when no alias matches.
  const stop = new Set(
    "pour dans avec entre autres comme depuis projet projets version utilisant capable".split(
      " ",
    ),
  );
  const terms = (text) =>
    new Set(
      normalize(text)
        .split(" ")
        .filter((w) => w.length >= 5 && !stop.has(w)),
    );
  const documents = projects.map((p) => ({
    id: p.slug,
    terms: terms(p.topic + " " + p.text),
  }));
  const counts = new Map();
  for (const doc of documents)
    for (const word of doc.terms) counts.set(word, (counts.get(word) || 0) + 1);
  for (const p of projects)
    labels.push({
      id: p.slug,
      keys: [normalize(p.name), normalize(p.slug), ...(aliases[p.slug] || [])],
      weight: 5,
    });
  return function infer(raw, context) {
    const text = normalize(raw),
      words = text.split(" "),
      padded = " " + text + " ";
    const matches = labels
      .map(({ id, keys, weight }) => {
        let best = 0,
          exact = false,
          hits = 0;
        for (const key of new Set(keys)) {
          if (padded.includes(" " + key + " ")) {
            exact = true;
            hits++;
            best = Math.max(
              best,
              weight + (key.includes(" ") ? 2 : 0) + (text === key ? 2 : 0),
            );
          } else if (words.some((w) => near(w, key)))
            best = Math.max(best, 2.1);
        }
        const score =
          best +
          Math.max(0, hits - 1) * 0.65 +
          (best && id === context?.id ? 0.45 : 0);
        return { id, score, exact };
      })
      .sort((a, b) => b.score - a.score);
    const follow =
      /^(oui|vas y|ouvre le|ouvre la|montre moi|explique|pourquoi|comment|et lui|et elle|sa source|source|le lien|plus|continue)\b/.test(
        text,
      );
    const winner = matches[0];
    let id =
      winner.score >= 2 ? winner.id : follow && context ? context.id : null;
    if (!winner.exact) {
      const query = terms(text);
      const ranked = documents
        .map((doc) => {
          let score = 0;
          for (const word of query)
            if (doc.terms.has(word)) score += 1 / Math.sqrt(counts.get(word));
          return { id: doc.id, score };
        })
        .sort((a, b) => b.score - a.score);
      if (ranked[0]?.score >= 1 && ranked[0].score - ranked[1].score > 0.18)
        id = ranked[0].id;
    }
    const negated = /\b(pas|jamais|sans|non|aucun)\b/.test(text);
    const action =
      !negated &&
      (winner.exact || (follow && !winner.score && id === context?.id)) &&
      /\b(ouvre|ouvrir|lance|affiche|montre|active|passe|va|emmene|mets|inverse|bascule|vas y|oui|joue)\b/.test(
        text,
      );
    return {
      id,
      text,
      action,
      negated,
      exact: winner.exact,
      score: winner.score,
    };
  };
}
