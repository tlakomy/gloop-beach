// The TV: menus, lobby, matches, the cup, replays, camera and score.
(function () {
'use strict';
var VERSION = '1.0.0', Q = new URLSearchParams(location.search), $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
var CAST = Gloops.CAST, R = Math.random, HOSTED = !!window.claude || /claude/.test(location.hostname), TOUCH = matchMedia('(pointer: coarse)').matches && 'ontouchstart' in window, now = function () { return performance.now() / 1000; };
var store = { get: function (k, d) { try { var v = JSON.parse(localStorage.getItem('gloop.' + k)); return v == null ? d : v; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('gloop.' + k, JSON.stringify(v)); } catch (e) {} } };
var today = new Date(), NYE = (today.getMonth() === 11 && today.getDate() === 31) || (today.getMonth() === 0 && today.getDate() === 1);
var o0 = store.get('opts', {}), G = { scr: 'boot', lang: Q.get('lang') || store.get('lang', /^pl/i.test(navigator.language || '') ? 'pl' : 'en'), mode: 'quick', size: o0.size || 1, place: NYE ? 'midnight' : o0.place || 'lagoon', pts: o0.pts || 11, lv: o0.lv == null ? 1 : o0.lv, wild: !!o0.wild, music: o0.music !== false, fx: o0.fx !== false, rep: o0.rep !== false, q: Q.get('fx') === 'lite' ? 'lite' : Q.get('fx') === 'full' ? 'full' : o0.q || 'auto', round: store.get('cup', 0),
  slots: [{ side: 0, i: 0, dev: TOUCH ? 'touch' : 'kb1', who: 0 }, { side: 0, i: 1, dev: 'cpu', who: 1 }, { side: 1, i: 0, dev: 'cpu', who: 3 }, { side: 1, i: 1, dev: 'cpu', who: 4 }] };
function save() { store.set('opts', { size: G.size, place: G.place, pts: G.pts, lv: G.lv, wild: G.wild, music: G.music, fx: G.fx, rep: G.rep, q: G.q }); store.set('lang', G.lang); store.set('cup', G.round); }
function t(k, a, b) { var s = TEXT[G.lang][k]; if (typeof s !== 'string') return s; return s.replace('{0}', a).replace('{1}', b); }
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
var W, V = [], ball, title, renderer, net = null, phones = {}, Mt = null, At = null, idle = 0, cv = $('#c'), T = 0;

/* ---------- picture size and speed ---------- */
// On a phone held upright the whole game is turned sideways, so it works even with rotation locked.
var ROT = false; function vw() { return ROT ? window.innerHeight : window.innerWidth; } function vh() { return ROT ? window.innerWidth : window.innerHeight; }
function turn() { ROT = TOUCH && window.innerHeight > window.innerWidth; var b = document.body.style; if (ROT) { b.position = 'absolute'; b.width = window.innerHeight + 'px'; b.height = window.innerWidth + 'px'; b.transformOrigin = '0 0'; b.transform = 'translateX(' + window.innerWidth + 'px) rotate(90deg)'; } else b.position = b.width = b.height = b.transform = ''; }
var PS = [1, .85, .72, .6, .5], qi = store.get('qi', 0), slow = 0, fps = 60, fa = 0, fn = 0;
if (G.q === 'lite') qi = 3; if (G.q === 'full') qi = 0;
function size() { turn(); var w = vw(), h = vh(), d = Math.min(window.devicePixelRatio || 1, 2), mx = 2300000; d = Math.min(d, Math.sqrt(mx / (w * h))); d *= PS[Math.min(qi, PS.length - 1)]; renderer.setPixelRatio(d); renderer.setSize(w, h, false); document.documentElement.style.fontSize = Math.min(w / 96, h / 54) + 'px'; W.resize(w, h, d); W.lite(qi >= 2); W.D = W.fit(w, h); }
function gauge(dt) { fa += dt; fn++; if (fa < 1.2) return; fps = fn / fa; fa = fn = 0; if (G.q !== 'auto' || document.hidden) return; if (fps < 42 && T > 4) { if (++slow >= 2 && qi < PS.length - 1) { qi = Math.min(PS.length - 1, qi + (fps < 22 ? 2 : 1)); slow = 0; store.set('qi', qi); size(); } } else slow = 0; }

/* ---------- screens ---------- */
var ui = $('#ui'), fk = null;
function draw(html, cls) { ui.className = cls || ''; ui.innerHTML = html; $$('#ui .f').forEach(function (b) { b.addEventListener('click', function () { focus(b); Snd.start(); hit(b); }); b.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') focus(b, true); }); }); var f = fk && $('#ui .f[data-k="' + fk + '"]') || $('#ui .f.first') || $('#ui .f'); if (f) focus(f, true); }
function focus(b, quiet) { $$('#ui .f.on').forEach(function (x) { if (x !== b) x.classList.remove('on'); }); if (!b.classList.contains('on') && !quiet) Snd.play('tick'); b.classList.add('on'); fk = b.getAttribute('data-k'); }
function hit(b) { var a = b.getAttribute('data-a'); if (A[a]) A[a](b.getAttribute('data-v')); }
function btn(a, label, o) { o = o || {}; return '<button class="f ' + (o.c || '') + '" data-a="' + a + '" data-k="' + (o.k || a) + '"' + (o.v != null ? ' data-v="' + o.v + '"' : '') + '>' + label + '</button>'; }
function opt(a, label, val) { return btn(a, '<small>' + label + '</small><b>' + val + '</b>', { c: 'opt' }); }
function nav(k, dev) {
  if (G.scr === 'play') { if (k === 'back' || k === 'pause') { if (Mt && Mt.phase === 'replay') Mt.skip = true; else if (Mt && Mt.phase !== 'end') pause(); } else if (k === 'ok' && Mt && Mt.phase === 'replay') Mt.skip = true; return; }
  if (k === 'pause') k = 'ok'; if (k === 'ok') { var c = $('#ui .f.on'); if (c) hit(c); return; } if (k === 'back') { if (A.back) A.back(); return; }
  var cur = $('#ui .f.on'), all = $$('#ui .f'); if (!all.length) return; if (!cur) return focus(all[0]); var r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, best = null, bs = 1e9; all.forEach(function (b) { if (b === cur) return; var q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy, m, s; if (k === 'left' || k === 'right') { m = k === 'left' ? -dx : dx; s = Math.abs(dy) * 2.6; } else { m = k === 'up' ? -dy : dy; s = Math.max(0, Math.abs(dx) - (r.width + q.width) / 4) * 1.4; } if (m < 6) return; if (m + s < bs) { bs = m + s; best = b; } }); if (best) focus(best);
}
function sideHtml() {
  if (HOSTED) return '<div class="join off">' + (TOUCH ? '<p>' + t('touchP') + '</p>' : '<h2>' + t('joinH') + '</h2><p>' + t('joinArt') + '</p>') + '</div>'; if (!net) return '';
  var st = net.status(), url = location.host + location.pathname.replace(/index\.html$/, ''); if (st === 'off') return '<div class="join off"><h2>' + t('joinH') + '</h2><p>' + t('joinOff') + '</p></div>'; if (st !== 'on') return '<div class="join off"><h2>' + t('joinH') + '</h2><p>' + t('joinWait') + '</p></div>';
  var list = Object.keys(phones).filter(function (i) { return net.on(i); }).map(function (i) { return '<i>' + esc(phones[i].name || '…') + '</i>'; }).join('');
  return '<div class="join"><h2>' + t('joinH') + '</h2><div class="qr">' + qr() + '</div><p>' + t('joinP', '<b>' + esc(url) + '</b>') + '</p><div class="code">' + net.code.split('').map(function (c) { return '<b>' + c + '</b>'; }).join('') + '</div>' + (list ? '<div class="who">' + list + '</div>' : '') + '</div>';
}
var qrc = {}; function qr() { var u = location.origin + location.pathname + location.search.replace(/([?&])(tv|fx|lang)=?[^&]*/g, '$1').replace(/[?&]+$/, '') + '#' + net.code; if (qrc.u !== u) { var q = window.qrcode(0, 'M'); q.addData(u); q.make(); qrc = { u: u, s: q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }; } return qrc.s; }
var A = {};
function go(s) { G.scr = s; document.body.setAttribute('data-scr', s); hud(); (SCR[s] || function () {})(); sync(); }
var SCR = {
  home: function () { A.back = null; draw('<div class="menu">' + btn('play', t('play'), { c: 'big first' }) + btn('cup', G.round > 0 ? t('cupGo') : t('cup')) + btn('help', t('help')) + '<div class="row">' + btn('sets', t('sets'), { c: 'sm' }) + btn('lang', t('langb'), { c: 'sm' }) + '</div></div>' + sideHtml() + '<p class="ver">v' + VERSION + '</p>' + (Snd.on() || !G.music ? '' : '<p class="snd">' + t('sound') + '</p>'), 'home'); },
  lobby: function () {
    A.back = function () { fk = G.mode === 'cup' ? 'cup' : 'play'; Snd.play('back'); home(); }; var cup = G.mode === 'cup', act = active();
    var cards = act.map(function (s, n) { var foe = cup && s.side === 1, x = lobbyX(s); return '<div class="card s' + s.side + '" style="left:' + x + '%;border-color:' + CAST[s.who].css + '">' + (foe ? '<b class="nm">' + CAST[s.who].name + '</b><span class="lv">' + t('lv')[G.round] + '</span>' : btn('who', '<small>' + t('change') + '</small><b>' + CAST[s.who].name + '</b>', { v: idx(s), k: 'who' + idx(s), c: 'opt' }) + btn('dev', '<small>' + t('ctl') + '</small><b>' + esc(devName(s.dev)) + '</b>', { v: idx(s), k: 'dev' + idx(s), c: 'opt' })) + '</div>'; }).join('');
    draw('<header><h1>' + (cup ? t('lobC', G.round + 1) : t('lobQ')) + '</h1><div class="opts">' + opt('size', t('o_size'), t(G.size === 1 ? 's1' : 's2')) + (cup ? '' : opt('place', t('o_place'), t(G.place))) + opt('pts', t('o_pts'), t('pts', G.pts)) + (cup ? '' : opt('lv', t('o_lv'), t('lv')[G.lv]) + opt('wild', t('o_wild'), t(G.wild ? 'on' : 'off'))) + '</div></header>' + cards + '<footer>' + btn('back', t('back'), { c: 'sm' }) + btn('start', t('start'), { c: 'big first' }) + (net && net.status() === 'on' && !HOSTED ? '<div class="mini">' + qr() + '<b>' + net.code + '</b></div>' : '<div class="mini none"></div>') + '</footer>', 'lobby');
  },
  help: function () { A.back = function () { fk = 'help'; Snd.play('back'); home(); }; draw('<div class="sheet"><h1>' + t('help') + '</h1><div class="how">' + t('h').map(function (h, i) { return '<div><img src="img/g' + [2, 1, 0][i] + '.webp" alt=""><h2>' + h[0] + '</h2><p>' + h[1] + '</p></div>'; }).join('') + '</div><p class="keys">' + t('hk') + '</p>' + btn('back', t('back'), { c: 'first' }) + '</div>', 'full'); },
  sets: function () { A.back = function () { fk = 'sets'; Snd.play('back'); home(); }; draw('<div class="sheet narrow"><h1>' + t('sets') + '</h1><div class="grid">' + opt('music', t('st_music'), t(G.music ? 'on' : 'off')) + opt('fxs', t('st_fx'), t(G.fx ? 'on' : 'off')) + opt('rep', t('st_rep'), t(G.rep ? 'on' : 'off')) + opt('qual', t('st_q'), t('q_' + G.q)) + '</div><p class="keys">' + t('fps', Math.round(fps)) + ' · ' + cv.width + '×' + cv.height + ' · v' + VERSION + '</p>' + btn('back', t('back'), { c: 'first' }) + '</div>', 'full'); },
  play: function () { A.back = null; draw('', 'none'); },
  pause: function () { A.back = A.resume; draw('<div class="sheet narrow"><h1>' + t('pause') + '</h1>' + btn('resume', t('resume'), { c: 'big first' }) + '<div class="row">' + btn('music', t('st_music') + ': ' + t(G.music ? 'on' : 'off'), { c: 'sm' }) + btn('quit', t('quit'), { c: 'sm' }) + '</div></div>', 'full'); },
  over: function () {
    A.back = A.quit; var m = Mt, w = m.won, side = active().filter(function (s) { return s.side === w; }), names = side.map(nameOf).map(esc).join(t('and')), cup = G.mode === 'cup', champ = cup && w === 0 && m.round === 4; fk = null;
    draw('<div class="over o' + w + '"><h1>' + (champ ? t(side.length > 1 ? 'champ' : 'champ1') : t(side.length > 1 ? 'wins' : 'win', names)) + '</h1><div class="fs"><b>' + m.score[0] + '</b><span>:</span><b>' + m.score[1] + '</b></div><div class="stats"><div><b>' + m.st.rally + '</b>' + t('st_r') + '</div><div><b>' + m.st.smash[0] + ' : ' + m.st.smash[1] + '</b>' + t('st_s') + '</div><div><b>' + m.st.hits[0] + ' : ' + m.st.hits[1] + '</b>' + t('st_h') + '</div></div>' + (cup && w === 1 ? '<p>' + t('cupLose') + '</p>' : '') + '<div class="row">' + (cup ? (w === 0 ? (champ ? '' : btn('again', t('next'), { c: 'big first' })) : btn('again', t('retry'), { c: 'big first' })) : btn('again', t('again'), { c: 'big first' })) + (champ ? btn('quit', t('menu'), { c: 'big first' }) : btn('lobby', t('lobby')) + btn('quit', t('menu'))) + '</div></div>', 'end'); }
};
function refresh() { if (SCR[G.scr] && /home|lobby/.test(G.scr)) SCR[G.scr](); sync(); }
A.play = function () { G.mode = 'quick'; Snd.play('ok'); lobby(); }; A.cup = function () { G.mode = 'cup'; Snd.play('ok'); lobby(); };
A.help = function () { Snd.play('ok'); fk = null; go('help'); }; A.sets = function () { Snd.play('ok'); fk = null; go('sets'); };
A.lang = function () { G.lang = G.lang === 'pl' ? 'en' : 'pl'; document.documentElement.lang = G.lang; save(); Snd.play('ok'); refresh(); };
A.size = function () { G.size = G.size === 1 ? 2 : 1; fill(); step1(); }; A.place = function () { var L = ['lagoon', 'golden', 'midnight']; G.place = L[(L.indexOf(G.place) + 1) % 3]; look(G.place); step1(); }; A.pts = function () { var L = [5, 7, 11, 15, 21]; G.pts = L[(L.indexOf(G.pts) + 1) % 5]; step1(); }; A.lv = function () { G.lv = (G.lv + 1) % 5; step1(); }; A.wild = function () { G.wild = !G.wild; step1(); };
function step1() { save(); Snd.play('ok'); refresh(); }
A.who = function (v) { pick(G.slots[+v], (G.slots[+v].who + 1) % 8, 1); }; A.dev = function (v) { var s = G.slots[+v], L = devs(), i = L.indexOf(s.dev), d = L[(i + 1) % L.length]; G.slots.forEach(function (o) { if (o !== s && d !== 'cpu' && o.dev === d) o.dev = 'cpu'; }); s.dev = d; Snd.play('ok'); refresh(); };
A.start = function () { start(); }; A.resume = function () { Snd.play('ok'); go('play'); }; A.quit = function () { Snd.play('back'); Mt = null; fk = 'play'; home(); }; A.lobby = function () { Mt = null; lobby(); }; A.again = function () { Mt = null; if (G.mode === 'cup') setFoes(); start(); };
A.music = function () { G.music = !G.music; snd(); }; A.fxs = function () { G.fx = !G.fx; snd(); }; A.rep = function () { G.rep = !G.rep; save(); Snd.play('ok'); SCR[G.scr](); }; A.qual = function () { var L = ['auto', 'full', 'lite']; G.q = L[(L.indexOf(G.q) + 1) % 3]; qi = G.q === 'lite' ? 3 : 0; store.set('qi', 0); save(); size(); Snd.play('ok'); SCR[G.scr](); };
function snd() { Snd.set(G.music, G.fx); save(); Snd.play('ok'); SCR[G.scr](); }

/* ---------- places and players ---------- */
function idx(s) { return G.slots.indexOf(s); }
function active() { return G.slots.filter(function (s) { return s.i < G.size; }); }
function devs() { var L = ['cpu']; if (TOUCH) L.push('touch'); L.push('kb1', 'kb2', 'mouse'); for (var i = 0; i < 4; i++) if (Input.D['pad' + i] && Input.D['pad' + i].live) L.push('pad' + i); for (var p in phones) if (net && net.on(p)) L.push('ph:' + p); return L; }
function devName(d) { if (d.slice(0, 3) === 'ph:') { var p = phones[d.slice(3)]; return p && p.name || '…'; } if (d.slice(0, 3) === 'pad') return t('d_pad', +d.slice(3) + 1); if (d === 'touch') return t('p_asPhone'); return t('d_' + d); }
function nameOf(s) { if (s.dev.slice(0, 3) === 'ph:') { var p = phones[s.dev.slice(3)]; if (p && p.name) return p.name; } return CAST[s.who].name; }
function pick(s, w, dir) { var used = active().filter(function (o) { return o !== s && !(o.dev === 'cpu'); }).map(function (o) { return o.who; }), n = 0; while (used.indexOf(w) >= 0 && n++ < 8) w = (w + (dir || 1) + 8) % 8; var old = s.who; active().forEach(function (o) { if (o !== s && o.who === w) o.who = old; }); s.who = w; Snd.play('pop'); if (G.scr === 'lobby') { stage(); var g = V[active().indexOf(s)]; if (g) { g.kick(5); g.feel('happy', 1.4); } } refresh(); }
function fill() { var seen = {}; active().forEach(function (s) { while (seen[s.who]) s.who = (s.who + 1) % 8; seen[s.who] = 1; }); if (G.mode === 'cup') setFoes(); if (G.scr === 'lobby') stage(); }
function setFoes() { var used = {}, F = [[4, 2], [1, 0], [5, 3], [6, 2], [7, 3]][G.round]; G.slots.forEach(function (s) { if (s.side === 0 && s.i < G.size) used[s.who] = 1; }); G.slots.forEach(function (s) { if (s.side === 1) { s.dev = 'cpu'; var w = F[s.i]; while (used[w]) w = (w + 3) % 8; used[w] = 1; s.who = w; } }); G.place = ['lagoon', 'lagoon', 'golden', 'golden', 'midnight'][G.round]; look(G.place); }
function seat(dev) { // give a new phone or gamepad the best free place
  if (G.slots.some(function (s) { return s.dev === dev; })) return true; var order = G.mode === 'cup' && G.scr !== 'home' ? [0, 1] : [0, 2, 1, 3], i, s; if (G.scr === 'play' || G.scr === 'pause' || G.scr === 'over') return false;
  for (i = 0; i < order.length; i++) { s = G.slots[order[i]]; if (s.dev === 'cpu' || ((s.dev === 'kb1' || s.dev === 'touch') && !Input.dev(s.dev).chosen)) { s.dev = dev; if (s.i === 1 && G.size === 1) { G.size = 2; } fill(); return true; } } return false;
}
function lobbyX(s) { var x = s.side ? (G.size === 1 ? 3.6 : s.i ? 2.0 : 4.9) : -(G.size === 1 ? 3.6 : s.i ? 2.0 : 4.9); return 50 + x / (13.4 * Math.tan(16 * Math.PI / 180) * 2 * vw() / vh()) * 100; }
function look(p) { if (W.look !== p) W.setLook(p); Snd.song(p); }
function stage() { var a = active(); V.forEach(function (g, i) { var s = a[i]; if (!s) { g.show(false); return; } if (g.who !== s.who) g.set(s.who); g.show(true); g.face = s.side ? -1 : 1; g.melt = 1; g.size = 1; g.pose = null; g.home = s.side ? (G.size === 1 ? 3.6 : s.i ? 2.0 : 4.9) : -(G.size === 1 ? 3.6 : s.i ? 2.0 : 4.9); }); }
function home() { Mt = null; attract(); look(NYE ? 'midnight' : G.place); go('home'); if (title) title.drop(); }
function lobby() { At = null; Mt = null; fk = null; if (G.mode === 'cup') G.slots[2].dev = G.slots[3].dev = 'cpu'; fill(); stage(); V.forEach(function (g) { g.x = g.home || 0; g.y = 0; g.feel('happy', 1.2); g.kick(4); }); look(G.place); go('lobby'); }
function attract() { var w = [0, 1, 2, 3, 4, 5, 6, 7].sort(function () { return R() - .5; }); At = { S: Sim.create([2, 2]), acc: 0, t: 0 }; At.S.P.forEach(function (p, i) { Sim.setAI(p, 3); V[i].set(w[i]); V[i].show(true); V[i].face = p.side ? -1 : 1; V[i].melt = 1; V[i].pose = null; }); Sim.serve(At.S, 0); }

/* ---------- match ---------- */
function start() {
  if (G.mode === 'cup') setFoes(); var a = active(), S = Sim.create([G.size, G.size]); At = null; Snd.play('ok'); S.P.forEach(function (p, i) { var s = a[i]; p.slotRef = s; if (s.dev === 'cpu') Sim.setAI(p, G.mode === 'cup' ? (s.side ? G.round : Math.min(4, G.round + 1)) : G.lv); });
  stage(); Mt = { S: S, acc: 0, score: [0, 0], server: R() < .5 ? 0 : 1, phase: 'intro', pt: 0, rec: [], st: { rally: 0, smash: [0, 0], hits: [0, 0] }, n: 0, ts: 1, slow: 0, round: G.round, lastRep: -9 };
  S.P.forEach(function (p, i) { p.x = Sim.home(p); V[i].x = p.x; V[i].y = 0; V[i].feel('idle', 2); }); S.live = false; S.ball.hold = true; S.ball.y = 30; fk = null; look(G.place); W.shot(-9 + R() * 18, 1.8, 9, 0, 2.6, 0, 9, 38, true); go('play'); toast(t('ready'), '', 'go', 1100); Snd.play('beep', { d: .1 }); Snd.play('beep', { d: .6 });
}
function nextServe() { var m = Mt, S = m.S, w = null; m.n++; if (G.wild && G.mode !== 'cup' && m.n % 3 === 0) { var L = Object.keys(Sim.WILD).filter(function (k) { return k !== m.lw; }); w = L[R() * L.length | 0]; m.lw = w; } Sim.serve(S, m.server, w, true); m.phase = 'rally'; m.rec.length = 0; ball.r = .05; W.trail(0, 0, .1, 0, true); var s = m.score, mp = [0, 1].filter(function (i) { return s[i] + 1 >= G.pts && s[i] + 1 - s[1 - i] >= 2; });
  if (w) { toast(t(w)[0], t(w)[1], 'wild', 2300); Snd.play('wild'); } else if (mp.length) { toast(t('mp'), '', 'mp', 1500); Snd.play('match'); } else if (s[0] === s[1] && s[0] >= G.pts - 1) toast(t('deuce'), '', '', 1300); hud(); sync(); }
function won(s) { for (var i = 0; i < 2; i++) if ((s[i] >= G.pts && s[i] - s[1 - i] >= 2) || s[i] >= G.pts + 8) return i; return -1; }
function pause() { if (G.scr !== 'play' || !Mt || Mt.phase === 'end') return; fk = null; Snd.play('back'); go('pause'); }
function finish() { var m = Mt; m.phase = 'end'; m.pt = 0; m.won = won(m.score); m.S.cheer = m.won; m.S.live = false; var human = active().some(function (s) { return s.side === m.won && s.dev !== 'cpu'; }) || !active().some(function (s) { return s.dev !== 'cpu'; }); Snd.song(null); Snd.play(human ? 'fanfare' : 'sad'); Snd.play('cheer2', { d: .5, v: .8 }); if (G.mode === 'cup' && m.won === 0) { G.round = G.round === 4 ? 0 : G.round + 1; save(); }
  W.fx.cannon(-8.5, 1); W.fx.cannon(8.5, -1); W.fx.confetti(130, 0, 18); W.cheer = [2.2, 2.2]; hud(); var n = m.round === 4 && G.mode === 'cup' ? 9 : 5; for (var i = 0; i < n; i++) W.fx.rocket(-26 + R() * 52, 24 + R() * 16, ['#ff5d8f', '#ffd23f', '#5fe0ff', '#8bff9a', '#c79bff'][i % 5], .6 + i * .55); m.S.P.forEach(function (p, i) { p.goal = (p.side ? 1 : -1) * (p.n === 1 ? 4.2 : p.slot ? 3.3 : 5.2); p.ai = null; V[i].feel(p.side === m.won ? 'happy' : 'sad', 99); }); }
var hud0 = '';
function hud() {
  var h = $('#hud'), show = Mt && /play|pause/.test(G.scr) && Mt.phase !== 'end'; h.classList.toggle('show', !!show); if (!show) { hud0 = ''; return; } var m = Mt, S = m.S, key = [m.score, S.touches, m.server, G.lang, S.rally > 5 ? S.rally : 0, m.phase === 'replay', S.wild].join('|'); if (key === hud0) return; hud0 = key;
  h.innerHTML = [0, 1].map(function (side) { var a = active().filter(function (s) { return s.side === side; }), k = S.live ? S.touches[side] : 0; return '<div class="team t' + side + '"><div class="av">' + a.map(function (s) { return '<img src="img/g' + s.who + '.webp" alt="">'; }).join('') + '</div><div class="nm"><b>' + a.map(nameOf).map(esc).join(t('and')) + '</b><span class="pips">' + [1, 2, 3].map(function (i) { return '<i class="' + (k >= i ? (k >= 3 ? 'hot' : 'on') : '') + '"></i>'; }).join('') + (m.server === side ? '<em>' + t('serve') + '</em>' : '') + '</span></div><div class="sc" style="background:' + CAST[a[0].who].css + '">' + m.score[side] + '</div></div>'; }).join('') + '<div class="mid">' + (m.phase === 'replay' ? '<b class="rep">' + t('replay') + '</b><small>' + t('skip') + '</small>' : (S.wild ? '<b>' + t(S.wild)[0] + '</b>' : '') + (S.rally > 5 ? '<b class="ral">' + t('rally', S.rally) + '</b>' : '')) + '</div>';
}
var tt = 0; function toast(a, b, cls, ms) { var e = $('#toast'); e.className = ''; void e.offsetWidth; e.innerHTML = '<b>' + a + '</b>' + (b ? '<span>' + b + '</span>' : ''); e.className = 'show ' + (cls || ''); clearTimeout(tt); tt = setTimeout(function () { e.className = ''; }, ms || 1200); }

/* ---------- what happens when something happens ---------- */
function events(S, m, quiet) {
  for (var i = 0; i < S.ev.length; i++) { var e = S.ev[i], g = e.p ? V[S.P.indexOf(e.p)] : null, px = (e.x != null ? e.x : e.p ? e.p.x : 0) / 9, s = quiet ? 0 : 1; if (m && m.rec) m.evs.push(e);
    fx(e, g, S);
    if (e.k === 'hit') { if (e.smash) { Snd.play('smash', { x: px, v: s * .95 }); Snd.play('yay' + (1 + (R() * 4 | 0)), { x: px, v: s * .55, d: .03, p: .9 + R() * .25 }); } else Snd.play('hit' + Math.min(4, Math.max(1, e.n)), { x: px, v: s * .8, p: .96 + R() * .08 }); if (m) { m.st.hits[e.p.side]++; if (e.smash) { m.st.smash[e.p.side]++; m.stop = .055; } if (e.save) { toast(t('save'), '', 'save', 900); Snd.play('ooh', { v: .6 }); } buzz(e.p, e.smash ? 45 : 16); hud(); } }
    if (e.k === 'jump') { Snd.play('jump', { x: px, v: s * .35, p: .9 + R() * .2 }); if (R() < .16) Snd.play('hup' + (1 + (R() * 3 | 0)), { x: px, v: s * .5 }); } if (e.k === 'swing') Snd.play('swing', { x: px, v: s * .4 }); if (e.k === 'land' && e.v > 5) Snd.play('land', { x: px, v: s * .4 }); if (e.k === 'wall') Snd.play('wall', { x: px, v: s * Math.min(.7, e.v * .06) }); if (e.k === 'net') Snd.play('net', { v: s * Math.min(.8, .2 + e.v * .05) }); if (e.k === 'tape') { Snd.play('tape', { v: s * .7 }); if (m && S.live) Snd.play('ooh', { v: .45, d: .05 }); } if (e.k === 'sand') Snd.play('sand', { x: px, v: s * Math.min(.9, e.v * .06) });
    if (e.k === 'point') point(e, S, m, quiet);
  }
  S.ev.length = 0;
}
function fx(e, g, S) {
  if (e.k === 'hit') { var c = CAST[g.who]; g.poke(e.nx, e.ny, e.v || 8); g.feel(e.smash ? 'smash' : 'hit', e.smash ? .5 : .22); ball.hit(e.nx, e.ny, e.v || 8); W.fx.drops(e.x, e.y, g.glow, e.smash ? 14 : 5, e.nx, e.ny, 4); if (e.smash) { W.fx.ring(e.x, e.y, .6, World.lin('#ffd27a'), 5.4); W.fx.stars(e.x, e.y, 12, World.lin('#ffc65a'), 1.7); W.shake = Math.max(W.shake, .8); } }
  if (e.k === 'jump') { g.kick(4.5); W.fx.sand(g.x, 0, 5, .8); } if (e.k === 'land') { g.kick(-Math.min(7, e.v * .34)); if (e.v > 6) W.fx.sand(g.x, 0, Math.min(10, e.v * .5 | 0), .9); }
  if (e.k === 'sand') { W.fx.sand(e.x, 0, e.hot ? 34 : Math.min(18, 4 + e.v | 0), e.hot ? 2.4 : 1.2); if (e.hot) { W.fx.ring(e.x, .08, 0, World.lin('#ffe0a0'), 5, true); W.shake = Math.max(W.shake, 1.2); } ball.hit(0, 1, e.v); } if (e.k === 'wall') { W.fx.ring(e.x - Math.sign(e.x) * .3, e.y, 0, World.lin('#bff3ff'), 2.4); ball.hit(Math.sign(e.x), 0, e.v); } if (e.k === 'net') { W.hitNet(e.y, e.v, S && S.ball.x > 0 ? -1 : 1); ball.hit(1, 0, e.v); } if (e.k === 'tape') { W.hitNet(3.7, 8, 1); ball.hit(0, 1, e.v); }
}
function buzz(p, ms) { var s = p.slotRef; if (net && s && s.dev.slice(0, 3) === 'ph:') net.buzz(s.dev.slice(3), ms); }
function point(e, S, m, quiet) {
  W.point = e.side ? 1 : -1; W.cheer[e.side] = 1.3; W.cheer[1 - e.side] = Math.max(W.cheer[1 - e.side], .25); S.P.forEach(function (p, i) { V[i].feel(p.side === e.side ? 'happy' : 'sad', 1.7); }); if (!m) return;
  m.score[e.side]++; m.server = e.side; m.phase = 'point'; m.pt = 0; m.last = e; m.st.rally = Math.max(m.st.rally, e.rally); m.slow = e.hot ? .75 : .3; S.cheer = e.side; S.touches = S.touches.slice(); hud();
  Snd.play('whistle', { v: .5, d: .05 }); Snd.play(e.rally > 7 || e.hot ? 'cheer2' : 'cheer', { v: .6, d: .12 }); Snd.dip(.6, 1100); Snd.play(e.side === 0 || active().some(function (s) { return s.side === 1 && s.dev !== 'cpu'; }) ? 'point' : 'lost', { v: .7, d: .3 }); if (e.rally <= 1 && e.why === 'sand' && S.lastP && S.lastP.side === e.side) toast(t('ace'), '', 'smash', 1200); else if (e.why === 'touch') toast(t('w_touch'), '', '', 1200); else if (e.hot && e.p) toast(t('smash'), '', 'smash', 1200); else if (e.rally >= 8) toast(t('point'), t('rally', e.rally), '', 1300); else toast(t('point'), '', '', 900);
  if (G.place === 'midnight') W.fx.rocket(e.side ? 6 + R() * 18 : -24 + R() * 18, 26 + R() * 12, ['#ff5d8f', '#ffd23f', '#5fe0ff', '#8bff9a'][R() * 4 | 0], .5); if (e.hot || e.rally > 9) W.fx.confetti(26, e.side ? 4.5 : -4.5, 8); buzzSide(e.side); sync();
}
function buzzSide(s) { Mt.S.P.forEach(function (p) { if (p.side === s) buzz(p, 90); }); }
function drive(S) { S.P.forEach(function (p) { var s = p.slotRef; if (p.ai || !s) return; var i = Input.read(s.dev, p, viewW()); p.ax = i.x; p.jump = i.jump; }); }
function viewW() { return 2 * W.D * Math.tan(16 * Math.PI / 180) * vw() / vh(); }
function advance(dt) {
  var m = Mt, S = m.S, k; if (m.phase === 'replay') return replay(dt);
  m.pt += dt; if (m.phase === 'intro') { if (m.pt > 1.25) { toast(t('go'), '', 'go', 700); Snd.play('go'); Snd.play('whistle2', { v: .5 }); nextServe(); } }
  var ts = 1; if (m.stop > 0) { m.stop -= dt; ts = .06; } else if (m.slow > 0) { m.slow -= dt; ts = .3; } Snd.slow(m.slow > .1 ? .86 : 1); m.acc += Math.min(dt, .1) * ts; m.evs = [];
  if (m.phase === 'end') S.P.forEach(function (p) { var gd = p.goal - p.x; p.ax = p.side !== m.won || Math.abs(gd) < .12 ? 0 : Math.max(-1, Math.min(1, gd * 3)); p.jump = p.side === m.won && (p.ground ? R() < .09 : p.vy > 0); }); while (m.acc >= Sim.DT) { if (m.phase !== 'end') drive(S); Sim.step(S); m.acc -= Sim.DT; if (S.ev.length) events(S, m); }
  if (m.phase === 'rally' || m.phase === 'point') { m.rec.push({ d: dt * ts, b: [S.ball.x, S.ball.y, S.ball.rot, S.ball.hot], p: S.P.map(function (p) { return [p.x, p.y, p.vx, p.vy, p.ground, p.spikeT]; }), e: m.evs.filter(function (e) { return e.k !== 'point' && e.k !== 'serve'; }).map(function (e) { return { e: e, i: e.p ? S.P.indexOf(e.p) : -1 }; }) }); if (m.rec.length > 420) m.rec.shift(); }
  if (S.rally > 5) hud();
  if (m.phase === 'point') { var end = won(m.score) >= 0, big = m.last.hot || m.last.rally > 11; if (m.pt > (end ? 1.5 : 1.35) && !m.seen && G.rep && (end || (big && m.n - m.lastRep > 4))) { m.seen = true; m.lastRep = m.n; var len = 0, i = m.rec.length; while (i > 0 && len < 2.6) len += m.rec[--i].d; if (m.rec.length - i > 12) { m.phase = 'replay'; m.rp = { f: m.rec.slice(i), i: 0, t: 0, side: m.last.side, cut: true, v: R() * 3 | 0 }; m.skip = false; m.jn = jumps(); hud(); document.body.classList.add('letter'); $('#toast').className = ''; Snd.play('replay'); return; } } if (m.pt > (end ? 2.0 : 2.1) || m.seen && m.pt > 1.5) { m.seen = false; if (end) finish(); else nextServe(); } }
  if (m.phase === 'end' && m.pt > 3.0 && G.scr === 'play') { go('over'); } if (m.phase === 'end' && (m.boom = (m.boom || 3) - dt) < 0) { m.boom = 1 + R() * 1.4; W.fx.rocket(-26 + R() * 52, 24 + R() * 16, ['#ff5d8f', '#ffd23f', '#5fe0ff', '#8bff9a', '#c79bff'][R() * 5 | 0], .1); if (R() < .6) W.fx.confetti(30, m.won ? 4 : -4, 9); }
}
function jumps() { return active().reduce(function (a, s) { return a + (Input.D[s.dev] ? Input.D[s.dev].n : 0); }, 0); }
function replay(dt) {
  var m = Mt, r = m.rp, f, n = r.f.length; r.t += dt * .55; while (r.i < n - 1 && r.t > r.f[r.i].d) { r.t -= r.f[r.i].d; r.i++; r.f[r.i].e.forEach(function (x) { fx(x.e, x.i >= 0 ? V[x.i] : null, null); if (x.e.k === 'hit') Snd.play(x.e.smash ? 'smash' : 'hit1', { v: .5, p: .72 }); if (x.e.k === 'sand') Snd.play('sand', { v: .5, p: .75 }); }); }
  if (r.i >= n - 1 || m.skip || jumps() !== m.jn) { m.phase = 'point'; m.pt = 9; document.body.classList.remove('letter'); hud0 = ''; hud(); ball.r = 0; W.trail(0, -5, .1, 0, true); }
}
/* ---------- drawing one frame ---------- */
var bv = { x: 0, y: 3, rot: 0, hot: 0 }, PV = [];
function view(dt) {
  var S = Mt ? Mt.S : At ? At.S : null, a = Mt ? Mt.acc : At ? At.acc : 0, i, rep = Mt && Mt.phase === 'replay' ? Mt.rp.f[Mt.rp.i] : null, nx = rep && Mt.rp.f[Math.min(Mt.rp.i + 1, Mt.rp.f.length - 1)], u = rep ? Math.min(1, Mt.rp.t / Math.max(rep.d, .001)) : 0, mix = function (p, q) { return p + (q - p) * u; }, R0 = S ? S.R : Sim.rules(null); PV.length = 0;
  if (S) { if (rep) { bv.x = mix(rep.b[0], nx.b[0]); bv.y = mix(rep.b[1], nx.b[1]); bv.rot = mix(rep.b[2], nx.b[2]); bv.hot = rep.b[3]; } else { bv.x = S.ball.x + (S.ball.hold ? 0 : S.ball.vx * a); bv.y = S.ball.y + (S.ball.hold ? Math.sin(T * 3) * .09 : S.ball.vy * a); bv.rot = S.ball.rot + (S.ball.hold ? T * .8 : 0); bv.hot = S.ball.hot; }
    S.P.forEach(function (p, n) { var g = V[n], q = rep ? rep.p[n] : null, q2 = nx ? nx.p[n] : null; g.x = q ? mix(q[0], q2[0]) : p.x + p.vx * a; g.y = Math.max(0, q ? mix(q[1], q2[1]) : p.y + (p.ground ? 0 : p.vy * a)); g.size += (R0.size - g.size) * Math.min(1, dt * 7); if (Mt && Mt.phase === 'end') { g.melt += ((p.side === Mt.won ? 1 : .42) - g.melt) * Math.min(1, dt * 1.6); g.pose = p.side === Mt.won ? (Mt.won ? .1 : -.1) : null; } g.update(dt, T, { vx: q ? q[2] : p.vx, vy: q ? q[3] : p.vy, ground: q ? q[4] : p.ground, spike: q ? q[5] : p.spikeT, bx: bv.x, by: bv.y, night: W.U.uNight.value }); PV.push(g); });
  } else { bv.x = Math.sin(T * .5) * 1.2; bv.y = 6.4 + Math.sin(T * 1.7) * .3; bv.rot = T; bv.hot = 0; V.forEach(function (g) { if (!g.on) return; g.x += (g.home - g.x) * Math.min(1, dt * 6); g.y = 0; g.size += (1 - g.size) * dt * 6; g.update(dt, T, { vx: (g.home - g.x) * 3, vy: 0, ground: true, spike: 0, bx: bv.x, by: 3.2, bz: 7, night: W.U.uNight.value }); PV.push(g); }); }
  bv.r = R0.ballR; ball.mesh.visible = !(Mt && Mt.phase === 'intro') && !!S; ball.update(dt, bv, R0.ballR); if (S && !S.ball.hold || rep) W.trail(bv.x, bv.y, R0.ballR, bv.hot); else W.trail(bv.x, bv.y, .01, 0, true);
  camera(dt, S); W.frame(dt, { ball: { x: bv.x, y: ball.mesh.visible ? bv.y : 40, r: R0.ballR }, players: PV, netH: R0.netH, wind: R0.wind }); arrow();
}
function camera(dt, S) {
  var D = W.D, narrow = vw() / vh() < 1.5;
  if (G.scr === 'boot') return; if (Mt && Mt.phase === 'replay') { var r = Mt.rp, sd = r.side ? 1 : -1, c = r.cut; r.cut = false; if (r.v === 0) W.shot(-sd * 12.5, 2.2, 8.5, bv.x * .55, 1.2 + bv.y * .52, 0, 6, 40, c); else if (r.v === 1) W.shot(bv.x * .6, 2.2 + bv.y * .3, 11.5, bv.x * .85, .8 + bv.y * .62, 0, 6, 36, c); else W.shot(sd * 3.5, 10.5, 10.5, bv.x * .5, 1.8, 0, 6, 42, c); r.off = true; return; }
  if (Mt && Mt.phase === 'end') { var w = Mt.S.P.filter(function (p) { return p.side === Mt.won; }), x = w.reduce(function (s, p) { return s + p.goal; }, 0) / w.length, o = Mt.won ? -1 : 1, cx = x + o * 2.55; W.shot(cx + Math.sin(T * .4) * .7, 2.1, narrow ? 17 : 12.2, cx, 2.35, 0, 1.8, 32); return; }
  if (Mt) { var cut = Mt.wasRep; Mt.wasRep = false; var ex = Math.max(0, bv.y - 8.6); if (S.ball.hold) ex = 0; ex = Math.min(5, ex); W.shot(bv.x * .06, 4.75 + ex * .42, D + ex * 1.35, bv.x * .035, 4.15 + ex * .44, 0, Mt.phase === 'intro' ? 2.6 : 4.2, 32, cut); return; }
  if (G.scr === 'lobby') { W.shot(Math.sin(T * .3) * .25, 1.9, 13.4, 0, .22, 0, 2.6, 32); return; }
  var ho = G.scr === 'home'; W.shot(Math.sin(T * .13) * 5.5, 3.2 + Math.sin(T * .09) * 1.1, D * 1.02, 0, ho ? 5.3 : 4.6, 0, 1.2, 34);
}
var arr = $('#arr'), av = new THREE.Vector3(), aOn = false;
function arrow() { var on = false; if (Mt && G.scr === 'play' && Mt.phase !== 'end' && Mt.phase !== 'replay' && ball.mesh.visible) { av.set(bv.x, bv.y, 0).project(W.cam); on = av.y > 1.02; if (on) arr.style.transform = 'translate(' + ((av.x * .5 + .5) * vw()).toFixed(1) + 'px,0)'; } if (on !== aOn) { aOn = on; arr.className = on ? 'show' : ''; } }

/* ---------- phones ---------- */
function online() { return net && !HOSTED; }
function pstate(id) {
  var s = null; active().forEach(function (o) { if (o.dev === 'ph:' + id) s = o; }); var scr = G.scr === 'play' && Mt && Mt.phase === 'end' ? 'over' : G.scr;
  return { s: scr, lang: G.lang, me: s ? { who: s.who, side: s.side } : null, joined: !!phones[id], cup: G.mode === 'cup', used: active().filter(function (o) { return o !== s && o.dev !== 'cpu'; }).map(function (o) { return o.who; }), sc: Mt ? Mt.score : null, rep: !!(Mt && Mt.phase === 'replay') };
}
function sync() { if (online()) net.push(pstate); }
function act(id, a) {
  Snd.start(); if (a.k === 'join') { var n = String(a.name || '').replace(/[<>&"]/g, '').trim().slice(0, 12), isNew = !phones[id]; phones[id] = { name: n }; var ok = seat('ph:' + id); if (isNew) Snd.play('join'); if (ok && a.who != null && isNew) { var s = G.slots.filter(function (o) { return o.dev === 'ph:' + id; })[0]; if (s) { pick(s, a.who & 7, 1); } } if (G.scr === 'home' && isNew && Object.keys(phones).length === 1) { G.mode = 'quick'; lobby(); } else refresh(); return; }
  if (a.k === 'nav' && /^(left|right|up|down|ok|back)$/.test(a.d)) return nav(a.d, 'ph:' + id); if (a.k === 'pause') { if (G.scr === 'play') pause(); else if (G.scr === 'pause') A.resume(); return; } if (a.k === 'skip') { if (Mt) Mt.skip = true; return; }
  var me = G.slots.filter(function (o) { return o.dev === 'ph:' + id; })[0]; if (G.scr !== 'lobby') return;
  if (a.k === 'start') return start(); if (!me) return; if (a.k === 'pick') pick(me, a.w & 7, 1); if (a.k === 'side' && G.mode !== 'cup') { var to = G.slots.filter(function (o) { return o.side !== me.side && o.i < G.size; }), free = to.filter(function (o) { return o.dev === 'cpu'; })[0] || to[0], d = free.dev, w = free.who; free.dev = me.dev; free.who = me.who; me.dev = d; me.who = w; stage(); Snd.play('ok'); refresh(); }
}
/* ---------- midnight, once a year ---------- */
var nyD = -1; function newYear() { var d = new Date(), forced = window.__ny; if (forced) d = new Date(Date.now() + forced); var s = d.getSeconds(), e = $('#ny'); if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && s >= 50) { if (nyD !== s) { nyD = s; e.className = 'show'; e.innerHTML = '<b>' + (60 - s) + '</b>'; Snd.play('beep', { v: 1 }); } } else if (nyD >= 50) { nyD = -1; e.className = 'show go'; e.innerHTML = '<b>' + d.getFullYear() + '</b><span>' + t('nye') + '</span>'; Snd.play('cheer2'); Snd.play('fanfare', { d: .1 }); for (var i = 0; i < 26; i++) W.fx.rocket(-30 + R() * 60, 22 + R() * 20, ['#ff5d8f', '#ffd23f', '#5fe0ff', '#8bff9a', '#c79bff'][i % 5], .1 + i * .35); W.fx.confetti(200, 0, 20); W.cheer = [4, 4]; setTimeout(function () { e.className = ''; }, 9000); } }

/* ---------- touch play on this very screen ---------- */
if (TOUCH) (function () { var d = Input.dev('touch'), st = {}, pad = $('#touch'); d.x = 0; function up(e) { for (var i = 0; i < e.changedTouches.length; i++) { var c = e.changedTouches[i], s = st[c.identifier]; if (!s) continue; if (s.m) d.x = 0; else d.jump = false; delete st[c.identifier]; } } pad.addEventListener('touchstart', function (e) { e.preventDefault(); Snd.start(); for (var i = 0; i < e.changedTouches.length; i++) { var c = e.changedTouches[i], m = (ROT ? c.clientY : c.clientX) < vw() * .5; st[c.identifier] = { m: m, x: (ROT ? c.clientY : c.clientX) }; if (!m) { d.jump = true; d.n++; d.pulse = .07; } } }, { passive: false }); pad.addEventListener('touchmove', function (e) { e.preventDefault(); for (var i = 0; i < e.changedTouches.length; i++) { var c = e.changedTouches[i], s = st[c.identifier]; if (!s || !s.m) continue; var k = 46, dx = (ROT ? c.clientY : c.clientX) - s.x; if (Math.abs(dx) > k) { s.x = (ROT ? c.clientY : c.clientX) - Math.sign(dx) * k; dx = Math.sign(dx) * k; } d.x = Math.abs(dx) < 7 ? 0 : dx / k; } }, { passive: false }); pad.addEventListener('touchend', up); pad.addEventListener('touchcancel', up); $('#tpause').addEventListener('click', pause); document.body.classList.add('touch'); })();

/* ---------- start ---------- */
var last = 0, tick = 0, nyT = 0, errs = 0;
function frame(ms) {
  requestAnimationFrame(frame); var tn = ms / 1000, dt = last ? Math.min(.1, Math.max(.001, tn - last)) : .016; last = tn; gauge(dt); T += dt; Input.poll(dt);
  if (window.__fast) dt *= window.__fast;
  if (Mt && G.scr !== 'pause') advance(dt); else if (At) { At.acc += Math.min(dt, .06); var n = 0; while (At.acc >= Sim.DT) { Sim.step(At.S); At.acc -= Sim.DT; if (At.S.ev.length) { var pt = At.S.ev.filter(function (e) { return e.k === 'point'; })[0]; events(At.S, null, true); if (pt) At.s = pt.side; } } if (!At.S.live && At.S.dead > 1.8) Sim.serve(At.S, At.s || 0, null, true); }
  if (G.scr !== 'pause') view(dt); renderer.render(W.scene, W.cam); if (G.scr === 'home') title.render(renderer, Math.min(dt, .1), T, vw(), vh(), .5, .20, vw() / vh() < 1.5 ? .60 : .74);
  tick += dt; if (tick > .4) { tick = 0; var st = online() ? net.status() + Object.keys(phones).filter(net.on).join() : ''; if (st !== frame.st) { frame.st = st; if (G.scr === 'play' && Mt && Mt.phase !== 'end' && active().some(function (s) { return s.dev.slice(0, 3) === 'ph:' && !net.on(s.dev.slice(3)); })) pause(); refresh(); } if (G.scr === 'home' && Snd.on() && $('.snd')) $('.snd').remove(); newYear(); sync(); if (NYE && G.scr === 'home' && R() < .13) W.fx.rocket(-26 + R() * 52, 26 + R() * 12, ['#ff5d8f', '#ffd23f', '#5fe0ff', '#8bff9a'][R() * 4 | 0], .1); }
}
function fail(m) { $('#load').innerHTML = '<p>' + m + '</p>'; }
window.TV = { start: function () {
  document.documentElement.lang = G.lang; document.body.classList.add('tv');
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: qi < 3, powerPreference: 'high-performance', stencil: false }); } catch (e) { return fail(G.lang === 'pl' ? 'Ta przeglądarka nie obsługuje grafiki 3D. Spróbuj na laptopie podłączonym do telewizora.' : 'This browser cannot show 3D graphics. Try a laptop plugged into the TV.'); }
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; var L = new THREE.TextureLoader(), tex = {}, n = 0, bar = $('#load i'), names = ['clouds', 'water', 'sand'];
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); setTimeout(function () { location.reload(); }, 400); });
  names.forEach(function (k) { tex[k] = L.load('img/' + k + '.webp', function () { n++; if (bar) bar.style.width = n * 30 + '%'; if (n === 3) setTimeout(boot, 30); }, undefined, function () { fail('img/' + k); }); tex[k].colorSpace = THREE.NoColorSpace; tex[k].minFilter = THREE.LinearMipmapLinearFilter; tex[k].anisotropy = 4; if (k !== 'clouds') tex[k].wrapS = tex[k].wrapT = THREE.RepeatWrapping; });
  function boot() {
    W = World.build(renderer, tex, { lite: G.q === 'lite' }); W.onboom = function (d) { Snd.play('shot', { d: Math.max(0, d - .7), v: .25 }); Snd.play('boom', { d: d + .12, v: .5, p: .85 + R() * .3 }); }; for (var i = 0; i < 4; i++) V.push(new Gloops.Gloop(W.scene, { lite: qi >= 3 })); ball = new Gloops.Ball(W.scene); title = new Gloops.Title(renderer); size(); window.addEventListener('resize', size);
    Input.nav = nav; Input.any = function () { Snd.start(); }; Input.came = function (id) { if (seat(id)) refresh(); }; Input.gone = function (id) { if (G.scr === 'play' && active().some(function (s) { return s.dev === id; })) pause(); }; document.addEventListener('visibilitychange', function () { if (document.hidden && G.scr === 'play') pause(); }); Snd.set(G.music, G.fx); Snd.start();
    if (!HOSTED && window.Net) { net = Net.host(null, { act: act, live: function (id, l) { Input.phone(id, l); }, join: function () { refresh(); }, change: refresh }); }
    W.shot(0, 4, W.D * 1.3, 0, 5, 0, 1, 34, true); home(); $('#load').classList.add('gone'); setTimeout(function () { var l = $('#load'); if (l) l.remove(); }, 700); requestAnimationFrame(frame);
  }
}, G: G, dbg: function () { return { G: G, Mt: Mt, At: At, W: W, V: V, net: net, phones: phones, fps: fps, qi: qi, start: start, lobby: lobby, home: home, A: A, act: act, go: go, renderer: renderer }; } };
})();
