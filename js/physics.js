// Gloop Beach: rules, physics and computer players. No drawing here, so it also runs in Node for tests.
// Units: 1 = about half a gloop. The court is 16 wide, the net stands at x = 0, the sand is y = 0.
(function (root) {
'use strict';
var DT = 1 / 120, W = 8, NET_R = 0.13;
var BASE = { g: 25, ballR: 0.62, netH: 3.9, hit: 14.9, run: 7.7, jump: 17.2, pgHold: 42, pgFall: 76, size: 1, wind: 0, smash: 23.5, rest: 0.8 };
var LOW = { y: 0.68, r: 0.74 }, TOP = { y: 1.38, r: 0.56 };   // the two circles a gloop is made of
var TOUCHES = 3;

// Wild rounds: each one bends a rule for a single rally.
var WILD = {
  moon: { g: 11.5, hit: 10.6, jump: 15, pgHold: 24, pgFall: 40, smash: 17 },
  giant: { ballR: 1.15, hit: 16.2 },
  tiny: { ballR: 0.36, hit: 15.8 },
  tall: { netH: 5.1, hit: 17.2 },
  mega: { size: 1.42, jump: 16.2 },
  wind: { wind: 5 },
  turbo: { g: 36, hit: 19, run: 10.2, jump: 20.5, pgHold: 60, pgFall: 95, smash: 27 },
  bouncy: { rest: 1.12, hit: 16.4 }
};
// Power-ups: bubbles that the ball or a gloop can pop. Whoever touched the ball last (or popped it) gets the effect for the team.
// t = seconds of play it lasts. Trampoline and fireball wait until they are used.
var POW = { tramp: 0, fire: 0, big: 9, small: 9, ice: 5.5, jump: 9 }, PK = ['tramp', 'fire', 'big', 'small', 'ice', 'jump'], CAP_R = .72;
function has(S, k, side) { return S.eff[k][side] > 0; }
function sizeOf(S, p) { return Math.min(1.75, S.R.size * (has(S, 'big', p.side) ? 1.36 : 1) * (has(S, 'small', 1 - p.side) ? .7 : 1)); }
function runOf(S, p) { return S.R.run * (p.spd || 1) * (has(S, 'jump', p.side) ? 1.15 : 1) * (has(S, 'ice', 1 - p.side) ? .72 : 1); }
function jumpOf(S, p) { return S.R.jump * (has(S, 'jump', p.side) ? 1.16 : 1); }
function noEff() { var o = {}; PK.forEach(function (k) { o[k] = [0, 0]; }); return o; }
function powers(S) {
  var i, k, b = S.ball, c = S.cap; for (i = 0; i < S.P.length; i++) S.P[i].k += (sizeOf(S, S.P[i]) - S.P[i].k) * Math.min(1, DT * 7);
  if (!S.live || b.hold) return; for (k in S.eff) if (POW[k]) for (i = 0; i < 2; i++) if (S.eff[k][i] > 0) S.eff[k][i] = Math.max(0, S.eff[k][i] - DT);
  if (!S.pow) return;
  if (!c) { S.capT -= DT; if (S.capT <= 0) { var L = PK.filter(function (q) { return q !== S.lastCap && !(S.eff[q][0] && S.eff[q][1]); }), w = L[Math.random() * L.length | 0]; S.lastCap = w; S.cap = { w: w, x: (Math.random() < .5 ? -1 : 1) * (1.3 + Math.random() * 4.6), y: 4.5 + Math.random() * 1.5 + (S.R.netH - 3.9) * .6, t: 0 }; S.ev.push({ k: 'cap', x: S.cap.x, y: S.cap.y }); } return; }
  c.t += DT; if (c.t > 10) { S.cap = null; S.capT = 2 + Math.random() * 3; return; } if (c.t < .35) return;
  var who = null, side = -1, dx = b.x - c.x, dy = b.y - c.y, m = S.R.ballR + CAP_R; if (dx * dx + dy * dy < m * m && S.last >= 0) { side = S.last; who = S.lastP; }
  for (i = 0; i < S.P.length && side < 0; i++) { var p = S.P[i]; dx = p.x - c.x; dy = p.y + TOP.y * p.k - c.y; m = TOP.r * p.k + CAP_R; if (dx * dx + dy * dy < m * m) { side = p.side; who = p; } }
  if (side < 0) return; S.eff[c.w][side] = POW[c.w] || 1; S.cap = null; S.capT = 4.5 + Math.random() * 4; S.path = null; S.ev.push({ k: 'pow', w: c.w, side: side, p: who, x: c.x, y: c.y });
}
function rules(w) { var o = {}, k; for (k in BASE) o[k] = BASE[k]; if (w && WILD[w]) for (k in WILD[w]) o[k] = WILD[w][k]; return o; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }

function mkPlayer(side, slot, n) {
  return { side: side, slot: slot, n: n, x: 0, y: 0, vx: 0, vy: 0, ground: true, held: false, jc: 0, spikeT: 0, spikeCd: 0, cool: 0, ax: 0, jump: false, k: 1, face: side ? -1 : 1, ai: null, st: { hits: 0, smash: 0, pts: 0 } };
}
// teams: [n left, n right]
function create(teams) {
  var S = { t: 0, R: rules(null), wild: null, ball: { x: 0, y: 5, vx: 0, vy: 0, rot: 0, w: 0, hold: true, hot: 0 }, P: [], touches: [0, 0], last: -1, lastP: null, server: 0, live: false, dead: 0, rally: 0, ev: [], path: null, pathAt: 0, serveT: 0, pow: false, cap: null, capT: 3, eff: noEff() };
  var i; for (i = 0; i < teams[0]; i++) S.P.push(mkPlayer(0, i, teams[0])); for (i = 0; i < teams[1]; i++) S.P.push(mkPlayer(1, i, teams[1]));
  return S;
}
function home(p) { var s = p.side ? 1 : -1; if (p.n === 1) return s * 4.1; return s * (p.slot === 0 ? 5.6 : 2.5); }
function serve(S, side, wild, keep) {
  var s = side ? 1 : -1; S.wild = wild || null; S.R = rules(wild); S.server = side;
  if (S.R.wind && Math.random() < .5) S.R.wind = -S.R.wind;
  S.ball = { x: s * 4.6, y: 3.75 + (S.R.ballR - .62) + (S.R.size - 1) * 1.5, vx: 0, vy: 0, rot: S.ball.rot, w: 0, hold: true, hot: 0 };
  S.touches = [0, 0]; S.last = -1; S.lastP = null; S.live = true; S.dead = 0; S.rally = 0; S.serveT = 0; S.path = null; S.turn = (S.turn || 0) + 1;
  S.cap = null; S.capT = 1.8 + Math.random() * 3.5; if (!keep) S.eff = noEff();
  S.P.forEach(function (p) { if (!keep) { p.x = home(p); p.y = 0; p.vx = p.vy = 0; p.ground = true; } p.spikeT = p.cool = 0; if (p.ai) p.ai.plan = null; });
  S.ev.push({ k: 'serve', side: side });
}
function serverOf(S) { var l = S.P.filter(function (p) { return p.side === S.server; }); if (l.length === 1) return l[0]; return l[0].slot === 0 ? l[0] : l[1]; }

function stepPlayer(S, p) {
  var R = S.R, s = p.side ? 1 : -1, k = p.k, ice = has(S, 'ice', 1 - p.side), J = jumpOf(S, p), inn = LOW.r * k + NET_R + .02, out = W - LOW.r * k + .3;
  var want = clamp(p.ax, -1, 1) * runOf(S, p), a = (p.ground ? ice ? 11 : 95 : ice ? 14 : 70) * DT;
  p.vx += clamp(want - p.vx, -a, a);
  // a press of jump: off the ground it jumps, in the air it starts a smash
  if (p.jump && !p.held) {
    if (p.ground) { p.vy = J; p.ground = false; S.ev.push({ k: 'jump', p: p }); }
    else if (p.y < .55 && p.vy < 0) p.buf = .12;                      // pressed a moment too early: jump on landing
    else if (p.spikeCd <= 0) { p.spikeT = .24; p.spikeCd = .42; S.ev.push({ k: 'swing', p: p }); }
  }
  p.held = p.jump; if (p.buf > 0) p.buf -= DT;
  if (!p.ground) {
    p.vy -= (p.jump && p.vy > 0 || p.spikeT > 0 ? R.pgHold : p.vy > 0 ? (R.pgHold + R.pgFall) / 2 : R.pgFall * .72) * DT; p.y += p.vy * DT;
    if (p.y <= 0) { S.ev.push({ k: 'land', p: p, v: -p.vy }); p.y = 0; p.vy = 0; p.ground = true; p.spikeT = 0; if (p.buf > 0 && p.jump) { p.vy = J; p.ground = false; p.buf = 0; S.ev.push({ k: 'jump', p: p }); } }
  }
  p.x += p.vx * DT; var lo = s < 0 ? -out : inn, hi = s < 0 ? -inn : out;
  if (p.x < lo) { p.x = lo; if (p.vx < 0) p.vx = 0; } if (p.x > hi) { p.x = hi; if (p.vx > 0) p.vx = 0; }
  if (p.cool > 0) p.cool -= DT; if (p.spikeT > 0) p.spikeT -= DT; if (p.spikeCd > 0) p.spikeCd -= DT;
}
// flight of the ball alone: gravity, wind, walls, net
function stepBall(b, R, dt, ev) {
  b.vy -= R.g * dt; b.vx += R.wind * dt * (b.y > 1 ? 1 : 0);
  var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), mx = 30; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
  b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.w * dt;
  var r = R.ballR, lim = W + .55 - r;
  if (b.x < -lim && b.vx < 0) { b.x = -lim; b.vx *= -.82 * (R.rest > 1 ? 1.2 : 1); b.w *= -.6; if (ev) ev.push({ k: 'wall', x: -W - .55, y: b.y, v: Math.abs(b.vx) }); }
  if (b.x > lim && b.vx > 0) { b.x = lim; b.vx *= -.82 * (R.rest > 1 ? 1.2 : 1); b.w *= -.6; if (ev) ev.push({ k: 'wall', x: W + .55, y: b.y, v: Math.abs(b.vx) }); }
  var m = r + NET_R;
  if (b.y < R.netH) { if (Math.abs(b.x) < m) { var d = b.x > 0 || (b.x === 0 && b.vx < 0) ? 1 : -1; b.x = d * m; if (b.vx * d < 0) { if (ev) ev.push({ k: 'net', y: b.y, v: Math.abs(b.vx) }); b.vx *= -.62; b.vy *= .92; b.hot = 0; } } }
  else {
    var dx = b.x, dy = b.y - R.netH, q = Math.sqrt(dx * dx + dy * dy);
    if (q < m) { if (q < 1e-4) { dx = .01; dy = 1; q = 1; } var nx = dx / q, ny = dy / q, vn = b.vx * nx + b.vy * ny; b.x = nx * m; b.y = R.netH + ny * m; if (vn < 0) { b.vx -= 1.72 * vn * nx; b.vy -= 1.72 * vn * ny; if (Math.abs(b.vx) < .6) b.vx += (nx >= 0 ? 1 : -1) * .8; b.hot = 0; if (ev) ev.push({ k: 'tape', v: -vn }); } }
  }
}
function smashDir(S, p, b) {
  // The smash always clears the tape. Steering towards the net makes it steep, away makes it long.
  var R = S.R, f = p.side ? -1 : 1, steer = clamp(p.ax * f, -1, 1), deep = f * clamp(5 - steer * 2.4, 2, 7.4), dx = deep - b.x, dy = R.ballR - b.y;
  var tx = -b.x, ty = R.netH + R.ballR + NET_R + .28 - b.y, a = Math.atan2(dy, Math.abs(dx)), c = Math.abs(tx) > .15 ? Math.atan2(ty, Math.abs(tx)) + .05 : -9;
  if (a < c) a = c; a = Math.min(a, 1.1); return { x: Math.cos(a) * f, y: Math.sin(a) };
}
// A fireball flies flat and fast from anywhere: the lowest line that still clears the net.
function fireDir(S, p, b, v) { var R = S.R, f = p.side ? -1 : 1, X = Math.abs(b.x), a = -.6, need = R.netH + R.ballR + NET_R + .25, c; for (; a < 1.35; a += .03) { c = Math.cos(a); if (b.y + Math.tan(a) * X - R.g * X * X / (2 * v * v * c * c) >= need) break; } return { x: Math.cos(a) * f, y: Math.sin(a) }; }
function hitBall(S, p, nx, ny, circ) {
  var R = S.R, b = S.ball, f = p.side ? -1 : 1, v, sm = false;
  if (has(S, 'fire', p.side) && !b.hold) {
    S.eff.fire[p.side] = 0; v = Math.min(29, R.smash * 1.16); var u = fireDir(S, p, b, v); b.vx = u.x * v; b.vy = u.y * v; b.w = -f * 34; b.hot = 1; p.spikeT = 0; sm = 'fire'; p.st.smash++;
  } else if (p.spikeT > 0 && !p.ground && b.y > R.netH * .72 && !b.hold) {
    var d = smashDir(S, p, b); b.vx = d.x * R.smash; b.vy = d.y * R.smash; b.w = -f * 26; b.hot = 1; p.spikeT = 0; sm = true; p.st.smash++;
  } else {
    var pv = p.vx * nx + p.vy * ny; v = R.hit + clamp(pv, 0, 14) * .15; if (R.rest > 1) v *= 1.12;
    b.vx = nx * v + p.vx * .12; b.vy = ny * v; b.w = -b.vx * 1.1; b.hot = 0;
  }
  b.hold = false; return sm;
}
function collide(S, p) {
  var b = S.ball, R = S.R, k = p.k, best = null, i, c, dx, dy, d, m;
  for (i = 0; i < 2; i++) { c = i ? TOP : LOW; dx = b.x - p.x; dy = b.y - (p.y + c.y * k); m = R.ballR + c.r * k; d = Math.sqrt(dx * dx + dy * dy); if (d < m && (!best || m - d > best.pen)) best = { nx: d ? dx / d : 0, ny: d ? dy / d : 1, pen: m - d, m: m, c: c }; }
  if (!best) return;
  var ap = (b.vx - p.vx) * best.nx + (b.vy - p.vy) * best.ny;
  b.x = p.x + best.nx * best.m; b.y = p.y + best.c.y * k + best.ny * best.m;
  if (ap > 0 && !b.hold) return;
  if (!S.live) { b.vx = best.nx * 7; b.vy = best.ny * 7 + 2; b.hot = 0; b.hold = false; return; }
  var first = b.hold, speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy), hot = b.hot, sm = hitBall(S, p, best.nx, best.ny);
  if (p.cool <= 0) {
    p.cool = .2; S.touches[p.side]++; S.touches[1 - p.side] = 0; if (S.last !== p.side) S.rally++; S.last = p.side; S.lastP = p; p.st.hits++;
    S.ev.push({ k: 'hit', p: p, x: b.x - best.nx * R.ballR, y: b.y - best.ny * R.ballR, nx: best.nx, ny: best.ny, smash: !!sm, fire: sm === 'fire', save: hot && !sm, v: speed, first: first, n: S.touches[p.side] });
    if (S.touches[p.side] > TOUCHES) score(S, 1 - p.side, 'touch');
  }
  S.path = null;
}
function score(S, side, why) { if (!S.live) return; S.live = false; S.dead = 0; S.ev.push({ k: 'point', side: side, why: why, x: S.ball.x, p: S.lastP && S.lastP.side === side ? S.lastP : null, hot: S.ball.hot, rally: S.rally }); }
function step(S) {
  var b = S.ball, R = S.R, i; S.t += DT; if (!S.live) S.dead += DT;
  for (i = 0; i < S.P.length; i++) { if (S.P[i].ai) think(S, S.P[i]); stepPlayer(S, S.P[i]); }
  // team mates nudge each other apart instead of standing inside one another
  for (i = 0; i < S.P.length; i++) for (var j = i + 1; j < S.P.length; j++) { var p = S.P[i], q = S.P[j]; if (p.side === q.side && Math.abs(p.y - q.y) < 1.3) { var dx = q.x - p.x, m = LOW.r * .85 * (p.k + q.k); if (Math.abs(dx) < m) { var u = (m - Math.abs(dx)) * 7 * DT * (dx < 0 || (dx === 0 && p.slot) ? -1 : 1); p.x -= u; q.x += u; } } }
  if (b.hold) { S.serveT += DT; if (S.serveT > 9) { b.hold = false; S.path = null; } }
  else { var vx = b.vx; stepBall(b, R, DT, S.ev); if (b.vx * vx < 0) S.path = S.path; }
  for (i = 0; i < S.P.length; i++) collide(S, S.P[i]);
  powers(S);
  var sd = b.x < 0 ? 0 : 1;
  if (b.y < R.ballR && S.live && !b.hold && has(S, 'tramp', sd)) { // saved: the sand gives it back
    S.eff.tramp[sd] = 0; b.y = R.ballR; b.vy = Math.sqrt(2 * R.g * (R.netH + 1.9)); b.vx = clamp(b.vx * .25, -2.5, 2.5); b.w *= .3; b.hot = 0; S.touches[sd] = 0; S.path = null; S.ev.push({ k: 'tramp', side: sd, x: b.x });
  }
  if (b.y < R.ballR) {
    var v = -b.vy; b.y = R.ballR; if (v > 1.2) S.ev.push({ k: 'sand', x: b.x, v: v, hot: b.hot });
    if (S.live) score(S, b.x < 0 ? 1 : 0, 'sand');
    b.vy = v > 1.6 ? v * .42 : 0; b.vx *= .7; b.w = -b.vx / R.ballR; b.hot = 0;
  }
  if (!b.hold && !S.path) { S.path = predict(b, R); S.pathAt = S.t; S.pathN = (S.pathN || 0) + 1; }
}
function predict(b, R) {
  var c = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, rot: 0, w: 0, hot: 0 }, out = [], h = 1 / 60, t = 0;
  while (t < 3.6) { stepBall(c, R, h / 2); stepBall(c, R, h / 2); t += h; out.push({ t: t, x: c.x, y: c.y, vy: c.vy }); if (c.y < R.ballR) break; }
  return out;
}

