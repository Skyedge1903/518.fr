// Local dialogue branches and actions.
const riddles = [
  {
    question: "Je grandis quand on m’enlève de la matière. Qui suis-je ?",
    hint: "Le Lapin blanc en a creusé un dans le jardin.",
    answer: /\b(trou|terrier)\b/,
    solution: "Un trou ! Le mien avale même la lumière.",
    id: "horizon",
  },
  {
    question:
      "Je suis à toi, mais les autres m’emploient plus souvent que toi. Qui suis-je ?",
    hint: "Alice répond quand on le prononce.",
    answer: /\b(nom|prenom)\b/,
    solution:
      "Ton prénom ! Moi, on m’appelle Cheshire. Suis-moi entre les haies.",
    id: "maze",
  },
  {
    question:
      "J’ai des continents sans terre et des océans sans eau. Qui suis-je ?",
    hint: "On peut me déplier ou me faire tourner.",
    answer: /\b(carte|globe|planisphere|map)\b/,
    solution: "Une carte ! La mienne tourne, et ses océans sont en ASCII.",
    id: "globe",
  },
];
function calculate(raw) {
  const match = raw.match(
    /^(?:(?:calcule|combien (?:font|fait|vaut))\s+)?(-?\d{1,9}(?:[.,]\d+)?)\s*([+*/x×÷-])\s*(-?\d{1,9}(?:[.,]\d+)?)\s*[=?]*$/i,
  );
  if (!match) return;
  const a = Number(match[1].replace(",", ".")),
    b = Number(match[3].replace(",", "."));
  const op = match[2];
  if (!b && /[÷/]/.test(op))
    return "Diviser par zéro ? Même le Chapelier n’a pas assez de tasses.";
  const result =
    op === "+" ? a + b : op === "-" ? a - b : /[÷/]/.test(op) ? a / b : a * b;
  return (
    "J’ai compté sur mes moustaches. " +
    result.toLocaleString("fr-FR", { maximumSignificantDigits: 14 }) +
    "."
  );
}
export function wonder(raw, q, state) {
  const s = q.text,
    r = riddles[state.riddle];
  const math = calculate(raw);
  if (math) return [math];
  if (r) {
    const solved = r.answer.test(s);
    if (
      solved ||
      /^(la )?(solution|reponse|je donne ma langue au chat|je ne sais pas|j abandonne)$/.test(
        s,
      )
    ) {
      delete state.riddle;
      return [(solved ? "Bien vu ! " : "") + r.solution, r.id];
    }
    if (/\b(indice|aide|piste)\b/.test(s)) return [r.hint];
  }
  if (/\b(enigme|devinette|charade)\b/.test(s)) {
    state.riddle = state.nextRiddle ?? 0;
    state.nextRiddle = (state.riddle + 1) % riddles.length;
    return [riddles[state.riddle].question + " Demande un indice si tu veux."];
  }
  if (/\b(quelle heure|heure est il|en retard)\b/.test(s))
    return [
      "Il est " +
        new Date().toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }) +
        " chez toi. Le Lapin blanc, lui, est déjà en retard.",
    ];
  if (/\b(quel jour|quelle date)\b/.test(s))
    return [
      "Nous sommes " +
        new Date().toLocaleDateString("fr-FR", { dateStyle: "full" }) +
        ". Joyeux non-anniversaire, peut-être ?",
    ];
  if (/\b(lapin|terrier|quel chemin|perdu|perdue|ou aller)\b/.test(s)) {
    state.fork = true;
    return [
      "Le Lapin a laissé deux traces. À gauche, des haies de verre. À droite, des étoiles enroulées. Gauche ou droite ?",
    ];
  }
  if (state.fork && /\b(gauche|droite)\b/.test(s)) {
    delete state.fork;
    return s.includes("gauche")
      ? ["Voilà les haies. Observe où file la lumière.", "maze"]
      : ["Attrape la spirale par la queue.", "spiral"];
  }
  if (/\b(alice|pays des merveilles|chapelier)\b/.test(s))
    return [
      "Alice a laissé sa tasse ici et sa curiosité dans le labyrinthe. On suit le Lapin blanc ou tu préfères une énigme ?",
      "maze",
    ];
  if (/\b(souris tu|sourire|disparais|disparaitre)\b/.test(s))
    return [
      "Je peux disparaître morceau par morceau. Mon sourire, lui, s’attarde toujours un peu.",
      "vanish",
    ];
  if (/\b(qui es tu|ton nom|cheshire)\b/.test(s))
    return [
      "Je suis le Chat du Cheshire. Alice m’a confié les cinq portes. Je peux te poser une énigme, calculer 6 × 7 ou te montrer le métal.",
      "metal",
    ];
  if (r && !q.id) return ["Pas tout à fait… " + r.hint];
}
