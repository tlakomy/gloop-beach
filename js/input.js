// Keyboard, TV remote, pointer remote, gamepads and phones all become the same thing: a stick, a jump button and menu presses.
(function () {
'use strict';
var D = {}, I = { nav: null, any: null, D: D };
function dev(id) { return D[id] || (D[id] = { id: id, x: 0, jump: false, n: 0, pulse: 0, used: 0 }); }
dev('kb1'); dev('kb2'); dev('mouse');
var down = {}, K = { 37: ['kb1', 'left'], 39: ['kb1', 'right'], 38: ['kb1', 'up'], 40: ['kb1', 'down'], 13: ['kb1', 'ok'], 32: ['kb1', 'ok'], 65: ['kb2', 'left'], 68: ['kb2', 'right'], 87: ['kb2', 'up'], 83: ['kb2', 'down'], 71: ['kb2', 'ok'], 8: ['kb1', 'back'], 27: ['kb1', 'back'], 461: ['kb1', 'back'], 10009: ['kb1', 'back'], 80: ['kb1', 'pause'], 415: ['kb1', 'pause'], 19: ['kb1', 'pause'], 10252: ['kb1', 'pause'] };
function press(d, on, again) { if (on && (!d.jump || again)) { if (d.jump) d.gap = .02; d.n++; d.pulse = .07; } d.jump = on; }
function refresh(id, fresh) { var d = dev(id), l = 0, r = 0, j = false; for (var c in down) if (down[c] && K[c] && K[c][0] === id) { var a = K[c][1]; if (a === 'left') l = 1; if (a === 'right') r = 1; if (a === 'up' || a === 'ok') j = true; } d.x = r - l; press(d, j, fresh); }
window.addEventListener('keydown', function (e) { if (I.any) I.any(); if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; var k = K[e.keyCode]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); var rep = down[e.keyCode]; down[e.keyCode] = true; dev(k[0]).used = Date.now(); if (I.nav && (!rep || (e.repeat && /left|right|up|down/.test(k[1]) && Date.now() - (I.rt || 0) > 170))) { I.rt = Date.now(); I.nav(k[1], k[0]); } refresh(k[0], !rep && /up|ok/.test(k[1])); });
window.addEventListener('keyup', function (e) { var k = K[e.keyCode]; down[e.keyCode] = false; if (k) refresh(k[0]); });
window.addEventListener('blur', function () { down = {}; refresh('kb1'); refresh('kb2'); D.mouse.jump = false; });
D.mouse.tx = null;
window.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; D.mouse.px = e.clientX / innerWidth; D.mouse.seen = Date.now(); document.documentElement.classList.remove('nocursor'); });
window.addEventListener('pointerdown', function (e) { if (I.any) I.any(); D.mouse.px = e.clientX / innerWidth; D.mouse.seen = Date.now(); if (!e.target.closest || !e.target.closest('.f')) press(D.mouse, true); }); window.addEventListener('pointerup', function () { D.mouse.jump = false; });
var pads = {};
I.poll = function (dt) {
  var L = []; try { L = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) {}
  for (var i = 0; i < L.length; i++) { var g = L[i], id = 'pad' + i; if (!g || !g.connected) { if (D[id] && D[id].live) { D[id].live = false; D[id].x = 0; D[id].jump = false; if (I.gone) I.gone(id); } continue; } var d = dev(id), p = pads[i] || (pads[i] = {}), b = function (n) { return !!(g.buttons[n] && g.buttons[n].pressed); }, ax = g.axes[0] || 0, ay = g.axes[1] || 0; if (!d.live) { d.live = true; if (I.came) I.came(id); } d.x = b(14) ? -1 : b(15) ? 1 : Math.abs(ax) > .22 ? Math.max(-1, Math.min(1, ax * 1.25)) : 0; press(d, b(0) || b(1) || b(2) || b(3) || b(5) || b(7));
    var now = { left: b(14) || ax < -.6, right: b(15) || ax > .6, up: b(12) || ay < -.6, down: b(13) || ay > .6, ok: b(0), back: b(1), pause: b(9) }; for (var k in now) { if (now[k] && !p[k]) { d.used = Date.now(); if (I.any) I.any(); if (I.nav) I.nav(k, id); p.at = Date.now() + 420; } else if (now[k] && /left|right|up|down/.test(k) && Date.now() > p.at) { p.at = Date.now() + 160; if (I.nav) I.nav(k, id); } p[k] = now[k]; } }
  for (var q in D) { if (D[q].pulse > 0) D[q].pulse -= dt; if (D[q].gap > 0) D[q].gap -= dt; }
  if (D.mouse.seen && Date.now() - D.mouse.seen > 3500) { D.mouse.seen = 0; document.documentElement.classList.add('nocursor'); }
};
// from a phone: x, held, number of presses so far
I.phone = function (id, l) { var d = dev('ph:' + id); d.x = Math.max(-1, Math.min(1, +l.x || 0)); var n = l.n | 0; if (d.pn != null && n > d.pn) { d.n++; d.pulse = .06; if (d.jump) d.gap = .02; } d.pn = n; d.jump = !!l.j; d.used = Date.now(); };
I.read = function (id, p, view) { var d = D[id]; if (!d) return { x: 0, jump: false }; var o = { x: d.x, jump: !(d.gap > 0) && (d.jump || d.pulse > 0), n: d.n }; if (id === 'mouse' && d.px != null) { var wx = (d.px - .5) * view; o.x = Math.max(-1, Math.min(1, (wx - p.x) * 1.6)); if (Math.abs(wx - p.x) < .12) o.x = 0; } return o; };
I.dev = dev; window.Input = I;
})();