/* ---------- computer players ---------- */
var LV = [
  { react: .34, err: .62, att: .08, spd: .74, aim: 0, late: .1 },
  { react: .25, err: .4, att: .3, spd: .85, aim: .2, late: .07 },
  { react: .17, err: .25, att: .55, spd: .94, aim: .5, late: .045 },
  { react: .1, err: .14, att: .8, spd: 1, aim: .8, late: .025 },
  { react: .06, err: .07, att: .95, spd: 1.03, aim: 1, late: .012 }
];
function setAI(p, lv) { p.ai = { L: LV[clamp(lv, 0, 4)], plan: null, id: -1 }; p.spd = p.ai.L.spd; }
function jumpTime(R, h, J) { // time to rise h with jump held
  if (h <= 0) return .02; J = J || R.jump; var d = J * J - 2 * R.pgHold * h; if (d < 0) return J / R.pgHold; return (J - Math.sqrt(d)) / R.pgHold;
}
function go(p, x, dead) { var d = x - p.x; p.ax = Math.abs(d) < (dead || .07) ? 0 : clamp(d * 5, -1, 1); }
function think(S, p) {
  var A = p.ai, L = A.L, R = S.R, b = S.ball, s = p.side ? 1 : -1, k = p.k, i, q;
  if (!S.live) { p.jump = false; if (S.cheer === p.side) { p.ax = 0; p.jump = p.ground && Math.random() < .03 || (!p.ground && p.vy > 0); } else p.ax = 0; return; }
  if (b.hold) {
    if (S.server === p.side && serverOf(S) === p) {
      if (!A.sv || A.sv.n !== S.turn) A.sv = { n: S.turn, at: .7 + Math.random() * .7, off: .34 + Math.random() * .3 + (R.netH - 3.9) * -.06, x: b.x };
      go(p, b.x + s * A.sv.off, .05); p.jump = S.serveT > A.sv.at && Math.abs(b.x + s * A.sv.off - p.x) < .12 || (!p.ground && p.jump);
    } else { go(p, home(p), .15); p.jump = false; }
    return;
  }
  var P = S.path; if (!P) return;
  if (A.id !== S.pathN) {                         // a new flight to read
    if (S.t - S.pathAt < L.react * (S.last === p.side ? .6 : S.ball.hot ? 1.5 : 1)) return;
    A.id = S.pathN; A.plan = mkPlan(S, p);
  }
  var pl = A.plan, now = S.t - S.pathAt;
  var c = S.cap, end = P[P.length - 1];
  if ((!pl || !pl.mine) && c && c.x * s > .7 && L.att > .2 && end.x * s < 0 && now < end.t - .25 && c.y - TOP.y * k - (TOP.r * k + CAP_R) * .8 < jumpOf(S, p) * jumpOf(S, p) / (2 * R.pgHold)) { go(p, c.x, .12); p.jump = Math.abs(c.x - p.x) < .35 && (p.ground ? !p.held : p.vy > 0); return; }
  if (!pl || !pl.mine) { go(p, pl ? pl.x : home(p), .15); p.jump = !!(pl && pl.block && now > pl.block && now < pl.block + .3); return; }
  if (pl.att) {
    go(p, pl.x, .05);
    if (p.ground) { p.jump = now >= pl.jt && Math.abs(p.x - pl.x) < .7; if (now > pl.t + .1) { pl.att = false; pl.x = pl.fx; } }
    else {
      var dx = b.x - p.x, dy = b.y - (p.y + TOP.y * k), dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < R.ballR + TOP.r * k + .42 && !pl.sw && b.y > R.netH * .72) { p.jump = !p.held; if (p.jump) pl.sw = true; p.ax = pl.st; }
      else p.jump = !pl.sw;
    }
    return;
  }
  go(p, pl.x, .05); p.jump = false;
  if (pl.hop && now > pl.hop && now < pl.hop + .25) p.jump = true;
}
function mkPlan(S, p) {
  var A = p.ai, L = A.L, R = S.R, P = S.path, s = p.side ? 1 : -1, k = p.k, J = jumpOf(S, p), now = S.t - S.pathAt, head = (TOP.y + TOP.r * .8) * k + R.ballR, land = null, i, q;
  for (i = 0; i < P.length; i++) { q = P[i]; if (q.t < now) continue; if (q.x * s > .1 && q.y <= head && q.vy < 0) { land = q; break; } }
  if (!land) {
    var o = { mine: false, x: home(p) };
    // someone on the other side is about to attack at the net: the best ones go up to block
    if (L.att > .7 && p.n - 1 === p.slot && P.length && Math.abs(P[P.length - 1].x) < 2.6 && S.touches[1 - p.side] >= 1 && Math.random() < L.att * .5) { o.x = s * (LOW.r + .3); o.block = Math.max(0, P[P.length - 1].t - .62); }
    return o;
  }
  var mate = S.P.filter(function (m) { return m.side === p.side && m !== p; })[0];
  if (mate) { var dm = Math.abs(mate.x - land.x), dp = Math.abs(p.x - land.x); if (S.lastP === p && S.touches[p.side]) dp += 1.2; if (S.lastP === mate && S.touches[p.side]) dm += 1.2; if (dm < dp || (dm === dp && p.slot)) return { mine: false, x: s * (Math.abs(land.x) > 3.6 ? 2 : 5.2) }; }
  var n = S.touches[p.side], e = gauss() * L.err * (S.ball.hot ? 2.3 : 1) * (1 + S.rally * .07), rsum = R.ballR + TOP.r * k, lastTouch = n >= TOUCHES - 1;
  // where are the rivals not standing?
  var opp = S.P.filter(function (m) { return m.side !== p.side; }), gap = opp.reduce(function (a, m) { return a + Math.abs(m.x); }, 0) / opp.length, deepTo = Math.random() < L.aim ? (gap > 4 ? 1.7 : 6.8) : 2.5 + Math.random() * 4.5;
  var pl = { mine: true, t: land.t };
  var over = lastTouch || Math.random() < .22 - L.aim * .1, aim = over ? -s * deepTo : s * (p.n === 2 ? 2.1 : 1.9), fl = 2 * R.hit * .93 / R.g, nx = clamp((aim - land.x) / (fl * R.hit), -.8, .8);
  if (over && Math.abs(land.x) < 1.6) nx = clamp(nx, -.42, .42);
  pl.x = land.x - nx * rsum + e; pl.fx = pl.x;
  if (over && land.y < R.netH && Math.abs(land.x) < 2.4) pl.hop = land.t - .16;     // close to the net: a little hop helps it over
  if (Math.random() < L.att && (n >= 1 || Math.random() < .3)) {
    var want = Math.min(R.netH + .75, R.netH + 1), rise, best = null;
    for (i = 0; i < P.length; i++) { q = P[i]; if (q.t < now + .12 || q.vy > 2 || q.x * s < .75 || q.x * s > 5.6 || q.y < R.netH * .85 || q.y > R.netH + 1.5) continue; rise = q.y - TOP.y * k - rsum * .78; var tj = jumpTime(R, rise, J), tx = q.x + s * .52; if (J * J / (2 * R.pgHold) < rise) continue; if (q.t - now < Math.max(tj, Math.abs(tx - p.x) / runOf(S, p)) + .03) continue; var sc = Math.abs(q.y - want) + Math.abs(q.x) * .05; if (!best || sc < best.sc) best = { sc: sc, t: q.t, x: tx, jt: q.t - tj }; }
    if (best) { pl.att = true; pl.t = best.t; pl.x = best.x + e * .5; pl.jt = best.jt + gauss() * L.late; pl.st = s * (deepTo > 5 ? 1 : deepTo < 2.5 ? -1 : 0); }
  }
  return pl;
}
root.Sim = { DT: DT, W: W, NET_R: NET_R, LOW: LOW, TOP: TOP, TOUCHES: TOUCHES, WILD: WILD, POW: POW, PK: PK, has: has, rules: rules, create: create, serve: serve, step: step, setAI: setAI, serverOf: serverOf, home: home, predict: predict };
})(typeof window !== 'undefined' ? window : module.exports);
