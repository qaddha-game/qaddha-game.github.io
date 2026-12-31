// The picture of the result, made on the phone itself, ready for WhatsApp.
import * as LOGO from './logo.js?v=eea5abf2'; import { avatar } from './avatars.js?v=eea5abf2';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function card({ rows, win, title, by, awards, lang, T, teams }) {
  const W = 1080, rtl = lang === 'ar', c = document.createElement('canvas'), shown = rows.slice(0, 8), H = 860 + (teams ? teams.length * 84 + 20 : 0) + shown.length * 92 + (rows.length > 8 ? 50 : 0) + awards.length * 104 + 150; c.width = W; c.height = H;
  const g = c.getContext('2d'), F = (s, w = 400) => g.font = `${w} ${s}px "IBM Plex Sans Arabic", sans-serif`; await Promise.all([400, 600, 700].map(w => document.fonts.load(`${w} 40px "IBM Plex Sans Arabic"`, 'قد Aa'))).catch(() => {});
  g.direction = rtl ? 'rtl' : 'ltr'; const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#26336a'); bg.addColorStop(.5, '#141b3a'); bg.addColorStop(1, '#0f1530'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const box = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, X = (x, w = 0) => rtl ? W - x - w : x, text = (s, x, y, col, al = 'start') => { g.fillStyle = col; g.textAlign = al; g.fillText(s, x, y); };
  const cut = (s, w) => { if (g.measureText(s).width <= w) return s; while (s.length > 1 && g.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; };
  const face = async (p, x, y, r, ring) => { const src = p.img || avatar(p.av).match(/src="([^"]+)"/)[1]; if (ring) { g.fillStyle = ring; g.beginPath(); g.arc(x, y, r + 9, 0, 7); g.fill(); } g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); try { const i = await load(src); g.drawImage(i, x - r, y - r, r * 2, r * 2); } catch {} g.restore(); };
  const lg = LOGO[lang].match(/<svg[\s\S]*<\/svg>/)[0], li = await load('data:image/svg+xml,' + encodeURIComponent(lg)).catch(() => null); if (li) g.drawImage(li, W / 2 - 190, 44, 380, 229);
  const n = win.length, sz = n === 1 ? 120 : n === 2 ? 96 : 78, gap = sz * 2 + 40; for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2) * gap; await face(win[i], x, 480, sz, '#ffb23a'); g.save(); g.translate(x, 480 - sz - 26); g.scale(1.9, 1.9); g.translate(-30, -26); const p = new Path2D('M8 40 3 12 18 24 30 4 42 24 57 12 52 40Z'); g.fillStyle = '#ffc53d'; g.strokeStyle = '#1d1250'; g.lineWidth = 3; g.lineJoin = 'round'; g.fill(p); g.stroke(p); g.restore(); }
  F(68, 700); text(cut(title, W - 120), W / 2, 690, '#fff', 'center'); F(34); text(cut(by, W - 120), W / 2, 748, '#c9cfe8', 'center'); let y = 800;
  if (teams) { for (const t of teams) { box(60, y, W - 120, 72, 20, t.color); F(36, 700); text(`${t.place}. ${t.name}`, X(92), y + 49, '#1d1250'); text('\u2066' + t.score + '\u2069', X(W - 92), y + 49, '#1d1250', 'end'); y += 84; } y += 20; }
  for (const r of shown) { const top = r.place === 1; if (top) { const l = g.createLinearGradient(60, 0, W - 60, 0); l.addColorStop(0, '#ff7147'); l.addColorStop(1, '#ffb23a'); box(60, y, W - 120, 80, 22, l); } else box(60, y, W - 120, 80, 22, '#24305e'); const col = top ? '#1d1250' : '#fff'; F(34, 700); text(String(r.place), X(104), y + 53, col, 'center'); await face(r, X(176), y + 40, 31); F(36, 600); text(cut(r.name, 560), X(230), y + 53, col); F(40, 700); text('\u2066' + r.score + '\u2069', X(W - 96), y + 54, col, 'end'); y += 92; }
  if (rows.length > 8) { F(30); text(T.moreP(rows.length - 8), W / 2, y + 30, '#aab2cf', 'center'); y += 50; } y += 16;
  for (const a of awards) { box(60, y, W - 120, 92, 22, '#1b2450'); F(28); text(a.t, X(92), y + 38, '#b3a7ff'); F(34, 600); text(cut(a.s, W - 190), X(92), y + 78, '#fff'); y += 104; }
  F(34, 600); text(T.cardEnd, W / 2, H - 62, '#fff', 'center'); F(30); g.direction = 'ltr'; text('qaddha-game.github.io', W / 2, H - 22, '#ffb23a', 'center');
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
