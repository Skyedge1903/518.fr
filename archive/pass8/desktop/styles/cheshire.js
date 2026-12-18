import { wonder } from "./wonderland.js";
import { classifier } from "./inference.js";

const topics = {
  about: [
    "Je suis le petit gardien violet de 518. Je ne suis pas un chatbot distant : je vis dans cette page et je peux te guider dans le laboratoire. 🐈",
    "Découvrir le laboratoire",
    "/#systems",
  ],
  home: ["Retour au point de départ ?", "Accueil", "/"],
  services: [
    "Les services sont par ici. Je te montre le panneau de contrôle du lab.",
    "Explorer les services",
    "/pages/services.html",
  ],
  sites: [
    "GeomService, 3D Recipes et Battle Map.",
    "Sites & projets web",
    "/pages/services.html#sites",
  ],
  public: [
    "Musique, photos, fichiers, IA et écriture collaborative.",
    "Services utiles",
    "/pages/services.html#public",
  ],
  admin: [
    "Les outils de gestion sont regroupés sous les services utiles.",
    "Administration",
    "/pages/services.html#admin",
  ],
  algorithmie: [
    "Ah, les algorithmes ! C’est là que les idées commencent à courir toutes seules.",
    "Explorer l’algorithmie",
    "/pages/algorithmie.html",
  ],
  articles: [
    "Quelques notes et pistes de réflexion sont rangées dans cette bibliothèque.",
    "Lire les articles",
    "/pages/articles.html",
  ],
  simulations: [
    "Tu veux voir les systèmes bouger ? C’est mon endroit préféré.",
    "Voir les simulations",
    "/pages/simulations.html",
  ],
  economie: [
    "On descend dans les modèles économiques et les mécanismes décentralisés.",
    "Explorer l’économie",
    "/pages/economie.html",
  ],
  contact: [
    "Pour échanger avec le créateur du lab, le canal LinkedIn est le bon endroit.",
    "Ouvrir LinkedIn",
    "https://www.linkedin.com/in/clement-girard-page/",
  ],
};
const controls = {
  vanish: ["", "Faire disparaître le chat"],
  horizon: [
    "La lumière du disque se courbe autour du trou noir. Déplace le pointeur pour changer de point de vue.",
    "Voir le trou noir",
  ],
  metal: [
    "Quatorze billes de métal violet. Observe leurs contours quand elles se rapprochent.",
    "Voir le métal",
  ],
  tape: [
    "La tête lit un bit, l’inverse puis se décale. Tu peux aussi me dire « inverse le bit 5 ».",
    "Voir la machine",
  ],
  tour: [
    "Globe ASCII, labyrinthe, fluides, spirale ou automate ?",
    "Explorer les expériences",
  ],
  maze: [
    "Le labyrinthe illustre la recherche de chemin A*.",
    "Lancer le labyrinthe",
    1,
  ],
  globe: ["Une planète en caractères ASCII.", "Afficher la Terre", 0],
  life: [
    "Ici, chaque cellule dépend de ses huit voisines. Pour la version continue, demande-moi Lenia.",
    "Jeu de la vie",
    4,
  ],
  spiral: ["Une spirale de points violets en mouvement.", "Voir la spirale", 2],
  pause: ["Je peux suspendre la scène de l’accueil.", "Mettre en pause"],
  resume: ["Je peux remettre la scène en mouvement.", "Reprendre"],
};
const tips = {
  "quantum-coloring":
    "Choisis « À toi de jouer ». Clique sur les sommets pour que deux voisins ne partagent jamais une couleur.",
  edgepuzzle:
    "Le plateau est découpé en 256 pièces. Clique dessus pour recommencer.",
  lenia: "Clique dans le milieu pour y faire apparaître de nouvelles cellules.",
  geomservices: "Survole la carte pour lire le nom des départements.",
  robotichand: "Déplace le pointeur sur la main pour faire pivoter le poignet.",
};
const greetings = [
  "Miaou. Une énigme de couleurs, une main articulée ou un détour par le cosmos ?",
  "Je vais bien. Mon sourire vient de retrouver le reste du chat. Et toi, que veux-tu explorer ?",
];
export function cheshire() {
  const root = document.querySelector("[data-lab-cat]");
  const panel = root.querySelector("[role=dialog]"),
    launcher = root.querySelector(".lab-cat__launcher");
  const form = root.querySelector("form"),
    input = form.querySelector("input"),
    messages = root.querySelector("[data-cat-messages]");
  const { projects, quotes } = JSON.parse(
    document.querySelector("#guide-data").textContent,
  );
  const classify = classifier(projects);
  const storage = "518.cheshire.v1";
  let state = { lines: [], context: null },
    turn = 0;
  try {
    const saved = JSON.parse(sessionStorage.getItem(storage));
    if (Array.isArray(saved?.lines)) state = saved;
  } catch {}
  function save() {
    state.lines = state.lines.slice(-18);
    try {
      sessionStorage.setItem(storage, JSON.stringify(state));
    } catch {}
  }
  function toggle(open) {
    panel.hidden = !open;
    root.classList.toggle("is-open", open);
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute(
      "aria-label",
      open ? "Fermer le chat" : "Ouvrir le Chat du Cheshire",
    );
    if (open) {
      input.focus({ preventScroll: true });
      messages.scrollTop = messages.scrollHeight;
    } else launcher.focus({ preventScroll: true });
  }
  function append(text, user = false, action = null) {
    const bubble = document.createElement("div");
    bubble.className =
      "lab-cat__message lab-cat__message--" + (user ? "user" : "bot");
    bubble.textContent = text;
    if (action) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = action.label + " ↗";
      button.onclick = () => run(action);
      bubble.append(button);
    }
    messages.append(bubble);
    while (messages.children.length > 19)
      messages.firstElementChild.nextElementSibling.remove();
    messages.scrollTop = messages.scrollHeight;
  }
  function say(text, user = false, action = null) {
    append(text, user, action);
    state.lines.push({ text, user });
    save();
  }
  function run({ href, id, bit }) {
    if (href) {
      if (href.startsWith("https://")) {
        window.open(href, "_blank", "noopener,noreferrer");
        return;
      }
      toggle(false);
      location.assign(href);
      return;
    }
    if (id === "vanish") {
      const portrait = root.querySelector(".lab-cat__portrait img");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        portrait.animate(
          [
            { opacity: 1 },
            { opacity: 0, offset: 0.35 },
            { opacity: 0, offset: 0.72 },
            { opacity: 1 },
          ],
          2200,
        );
      return;
    }
    toggle(false);
    if (document.body.dataset.page !== "home") {
      location.assign("/#cat-" + id + (bit ? "-" + bit : ""));
      return;
    }
    if (id === "tape") {
      document.querySelector("#machine").scrollIntoView({ block: "center" });
      if (bit) document.querySelectorAll(".tape-cell")[bit - 1]?.click();
    } else if (["horizon", "metal", "pause", "resume"].includes(id)) {
      document
        .querySelector("#experiments")
        .scrollIntoView({ block: "center" });
      const pause = document.querySelector("#pause");
      if (id === "pause" || id === "resume") {
        if ((pause.getAttribute("aria-label") === "Pause") === (id === "pause"))
          pause.click();
      } else document.querySelector('[data-mode="' + id + '"]').click();
    } else {
      document
        .querySelectorAll(".system-tile .launch")
        [controls[id]?.[2] ?? 0]?.click();
    }
  }
  function reply(raw) {
    const value = raw.trim();
    if (!value) return;
    const active = document.querySelector(".showcase")?.dataset.active;
    const q = classify(
      value,
      state.context || (active ? { id: active } : null),
    );
    say(value, true);
    const tale =
      !q.negated || (state.riddle != null && q.text === "je ne sais pas")
        ? wonder(value, q, state)
        : null;
    if (tale) {
      const [message, id] = tale;
      if (id) state.context = { id };
      return say(message, false, id ? { id, label: controls[id][1] } : null);
    }
    if (q.negated)
      return say(
        "D’accord, je laisse la page telle quelle. Que veux-tu faire à la place ?",
      );
    let id = q.id,
      position = state.context?.position ?? -1;
    if (id === "reset" && q.exact) {
      reset();
      return;
    }
    if (id === "hello") return say(greetings[turn++ % greetings.length]);
    if (id === "thanks")
      return say("Avec plaisir. Je garde une patte sur le ruban.");
    if (id === "help")
      return say(
        "Essaie « une énigme », « suis le Lapin blanc », « montre le métal », « ouvre le Sudoku », « donne une citation » ou « surprends-moi ». Je peux aussi expliquer un projet puis retrouver sa source.",
      );
    if (id === "next" || id === "previous") {
      const delta = id === "next" ? 1 : -1;
      if (state.context?.id === "quotes") {
        id = "quotes";
        position = (position + delta + quotes.length) % quotes.length;
      } else {
        const i = projects.findIndex((p) => p.slug === state.context?.id);
        id =
          projects[(Math.max(0, i) + delta + projects.length) % projects.length]
            .slug;
      }
    } else if (id === "quotes")
      position =
        state.context?.id === "quotes" ? (position + 1) % quotes.length : 0;
    if (id === "surprise") {
      const pool = projects.filter(
        (p) => p.scene && p.slug !== state.context?.id,
      );
      id = pool[Math.floor(Math.random() * pool.length)].slug;
    }
    if (!id)
      return say(
        "Je n’ai pas reconnu le sujet. Essaie « aide », « main robotique » ou « services utiles ».",
      );
    state.context = { id, position };
    let text, action;
    const project = projects.find((p) => p.slug === id);
    if (project) {
      const link = project.links.find((l) =>
        l.url.startsWith("https://github.com/"),
      );
      text = project.name + " — " + project.text;
      if (tips[id]) text += " " + tips[id];
      action = {
        label: "Voir " + project.name,
        href: "/pages/" + project.page + ".html#" + id,
      };
      if (/\b(source|github|code source)\b/.test(q.text)) {
        if (link?.private) text += " Le dépôt est privé.";
        else if (link) {
          text = "Voici le code de " + project.name + ".";
          action = { label: "Code source", href: link.url };
        } else text += " Je n’ai pas de dépôt associé à cette fiche.";
      }
    } else if (id === "quotes") {
      text = quotes[position];
      action = {
        label: "Les trois citations",
        href: "/pages/economie.html#citations",
      };
    } else if (topics[id]) {
      const [message, label, href] = topics[id];
      text = message;
      action = { label, href };
    } else if (controls[id]) {
      const [message, label] = controls[id];
      text = message;
      action = { id, label };
      if (id === "tape" && /\binverse|bascule/.test(q.text)) {
        const bit = Number(q.text.match(/\b\d+\b/)?.[0]);
        if (!Number.isInteger(bit) || bit < 1 || bit > 11)
          return say("Choisis un bit de 1 à 11.");
        action.bit = bit;
        action.label = "Inverser le bit " + bit;
      }
    } else return say("Tu peux préciser le projet ?");
    if (!q.exact && q.score > 0 && q.score < 3 && !q.action && project)
      text = "Tu pensais à " + project.name + " ? " + project.text;
    const direct =
      (q.action ||
        (["pause", "resume"].includes(id) &&
          q.exact &&
          !/comment/.test(q.text))) &&
      !action.href?.startsWith("https:");
    say(text, false, action);
    if (direct) run(action);
  }
  function reset() {
    state = { lines: [], context: null };
    turn = 0;
    while (messages.children.length > 1) messages.lastElementChild.remove();
    save();
    input.value = "";
    input.focus();
  }
  for (const line of state.lines) append(line.text, line.user);
  launcher.onclick = () => toggle(panel.hidden);
  root.querySelector(".lab-cat__close").onclick = () => toggle(false);
  root.querySelector("[data-reset]").onclick = reset;
  root
    .querySelectorAll("[data-cat-prompt]")
    .forEach((btn) => (btn.onclick = () => reply(btn.dataset.catPrompt)));
  form.onsubmit = (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = "";
    reply(text);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) toggle(false);
  });
  const request = location.hash.match(/^#cat-([a-z]+)(?:-(\d{1,2}))?$/);
  if (
    request &&
    document.body.dataset.page === "home" &&
    Object.hasOwn(controls, request[1])
  ) {
    history.replaceState(null, "", location.pathname);
    requestAnimationFrame(() =>
      run({ id: request[1], bit: Number(request[2]) }),
    );
  }
}
