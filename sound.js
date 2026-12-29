// Every sound is made here, no audio files.
let ac, on = true; export const setSound = v => on = v;
let out, quiet;
// iPhones start with sound locked, and the side switch mutes page sounds. Both are handled on the first touch.
export const wake = () => {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(), g = ac.createGain(); g.gain.value = 2.4; g.connect(c).connect(ac.destination); out = g; }
    if (!quiet && !navigator.audioSession && /iP(hone|ad|od)/.test(navigator.userAgent)) { const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), w = (o, s) => [...s].forEach((ch, i) => b.setUint8(o + i, ch.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); w(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128); let s = ''; new Uint8Array(b.buffer).forEach(x => s += String.fromCharCode(x)); quiet = new Audio('data:audio/wav;base64,' + btoa(s)); quiet.loop = true; quiet.setAttribute('playsinline', ''); quiet.play().catch(() => quiet = null); }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {}
};
for (const e of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden && ac) ac.resume().catch(() => {}); else quiet?.pause(); });
function note(f, at, len, type = 'sine', vol = .16, to) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02); }
const S = { pop: () => note(420, 0, .12, 'sine', .2, 760), tap: () => note(620, 0, .05, 'triangle', .1), lock: () => { note(520, 0, .09, 'triangle'); note(780, .08, .14, 'triangle'); }, tick: () => note(880, 0, .06, 'square', .05), tock: () => note(1180, 0, .1, 'square', .08), end: () => { note(330, 0, .18, 'sawtooth', .08, 220); }, ask: () => { note(523, 0, .1, 'triangle'); note(659, .1, .1, 'triangle'); note(784, .2, .2, 'triangle'); }, good: () => { note(660, 0, .1, 'triangle', .2); note(990, .1, .25, 'triangle', .2); }, bad: () => { note(240, 0, .16, 'sawtooth', .08); note(180, .14, .28, 'sawtooth', .08); }, up: () => note(380, 0, .4, 'triangle', .16, 980), down: () => note(620, 0, .4, 'triangle', .13, 230), join: () => { note(700, 0, .08); note(930, .07, .12); }, win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => note(f, i * .13, i > 4 ? .5 : .16, 'triangle', .2)) };
export function play(n) { if (!on || !ac) return; const go = () => { try { S[n]?.(); } catch {} }; if (ac.state === 'running') go(); else { const t = Date.now(); ac.resume().then(() => { if (Date.now() - t < 700) go(); }).catch(() => {}); } }
