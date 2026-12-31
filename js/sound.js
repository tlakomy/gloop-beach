// One Web Audio output for everything: a song, the sea and the effects. (Some TVs play only one sound file at a time.)
(function () {
'use strict';
var S = { ac: null, fxb: null, song: null, want: null, name: null, buf: {}, music: true, fx: true, last: {} }, M = window.SFX_MAP, LEN = window.SONGS;
function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Promise(function (ok, no) { var p = S.ac.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(function () {}); }); }); }
function start() {
  if (S.ac) { if (S.ac.state !== 'running') { var q = S.ac.resume(); if (q && q.catch) q.catch(function () {}); } return; }
  var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { S.ac = new AC(); } catch (e) { return; }
  var out = S.ac.createDynamicsCompressor(); out.threshold.value = -9; out.ratio.value = 5; out.attack.value = .004; out.release.value = .16; out.connect(S.ac.destination);
  S.mg = S.ac.createGain(); S.mg.gain.value = S.music ? .42 : 0; S.mg.connect(out); S.fg = S.ac.createGain(); S.fg.gain.value = S.fx ? .9 : 0; S.fg.connect(out);
  get('audio/sfx.mp3').then(function (b) { S.fxb = b; var w = M.waves; var n = S.ac.createBufferSource(), g = S.ac.createGain(); n.buffer = b; n.loop = true; n.loopStart = w[0]; n.loopEnd = w[0] + w[1]; g.gain.value = .26; n.connect(g); g.connect(S.fg); n.start(0, w[0]); }).catch(function () {});
  start(); if (S.want) { var w = S.want; S.want = null; song(w); }
}
function ramp(g, v, t) { var n = S.ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(v, n + t); }
function song(name) {
  S.want = name; if (!S.ac || S.name === name) return; S.name = name; var old = S.song; S.song = null; if (old) { ramp(old.g, 0, 1.2); setTimeout(function () { try { old.n.stop(); } catch (e) {} }, 1400); } if (!name) return;
  var p = S.buf[name] || (S.buf[name] = get('audio/' + name + '.mp3')); p.then(function (b) { if (S.name !== name) return; var n = S.ac.createBufferSource(), g = S.ac.createGain(); n.buffer = b; n.loop = true; var off = Math.max(0, (b.duration - LEN[name] - .2) / 2) + .1; n.loopStart = off; n.loopEnd = off + LEN[name]; g.gain.value = 0; n.connect(g); g.connect(S.mg); n.start(0, off); S.song = { n: n, g: g }; ramp(S.song.g, 1, 1); }).catch(function () { delete S.buf[name]; if (S.name === name) S.name = null; });
}
// play(name, { v: volume, p: pitch, x: -1..1 left or right, d: delay })
function play(name, o) {
  if (!S.ac || !S.fxb || S.ac.state !== 'running' || !M[name]) return; o = o || {}; var t = S.ac.currentTime + (o.d || 0); if (!o.d && t - (S.last[name] || -1) < .035) return; if (!o.d) S.last[name] = t;
  var n = S.ac.createBufferSource(), g = S.ac.createGain(); n.buffer = S.fxb; n.playbackRate.value = o.p || 1; g.gain.value = o.v == null ? 1 : o.v; n.connect(g); if (S.ac.createStereoPanner && o.x) { var p = S.ac.createStereoPanner(); p.pan.value = Math.max(-.75, Math.min(.75, o.x)); g.connect(p); p.connect(S.fg); } else g.connect(S.fg); n.start(t, M[name][0], M[name][1]);
}
function dip(v, back) { if (!S.ac || !S.music) return; ramp(S.mg, .42 * v, .12); clearTimeout(S.dt); S.dt = setTimeout(function () { if (S.music) ramp(S.mg, .42, .8); }, back || 900); }
window.Snd = { start: start, song: song, play: play, dip: dip, on: function () { return !!S.ac && S.ac.state === 'running'; }, set: function (m, f) { S.music = m; S.fx = f; if (S.ac) { ramp(S.mg, m ? .42 : 0, .3); ramp(S.fg, f ? .9 : 0, .2); } }, slow: function (r) { if (S.song) try { S.song.n.playbackRate.setTargetAtTime(r, S.ac.currentTime, .05); } catch (e) {} }, S: S };
})();
