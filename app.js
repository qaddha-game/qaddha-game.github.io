import TX from './text.js'; import * as LOGO from './logo.js'; import { avatar, COUNT } from './avatars.js'; import { play, wake, setSound } from './sound.js'; import cfg from './config.js';
const $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const west = s => String(s).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('qd_' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('qd_' + k, JSON.stringify(v)); } catch {} } };
const me = { name: '', av: 'a' + Math.floor(Math.random() * COUNT), lang: 'ar', th: matchMedia('(prefers-color-scheme:light)').matches ? 'light' : 'dark', snd: true, games: 0, wins: 0, ...store.get('me', {}) }, save = () => store.set('me', me);
let T = TX[me.lang], tab = 'home', V = null, net = null, off = 0, imgs = {}, draft = { text: '', n: null }, code = '', stage = 0, last = '', beat = null, pics = null, counted = '', demoBank = null;
const num = n => String(n), dir = l => l === 'en' ? 'ltr' : 'rtl';
// ---- small DOM patcher: keeps focus, typing and running transitions
function patch(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
function kids(a, b) {
  const bs = [...b.childNodes]; let i = 0;
  for (const n of bs) { const o = a.childNodes[i]; if (!o) a.append(n); else if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.dataset?.k !== n.dataset?.k) o.replaceWith(n); else if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; } else one(o, n); i++; }
  while (a.childNodes.length > bs.length) a.lastChild.remove();
}
function one(o, n) {
  const same = n.dataset.html !== undefined && o.dataset.html === n.dataset.html;
  for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name) && !(name === 'style' && o.dataset.live)) o.removeAttribute(name);
  if (same) return; if (o.nodeName !== 'INPUT') kids(o, n);
}
// ---- pieces
const pic = (p, cls = '') => { const im = p.av === 'img' ? imgs[p.id]?.img || p.img : p.av?.startsWith('data:') ? p.av : null; return `<span class="avw">${p.crown ? CROWN : ''}<span class="av ${cls}" data-html="${esc(im ? 'i' + (p.avv ?? im.length) : p.av)}">${im ? `<img src="${esc(im)}" alt="">` : avatar(p.av === 'img' ? 'a0' : p.av)}</span></span>`; };
const CROWN = '<svg class="crown" viewBox="0 0 60 44" aria-hidden="true"><path d="M8 40 3 12 18 24 30 4 42 24 57 12 52 40Z" fill="#ffc53d" stroke="#1d1250" stroke-width="3" stroke-linejoin="round"/></svg>';
const who = id => V?.players.find(p => p.id === id) || { name: '?', av: 'a0' }, names = l => l.map(i => esc(who(i).name)).join(me.lang === 'ar' ? ' و' : ', ');
const logo = (l = me.lang) => `<span class="logo" data-html="${l}">${LOGO[l]}</span>`;
const seg = (act, opts, cur, cls = '') => `<div class="seg ${cls}">${opts.map(([v, t]) => `<button data-a="${act}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
const isHost = () => who(V.me).host, send = m => net?.send(m);
// ---- home and its tabs
function home() {
  const tabs = `<nav class="tabs">${['home', 'how', 'banks', 'me'].map((t, i) => `<a href="#${t}" data-a="tab" data-v="${t}" ${tab === t ? 'aria-current="page"' : ''}>${T.tabs[i]}</a>`).join('')}</nav>`;
  const bar = `<header class="bar">${tab === 'home' ? '' : logo()}<span class="sp"></span><button class="chip" data-a="lang">${me.lang === 'ar' ? 'English' : 'عربي'}</button><button class="chip" data-a="theme">${me.th === 'light' ? T.dark : T.light}</button></header>`;
  const body = { home: () => `<section class="home" data-k="home"><div class="hero"><h1 aria-label="${me.lang === 'ar' ? 'قدّها' : 'Qaddha'}">${logo()}</h1><p>${T.tag}</p></div>
    <div class="col"><div class="card row"><button data-a="pics" aria-label="${T.pic}">${pic({ av: me.av })}</button><label class="sp"><span class="sm mut">${T.name}</span><input class="inp" id="name" maxlength="18" autocomplete="nickname" placeholder="${T.namePh}" value="${esc(me.name)}"></label></div>
    ${cfg.server ? `<form class="card col" id="joinf"><label class="b" for="code">${T.have}</label><input class="inp code" id="code" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="${T.codePh}" value="${fmt(code)}"><button class="go">${T.join}</button></form><button class="alt" data-a="make">${T.make}</button>` : ''}
    ${cfg.practice ? `<div class="card col"><button class="go" data-a="practice">${T.practice}</button><p class="sm mut c">${T.practiceNote}</p></div>` : ''}</div></section>`,
    how: () => `<section class="card col" data-k="how"><h2>${T.howT}</h2><ol class="steps">${T.how.map(h => `<li><span>${h}</span></li>`).join('')}</ol></section>`,
    banks: () => `<section class="col" data-k="banks"><h2>${T.banksT}</h2><div class="banks">${Object.entries(SAMPLE).map(([k, q]) => `<div class="card"><h3>${T.cat[k]}</h3><ul class="mut">${q[me.lang].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>`,
    me: () => `<section class="col" data-k="me" style="max-width:560px;width:100%;margin:0 auto"><div class="card row">${pic({ av: me.av }, 'big')}<div class="sp"><h2>${esc(me.name) || T.me}</h2><button class="link" data-a="pics">${T.pic}</button></div></div>
    <div class="three" style="grid-template-columns:1fr 1fr"><div class="card c"><div style="font-size:34px;font-weight:800;line-height:1.2">${me.games}</div>${T.games}</div><div class="card c"><div style="font-size:34px;font-weight:800;line-height:1.2">${me.wins}</div>${T.wins}</div></div>
    <div class="card set"><div><span class="lb">${T.lang}</span>${seg('langv', [['ar', 'عربي'], ['en', 'English']], me.lang)}</div><div><span class="lb">${T.theme}</span>${seg('themev', [['dark', T.dark], ['light', T.light]], me.th)}</div><div><span class="lb">${T.sound}</span>${seg('sndv', [['1', T.on], ['', T.off]], me.snd ? '1' : '')}</div></div></section>` }[tab]();
  return bar + tabs + body;
}
const fmt = c => c.length > 3 ? c.slice(0, 3) + ' ' + c.slice(3) : c;
const SAMPLE = { islam: { ar: ['اذكر ركناً من أركان الإسلام', 'اذكر سورة من جزء عمّ'], en: ['Name a pillar of Islam', 'Name one of the five daily prayers'] }, jordan: { ar: ['اذكر محافظة أردنية', 'اذكر مدينة فلسطينية'], en: ['Name a governorate of Jordan', 'Name an Arab country'] }, geo: { ar: ['اذكر دولة حبيسة', 'اذكر عاصمة أوروبية'], en: ['Name a landlocked country', 'Name a US state'] }, history: { ar: ['اذكر حضارة قديمة', 'اذكر عالماً أو مخترعاً مشهوراً'], en: ['Name an ancient civilisation', 'Name a famous inventor'] }, science: { ar: ['اذكر كوكباً في المجموعة الشمسية', 'اذكر عضواً داخلياً في الجسم'], en: ['Name a planet', 'Name an internal organ'] }, sport: { ar: ['اذكر منتخباً فاز بكأس العالم', 'اذكر رياضة تُلعب بالكرة'], en: ['Name a World Cup winner', 'Name a sport played with a ball'] }, food: { ar: ['اذكر نوع بهارات', 'اذكر شيئاً يوضع في الشطيرة'], en: ['Name a spice', 'Name something in a sandwich'] }, tech: { ar: ['اذكر لغة برمجة', 'اذكر ماركة سيارات'], en: ['Name a programming language', 'Name a car brand'] }, lang: { ar: ['اذكر أختاً من أخوات «كان»', 'اذكر اسم ولد يبدأ بحرف «م»'], en: ['Name an English vowel', 'Name a language'] }, general: { ar: ['اذكر شيئاً له عجلات', 'اذكر شيئاً لونه أحمر'], en: ['Name something with wheels', 'Name something red'] }, animals: { ar: ["اذكر حشرة", "اذكر حيواناً مفترساً"], en: ["Name an insect", "Name a predator"] }, names: { ar: ["اذكر اسم بنت يبدأ بحرف «س»", "اذكر اسم ولد يبدأ بحرف «ع»"], en: ["Arabic only"] }, life: { ar: ["اذكر عذراً مشهوراً للتأخير", "اذكر شيئاً يشتريه الناس للعيد"], en: ["Name an excuse for being late", "Name something in a kitchen"] }, fun: { ar: ["اذكر بطلاً خارقاً", "اذكر مسلسل كرتون"], en: ["Name a superhero", "Name a video game"] }, body: { ar: ["اذكر جزءاً من الوجه", "اذكر عظمة من عظام الجسم"], en: ["Name a part of the face", "Name a bone"] }, scout: { ar: ["اذكر عقدة كشفية", "اذكر شيئاً في صندوق الإسعافات"], en: ["Name a scout knot", "Name something in a first aid kit"] }, cities: { ar: ["اذكر مدينة في تركيا", "اذكر مدينة في الأردن"], en: ["Name a city in Italy", "Name a city in Egypt"] }, vehicles: { ar: ["اذكر جزءاً من السيارة", "اذكر شركة طيران"], en: ["Name a part of a car", "Name an airline"] }, home: { ar: ["اذكر أداة من عدّة التصليح", "اذكر شيئاً مصنوعاً من الخشب"], en: ["Name a tool", "Name something made of wood"] }, school: { ar: ["اذكر مادة دراسية", "اذكر شكلاً هندسياً"], en: ["Name a school subject", "Name a geometric shape"] }, numbers: { ar: ["اذكر عدداً أولياً بين 1 و30", "اذكر عدداً من منزلتين مجموع رقميه 9"], en: ["Name a prime number between 1 and 30", "Name a square number below 200"] } };
// ---- lobby
function lobby() {
  const s = V.set, H = isHost(), ok = V.players.filter(p => p.ok), wait = V.players.filter(p => !p.ok);
  if (!V.ok) return top() + `<section class="card col c"><h2>${T.waitOk}</h2></section>`;
  const ppl = `<section class="card col"><div class="row"><h2 class="sp">${T.players}</h2><span class="mut">${ok.length} ${T.of} ${s.max}</span></div><div class="people">${ok.map(p => `<div class="pp ${p.id === V.me ? 'me' : ''} ${p.on ? '' : 'off'}" data-k="${p.id}">${pic(p)}<div class="sp"><div class="b">${esc(p.name)}</div>${p.host ? `<span class="sm mut">${T.host}</span>` : ''}</div>${H && p.id !== V.me ? `<button class="kick" data-a="kick" data-v="${p.id}" aria-label="${T.no} ${esc(p.name)}">✕</button>` : ''}</div>`).join('')}</div>
    ${wait.length ? `<h3>${T.wantIn}</h3>${wait.map(p => `<div class="line" data-k="w${p.id}">${pic(p)}<div class="t b">${esc(p.name)}</div><button class="chip" data-a="admit" data-v="${p.id}" aria-pressed="true">${T.yes}</button><button class="chip" data-a="deny" data-v="${p.id}">${T.no}</button></div>`).join('')}` : ''}
    ${H ? `<button class="go" data-a="start">${T.start}</button>` : `<p class="note c">${T.waitStart}</p>`}</section>`;
  const inv = net.local ? '' : `<section class="card row wrap" style="justify-content:center"><div class="qr" id="qr" data-html="${V.code}"></div><div class="col c sp" style="min-width:200px"><span class="mut">${T.room}</span><div class="code" style="min-height:0;padding:0;font-size:40px">${fmt(V.code)}</div><button class="alt" data-a="copy">${T.copy}</button><a class="link" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(T.invite(me.name, V.code) + link())}">${T.wa}</a></div></section>`;
  const set = `<section class="card set"><h2>${T.set}</h2>${H ? `<div><span class="lb">${T.count}</span>${seg('s:count', [5, 10, 15, 20, 25, 30, 40, 50].map(n => [n, n]), s.count, 'four')}</div><div><span class="lb">${T.time} (${T.sec})</span>${seg('s:time', [15, 30, 45, 60].map(n => [n, n]), s.time, 'four')}</div><div><label for="max">${T.max}: ${s.max}</label><input type="range" id="max" min="2" max="25" value="${s.max}"></div>
    <div><span class="lb">${T.qlang}</span>${seg('s:lang', [['ar', T.arL], ['en', T.enL], ['mix', T.mix]], s.lang)}${s.lang === 'mix' ? `<p class="sm mut">${T.mixNote}</p>` : ''}</div><div><span class="lb">${T.cats}</span><div class="row wrap">${Object.keys(SAMPLE).map(c => `<button class="chip" data-a="cat" data-v="${c}" aria-pressed="${s.cats.includes(c)}">${T.cat[c]}</button>`).join('')}</div></div>
    <div><span class="lb">${T.reveal}</span>${seg('s:reveal', [['after', T.after], ['live', T.live]], s.reveal)}${s.reveal === 'live' ? `<p class="sm mut">${T.liveNote}</p>` : ''}</div>${net.local ? '' : `<div><span class="lb">${T.access}</span>${seg('s:access', [['open', T.open], ['approve', T.approve]], s.access)}</div>`}` : `<p>${T.count}: <b>${s.count}</b> · ${T.time}: <b>${s.time}</b> ${T.sec}</p><p>${T.qlang}: ${{ ar: T.arL, en: T.enL, mix: T.mix }[s.lang]}</p><p class="mut">${s.cats.map(c => T.cat[c]).join(me.lang === 'ar' ? '، ' : ', ')}</p>`}</section>`;
  return top() + `<div class="lob"><div class="col">${inv}${ppl}</div>${set}</div>`;
}
const top = mid => `<header class="bar">${logo()}<span class="sp c mut">${mid || ''}</span>${V.phase === 'ask' || V.phase === 'vote' || V.phase === 'bet' ? `<div class="ring" data-live="1" id="ring" role="timer"><span></span></div>` : `<button class="chip" data-a="leave">${T.leave}</button>`}${V.phase !== 'lobby' && isHost() ? `<button class="chip ic" data-a="people" aria-label="${T.people}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2.300.7 3.500 2.600 3.500 5.500"/></svg></button>` : ''}<button class="chip ic" data-a="snd" aria-pressed="${me.snd}" aria-label="${T.sound}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500Z"/>${me.snd ? '<path d="M16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="m17 9.500 5 5m0-5-5 5"/>'}</svg></button></header>`;
const qtop = () => V.bonus?.on ? T.bonusQ : T.qn(V.qi + 1, V.set.count);
const qcard = (big = true) => `<div class="card q" data-k="q${V.q.id}"><p class="mut sm">${T.cat[V.q.c]} · ${T.lv[V.q.lv]} · ${T.n(V.q.n)}</p><h1 class="in-q" lang="${V.q.lang}" dir="${dir(V.q.lang)}" ${big ? '' : 'style="font-size:24px"'}>${esc(V.q.text)}</h1></div>`;
const side = () => { const l = [...V.players].filter(p => p.ok).sort((a, b) => b.score - a.score); return `<aside class="side"><h3>${T.rank}</h3>${l.map((p, i) => `<div class="line ${p.id === V.me ? 'me' : ''}" data-k="s${p.id}"><span class="pl">${i + 1}</span>${pic(p)}<div class="t">${esc(p.name)}${p.done ? `<small>✓</small>` : ''}</div><span class="pts">${p.score}</span></div>`).join('')}</aside>`; };
const strip = () => { const l = V.players.filter(p => p.ok && p.on); return `<div class="strip">${l.map(p => `<span class="${p.done ? 'done' : ''}" data-k="d${p.id}" title="${esc(p.name)}">${pic(p)}</span>`).join('')}<span class="mut sm">${T.done(l.filter(p => p.done).length, l.length)}</span></div>`; };
// ---- playing
function ask() {
  const m = V.mine, B = V.bonus?.on, n = m ? m.n : B ? V.bet || 0 : draft.n;
  const grid = B ? '' : `<div class="col"><p class="b">${T.pickN}</p><div class="nums">${Array.from({ length: V.set.count }, (_, i) => i + 1).map(i => { const u = V.used[i]; return `<button type="button" data-a="num" data-v="${i}" class="${u || ''}" ${u || m ? 'disabled' : ''} aria-pressed="${n === i}" ${u ? `aria-label="${i}, ${u === 'g' ? T.right : T.wrong}"` : ''}>${i}</button>`; }).join('')}</div></div>`;
  const ready = draft.text.trim() && (B || draft.n);
  if (m) { const live = Object.fromEntries((V.live || []).map(a => [a.id, a])); live[V.me] = m; return top(qtop()) + `<div class="game" data-k="wait${V.qi}${B}"><div class="col">${qcard(false)}${V.players.filter(p => p.ok && p.on).map(p => { const a = live[p.id]; return `<div class="line ${p.id === V.me ? 'me' : ''}" data-k="w${p.id}">${pic(p)}<div class="t"><b>${esc(p.name)}</b><small class="${a ? 'big' : ''}">${a ? esc(a.text) : p.done ? T.ready : T.thinking}</small></div>${a ? `<span class="pts">${a.n}</span>` : p.done ? '<span class="y b">✓</span>' : '<span class="dots"><i></i><i></i><i></i></span>'}</div>`; }).join('')}<p class="mut sm c">${T.done(V.players.filter(p => p.ok && p.on && p.done).length, V.players.filter(p => p.ok && p.on).length)}</p></div>${side()}</div>`; }
  return top(qtop()) + `<div class="game" data-k="ask${V.qi}${B}"><form class="col" id="ansf">${qcard()}
    <input class="inp" id="ans" data-k="a${V.q.id}" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="${T.ansPh}" placeholder="${T.ansPh}" ${m ? 'disabled' : ''} dir="${draft.text ? 'auto' : dir(me.lang)}">
    ${grid}<button class="go" ${m || !ready ? 'disabled' : ''}>${m ? T.locked : !ready ? T.lock0 : B ? T.lockB(V.bet || 0) : T.lock(draft.n)}</button>${strip()}</form>${side()}</div>`;
}
function why(r) { let s = r.why === 'dup' ? `${T.why.dup} ${names(r.with)}` : r.why === 'close' ? `${T.why.close} «${esc(r.as)}»` : T.why[r.why]; if (r.maybe) s += `. ${T.maybe} ${names(r.maybe)}`; if (r.man) s += ` · ${T.man}`; return s; }
const answers = () => `<div class="card"><h3>${V.more || !V.q.n ? T.some : T.all}</h3><div class="ans" dir="${dir(V.q.lang)}">${V.list.map(a => `<span>${esc(a.replace('~', ''))}</span>`).join('')}${V.more ? `<span class="more">${T.more(V.more)}</span>` : ''}</div></div>`;
function review() {
  const H = isHost(), h = V.players.find(p => p.host)?.name || '';
  return top(qtop()) + `<div class="game" data-k="rev"><div class="col">${qcard(false)}${answers()}<p class="note">${H ? T.revHost : T.revWait(esc(h))}</p>
    ${V.rows.map(r => { const p = who(r.id); return `<div class="line ${r.id === V.me ? 'mine' : ''}" data-k="r${r.id}">${pic(p)}<div class="t"><b>${esc(p.name)}</b><span class="said">${esc(r.text) || T.noAns}</span><small>${why(r)}</small></div><span class="pts ${r.ok ? 'y' : 'x'}">${r.ok ? '+' + r.n : V.bonus?.on ? '-' + r.n : r.n}</span>${H && r.text ? `<button class="sw" role="switch" aria-checked="${r.ok}" data-a="toggle" data-v="${r.id}" aria-label="${esc(p.name)}: ${r.ok ? T.right : T.wrong}"></button>` : ''}</div>`; }).join('')}
    ${H ? `<button class="go" data-a="confirm">${T.confirm}</button>` : ''}</div>${side()}</div>`;
}
function board() {
  const H = isHost(), L = V.board, old = [...L].map((r, i) => ({ id: r.id, i: i + r.move })).sort((a, b) => a.i - b.i).map(r => r.id), pos = Object.fromEntries(L.map((r, i) => [r.id, i])), mine = V.rows.find(r => r.id === V.me), end = V.bonus?.on, lastQ = V.qi + 1 >= V.set.count;
  const rows = [...L].sort((a, b) => +a.id.slice(1) - +b.id.slice(1)).map(r => { const p = who(r.id), i = stage ? pos[r.id] : old.indexOf(r.id); return `<div class="line ${r.id === V.me ? 'me' : ''}" data-k="b${r.id}" style="--i:${i}"><span class="pl">${stage ? r.place : i + 1}</span>${pic(p)}<div class="t">${esc(p.name)}${stage && r.tie ? `<small>${T.tie[r.tie]}</small>` : ''}</div><span class="mv ${r.move > 0 ? 'y' : r.move < 0 ? 'x' : ''}">${stage && r.move ? (r.move > 0 ? '▲' : '▼') + Math.abs(r.move) : ''}</span><span class="pts">${stage ? r.score : r.score - r.pts}</span></div>`; }).join('');
  return top(qtop()) + `<div class="col" data-k="board" style="max-width:720px;width:100%;margin:0 auto"><h2 class="c">${mine?.pts > 0 ? `<span class="y">${T.you} <bdi dir="ltr">+${mine.pts}</bdi></span>` : mine?.pts < 0 ? `<span class="x">${T.lost} ${-mine.pts}</span>` : `<span class="x">${T.noPts}</span>`}</h2><div class="table" style="--n:${L.length}">${rows}</div>
    ${H ? `<button class="go" data-a="next">${end ? T.toEnd : lastQ ? T.toBonus : T.next}</button>` : `<p class="note c">${T.waitNext}</p>`}${answers()}</div>`;
}
const vote = () => top(T.bonusQ) + `<div class="col" data-k="vote" style="max-width:640px;width:100%;margin:0 auto"><div class="card q"><h1>${T.vote}</h1><p class="mut">${T.voteSub}</p></div><div class="three">${['easy', 'medium', 'hard'].map(d => `<button data-a="vote" data-v="${d}" aria-pressed="${(V.vote || draft.v) === d}" ${V.vote ? 'disabled' : ''}>${T.lv[d]}</button>`).join('')}</div>${V.vote ? `<p class="note c">${T.voted}</p>` : `<button class="go" data-a="lockv" ${draft.v ? '' : 'disabled'}>${draft.v ? T.lockV(T.lv[draft.v]) : T.lockV0}</button><p class="c mut sm">${T.change}</p>`}${strip()}</div>`;
const bet = () => top(T.bonusQ) + `<div class="col" data-k="bet" style="max-width:640px;width:100%;margin:0 auto"><div class="card q"><h1>${T.bet}</h1><p class="mut">${T.betSub(T.lv[V.bonus.diff])}</p></div><div class="nums" style="grid-template-columns:repeat(auto-fill,minmax(72px,1fr))">${V.bets.map(n => `<button data-a="bet" data-v="${n}" style="min-height:64px;font-size:22px" aria-pressed="${(V.bet ?? draft.b) === n}" ${V.bet != null ? 'disabled' : ''}>${n}</button>`).join('')}</div>${V.bet != null ? `<p class="note c">${T.betIn(V.bet)}</p>` : `<button class="go" data-a="lockb" ${draft.b == null ? 'disabled' : ''}>${draft.b == null ? T.lockBet0 : T.lockBet(draft.b)}</button><p class="c mut sm">${T.change}</p>`}${strip()}</div>`;
function final() {
  const L = V.board, w = L.filter(r => r.place === 1), a = L[0], b = L[1], one = w.length === 1, by = !b ? '' : a.score !== b.score ? T.by.score(a.score, a.score - b.score) : a.right !== b.right ? T.by.right(a.right, b.right) : a.ms !== b.ms ? T.by.speed((a.ms / 1000).toFixed(1), (b.ms / 1000).toFixed(1)) : T.by.even;
  return top(T.final) + `<div class="col" data-k="final" style="max-width:720px;width:100%;margin:0 auto"><section class="win"><div class="row" style="gap:24px">${w.slice(0, 3).map(r => pic({ ...who(r.id), crown: true })).join('')}</div><h1>${one ? T.won(esc(who(a.id).name)) : T.wonMany}</h1><p class="note">${by}</p></section>
    ${L.map(r => `<div class="line ${r.id === V.me ? 'me' : ''}" data-k="f${r.id}"><span class="pl">${r.place}</span>${pic(who(r.id))}<div class="t">${esc(who(r.id).name)}${r.tie ? `<small>${T.tie[r.tie]}</small>` : ''}</div><span class="pts">${r.score}</span></div>`).join('')}
    ${isHost() ? `<button class="go" data-a="again">${T.again}</button>` : `<p class="note c">${T.waitAgain}</p>`}<button class="alt" data-a="leave">${T.home}</button></div><div class="conf" data-k="conf" aria-hidden="true">${stage ? CONF : ''}</div>`;
}
const CONF = Array.from({ length: 46 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#ffb23a', '#ff7147', '#8a78ff', '#4be39d', '#ff8fb0'][i % 5]};animation-duration:${2.4 + (i * 7 % 20) / 10}s;animation-delay:${(i * 13 % 15) / 10}s"></i>`).join('');
// ---- render
function render() {
  document.documentElement.lang = me.lang; document.documentElement.dir = dir(me.lang); document.documentElement.dataset.th = me.th; T = TX[me.lang]; setSound(me.snd);
  patch(app, V ? { lobby, ask, review, board, vote, bet, final }[V.phase]() : home()); clock();
  const q = $('#qr'); if (q && !q.firstChild) qr(q);
}
async function qr(el) { try { if (!window.qrcode) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); const c = window.qrcode(0, 'M'); c.addData(link()); c.make(); el.innerHTML = c.createSvgTag({ scalable: true, margin: 0 }); } catch { el.remove(); } }
const link = () => location.origin + location.pathname + '#r' + V.code;
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
function clock() {
  const r = $('#ring'); if (!V || !r) return; const total = V.phase === 'ask' ? V.set.time : V.phase === 'vote' ? 15 : 20, left = Math.max(0, (V.until - Date.now() - off) / 1000), s = Math.min(total, Math.ceil(left));
  r.style.setProperty('--p', Math.min(1, left / total)); r.firstElementChild.textContent = s; r.classList.toggle('hot', s <= 10 && V.phase === 'ask');
  const id = V.phase + V.qi + V.bonus?.on + s; if (beat !== id) { beat = id; if (V.phase === 'ask' && s <= 10 && s > 0 && left < total) play(s <= 3 ? 'tock' : 'tick'); if (V.phase === 'ask' && !left) { play('end'); if (!V.mine && draft.text.trim()) send({ t: 'ans', text: draft.text, n: draft.n }); } }
}
setInterval(clock, 100);
function state(v) {
  const was = V; V = v; off = v.now - Date.now(); const key = v.phase + v.qi + !!v.bonus?.on;
  if (key !== last) {
    last = key; stage = 0; draft = { text: '', n: null, v: null, b: null }; scrollTo(0, 0); sheet.innerHTML = '';
    if (v.phase === 'ask') { play('ask'); setTimeout(() => { if (matchMedia('(min-width:900px)').matches) $('#ans')?.focus(); }, 60); }
    if (v.phase === 'review') { const r = v.rows.find(x => x.id === v.me); play(r?.ok ? 'good' : 'bad'); }
    if (v.phase === 'board' || v.phase === 'final') setTimeout(() => { if (V?.phase !== v.phase) return; stage = 1; render(); const r = V.board.find(x => x.id === V.me); if (v.phase === 'final') play('win'); else if (r?.move) play(r.move > 0 ? 'up' : 'down'); else play('pop'); }, v.phase === 'final' ? 300 : 900);
    if (v.phase === 'final' && counted !== v.code + v.board[0].ms + v.board[0].score) { counted = v.code + v.board[0].ms + v.board[0].score; if (!net.local) { me.games++; if (v.board.find(r => r.id === v.me)?.place === 1) me.wins++; save(); } }
  } else if (was && v.phase === 'lobby' && v.players.length > was.players.length) play('join');
  render();
}
function quit(msg) { net?.close(); net = null; V = null; last = ''; store.set('room', null); if (/^#r/.test(location.hash)) history.replaceState(null, '', location.pathname); render(); if (msg) toast(msg); }
// ---- connection
function got(m) { if (m.t === 'state') state(m); else if (m.t === 'img') { imgs[m.id] = m; } else if (m.t === 'err') { if (m.fatal) quit(T.err[m.err]); else toast(T.err[m.err] || m.err); } }
function token() { let t = store.get('tok'); if (!t) { t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('tok', t); } return t; }
function online(c) {
  let ws, dead = false, n = 0, ping; imgs = {};
  const open = () => { ws = new WebSocket(cfg.server.replace(/^http/, 'ws') + '/ws/' + c); ws.onopen = () => { n = 0; ws.send(JSON.stringify({ t: 'hi', token: token(), name: me.name, av: me.av })); }; ws.onmessage = e => got(JSON.parse(e.data)); ws.onclose = () => { if (dead) return; if (!V && n > 1) return quit(T.err.net); toast(T.err.net); setTimeout(open, Math.min(8000, 700 * 2 ** n++)); }; };
  open(); ping = setInterval(() => ws.readyState === 1 && ws.send('{"t":"ping"}'), 25000); store.set('room', { c, at: Date.now() });
  return { send: m => ws.readyState === 1 ? ws.send(JSON.stringify(m)) : toast(T.err.net), close() { dead = true; clearInterval(ping); ws.close(); } };
}
const named = () => { if (me.name.trim()) return true; toast(T.err.name); $('#name')?.focus(); };
function join(c) { if (!/^\d{6}$/.test(c)) return toast(T.err.code); if (named()) net = online(c); }
async function make() { if (!named()) return; try { const r = await fetch(cfg.server + '/new', { method: 'POST' }), j = await r.json(); if (!j.code) return toast(T.err[j.err] || T.err.net); net = online(j.code); } catch { toast(T.err.net); } }
async function practice() { if (!me.name.trim()) { me.name = me.lang === 'ar' ? 'لاعب' : 'Player'; } imgs = {}; const { default: bots } = await import('./practice.js'); net = bots(me, got); }
// ---- pictures
function openPics() {
  sheet.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${T.pickAv}"><div class="row"><h2 class="sp">${T.pickAv}</h2><button class="chip" data-a="shut">${T.close}</button></div><div class="avs">${Array.from({ length: COUNT }, (_, i) => `<button data-a="av" data-v="a${i}" aria-pressed="${me.av === 'a' + i}" aria-label="${i + 1}"><span class="av">${avatar('a' + i)}</span></button>`).join('')}</div><div class="three" style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))"><label class="alt c" style="display:grid;place-items:center;cursor:pointer">${T.up}<input type="file" accept="image/*" data-f hidden></label>${cfg.practice ? '' : `<label class="alt c" style="display:grid;place-items:center;cursor:pointer">${T.cam}<input type="file" accept="image/*" capture="user" data-f hidden></label>`}</div></div>`;
}
async function crop(file) {
  let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { return toast(T.err.net); }
  sheet.innerHTML = `<div class="sheet"><canvas class="crop" width="240" height="240"></canvas><p class="c mut">${T.zoom}</p><input type="range" id="zm" min="100" max="400" value="100" aria-label="${T.zoom}"><button class="go" data-a="usepic">${T.use}</button><button class="alt" data-a="pics">${T.close}</button></div>`;
  const c = $('.crop'), g = c.getContext('2d'), base = 240 / Math.min(im.width, im.height); let z = 1, x = 0, y = 0, d = null;
  const draw = () => { const w = im.width * base * z, h = im.height * base * z, mx = (w - 240) / 2, my = (h - 240) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 240); g.drawImage(im, 120 - w / 2 + x, 120 - h / 2 + y, w, h); };
  $('#zm').oninput = e => { z = e.target.value / 100; draw(); }; c.onpointerdown = e => { d = [e.clientX - x, e.clientY - y]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (d) { x = e.clientX - d[0]; y = e.clientY - d[1]; draw(); } }; c.onpointerup = () => d = null; draw();
  pics = () => { const o = document.createElement('canvas'); o.width = o.height = 160; o.getContext('2d').drawImage(c, 0, 0, 160, 160); return o.toDataURL('image/jpeg', .82); };
}
// ---- input
const mine = () => { save(); if (V) send({ t: 'me', name: me.name, av: me.av }); render(); };
const act = {
  tab: v => { tab = v; play('tap'); try { history.replaceState(null, '', v === 'home' ? location.pathname : '#' + v); } catch {} render(); scrollTo(0, 0); }, lang: () => { me.lang = me.lang === 'ar' ? 'en' : 'ar'; save(); render(); }, langv: v => { me.lang = v; save(); render(); }, theme: () => { me.th = me.th === 'light' ? 'dark' : 'light'; save(); render(); }, themev: v => { me.th = v; save(); render(); }, sndv: v => { me.snd = !!v; save(); render(); play('pop'); },
  pics: openPics, shut: () => sheet.innerHTML = '', av: v => { me.av = v; sheet.innerHTML = ''; play('pop'); mine(); }, usepic: () => { me.av = pics(); sheet.innerHTML = ''; play('pop'); mine(); },
  make, practice, copy: async () => { try { await navigator.clipboard.writeText(link()); toast(T.copied); } catch { toast(link()); } }, leave: () => quit(),
  kick: v => { const p = who(v); sheet.innerHTML = `<div class="sheet" role="alertdialog" aria-modal="true"><div class="row">${pic(p)}<h2 class="sp">${esc(T.rmT(p.name))}</h2></div><button class="opt" data-a="out" data-v="${v}"><b>${T.rmOut}</b><small>${T.rmOutS}</small></button><button class="opt bad" data-a="ban" data-v="${v}"><b>${T.rmBan}</b><small>${T.rmBanS}</small></button><button class="alt" data-a="shut">${T.rmNo}</button></div>`; }, admit: v => send({ t: 'admit', id: v, yes: true }), deny: v => send({ t: 'admit', id: v, yes: false }), start: () => send({ t: 'start' }),
  cat: v => { const c = V.set.cats, n = c.includes(v) ? c.filter(x => x !== v) : [...c, v]; if (n.length) send({ t: 'set', cats: n }); }, num: v => { draft.n = +v; play('tap'); render(); },
  toggle: v => { play('tap'); send({ t: 'toggle', id: v }); }, confirm: () => send({ t: 'confirm' }), next: () => send({ t: 'next' }), vote: v => { draft.v = v; play('tap'); render(); }, bet: v => { draft.b = +v; play('tap'); render(); }, lockv: () => { play('lock'); send({ t: 'vote', d: draft.v }); }, lockb: () => { play('lock'); send({ t: 'bet', n: draft.b }); }, snd: () => { me.snd = !me.snd; save(); render(); play('good'); },
  people: () => { sheet.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="row"><h2 class="sp">${T.people}</h2><button class="chip" data-a="shut">${T.close}</button></div>${V.players.filter(p => p.ok).map(p => `<div class="line">${pic(p)}<div class="t b">${esc(p.name)}</div>${p.id === V.me ? '' : `${p.av === 'img' ? `<button class="link" data-a="hide" data-v="${p.id}">${T.hidePic}</button>` : ''}<button class="link" data-a="mkhost" data-v="${p.id}">${T.mkHost}</button><button class="kick in" data-a="kick" data-v="${p.id}" aria-label="${esc(T.rmT(p.name))}">✕</button>`}</div>`).join('')}</div>`; }, hide: v => { send({ t: 'hideimg', id: v }); sheet.innerHTML = ''; }, mkhost: v => { send({ t: 'makehost', id: v }); sheet.innerHTML = ''; },
  ban: v => { send({ t: 'kick', id: v, ban: true }); sheet.innerHTML = ''; }, out: v => { send({ t: 'kick', id: v }); sheet.innerHTML = ''; }, again: () => send({ t: 'again' })
};
document.addEventListener('click', e => { wake(); const b = e.target.closest('[data-a]'); if (!b) { if (e.target === sheet) sheet.innerHTML = ''; return; } if (b.tagName === 'A') e.preventDefault(); const [a, k] = b.dataset.a.split(':'); if (a === 's') { play('tap'); send({ t: 'set', [k]: /^\d+$/.test(b.dataset.v) ? +b.dataset.v : b.dataset.v }); } else act[a]?.(b.dataset.v); });
document.addEventListener('input', e => {
  const t = e.target; if (t.type === 'text' && /[٠-٩۰-۹]/.test(t.value)) { const p = t.selectionStart; t.value = west(t.value); t.setSelectionRange(p, p); }
  if (t.id === 'name') { me.name = t.value.slice(0, 18); save(); } else if (t.id === 'code') { code = t.value.replace(/\D/g, '').slice(0, 6); t.value = fmt(code); if (code.length === 6 && me.name.trim()) join(code); } else if (t.id === 'ans') { draft.text = t.value; render(); } else if (t.id === 'max') send({ t: 'set', max: +t.value });
});
document.addEventListener('change', e => { if (e.target.dataset.f !== undefined && e.target.files[0]) crop(e.target.files[0]); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'joinf') join(code); else if (e.target.id === 'ansf' && !V.mine) { if (!draft.text.trim() || !(V.bonus?.on || draft.n)) return toast(T.lock0); play('lock'); document.activeElement?.blur(); send({ t: 'ans', text: draft.text, n: draft.n }); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') sheet.innerHTML = ''; });
// ---- start
const h = location.hash.slice(1); if (/^r\d{6}$/.test(h)) code = h.slice(1); else if (['how', 'banks', 'me'].includes(h)) tab = h;
addEventListener('hashchange', () => { const x = location.hash.slice(1); if (/^r\d{6}$/.test(x) && !V) { code = x.slice(1); tab = 'home'; render(); } });
render(); const r0 = store.get('room'); if (cfg.server && me.name && (r0 && Date.now() - r0.at < 3 * 3600e3 && (!code || code === r0.c))) { net = online(r0.c); }
