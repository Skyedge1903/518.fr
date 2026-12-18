(() => {
  "use strict";

  const rankings = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"];
  const candidates = ["A", "B", "C"];
  const colors = { A: "#ee90d2", B: "#a88bff", C: "#9bdda9" };
  const initial = [4, 0, 0, 3, 2, 0];
  const points = { A: [360, 82], B: [560, 414], C: [160, 414] };
  const state = { ballots: initial.slice(), drawNumber: 0 };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function countPreferring(first, second) {
    let total = 0;
    rankings.forEach((ranking, index) => {
      if (ranking.indexOf(first) < ranking.indexOf(second)) total += state.ballots[index];
    });
    return total;
  }

  function compute() {
    const margins = {
      AB: countPreferring("A", "B") - countPreferring("B", "A"),
      BC: countPreferring("B", "C") - countPreferring("C", "B"),
      CA: countPreferring("C", "A") - countPreferring("A", "C"),
    };
    const total = state.ballots.reduce((sum, count) => sum + count, 0);
    let winner = null;
    if (margins.AB > 0 && margins.CA < 0) winner = "A";
    else if (margins.AB < 0 && margins.BC > 0) winner = "B";
    else if (margins.BC < 0 && margins.CA > 0) winner = "C";

    let mode = "cycle";
    let weights;
    if (total === 0) {
      mode = "empty";
      weights = [0, 0, 0];
    } else if (winner) {
      mode = "winner";
      weights = candidates.map((candidate) => (candidate === winner ? 1 : 0));
    } else if (margins.AB > 0 && margins.BC > 0 && margins.CA > 0) {
      weights = [margins.BC, margins.CA, margins.AB];
    } else {
      // The reverse directed cycle uses the opposite duel margins.
      weights = [-margins.BC, -margins.CA, -margins.AB];
    }
    return { margins, total, winner, mode, weights, weightTotal: weights.reduce((sum, n) => sum + n, 0) };
  }

  function splitPercentages(weights, sum) {
    if (!sum) return [0, 0, 0];
    const raw = weights.map((weight) => (weight * 100) / sum);
    const result = raw.map(Math.floor);
    let remainder = 100 - result.reduce((a, b) => a + b, 0);
    const order = raw.map((value, index) => ({ index, fraction: value - result[index] }))
      .sort((a, b) => b.fraction - a.fraction);
    for (let i = 0; i < remainder; i += 1) result[order[i].index] += 1;
    return result;
  }

  function setText(selector, text) {
    const node = $(selector);
    if (node) node.textContent = text;
  }

  function updateEdge(key, margin, fromCandidate, toCandidate) {
    const group = $(`#edge-${key.toLowerCase()}-group`);
    const path = $(`#edge-${key.toLowerCase()}-line`);
    const halo = $(`#edge-${key.toLowerCase()}-halo`);
    const label = $(`#edge-${key.toLowerCase()}-label`);
    const lineLabel = $(`#edge-${key.toLowerCase()}-value`);
    if (!group || !path || !halo || !label || !lineLabel) return;

    const forward = margin >= 0;
    const start = points[forward ? fromCandidate : toCandidate];
    const end = points[forward ? toCandidate : fromCandidate];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const distance = Math.hypot(dx, dy) || 1;
    const inset = 63;
    const x1 = start[0] + (dx / distance) * inset;
    const y1 = start[1] + (dy / distance) * inset;
    const x2 = end[0] - (dx / distance) * inset;
    const y2 = end[1] - (dy / distance) * inset;
    const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    path.setAttribute("d", d);
    halo.setAttribute("d", d);
    const offset = (forward ? 1 : -1) * (key === "BC" ? -24 : -12);
    const normalX = (-dy / distance) * offset;
    const normalY = (dx / distance) * offset;
    label.setAttribute("transform", `translate(${((start[0] + end[0]) / 2 + normalX).toFixed(1)} ${((start[1] + end[1]) / 2 + normalY).toFixed(1)})`);
    lineLabel.textContent = `+${Math.abs(margin)}`;
    group.classList.toggle("is-strong", Math.abs(margin) >= 5);
    group.classList.toggle("is-muted", Math.abs(margin) === 0);
  }

  function update() {
    const result = compute();
    const percentages = splitPercentages(result.weights, result.weightTotal);
    const nodes = { AB: ["A", "B"], BC: ["B", "C"], CA: ["C", "A"] };

    $$(".rc-ballot-row").forEach((row) => {
      const index = rankings.indexOf(row.dataset.ranking);
      const count = state.ballots[index] || 0;
      $(".rc-rank-count", row).textContent = String(count);
      $("[data-delta='-2']", row).disabled = count < 2;
    });

    setText("#ballot-total", result.total);
    setText("#graph-ballots", `${result.total} bulletin${result.total === 1 ? "" : "s"} · nombre impair`);
    setText("#center-value", Object.values(result.margins).map(Math.abs).join(" / "));
    Object.entries(result.margins).forEach(([key, margin]) => {
      updateEdge(key, margin, nodes[key][0], nodes[key][1]);
    });

    candidates.forEach((candidate, index) => {
      const percent = percentages[index];
      const share = $(`#share-${candidate}`);
      const bar = $(`#bar-${candidate}`);
      const probability = $(`.rc-probability[data-candidate="${candidate}"]`);
      if (share) share.textContent = `${percent}%`;
      if (bar) bar.style.width = `${percent}%`;
      if (probability) {
        $(`#weight-${candidate}`, probability).textContent = `${result.weights[index]} · ${percent}%`;
      }
      const node = $(`#node-${candidate}`);
      if (node) node.classList.toggle("is-selected", result.winner === candidate);
    });

    const statePill = $("#cycle-state");
    const outcomeIcon = $("#outcome-icon");
    const outcomeLabel = $("#outcome-label");
    const outcomeCopy = $("#outcome-copy");
    const weightExplanation = $("#weight-explanation");
    if (result.mode === "winner") {
      statePill.dataset.mode = "winner";
      $(".rc-state span", statePill).textContent = `Vainqueur ${result.winner}`;
      outcomeIcon.textContent = "✦";
      outcomeLabel.textContent = `VICTOIRE DE CONDORCET · ${result.winner}`;
      outcomeCopy.textContent = `${result.winner} bat les deux autres candidats en duel : sa probabilité de tirage est de 100 %.`;
      weightExplanation.textContent = "Un vainqueur de Condorcet gagne toujours.";
    } else if (result.mode === "empty") {
      statePill.dataset.mode = "empty";
      $(".rc-state span", statePill).textContent = "Aucun bulletin";
      outcomeIcon.textContent = "·";
      outcomeLabel.textContent = "ÉLECTORAT VIDE";
      outcomeCopy.textContent = "Ajoute des bulletins pour calculer les duels et la loterie.";
      weightExplanation.textContent = "Les poids apparaîtront dès qu’un bulletin sera ajouté.";
    } else {
      statePill.dataset.mode = "cycle";
      $(".rc-state span", statePill).textContent = "Cycle majoritaire";
      outcomeIcon.textContent = "↻";
      outcomeLabel.textContent = "CYCLE DE CONDORCET";
      if (result.margins.AB > 0) {
        outcomeCopy.textContent = "A bat B, B bat C, C bat A. Aucun candidat ne domine les deux autres.";
      } else {
        outcomeCopy.textContent = "B bat A, C bat B, A bat C. Aucun candidat ne domine les deux autres.";
      }
      weightExplanation.textContent = "Chaque candidat reçoit la marge du duel opposé.";
    }
    $("#draw-button").disabled = result.weightTotal === 0;
  }

  function resetResult() {
    state.drawNumber = 0;
    const result = $("#draw-result");
    result.classList.remove("has-result");
    $(".rc-result-mark", result).textContent = "—";
    $("#draw-result-text").textContent = "Le tirage est illustratif et local au navigateur.";
  }

  $("#ballot-list").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-delta]");
    if (!button || button.disabled) return;
    const row = button.closest("[data-ranking]");
    const index = rankings.indexOf(row.dataset.ranking);
    state.ballots[index] = Math.max(0, state.ballots[index] + Number(button.dataset.delta));
    resetResult();
    update();
  });

  $$("[data-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      state.ballots = button.dataset.preset === "winner" ? [5, 4, 0, 0, 0, 0] : initial.slice();
      resetResult();
      update();
    });
  });

  $("#reset-button").addEventListener("click", () => {
    state.ballots = initial.slice();
    resetResult();
    update();
  });

  $("#draw-button").addEventListener("click", () => {
    const result = compute();
    if (!result.weightTotal) return;
    const ticket = Math.floor(Math.random() * result.weightTotal);
    let cumulative = 0;
    let selected = "A";
    let lowerBound = 0;
    for (let index = 0; index < result.weights.length; index += 1) {
      const next = cumulative + result.weights[index];
      if (ticket < next) {
        selected = candidates[index];
        lowerBound = cumulative;
        break;
      }
      cumulative = next;
    }
    state.drawNumber += 1;
    const resultBox = $("#draw-result");
    resultBox.classList.add("has-result");
    $(".rc-result-mark", resultBox).textContent = selected;
    $("#draw-result-text").textContent = `Tirage ${String(state.drawNumber).padStart(2, "0")} · ticket ${ticket} → ${selected} · intervalle [${lowerBound}, ${lowerBound + result.weights[candidates.indexOf(selected)]}).`;
  });

  update();
})();
