// Makes src/levels.js. Run: node tools/make-levels.js (takes a few minutes; levels change only if you edit the plan)
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), rng = require('./rng.js');

// Exact chance that random legal folding wins, plus the shortest winning line. null = too big to solve.
function analyse(start, cap = 60000) {
  const memo = new Map();
  function go(s) {
    const key = s.w + ':' + s.cells.join('');
    if (memo.has(key)) return memo.get(key);
    if (memo.size > cap) throw new Error('cap');
    let out;
    if (R.isClear(s)) out = { p: 1, line: [] };
    else {
      const ms = R.moves(s);
      let p = 0, line = null;
      for (const m of ms) {
        const sub = go(R.fold(s, m[0], m[1]).state);
        p += sub.p;
        if (sub.line && (!line || sub.line.length + 1 < line.length)) line = [m, ...sub.line];
      }
      out = { p: ms.length ? p / ms.length : 0, line };
    }
    memo.set(key, out);
    return out;
  }
  try { return go(start); } catch (e) { return null; }
}
module.exports = { analyse };

if (require.main === module) {
  // Works backwards: start with blank paper, unfold it, and print matching pairs across each crease.
  const make = (rnd, W, H, cols, density) => {
    let s = { w: 1 + Math.floor(rnd() * 2), h: 1 + Math.floor(rnd() * 2) };
    s.cells = Array(s.w * s.h).fill(0);
    while (s.w < W || s.h < H) {
      const axis = s.w >= W ? 'y' : s.h >= H ? 'x' : rnd() < 0.5 ? 'x' : 'y';
      const len = axis === 'x' ? s.w : s.h, max = axis === 'x' ? W : H;
      const k = 1 + Math.floor(rnd() * Math.min(len, max - len));
      const w = axis === 'x' ? s.w + k : s.w, h = axis === 'x' ? s.h : s.h + k;
      const cells = Array(w * h).fill(0), before = rnd() < 0.5; // which side the flap opens to
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = axis === 'x' ? x : y, c = s.cells[y * s.w + x];
        const j = before ? i : len - 1 - i; // distance from the crease
        const put = (q, v) => { if (axis === 'x') cells[y * w + q] = v; else cells[q * w + x] = v; };
        const stay = before ? i + k : i, flap = before ? k - 1 - i : len + j;
        if (j >= k) put(stay, c);
        else if (c) put(rnd() < 0.5 ? stay : flap, c);
        else if (rnd() < density) { const v = 1 + Math.floor(rnd() * cols); put(stay, v); put(flap, v); }
      }
      s = { w, h, cells };
    }
    return s;
  };
  // [levels, width, height, colours, aim for 1-in-N odds from, to, seconds]
  const PLAN = [
    [1, 4, 2, 2, 2, 4, 2], [2, 4, 4, 2, 4, 15, 3], [3, 5, 5, 3, 20, 80, 10], [5, 6, 6, 3, 100, 1e9, 40],
    [6, 6, 7, 3, 300, 1e9, 60], [6, 7, 7, 4, 500, 1e9, 90], [7, 8, 8, 4, 1000, 1e9, 150],
  ];
  const rnd = rng(404), out = [];
  for (const [count, W, H, cols, lo, hi, secs] of PLAN) {
    const found = [], end = Date.now() + secs * 1000;
    while (Date.now() < end || found.length < count) {
      const s = make(rnd, W, H, cols, 0.1 + rnd() * 0.5);
      if (s.cells.filter(Boolean).length < W * H * 0.3) continue;
      const a = analyse(s);
      if (!a || !a.p) continue;
      const odds = Math.round(1 / a.p);
      if (odds < lo || odds > hi) continue;
      found.push({ sheet: s.cells.join('').match(new RegExp('.{' + W + '}', 'g')).join('/'), odds, line: a.line });
    }
    found.sort((a, b) => a.odds - b.odds);
    const picked = W < 6 ? Array.from({ length: count }, (_, i) => found[Math.floor((i + 0.5) * found.length / count)]) : found.slice(-count);
    out.push(...picked);
    console.log(W + 'x' + H, 'found', found.length, 'odds', picked.map((l) => l.odds).join(' '), 'folds', picked.map((l) => l.line.length).join(' '));
  }
  fs.writeFileSync(path.join(__dirname, '../src/levels.js'), '// Made by tools/make-levels.js. odds: random play wins 1 time in this many. line: one solution.\n(function (root) {\n  const L = [\n' + out.map((l) => '    ' + JSON.stringify(l)).join(',\n') + ',\n  ];\n  root.LEVELS = L;\n  if (typeof module === \'object\' && module.exports) module.exports = L;\n})(typeof window !== \'undefined\' ? window : globalThis);\n');
}
