// Every sound is made here, no audio files.
let ac, vol = { fx: .8, mu: .35 }, fxOut, muOut;
// fx and music have their own volume, from 0 to 1. Zero means off.
export const setVolumes = (fx, mu) => { vol = { fx, mu }; if (ac) { fxOut.gain.setTargetAtTime(fx * 3, ac.currentTime, .03); muOut.gain.setTargetAtTime(mu * 1.1, ac.currentTime, .1); } };
let quiet;
// iPhones start with sound locked, and the side switch mutes page sounds. Both are handled on the first touch.
export const wake = () => {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); c.connect(ac.destination); fxOut = ac.createGain(); muOut = ac.createGain(); fxOut.connect(c); muOut.connect(c); setVolumes(vol.fx, vol.mu); beat(); }
    if (!quiet && !navigator.audioSession && /iP(hone|ad|od)/.test(navigator.userAgent)) { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((ch, i) => b.setUint8(o + i, ch.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); let s = ''; new Uint8Array(b.buffer).forEach(x => s += String.fromCharCode(x)); quiet = new Audio('data:audio/wav;base64,' + btoa(s)); quiet.loop = true; quiet.setAttribute('playsinline', ''); quiet.play().catch(() => quiet = null); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
};
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
// Leaving the app: everything stops and the page gives the speaker back, so iPhone shows no player in the Dynamic Island. Coming back resumes.
const rest = () => { if (quiet) { quiet.pause(); quiet.removeAttribute('src'); quiet.load(); quiet = null; } ac?.suspend().catch(() => {}); try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } } catch {} };
document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); else if (ac) wake(); }); addEventListener('pagehide', rest);
function note(f, at, len, type = 'sine', vol = .16, to) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(fxOut); o.start(t); o.stop(t + len + .02); }
const S = { pop: () => note(420, 0, .12, 'sine', .2, 760), tap: () => note(620, 0, .05, 'triangle', .1), lock: () => { note(520, 0, .09, 'triangle'); note(780, .08, .14, 'triangle'); }, tick: () => note(880, 0, .06, 'square', .05), tock: () => note(1180, 0, .1, 'square', .08), end: () => { note(330, 0, .18, 'sawtooth', .08, 220); }, ask: () => { note(523, 0, .1, 'triangle'); note(659, .1, .1, 'triangle'); note(784, .2, .2, 'triangle'); }, good: () => { note(660, 0, .1, 'triangle', .2); note(990, .1, .25, 'triangle', .2); }, bad: () => { note(240, 0, .16, 'sawtooth', .08); note(180, .14, .28, 'sawtooth', .08); }, up: () => note(380, 0, .4, 'triangle', .16, 980), down: () => note(620, 0, .4, 'triangle', .13, 230), join: () => { note(700, 0, .08); note(930, .07, .12); }, win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .13, i > 4 ? .5 : .16, 'triangle', .2)) };
// ---- reactions: what people do in a room, made of noise and a few notes
const puff = (at, len, f, v = .5, q = 1, to) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBuffer(1, Math.ceil(ac.sampleRate * len), ac.sampleRate), d = b.getChannelData(0), l = ac.createBiquadFilter(), g = ac.createGain(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; l.type = 'bandpass'; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + len); l.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(l).connect(g).connect(fxOut); s.start(t); };
const brass = (f, at, len, v = .1, bend = 1) => [1, 1.006, .994].forEach(k => { const t = ac.currentTime + at, o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k, t); o.frequency.linearRampToValueAtTime(f * k * bend, t + len); l.type = 'lowpass'; l.frequency.setValueAtTime(700, t); l.frequency.linearRampToValueAtTime(2400, t + .06); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.setValueAtTime(v, t + len * .8); g.gain.linearRampToValueAtTime(0, t + len); o.connect(l).connect(g).connect(fxOut); o.start(t); o.stop(t + len + .02); });
Object.assign(S, { three: () => { note(440, 0, .28, 'triangle', .3); note(220, 0, .2, 'sine', .3); }, go: () => { [523, 784, 1047].forEach(f => note(f, 0, .7, 'triangle', .18)); puff(0, .5, 5000, .12, .6); }, press: () => { note(392, 0, .08, 'triangle', .2); note(587, .07, .16, 'triangle', .2); },
  clap: () => { for (let i = 0; i < 26; i++) puff(Math.random() * 1.1, .05, 1000 + Math.random() * 1100, .5, 1.4); }, laugh: () => { for (let i = 0; i < 6; i++) { puff(i * .15, .05, 1800, .14, .8); brass(330 - i * 16, i * .15 + .03, .1, .085, .82); } }, wow: () => { note(300, 0, .45, 'triangle', .28, 760); note(760, .42, .5, 'triangle', .28, 330); },
  horn: () => { [[0, .13], [.18, .13], [.36, .6]].forEach(([a, l]) => { brass(466, a, l, .07); brass(587, a, l, .06); }); }, drum: () => { note(190, 0, .16, 'sine', .6, 80); puff(0, .08, 900, .3); note(150, .18, .2, 'sine', .6, 60); puff(.18, .08, 700, .3); puff(.42, .8, 7000, .34, .5); }, sad: () => [311, 294, 277, 262].forEach((f, i) => brass(f, i * .3, i === 3 ? .9 : .27, .08, i === 3 ? .93 : 1)),
  fire: () => { puff(0, .55, 300, .5, 1.2, 5000); [440, 554, 659, 880].forEach((f, i) => note(f, .4 + i * .05, .4, 'triangle', .15)); }, hurry: () => { for (let i = 0; i < 8; i++) note(i % 2 ? 1050 : 1320, i * .085, .05, 'square', .09); note(1568, .72, .35, 'triangle', .2); } });
export function play(n) { if (!vol.fx || !ac || document.hidden) return; const go = () => { try { S[n]?.(); } catch {} }; if (ac.state === 'running') go(); else { const t = Date.now(); ac.resume().then(() => { if (Date.now() - t < 700) go(); }).catch(() => {}); } }

// ---- music: a short loop made of soft plucks, bass and light percussion. It gets tighter while a question is running.
let mood = 'calm', step = 0, next = 0, timer;
export const setMood = m => { if (m !== mood) { mood = m; } };
const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(f, t, len, type, v, cut) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = cut; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(l).connect(g).connect(muOut); o.start(t); o.stop(t + len + .03); }
let hiss; function tap(t, v, hp) { if (!hiss) { hiss = ac.createBuffer(1, 4000, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = hiss; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.connect(f).connect(g).connect(muOut); s.start(t); }
function beat() {
  clearInterval(timer); timer = setInterval(() => {
    if (!vol.mu || mood === 'off' || ac.state !== 'running' || document.hidden) { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + .06;
    while (next < ac.currentTime + .3) {
      const play = mood === 'play', len = 60 / (play ? 116 : 92) / 4, bar = Math.floor(step / 16) % 4, i = step % 16, c = CH[bar], t = next;
      if (i % 8 === 0 || play && i === 6) tone(hz(c[0] - 12), t, .34, 'triangle', .3, 500);
      if ((play ? [0, 3, 6, 8, 11, 14] : [0, 3, 6, 10, 12]).includes(i)) tone(hz(c[(i * 5 + bar) % 4] + (i % 4 === 3 ? 12 : 0)), t, .28, 'square', .05, 1500);
      if (i % 4 === 2) tap(t, .09, 7000); if (i % 8 === 4) tap(t, .22, 1800); if (i % 8 === 0) tone(62, t, .16, 'sine', .42, 300); if (play && i % 2) tap(t, .035, 9000);
      next += len; step++;
    }
  }, 90);
}
