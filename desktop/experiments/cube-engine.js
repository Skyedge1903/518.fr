// Facelets use integer coordinates. The outer normal distinguishes corners.
const CubeEngine = (() => {
  const faces = "RLUDFB";
  function decode(move) {
    if (!/^[RLUDFB]'?$/.test(move)) throw Error("Invalid move " + move);
    const i = faces.indexOf(move[0]),
      layer = i % 2 ? -1 : 1;
    return ["xyz"[i >> 1], layer, move.length === 1 ? -layer : layer];
  }
  const moves = [...faces].flatMap((f) => [f, f + "'"]);
  function inverse(path) {
    return [...path].reverse().map((m) => (m.length === 1 ? m + "'" : m[0]));
  }
  function create(size = 3) {
    if (!Number.isInteger(size) || size < 2 || size > 12)
      throw RangeError("size 2..12");
    const edge = size - 1,
      stickers = [],
      index = new Map();
    for (let f = 0; f < 6; f++)
      for (let i = -edge; i <= edge; i += 2)
        for (let j = -edge; j <= edge; j += 2) {
          const a = f >> 1,
            n = [0, 0, 0],
            p = [0, 0, 0];
          n[a] = f % 2 ? -1 : 1;
          p[a] = n[a] * edge;
          p[(a + 1) % 3] = i;
          p[(a + 2) % 3] = j;
          index.set([p, n].join(), stickers.length);
          stickers.push([p, n]);
        }
    const solved = [...faces].map((f) => f.repeat(size * size)).join("");
    const permutations = new Map();
    for (const m of moves) {
      const [axis, layer, dir] = decode(m),
        a = "xyz".indexOf(axis),
        b = (a + 1) % 3,
        c = (a + 2) % 3;
      function rotate(v) {
        const r = v.slice();
        r[b] = -dir * v[c];
        r[c] = dir * v[b];
        return r;
      }
      let perm = [];
      stickers.forEach(([p, n], i) => {
        const dest =
          p[a] === edge * layer ? index.get([rotate(p), rotate(n)].join()) : i;
        perm[dest] = i;
      });
      permutations.set(m, perm);
    }
    function turn(state, m) {
      const perm = permutations.get(m);
      if (!perm) throw Error("Invalid move " + m);
      let out = "";
      for (const i of perm) out += state[i];
      return out;
    }
    function apply(state, path) {
      return path.reduce(turn, state);
    }
    // Complete level-by-level frontiers from both ends, with no scramble history.
    function solve(state, limit = 6) {
      if (!Number.isInteger(limit) || limit < 0 || limit > 6)
        throw RangeError("limit 0..6");
      if (
        state.length !== solved.length ||
        [...state].sort().join("") !== [...solved].sort().join("")
      )
        throw Error("Invalid facelets");
      if (state === solved) return [];
      const visited = [new Map([[state, []]]), new Map([[solved, []]])],
        levels = [[state], [solved]];
      for (let depth = 0; depth < limit; depth++) {
        const side = depth % 2,
          own = visited[side],
          other = visited[1 - side],
          next = [];
        for (const key of levels[side])
          for (const move of moves) {
            const child = turn(key, move);
            if (own.has(child)) continue;
            const path = own.get(key).concat(move);
            if (other.has(child)) {
              const back = other.get(child);
              return side
                ? [...back, ...inverse(path)]
                : [...path, ...inverse(back)];
            }
            own.set(child, path);
            next.push(child);
          }
        levels[side] = next;
      }
      return null;
    }
    return { solved, apply, solve };
  }
  return { create, moves, decode, inverse };
})();
if (typeof module !== "undefined") module.exports = CubeEngine;
