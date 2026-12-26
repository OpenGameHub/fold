// Fold rules. Cells are 0 (blank paper) or a colour number. Pure: input states are never changed.
(function (root) {
  'use strict';
  const isClear = (s) => s.cells.every((c) => !c);

  // axis 'x': vertical crease before column k. axis 'y': horizontal crease before row k.
  // The smaller side always lands on the bigger one, so a fold is fully described by its crease.
  function fold(s, axis, k) {
    const len = axis === 'x' ? s.w : s.h, other = axis === 'x' ? s.h : s.w;
    if (!(k > 0 && k < len)) return { ok: false, clash: [] };
    const n = Math.max(k, len - k), keepHigh = len - k >= k;
    const at = (i, o) => (i < 0 || i >= len ? -1 : axis === 'x' ? o * s.w + i : i * s.w + o);
    const w = axis === 'x' ? n : s.w, h = axis === 'x' ? s.h : n;
    const cells = Array(w * h).fill(0), clash = [], pops = [];
    for (let o = 0; o < other; o++) {
      for (let j = 0; j < n; j++) {
        const lo = at(k - 1 - j, o), hi = at(k + j, o);
        const a = lo < 0 ? 0 : s.cells[lo], b = hi < 0 ? 0 : s.cells[hi];
        const d = keepHigh ? j : n - 1 - j;
        const to = axis === 'x' ? o * w + d : d * w + o;
        if (a && b) {
          if (a !== b) clash.push(lo, hi);
          else pops.push({ at: to, color: a });
        } else cells[to] = a || b;
      }
    }
    if (clash.length) return { ok: false, clash };
    return { ok: true, state: { w, h, cells }, pops };
  }
  function moves(s) {
    const out = [];
    for (let k = 1; k < s.w; k++) if (fold(s, 'x', k).ok) out.push(['x', k]);
    for (let k = 1; k < s.h; k++) if (fold(s, 'y', k).ok) out.push(['y', k]);
    return out;
  }
  const status = (s) => (isClear(s) ? 'won' : moves(s).length ? 'play' : 'lost');
  // A fold [axis, k] that still leads to blank paper, or null.
  function solve(state) {
    const dead = new Set();
    function go(s) {
      const key = s.w + ':' + s.cells.join('');
      if (dead.has(key)) return null;
      for (const m of moves(s)) {
        const next = fold(s, m[0], m[1]).state;
        if (isClear(next) || go(next)) return m;
      }
      dead.add(key);
      return null;
    }
    return go(state);
  }
  function parse(row) {
    const rows = row.split('/');
    return { w: rows[0].length, h: rows.length, cells: rows.join('').split('').map(Number) };
  }
  const api = { solve, fold, moves, status, parse, isClear };
  root.FoldRules = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
