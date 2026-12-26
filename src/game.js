(function () {
  'use strict';
  const R = window.FoldRules, sfx = window.Sfx;
  const COL = { 1: '#d43d2a', 2: '#1f6fc4', 3: '#e0a100', 4: '#2f8f5b' };
  const FOLD_TIME = 0.34;
  // sel = crease being shown {axis, k, p}: p is how far the flap has turned, 0 to 1
  const G = { state: null, T: 40, x: null, y: null, sel: null, drag: null, anim: null, bad: null, folds: 0 };

  function reset(state) { G.state = state; G.sel = G.drag = G.anim = G.bad = null; }
  const flapIsLow = (axis, k) => k <= (axis === 'x' ? G.state.w : G.state.h) - k;

  function commit(axis, k, from) {
    const before = G.state, r = R.fold(before, axis, k);
    G.sel = { axis, k, p: from };
    if (!r.ok) {
      G.anim = { t: 0, from, to: 0.8, back: true };
      sfx.rotate();
      Kit.after(FOLD_TIME, () => { G.bad = { cells: r.clash, t: 0.7 }; sfx.deny(); });
      Kit.after(FOLD_TIME * 2, () => { G.sel = G.anim = null; });
      return;
    }
    Kit.remember(before); Kit.clearTip();
    G.anim = { t: 0, from, to: 1 };
    sfx.rotate();
    Kit.after(FOLD_TIME, () => {
      // the bigger side stays where it is on the table, then the paper slides back to the middle
      if (flapIsLow(axis, k)) G[axis] += k * G.T;
      G.state = r.state; G.sel = G.anim = null; G.folds++;
      sfx.swap();
      r.pops.forEach((p) => Kit.burst(G.x + (p.at % r.state.w + 0.5) * G.T, G.y + (Math.floor(p.at / r.state.w) + 0.5) * G.T, COL[p.color], G.T * 0.13));
      if (r.pops.length) sfx.pop(Math.min(8, r.pops.length));
      Kit.refresh();
      const st = R.status(G.state);
      if (st !== 'play') Kit.end(st === 'won', 0);
    });
  }

  // Shapes as well as colours, so colour is never the only clue.
  function stamp(c, x, y, r, col) {
    c.fillStyle = COL[col]; c.beginPath();
    if (col === 1) c.arc(x, y, r, 0, 7);
    if (col === 2) c.roundRect(x - r * .9, y - r * .9, r * 1.8, r * 1.8, r * .15);
    if (col === 3) { c.moveTo(x, y - r * 1.05); c.lineTo(x + r * 1.1, y + r * .85); c.lineTo(x - r * 1.1, y + r * .85); c.closePath(); }
    if (col === 4) { const a = r * .36; [[-a, -r], [a, -r], [a, -a], [r, -a], [r, a], [a, a], [a, r], [-a, r], [-a, a], [-r, a], [-r, -a], [-a, -a]].forEach(([u, v]) => c.lineTo(x + u, y + v)); c.closePath(); }
    c.fill();
  }
  function cells(c, x0, x1, y0, y1, back) {
    const s = G.state, T = G.T;
    c.fillStyle = back ? '#efe6d2' : '#fffaf0';
    c.fillRect(x0 * T, y0 * T, (x1 - x0) * T, (y1 - y0) * T);
    c.strokeStyle = '#d9cfba'; c.lineWidth = 1; c.beginPath();
    for (let x = x0; x <= x1; x++) { c.moveTo(x * T, y0 * T); c.lineTo(x * T, y1 * T); }
    for (let y = y0; y <= y1; y++) { c.moveTo(x0 * T, y * T); c.lineTo(x1 * T, y * T); }
    c.stroke();
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * s.w + x;
      if (G.bad && G.bad.cells.includes(i)) { c.fillStyle = 'rgba(212, 61, 42, .3)'; c.fillRect(x * T, y * T, T, T); }
      if (s.cells[i]) stamp(c, (x + 0.5) * T, (y + 0.5) * T, T * 0.29, s.cells[i]);
    }
  }
  function creaseAt(axis, v) {
    const len = axis === 'x' ? G.state.w : G.state.h;
    return len < 2 ? 0 : Math.max(1, Math.min(len - 1, Math.round((v - G[axis]) / G.T)));
  }

  // The menu shows one move on a loop: a strip folds in half and its matching shapes vanish.
  function art(c, W, H, t) {
    const T = t % 4, S = 54, x = W / 2, y = H / 2 - S / 2, p = Math.max(0, Math.min(1, (T - 0.9) / 0.8)), m = Math.cos(Math.PI * p * p * (3 - 2 * p));
    const gone = T > 1.75, half = (dir, back) => {
      c.fillStyle = back ? '#efe6d2' : '#fffaf0'; c.fillRect(dir < 0 ? -2 * S : 0, 0, 2 * S, S);
      c.strokeStyle = '#d9cfba'; c.lineWidth = 1; c.strokeRect(dir < 0 ? -2 * S : 0, 0, S, S); c.strokeRect(dir < 0 ? -S : S, 0, S, S);
      const pop = gone ? Math.max(0, 1 - (T - 1.75) * 5) : 1;
      if (pop) { stamp(c, dir * S / 2, S / 2, 17 * pop, 1); stamp(c, dir * S * 1.5, S / 2, 17 * pop, 2); }
    };
    c.save(); c.translate(x - (gone ? Math.min(1, (T - 1.75) * 3) * S : 0), y);
    c.globalAlpha = T > 3.4 ? Math.max(0, 1 - (T - 3.4) * 4) : t < 4 ? 1 : Math.min(1, T * 4);
    c.fillStyle = 'rgba(36, 56, 74, .18)'; c.fillRect(m > 0 ? -2 * S * m + 4 : 4, 6, 2 * S * (1 + Math.max(0, m)), S);
    half(1); c.scale(m, 1); half(-1, m < 0);
    c.restore();
  }

  G.stamp = stamp;
  window.Game = G;
  let def = null;
  Kit.run({
    id: 'fold', title: 'Fold', tagline: 'Fold the paper until every shape is gone.', levels: window.LEVELS,
    boardLabel: 'Sheet of paper. Arrow keys choose a crease, Enter folds.',
    confetti: Object.values(COL), lostText: 'No fold is possible, but shapes are left on the paper.',
    tips: {
      1: 'Swipe across the paper to fold it at that line. Matching shapes that touch vanish.',
      2: 'Different shapes can never land on each other. That fold springs back and costs nothing.',
      4: 'Paper only gets smaller. Keep space for the folds you need later.',
      7: 'A shape landing on blank paper stays there, on top.',
    },
    help: ['Swipe across the paper. It folds at the line nearest to where you started.', 'You can also tap a marker on the edge, then tap it again to fold.', 'The smaller side always folds onto the bigger side.', 'Matching shapes that land on each other vanish. Different shapes block the fold.', 'Clear every shape before the paper runs out of folds.'],
    start(d) { def = d; reset(R.parse(d.sheet)); G.x = G.y = null; G.folds = 0; },
    art, hintText: 'Fold at the red line.',
    hint() { const m = R.solve(G.state); if (!m) return 'dead'; G.sel = { axis: m[0], k: m[1], p: 0.2 }; return 'move'; },
    restore(s) { reset(s); G.folds--; },
    hud() { return { sub: 'Folds made: ' + G.folds, num: G.state.cells.filter(Boolean).length, label: 'shapes left' }; },
    down(x, y) { G.drag = { x, y, axis: null }; },
    move(x, y) {
      const d = G.drag;
      if (!d) return;
      const dx = x - d.x, dy = y - d.y;
      if (!d.axis) {
        if (Math.hypot(dx, dy) < 12) return;
        d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        d.k = creaseAt(d.axis, d[d.axis]);
      }
      G.sel = d.k ? { axis: d.axis, k: d.k, p: Math.min(0.9, Math.abs(d.axis === 'x' ? dx : dy) / (G.T * 2.4)) } : null;
    },
    up(x, y) {
      const d = G.drag; G.drag = null;
      if (d && d.axis) {
        const s = G.sel;
        if (s && s.p > 0.4) commit(s.axis, s.k, s.p); else G.sel = null;
        return;
      }
      const axis = y < G.y ? 'x' : x < G.x ? 'y' : null, k = axis && creaseAt(axis, axis === 'x' ? x : y);
      if (!k) { G.sel = null; return; }
      if (G.sel && G.sel.axis === axis && G.sel.k === k) commit(axis, k, G.sel.p);
      else { G.sel = { axis, k, p: 0.25 }; sfx.select(); }
    },
    cancel() { G.drag = null; if (!G.anim) G.sel = null; },
    key(k) {
      if (k === 'Enter') { if (G.sel) commit(G.sel.axis, G.sel.k, G.sel.p); return; }
      const axis = k === 'ArrowLeft' || k === 'ArrowRight' ? 'x' : 'y', d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1, len = axis === 'x' ? G.state.w : G.state.h;
      if (len < 2) return;
      const at = G.sel && G.sel.axis === axis ? G.sel.k + d : Math.floor(len / 2);
      G.sel = { axis, k: Math.max(1, Math.min(len - 1, at)), p: 0.25 };
    },
    draw(c, W, H, dt) {
      const s = G.state, first = R.parse(def.sheet), T = (G.T = Math.min((W - 56) / first.w, (H - 60) / first.h, 80));
      const cx = (W - s.w * T) / 2, cy = (H - s.h * T) / 2, e = 1 - Math.exp(-dt * 9);
      if (G.x === null) { G.x = cx; G.y = cy; }
      G.x += (cx - G.x) * e; G.y += (cy - G.y) * e;
      if (G.bad && (G.bad.t -= dt) <= 0) G.bad = null;
      if (G.anim && G.sel) {
        const a = G.anim; a.t += dt;
        const u = Math.min(1, a.t / FOLD_TIME), v = a.back && a.t > FOLD_TIME ? 1 - Math.min(1, a.t / FOLD_TIME - 1) : u;
        G.sel.p = (a.back && a.t > FOLD_TIME ? 0 : a.from) + (a.to - (a.back && a.t > FOLD_TIME ? 0 : a.from)) * v;
      }
      c.save(); c.translate(G.x, G.y);
      const f = G.sel;
      // edge markers
      const tab = (x, y, on, axis) => {
        c.fillStyle = on ? '#d43d2a' : '#6f879a'; c.beginPath();
        if (axis === 'x') { c.moveTo(x - 7, y - 11); c.lineTo(x + 7, y - 11); c.lineTo(x, y); } else { c.moveTo(x - 11, y - 7); c.lineTo(x - 11, y + 7); c.lineTo(x, y); }
        c.fill();
      };
      for (let k = 1; k < s.w; k++) tab(k * T, -7, f && f.axis === 'x' && f.k === k, 'x');
      for (let k = 1; k < s.h; k++) tab(-7, k * T, f && f.axis === 'y' && f.k === k, 'y');
      if (!f) { c.fillStyle = 'rgba(36, 56, 74, .18)'; c.fillRect(4, 6, s.w * T, s.h * T); cells(c, 0, s.w, 0, s.h); } else {
        const x = f.axis === 'x', low = flapIsLow(f.axis, f.k), k = f.k;
        const lowR = x ? [0, k, 0, s.h] : [0, s.w, 0, k], highR = x ? [k, s.w, 0, s.h] : [0, s.w, k, s.h];
        cells(c, ...(low ? highR : lowR));
        const m = Math.cos(Math.PI * f.p), at = k * T;
        c.save();
        c.translate(x ? at : 0, x ? 0 : at); c.scale(x ? m : 1, x ? 1 : m); c.translate(x ? -at : 0, x ? 0 : -at);
        c.globalAlpha = m < 0 ? 0.88 : 1; // see through the flap enough to compare shapes
        cells(c, ...(low ? lowR : highR), m < 0);
        c.restore();
        c.strokeStyle = '#d43d2a'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath();
        if (x) { c.moveTo(at, 0); c.lineTo(at, s.h * T); } else { c.moveTo(0, at); c.lineTo(s.w * T, at); }
        c.stroke(); c.setLineDash([]);
      }
      c.restore();
    },
  });
})();
