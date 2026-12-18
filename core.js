/* 콕콕 과일 사천성 — 규칙 계산(화면과 따로 떼어 node에서도 점검할 수 있어요).
   판 g 는 (R+2)×(C+2) 배열이에요. 바깥 한 줄은 늘 비어 있어서 선이 판 밖으로 돌아갈 수 있어요.
   칸은 null 이거나 { id, t } (t = 그림 번호). 위치는 [r, c]. */
const SC = (() => {
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const shuffleArr = (arr, rand) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  const empty = (R, C) => Array.from({ length: R + 2 }, () => Array(C + 2).fill(null));
  const clone = g => g.map(row => row.map(x => (x ? { id: x.id, t: x.t } : null)));
  const dims = g => [g.length - 2, g[0].length - 2];

  // 두 점 사이(양 끝 빼고)가 모두 비었는지. 같은 행이거나 같은 열이어야 해요.
  function clear(g, r1, c1, r2, c2) {
    if (r1 === r2) {
      for (let c = Math.min(c1, c2) + 1; c < Math.max(c1, c2); c++) if (g[r1][c]) return false;
      return true;
    }
    if (c1 === c2) {
      for (let r = Math.min(r1, r2) + 1; r < Math.max(r1, r2); r++) if (g[r][c1]) return false;
      return true;
    }
    return false;
  }

  // a→b 를 두 번 이하로 꺾어 잇는 가장 짧은 길(꺾이는 점 목록). 없으면 null.
  function path(g, a, b) {
    const [ar, ac] = a, [br, bc] = b;
    if (ar === br && ac === bc) return null;
    if ((ar === br || ac === bc) && clear(g, ar, ac, br, bc)) return [a, b];
    if (ar !== br && ac !== bc) {
      for (const [r, c] of [[ar, bc], [br, ac]]) {
        if (!g[r][c] && clear(g, ar, ac, r, c) && clear(g, r, c, br, bc)) return [a, [r, c], b];
      }
    }
    const H = g.length, W = g[0].length;
    let best = null, bestLen = Infinity;
    // 가로로 먼저 나갔다가 세로, 다시 가로
    if (ar !== br) {
      for (const d of [-1, 1]) {
        for (let c = ac + d; c >= 0 && c < W && !g[ar][c]; c += d) {
          if (c === bc) continue;
          if (g[br][c] || !clear(g, ar, c, br, c) || !clear(g, br, c, br, bc)) continue;
          const len = Math.abs(c - ac) + Math.abs(br - ar) + Math.abs(bc - c);
          if (len < bestLen) { bestLen = len; best = [a, [ar, c], [br, c], b]; }
        }
      }
    }
    // 세로로 먼저 나갔다가 가로, 다시 세로
    if (ac !== bc) {
      for (const d of [-1, 1]) {
        for (let r = ar + d; r >= 0 && r < H && !g[r][ac]; r += d) {
          if (r === br) continue;
          if (g[r][bc] || !clear(g, r, ac, r, bc) || !clear(g, r, bc, br, bc)) continue;
          const len = Math.abs(r - ar) + Math.abs(bc - ac) + Math.abs(br - r);
          if (len < bestLen) { bestLen = len; best = [a, [r, ac], [r, bc], b]; }
        }
      }
    }
    return best;
  }

  function byType(g) {
    const m = new Map();
    for (let r = 1; r < g.length - 1; r++) for (let c = 1; c < g[0].length - 1; c++) {
      const x = g[r][c];
      if (x) { if (!m.has(x.t)) m.set(x.t, []); m.get(x.t).push([r, c]); }
    }
    return m;
  }
  // 지금 이을 수 있는 짝 전부: [{ a, b, path }]
  function moves(g, firstOnly) {
    const out = [];
    for (const list of byType(g).values()) {
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const p = path(g, list[i], list[j]);
        if (p) { out.push({ a: list[i], b: list[j], path: p }); if (firstOnly) return out; }
      }
    }
    return out;
  }
  const findMove = g => moves(g, true)[0] || null;
  const count = g => { let n = 0; for (const row of g) for (const x of row) if (x) n++; return n; };

  // 타일이 사라진 뒤 한쪽으로 모여요. mode: none | down | up | left | right
  function gravity(g, mode) {
    const [R, C] = dims(g);
    if (mode === 'down' || mode === 'up') {
      for (let c = 1; c <= C; c++) {
        const col = [];
        for (let r = 1; r <= R; r++) if (g[r][c]) col.push(g[r][c]);
        for (let r = 1; r <= R; r++) g[r][c] = null;
        if (mode === 'down') col.forEach((x, i) => { g[R - col.length + 1 + i][c] = x; });
        else col.forEach((x, i) => { g[1 + i][c] = x; });
      }
    } else if (mode === 'left' || mode === 'right') {
      for (let r = 1; r <= R; r++) {
        const row = [];
        for (let c = 1; c <= C; c++) if (g[r][c]) row.push(g[r][c]);
        for (let c = 1; c <= C; c++) g[r][c] = null;
        if (mode === 'right') row.forEach((x, i) => { g[r][C - row.length + 1 + i] = x; });
        else row.forEach((x, i) => { g[r][1 + i] = x; });
      }
    }
    return g;
  }

  // 아무 짝이나 골라 끝까지 풀어 봐요. 다 비워지면 true.
  function solveGreedy(g0, mode, rand) {
    const g = clone(g0);
    for (;;) {
      const ms = moves(g);
      if (!ms.length) return count(g) === 0;
      const m = ms[Math.floor(rand() * ms.length)];
      g[m.a[0]][m.a[1]] = null; g[m.b[0]][m.b[1]] = null;
      gravity(g, mode);
    }
  }
  const solvable = (g, mode, rand, tries = 6) => {
    for (let i = 0; i < tries; i++) if (solveGreedy(g, mode, rand)) return true;
    return false;
  };

  // 새 판: K 가지 그림을 짝수 개씩 깔고, 끝까지 풀리는 배치가 나올 때까지 다시 섞어요.
  // minRate 를 주면 '보이는 짝을 아무거나 골라도 끝까지 가는 비율'이 그 이상인 판만 골라요(막다른 길이 너무 많은 판을 걸러 내요).
  function make(R, C, K, mode, rand, minRate = 0) {
    const pairs = (R * C) / 2;
    const bag = [];
    for (let i = 0; i < pairs; i++) bag.push(i % K, i % K);
    let g = null, best = null, bestRate = -1, cands = 0;
    for (let attempt = 0; attempt < 400; attempt++) {
      shuffleArr(bag, rand);
      g = empty(R, C);
      let id = 1, k = 0;
      for (let r = 1; r <= R; r++) for (let c = 1; c <= C; c++) g[r][c] = { id: id++, t: bag[k++] };
      if (!solvable(g, mode, rand)) continue;
      if (!minRate) return g;
      const T = 12; let ok = 0;
      for (let i = 0; i < T; i++) if (solveGreedy(g, mode, rand)) ok++;
      const rate = ok / T;
      if (rate >= minRate) return g;
      if (rate > bestRate) { best = g; bestRate = rate; }
      if (++cands >= 16) return best;
    }
    return best || g;
  }

  // 남은 타일의 그림만 서로 바꿔요(자리는 그대로). 풀리는 배치를 찾아요.
  function shuffle(g, mode, rand) {
    const cells = [];
    for (const row of g) for (const x of row) if (x) cells.push(x);
    const types = cells.map(x => x.t);
    const before = types.join();
    let fallback = null;
    for (let attempt = 0; attempt < 300; attempt++) {
      shuffleArr(types, rand);
      cells.forEach((x, i) => { x.t = types[i]; });
      if (cells.length > 2 && types.join() === before) continue;
      if (solvable(g, mode, rand, 4)) return g;
      if (!fallback && findMove(g)) fallback = types.slice();
    }
    if (fallback) cells.forEach((x, i) => { x.t = fallback[i]; });
    return g;
  }

  return { rng, empty, clone, dims, clear, path, moves, findMove, count, gravity, solveGreedy, solvable, make, shuffle };
})();
if (typeof module !== 'undefined') module.exports = SC;
