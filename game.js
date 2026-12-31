/* ============================================================
   game.js — the pixel New Year gift (scene, gifts, music, flow)
   You shouldn't need to edit this file: names, photos, the song
   and all the messages live in config.js
   ============================================================ */
(() => {
'use strict';

/* ============================================================
   helpers
   ============================================================ */
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const rand = (a, b) => a + Math.random() * (b - a);
const fill = (s) => String(s).replace(/\{her\}/g, CONFIG.herName).replace(/\{you\}/g, CONFIG.yourName).replace(/\{year\}/g, CONFIG.year);
const HER = CONFIG.herName.toUpperCase();
function rng(seed) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* tiny 3x5 pixel font (letters used by month names + digits) */
const FONT = {
  A:'010101111101101', B:'110101110101110', C:'011100100100011', D:'110101101101110', E:'111100110100111',
  F:'111100110100100', G:'011100101101011', J:'001001001101010', L:'100100100100111', M:'101111111101101',
  N:'110101101101101', O:'111101101101111', P:'110101110100100', R:'110101110101101', S:'011100010001110',
  T:'111010010010010', U:'101101101101111', V:'101101101101010', Y:'101101010010010',
  0:'111101101101111', 1:'010110010010111', 2:'110001010100111', 3:'110001010001110', 4:'101101111001001',
  5:'111100110001110', 6:'011100111101111', 7:'111001010010010', 8:'111101111101111', 9:'111101111001110',
};

/* ============================================================
   audio: ONE background song (or a built-in chiptune fallback)
   ============================================================ */
const SEMI = { C:0, 'C#':1, D:2, 'D#':3, E:4, F:5, 'F#':6, G:7, 'G#':8, A:9, 'A#':10, B:11 };
function nf(n) {
  const m = n.match(/^([A-G]#?)(\d)$/);
  return 440 * Math.pow(2, ((+m[2] - 4) * 12 + SEMI[m[1]] - 9) / 12);
}
// Auld Lang Syne (public domain) — only used if the bgm file can't be found
const FALLBACK = {
  beat: 0.5,
  m: [
    ['C4',1],
    ['F4',1.5],['F4',.5],['F4',1],['A4',1],
    ['G4',1.5],['F4',.5],['G4',1],['A4',1],
    ['F4',1.5],['F4',.5],['A4',1],['C5',1],
    ['D5',3],['D5',1],
    ['C5',1.5],['A4',.5],['A4',1],['F4',1],
    ['G4',1.5],['F4',.5],['G4',1],['A4',1],
    ['F4',1.5],['D4',.5],['D4',1],['C4',1],
    ['F4',4],
  ],
};
const Music = {
  ctx: null, master: null, audio: null, mode: 'none', muted: false, timer: null, mi: 0, nextT: 0,
  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = 1;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  start() {
    this.init();
    if (CONFIG.bgm) {
      try {
        const a = new Audio(encodeURI(CONFIG.bgm));
        a.loop = true; a.volume = 0.7; a.muted = this.muted;
        this.audio = a; this.mode = 'file';
        a.addEventListener('error', () => { this.audio = null; this.startChip(); });
        const p = a.play();
        if (p && p.catch) p.catch((e) => { if (!(e && e.name === 'NotAllowedError')) { this.audio = null; this.startChip(); } });
        return;
      } catch (e) {}
    }
    this.startChip();
  },
  startChip() {
    if (this.mode === 'chip' || !this.ctx) return;
    this.mode = 'chip';
    this.nextT = this.ctx.currentTime + 0.2;
    this.timer = setInterval(() => this.tick(), 120);
  },
  lead(f, t, d) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.018, t + d * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + d + 0.02);
  },
  tick() {
    const c = this.ctx; if (!c) return;
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05;
    while (this.nextT < c.currentTime + 0.45) {
      const [n, d] = FALLBACK.m[this.mi], dur = d * FALLBACK.beat;
      this.lead(nf(n), this.nextT, dur * 0.92);
      this.nextT += dur; this.mi++;
      if (this.mi >= FALLBACK.m.length) { this.mi = 0; this.nextT += FALLBACK.beat * 2; }
    }
  },
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.03);
    if (this.audio) this.audio.muted = m;
  },
  blip(f, d, type, v, delay, slideTo) {
    const c = this.ctx; if (!c || this.muted) return;
    const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v || 0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02);
  },
  sfx(k) {
    if (k === 'whoosh') this.blip(300, .35, 'triangle', .06, 0, 900);
    else if (k === 'shake') this.blip(150, .06, 'square', .05);
    else if (k === 'pop') { this.blip(200, .25, 'sawtooth', .07, 0, 1200); this.blip(1568, .3, 'square', .05, .05); }
    else if (k === 'reveal') [784, 988, 1175, 1568, 1976].forEach((f, i) => this.blip(f, .25, 'square', .045, i * .07));
    else if (k === 'no') this.blip(120, .18, 'square', .06, 0, 80);
    else if (k === 'tap') this.blip(880, .06, 'square', .04);
    else if (k === 'tick') this.blip(1200, .04, 'square', .04);
    else if (k === 'fanfare') [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.blip(f, .32, 'square', .05, i * .12));
    else if (k === 'bell') [880, 1047, 784].forEach((f, i) => this.blip(f, .9, 'triangle', .07, i * .45));
    else if (k === 'boom') this.blip(110, .4, 'sawtooth', .07, 0, 40);
  },
};

/* ============================================================
   canvas + layout  (the whole scene is drawn in low-res pixels)
   ============================================================ */
const cv = $('scene'), ctx = cv.getContext('2d');
let S = 3, W = 240, H = 140;
const L = {};
const PAL = [
  { body:'#d9363e', light:'#ff6b6b', dark:'#9c1f26', ribbon:'#ffd76a', ribbonL:'#fff2a8', lid:'#e84a52' },
  { body:'#2f9e5f', light:'#5fd18a', dark:'#1f6b41', ribbon:'#d9363e', ribbonL:'#ff7b80', lid:'#3ab870' },
  { body:'#3a6fd8', light:'#6e9bff', dark:'#264a99', ribbon:'#e8e8ff', ribbonL:'#ffffff', lid:'#4f82ea' },
  { body:'#8a4bd8', light:'#b27aff', dark:'#5b2e99', ribbon:'#ffb3d9', ribbonL:'#ffd9ec', lid:'#9a5de8' },
  { body:'#e8b53a', light:'#ffe27a', dark:'#a37a1a', ribbon:'#d9363e', ribbonL:'#ff7b80', lid:'#f0c452' },
  { body:'#2bb3a6', light:'#62e0d3', dark:'#1b7a70', ribbon:'#ffffff', ribbonL:'#d9fffb', lid:'#3cc7b9' },
  { body:'#ff7ab6', light:'#ffa8d1', dark:'#c24d85', ribbon:'#ffffff', ribbonL:'#ffe0ef', lid:'#ff8fc3' },
  { body:'#f08a2b', light:'#ffb261', dark:'#a85a14', ribbon:'#2f9e5f', ribbonL:'#5fd18a', lid:'#f79c45' },
];
const GIFTS = CONFIG.gifts.map((g, i, a) => Object.assign({}, g, {
  i, open: false, done: false, nudge: 0,
  title: g.month,
  pal: i === a.length - 1 ? { body:'#f2c230', light:'#fff0a0', dark:'#a87a10', ribbon:'#e8458f', ribbonL:'#ff9ccb', lid:'#ffd54a' } : PAL[i % PAL.length],
  w: 0, h: 0, slotX: 0, slotY: 0,
}));
const N = GIFTS.length;

let confettiFloor = [], skyline = [];
function layout() {
  const vw = window.innerWidth, vh = window.innerHeight;
  S = clamp(Math.round(vw / 270), 2, 5);
  W = Math.ceil(vw / S);
  H = Math.min(Math.ceil(vh / S), Math.round(W * 1.65));
  cv.width = W; cv.height = H;
  cv.style.width = (W * S) + 'px'; cv.style.height = (H * S) + 'px';
  ctx.imageSmoothingEnabled = false;

  L.floorH = Math.min(Math.round(H * 0.58), 120);
  L.floorY = H - L.floorH;
  L.feetY = L.floorY + Math.round(L.floorH * 0.42);
  L.girlX = Math.round(W * 0.34);
  L.stageX = Math.round(W * 0.64);
  L.winX = 10; L.winW = 52; L.winH = 40; L.winY = Math.max(16, L.floorY - 74);
  L.clockX = Math.max(104, Math.round(W * 0.4));
  L.clockY = clamp(Math.round(L.floorY * 0.36), 26, 60);
  L.tableX = W - 56; L.tableTop = L.floorY + 4;
  L.bannerX = Math.max(Math.round(W * 0.6), L.clockX + 36);

  // gifts: smallest -> biggest. One row if it fits, otherwise two rows (small ones behind, big ones in front)
  const avail = W - 18, minW = 9, maxW = Math.min(30, Math.round(W / 8.5));
  const raw = GIFTS.map((_, i) => lerp(minW, maxW, N === 1 ? 1 : i / (N - 1)));
  const sum = raw.reduce((a, b) => a + b, 0);
  const f1 = (avail - 3 * (N - 1)) / sum;
  const place = (idxs, base) => {
    const sw = idxs.reduce((a, i) => a + GIFTS[i].w, 0);
    const gap = idxs.length > 1 ? clamp((avail - sw) / (idxs.length - 1), 3, 12) : 0;
    let x = (W - (sw + gap * (idxs.length - 1))) / 2;
    idxs.forEach((i) => { const g = GIFTS[i]; g.slotX = Math.round(x + g.w / 2); g.slotY = base; x += g.w + gap; });
  };
  if (f1 >= 0.82) {
    GIFTS.forEach((g, i) => { g.w = Math.max(8, Math.round(raw[i] * Math.min(1, f1))); g.h = Math.round(g.w * 0.86); });
    place(GIFTS.map((_, i) => i), H - 8);
  } else {
    GIFTS.forEach((g, i) => { g.w = Math.max(8, Math.round(raw[i])); g.h = Math.round(g.w * 0.86); });
    const half = Math.ceil(N / 2), last = GIFTS[N - 1];
    const rowGap = last.h + Math.max(4, Math.round(last.w * 0.2)) + 6;
    place(GIFTS.map((_, i) => i).slice(0, half), H - 8 - rowGap);
    place(GIFTS.map((_, i) => i).slice(half), H - 8);
  }

  // deterministic floor confetti + city skyline
  const r = rng(11), cc = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff', '#ff8fb8', '#b27aff', '#4cd8ff'];
  confettiFloor = [];
  for (let k = 0; k < 70; k++) confettiFloor.push({ x: Math.floor(r() * W), y: L.floorY + 2 + Math.floor(r() * (L.floorH - 3)), c: cc[k % cc.length], w: r() < 0.5 ? 2 : 1 });
  skyline = [];
  for (let x = 0, k = 0; x < L.winW; k++) {
    const bw = 4 + Math.floor(r() * 5), bh = 8 + Math.floor(r() * 14);
    skyline.push({ x, w: Math.min(bw, L.winW - x), h: bh, lit: [...Array(6)].map(() => ({ dx: 1 + Math.floor(r() * Math.max(1, bw - 2)), dy: 2 + Math.floor(r() * Math.max(1, bh - 3)), on: r() < 0.6 })) });
    x += bw + 1;
  }
}

/* ============================================================
   state
   ============================================================ */
let time = 0;
let mode = 'title';           // title | intro | play | finale
let busy = false;
let anim = null;              // the gift currently being opened
let girl = { x: -20, pose: 'walk', face: 1, hop: 0 };
let parts = [], flakes = [], wparts = [], fireworks = [];
let clockP = 0, wfwTimer = 0, fireworkTimer = 0, lastTick = -1;
const KEY = 'ny-pixel-gifts-v1';

const doneCount = () => GIFTS.filter((g) => g.done).length;
function nextIdx() { return GIFTS.findIndex((g) => !g.done); }
function saveProgress() { try { localStorage.setItem(KEY, String(doneCount())); } catch (e) {} }
function loadProgress() {
  let n = 0;
  try { n = clamp(parseInt(localStorage.getItem(KEY) || '0', 10) || 0, 0, N); } catch (e) {}
  GIFTS.forEach((g, i) => { g.done = g.open = i < n; });
}
function updateProg() { $('prog').textContent = `MONTH ${doneCount()}/${N}`; }

let hintTimer = null;
function say(html, ms) {
  const h = $('hint');
  h.innerHTML = html; h.classList.remove('hidden', 'pop'); void h.offsetWidth; h.classList.add('pop');
  clearTimeout(hintTimer);
  if (ms) hintTimer = setTimeout(() => h.classList.add('hidden'), ms);
}
const OPEN_LINES = ['Here we go!', 'Ooh, what is it?', 'So pretty!', 'Getting bigger!', 'Wow!', 'Almost midnight!'];

/* ============================================================
   drawing helpers
   ============================================================ */
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
function line(x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let n = 0; n < 200; n++) {
    R(x0, y0, 1, 1, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function textW(str, sc) { return str.length * 4 * sc - sc; }
function drawText(str, x, y, sc, c) {
  for (let k = 0; k < str.length; k++) {
    const gl = FONT[str[k].toUpperCase()];
    if (gl) for (let i = 0; i < 15; i++) if (gl[i] === '1') R(x + k * 4 * sc + (i % 3) * sc, y + Math.floor(i / 3) * sc, sc, sc, c);
  }
}

function drawRoom() {
  const fy = L.floorY;
  // wall: deep navy with tiny stars
  R(0, 0, W, fy, '#141a3d');
  for (let y = 4; y < fy; y += 10) for (let x = ((y / 10) % 2) * 5 + 2; x < W; x += 10) R(x, y, 1, 1, '#2a3578');
  // wainscot
  R(0, fy - 14, W, 14, '#0f1430'); R(0, fy - 14, W, 1, '#d4a74a'); R(0, fy - 13, W, 1, '#8a6a2a');
  for (let x = 6; x < W; x += 20) R(x, fy - 11, 1, 11, '#1b2252');
  // floor
  R(0, fy, W, L.floorH, '#5c3a3a');
  for (let y = fy, row = 0; y < H; y += 7, row++) {
    R(0, y, W, 1, '#472b2b');
    for (let x = (row % 2) * 12; x < W; x += 24) R(x, y + 1, 1, 6, '#472b2b');
  }
  R(0, fy, W, 1, '#2f1b1b');
  // rug (navy + gold)
  const rcx = Math.round(W * 0.49), rcy = L.feetY - 1, rh = Math.min(18, Math.round(L.floorH * 0.22)), rw = Math.min(96, Math.round(W * 0.38));
  for (let dy = -rh; dy <= rh; dy++) {
    const hw = Math.round(rw * Math.sqrt(1 - (dy / rh) * (dy / rh)));
    R(rcx - hw, rcy + dy, hw * 2, 1, '#e8b53a');
    const hw2 = Math.round((rw - 4) * Math.sqrt(1 - (dy / (rh - 2)) * (dy / (rh - 2)))) || 0;
    if (Math.abs(dy) < rh - 2) R(rcx - hw2, rcy + dy, hw2 * 2, 1, (dy % 6 === 0) ? '#1c2f78' : '#243a8c');
  }
  // confetti on the floor
  confettiFloor.forEach((c) => R(c.x, c.y, c.w, 1, c.c));
}

function drawBunting() {
  const cols = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff', '#ff8fb8', '#b27aff'];
  R(0, 3, W, 1, '#8a6a2a');
  for (let x = 2, k = 0; x < W - 4; x += 9, k++) {
    const y = 3 + Math.round(Math.abs(Math.sin(x / W * Math.PI * 4)) * 4);
    const c = cols[k % cols.length];
    for (let r = 0; r < 5; r++) R(x + r / 2 | 0, y + r, 7 - r, 1, c);
  }
}

function drawWindow() {
  const x = L.winX, y = L.winY, w = L.winW, h = L.winH;
  R(x - 3, y - 3, w + 6, h + 6, '#6a3b1e'); R(x - 3, y - 3, w + 6, 1, '#8a5530');
  const sky = ['#050824', '#0a1142', '#121a5c', '#1c2a7a'];
  for (let r = 0; r < h; r++) R(x, y + r, w, 1, sky[Math.min(3, Math.floor(r / (h / 4)))]);
  [[5, 5], [14, 3], [27, 8], [38, 4], [46, 12], [20, 14], [8, 18]].forEach(([sx, sy], i) => { if ((Math.floor(time * 1.4) + i) % 3) R(x + sx, y + sy, 1, 1, '#fff'); });
  R(x + 40, y + 6, 5, 5, '#fff3b0'); R(x + 42, y + 5, 3, 7, '#fff3b0'); R(x + 43, y + 7, 3, 3, '#121a5c');
  // skyline
  skyline.forEach((b) => {
    R(x + b.x, y + h - b.h, b.w, b.h, '#070a22');
    b.lit.forEach((l) => { if (l.on && (Math.floor(time * 0.7) + l.dx) % 5) R(x + b.x + l.dx, y + h - b.h + l.dy, 1, 1, '#ffd76a'); });
  });
  // fireworks inside the window (clipped)
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  wparts.forEach((p) => { ctx.globalAlpha = clamp(1 - p.life / p.max, 0, 1); R(x + p.x, y + p.y, 1, 1, p.c); });
  ctx.globalAlpha = 1; ctx.restore();
  R(x + w / 2 - 1, y, 2, h, '#6a3b1e'); R(x, y + h / 2 - 1, w, 2, '#6a3b1e');
  R(x - 5, y + h + 3, w + 10, 3, '#8a5530'); R(x - 5, y + h + 6, w + 10, 1, '#4a2a14');
}

function drawClock() {
  const cx = L.clockX, cy = L.clockY, r = 10;
  for (let dy = -r - 1; dy <= r + 1; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d <= r + 1.2 && d > r - 0.6) R(cx + dx, cy + dy, 1, 1, '#d4a74a');
    else if (d <= r - 0.6) R(cx + dx, cy + dy, 1, 1, '#f6efd8');
  }
  [[0, -8], [8, 0], [0, 8], [-8, 0]].forEach(([dx, dy]) => R(cx + dx, cy + dy, 1, 1, '#3a2a1a'));
  const p = clockP, ma = p * Math.PI * 2, ha = ((11 + p) / 12) * Math.PI * 2;
  line(cx, cy, cx + Math.sin(ha) * 5, cy - Math.cos(ha) * 5, '#2a1a3a');
  line(cx, cy, cx + Math.sin(ma) * 8, cy - Math.cos(ma) * 8, '#c0392b');
  R(cx - 1, cy - 1, 2, 2, '#2a1a3a');
  if (clockP > 0.985) { ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 14); R(cx - r - 2, cy - r - 2, r * 2 + 5, r * 2 + 5, '#fff6b0'); ctx.globalAlpha = 1; }
}

function drawCalendar() {
  const n = nextIdx(), g = GIFTS[n < 0 ? N - 1 : n];
  const x = L.clockX - 36, y = L.clockY - 11, w = 18, h = 22;
  R(x + 1, y + 1, w, h, 'rgba(0,0,0,.35)');
  R(x, y, w, h, '#f5f1e6'); R(x, y, w, 7, '#d9363e'); R(x + 4, y - 1, 1, 3, '#9aa'); R(x + w - 5, y - 1, 1, 3, '#9aa');
  const ab = String(g.month || '').slice(0, 3).toUpperCase();
  drawText(ab, x + Math.round((w - textW(ab, 1)) / 2), y + 1, 1, '#fff');
  const day = String(Math.min(31, 1 + (n < 0 ? N - 1 : n) * 2 + 0));
  for (let k = 0; k < 15; k++) R(x + 2 + (k % 5) * 3, y + 10 + Math.floor(k / 5) * 3, 2, 1, k === 7 ? '#d9363e' : '#9a9486');
}

function balloon(cx, cy, c, hi) {
  const ws = [3, 5, 7, 7, 8, 7, 7, 5, 3];
  ws.forEach((w, r) => R(cx - w / 2, cy + r, w, 1, c));
  R(cx - 2, cy + 2, 1, 2, hi); R(cx, cy + 9, 1, 1, c);
}
function drawTable() {
  const x = L.tableX, top = L.tableTop, w = 46;
  // balloons tied to the table
  const bc = [['#ff5a5f', '#ffb3b5'], ['#ffd76a', '#fff2b8'], ['#6e9bff', '#bcd0ff'], ['#5fd18a', '#b9f0cf']];
  [[x + 8, 0], [x + 20, 1], [x + 32, 2], [x + 42, 3]].forEach(([bx, k]) => {
    const sway = Math.round(Math.sin(time * 1.3 + k) * 1.5), by = top - 52 - (k % 2) * 7;
    line(bx + sway + 0, by + 10, bx - 2 + k, top - 1, '#cfcfe8');
    balloon(bx + sway, by, bc[k][0], bc[k][1]);
  });
  // cloth
  R(x, top, w, 3, '#e8b53a'); R(x, top + 3, w, 12, '#7a1f3a'); R(x, top + 3, w, 1, '#a02a4e');
  for (let i = 0; i < w; i += 3) R(x + i, top + 15, 2, 2, '#e8b53a');
  // champagne bottle
  const bx = x + 7;
  R(bx, top - 12, 5, 12, '#1f6b41'); R(bx + 1, top - 17, 3, 5, '#1f6b41'); R(bx + 1, top - 19, 3, 3, '#e8b53a'); R(bx, top - 7, 5, 3, '#f6e7b4'); R(bx, top - 12, 1, 12, '#2f9e5f');
  // two glasses with bubbles
  [x + 22, x + 31].forEach((fx, gi) => {
    R(fx, top - 10, 4, 1, '#cfe8ff'); R(fx, top - 10, 1, 8, '#cfe8ff'); R(fx + 3, top - 10, 1, 8, '#cfe8ff');
    R(fx + 1, top - 8, 2, 6, '#ffd76a'); R(fx + 1, top - 2, 2, 1, '#cfe8ff'); R(fx - 1, top - 1, 6, 1, '#cfe8ff');
    R(fx + 1 + (gi % 2), top - 8 + ((time * 9 + gi * 3) % 6 | 0), 1, 1, '#fff');
  });
  // party horn
  R(x + 39, top - 5, 5, 2, '#ff5fa8'); R(x + 43, top - 6, 2, 4, '#4cd8ff');
}

/* ---------- the girl ---------- */
function drawGirl() {
  const t = time, x = Math.round(girl.x), y = Math.round(L.feetY - girl.hop);
  const c = { skin:'#ffd2b0', hair:'#4a2a22', hairH:'#6b3d33', top:'#f2c230', topD:'#a87a10', w:'#ffffff', sk:'#7a3fe0', skD:'#4f2aa8', boot:'#2a1a3a', k:'#1a1020', cheek:'#ff8fa3', mouth:'#b83a4b' };
  R(x - 8, y, 16, 2, 'rgba(0,0,0,.28)');
  ctx.save();
  ctx.translate(x, y);
  const P = girl.pose;
  const walk = P === 'walk' ? Math.floor(t * 8) % 2 : 0;
  const bob = (P === 'idle' && Math.floor(t * 2) % 2) ? 1 : 0;
  const lean = P === 'reach' ? 1 : 0;
  const r = (rx, ry, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(rx, ry - bob, w, h); };
  // legs + boots
  const l1 = walk ? -1 : 0, l2 = walk ? 1 : 0;
  ctx.fillStyle = c.boot; ctx.fillRect(-4 + l1, -3, 3, 3); ctx.fillRect(1 + l2, -3, 3, 3);
  ctx.fillStyle = c.w; ctx.fillRect(-4 + l1, -8, 3, 5); ctx.fillRect(1 + l2, -8, 3, 5);
  // sparkly skirt
  r(-6, -12, 12, 5, c.sk); r(-6, -8, 12, 1, c.skD); r(-6, -7, 12, 1, '#e8b53a');
  if (Math.floor(t * 5) % 2) r(-3, -10, 1, 1, '#fff'); else r(3, -11, 1, 1, '#fff');
  // gold top
  r(-5, -18, 10, 6, c.top); r(3, -18, 2, 6, c.topD);
  if (Math.floor(t * 4) % 2) r(-2, -16, 1, 1, '#fff'); else r(1, -14, 1, 1, '#fff');
  r(-3, -13, 1, 1, '#fff6b0');
  // arms
  if (P === 'cheer' || P === 'dance') {
    const up2 = P === 'dance' ? (Math.floor(t * 6) % 2) : 0;
    r(-8, -26, 2, 9, c.top); r(-8, -28, 2, 2, c.skin);
    if (up2) { r(6, -17, 2, 7, c.top); r(6, -10, 2, 2, c.skin); } else { r(6, -26, 2, 9, c.top); r(6, -28, 2, 2, c.skin); }
  } else if (P === 'reach') {
    r(5, -17, 6, 2, c.top); r(11, -17, 2, 2, c.skin); r(-8, -17, 2, 7, c.top); r(-8, -10, 2, 2, c.skin);
  } else {
    const sw = walk ? 1 : 0;
    r(-8, -17 + sw, 2, 7, c.top); r(-8, -10 + sw, 2, 2, c.skin);
    r(6, -17 - sw, 2, 7, c.top); r(6, -10 - sw, 2, 2, c.skin);
  }
  // head
  const hx = lean;
  r(-6 + hx, -27, 12, 10, c.skin);
  r(-7 + hx, -28, 14, 4, c.hair); r(-6 + hx, -25, 3, 2, c.hair); r(1 + hx, -25, 3, 1, c.hair); r(-7 + hx, -24, 2, 8, c.hair); r(5 + hx, -24, 2, 8, c.hair);
  r(-4 + hx, -27, 5, 1, c.hairH);
  r(-10 + hx, -22, 3, 7, c.hair); r(7 + hx, -22, 3, 7, c.hair); r(-10 + hx, -23, 3, 2, '#ff5fa8'); r(7 + hx, -23, 3, 2, '#ff5fa8');
  const blink = (Math.floor(t * 10) % 36) === 0;
  const happy = P === 'cheer' || P === 'dance';
  if (happy) { r(-4 + hx, -22, 3, 1, c.k); r(2 + hx, -22, 3, 1, c.k); r(-5 + hx, -21, 1, 1, c.k); r(5 + hx, -21, 1, 1, c.k); }
  else if (blink) { r(-4 + hx, -21, 3, 1, c.k); r(2 + hx, -21, 3, 1, c.k); }
  else { r(-4 + hx, -22, 2, 3, c.k); r(3 + hx, -22, 2, 3, c.k); r(-4 + hx, -22, 1, 1, c.w); r(3 + hx, -22, 1, 1, c.w); }
  r(-6 + hx, -19, 2, 1, c.cheek); r(4 + hx, -19, 2, 1, c.cheek);
  if (happy) { r(-2 + hx, -19, 5, 1, c.mouth); r(-1 + hx, -18, 3, 1, c.mouth); } else r(-1 + hx, -18, 3, 1, c.mouth);
  // party hat (striped cone + gold pom)
  const hc = 1 + hx;
  for (let k = 0; k < 11; k++) { const ww = Math.max(1, 11 - k); r(hc - Math.floor(ww / 2), -29 - k, ww, 1, (k % 4 < 2) ? '#ff5fa8' : '#4cd8ff'); }
  r(hc - 1, -42, 3, 3, '#ffd76a'); if (Math.floor(t * 4) % 2) r(hc, -43, 1, 1, '#fff');
  ctx.restore();
}

/* ---------- gifts ---------- */
function drawLid(x, ytop, w, lh, p, bow) {
  const left = Math.round(x - w / 2) - 1;
  R(left, ytop, w + 2, lh, p.lid); R(left, ytop, w + 2, 1, p.light); R(left, ytop + lh - 1, w + 2, 1, p.dark);
  const rw = Math.max(2, Math.round(w * 0.2)), rx = Math.round(x - rw / 2);
  R(rx, ytop, rw, lh, p.ribbon);
  if (bow) {
    const bw = Math.max(3, Math.round(w * 0.2));
    R(Math.round(x) - bw - 1, ytop - bw + 1, bw + 1, bw, p.ribbon); R(Math.round(x) + 1, ytop - bw + 1, bw + 1, bw, p.ribbon);
    R(Math.round(x) - 1, ytop - 1, 3, 3, p.ribbonL);
  }
}
function drawGift(g, cx, base, opts) {
  opts = opts || {};
  const w = g.w, h = g.h, p = g.pal, lh = Math.max(3, Math.round(h * 0.28));
  const left = Math.round(cx - w / 2), top = Math.round(base - h), bt = top + lh;
  R(left - 1, base, w + 2, 1, 'rgba(0,0,0,.32)');
  R(left, bt, w, h - lh, p.body); R(left, bt, 2, h - lh, p.light); R(left + w - 2, bt, 2, h - lh, p.dark);
  const rw = Math.max(2, Math.round(w * 0.2)), rx = Math.round(cx - rw / 2);
  R(rx, bt, rw, h - lh, p.ribbon); R(rx, bt, 1, h - lh, p.ribbonL);
  R(left, bt + Math.round((h - lh) / 2) - 1, w, 2, p.ribbon);
  if (g.open) {
    R(left - 1, bt - 1, w + 2, 2, p.lid);
    R(left + 1, bt - 3, w - 2, 2, '#1a0d2c');
    if (opts.glow) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 8); R(left + 2, bt - 4, w - 4, 1, '#fff6b0'); ctx.globalAlpha = 1; }
  } else {
    drawLid(cx, top, w, lh, p, true);
    if (g.i === N - 1) { const tw = Math.floor(time * 4) % 2, by = top - Math.max(3, Math.round(w * 0.2)); R(Math.round(cx), by - 3, 1, 3, tw ? '#fff' : '#ffd76a'); R(Math.round(cx) - 1, by - 2, 3, 1, tw ? '#fff' : '#ffd76a'); }
  }
}
function giftBox(g) { // hit box in the queue
  const top = g.slotY - g.h - Math.max(4, Math.round(g.w * 0.2)) - 3;
  return { l: g.slotX - g.w / 2 - 3, r: g.slotX + g.w / 2 + 3, t: top, b: g.slotY + 3 };
}

function drawHeart(x, y, c1, c2) {
  const rows = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  rows.forEach((row, ry) => { for (let rx = 0; rx < 7; rx++) if (row[rx] === 'X') R(x - 3 + rx, y + ry, 1, 1, (rx < 2 && ry < 2) ? c2 : c1); });
}

/* ---------- particles ---------- */
function burst(x, y, n, colors, spd, grav, life) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), s = rand(spd * 0.3, spd);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, g: grav, life: 0, max: rand(life * 0.6, life), c: colors[(Math.random() * colors.length) | 0], s: Math.random() < 0.25 ? 2 : 1 });
  }
}
const CONF = ['#ff5a5f', '#ffd76a', '#5fd18a', '#6e9bff', '#ff8fb8', '#ffffff'];
const FWC = [['#ff5a5f', '#ffd76a'], ['#6e9bff', '#fff'], ['#5fd18a', '#ffd76a'], ['#ff8fb8', '#fff'], ['#ffd76a', '#ff9a3c'], ['#b27aff', '#4cd8ff']];

/* ============================================================
   update
   ============================================================ */
function update(dt) {
  time += dt;

  // snow-like sparkles drifting down (tiny, soft)
  while (flakes.length < 40) flakes.push({ x: rand(0, W), y: rand(-H, 0), vy: rand(6, 16), dr: rand(0, 6.28), s: 1, c: CONF[(Math.random() * CONF.length) | 0] });
  flakes.forEach((f) => { f.y += f.vy * dt; f.x += Math.sin(time * 1.5 + f.dr) * 5 * dt; if (f.y > H) { f.y = -2; f.x = rand(0, W); } });

  // fireworks in the window
  wfwTimer -= dt;
  if (wfwTimer <= 0) {
    wfwTimer = rand(0.7, 1.5);
    const bx = rand(8, L.winW - 8), by = rand(5, L.winH * 0.5), pal = FWC[(Math.random() * FWC.length) | 0];
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, s = rand(6, 14); wparts.push({ x: bx, y: by, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 10, life: 0, max: rand(0.8, 1.3), c: pal[i % 2] }); }
  }
  wparts.forEach((p) => { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; });
  wparts = wparts.filter((p) => p.life < p.max);

  // clock follows progress (11:00 -> midnight)
  const target = doneCount() / N;
  const prev = clockP;
  clockP += (target - clockP) * Math.min(1, dt * 2.5);
  if (Math.abs(target - clockP) < 0.001) clockP = target;
  const tk = Math.floor(clockP * 60);
  if (tk !== lastTick && Math.abs(target - prev) > 0.002) { lastTick = tk; if (tk % 2 === 0) Music.sfx('tick'); }

  // girl: intro walk
  if (mode === 'intro') {
    girl.pose = 'walk'; girl.face = 1;
    girl.x += 46 * dt;
    if (girl.x >= L.girlX) { girl.x = L.girlX; mode = 'play'; girl.pose = 'idle'; startPlay(); }
  }

  GIFTS.forEach((g) => { if (g.nudge > 0) g.nudge -= dt; });

  if (anim) {
    anim.t += dt;
    const g = GIFTS[anim.i];
    if (anim.phase === 'moving') {
      const k = ease(clamp(anim.t / 0.8, 0, 1));
      anim.x = lerp(anim.fx, L.stageX, k);
      anim.y = lerp(anim.fy, L.feetY - 2, k) - Math.sin(k * Math.PI) * 26;
      girl.pose = 'idle'; girl.face = 1;
      if (k >= 1) { anim.phase = 'shaking'; anim.t = 0; }
    } else if (anim.phase === 'shaking') {
      anim.shake = (Math.floor(anim.t * 20) % 2) ? 1 : -1;
      if (Math.floor(anim.t * 20) !== anim.lastTick) { anim.lastTick = Math.floor(anim.t * 20); if (anim.lastTick % 3 === 0) Music.sfx('shake'); }
      girl.pose = 'reach';
      if (Math.random() < 0.5) parts.push({ x: anim.x + rand(-g.w / 2, g.w / 2), y: anim.y - rand(0, g.h), vx: rand(-8, 8), vy: rand(-20, -5), g: 10, life: 0, max: 0.5, c: '#fff6b0', s: 1 });
      if (anim.t > 1.0) {
        anim.phase = 'rising'; anim.t = 0; anim.shake = 0;
        g.open = true;
        const lh = Math.max(3, Math.round(g.h * 0.28));
        anim.lid = { x: anim.x, y: anim.y - g.h + lh / 2, vx: 34, vy: -120, on: true, w: g.w, lh };
        burst(anim.x, anim.y - g.h, 46, CONF, 90, 140, 1.4);
        Music.sfx('pop');
      }
    } else if (anim.phase === 'rising') {
      girl.pose = 'cheer'; girl.hop = Math.abs(Math.sin(anim.t * 9)) * 3;
      if (Math.random() < 0.5) parts.push({ x: anim.x + rand(-g.w / 2, g.w / 2), y: anim.y - g.h, vx: rand(-6, 6), vy: rand(-40, -15), g: 20, life: 0, max: 0.7, c: '#fff6b0', s: 1 });
      if (anim.t > 1.15 && !anim.modal) { anim.modal = true; Music.sfx('reveal'); openModal(anim.i, false); }
    } else if (anim.phase === 'modal') {
      girl.pose = 'cheer'; girl.hop = Math.abs(Math.sin(time * 5)) * 2;
    } else if (anim.phase === 'returning') {
      const k = ease(clamp(anim.t / 0.8, 0, 1));
      anim.x = lerp(L.stageX, g.slotX, k);
      anim.y = lerp(L.feetY - 2, g.slotY, k) - Math.sin(k * Math.PI) * 26;
      girl.pose = 'idle'; girl.hop = 0;
      if (k >= 1) { finishGift(g); }
    }
    if (anim && anim.lid && anim.lid.on) {
      const ld = anim.lid; ld.x += ld.vx * dt; ld.y += ld.vy * dt; ld.vy += 260 * dt;
      if (ld.y > L.feetY + 30) ld.on = false;
    }
  } else if (mode === 'finale') {
    girl.pose = 'dance'; girl.hop = Math.abs(Math.sin(time * 6)) * 3;
    fireworkTimer -= dt;
    if (fireworkTimer <= 0) { fireworkTimer = rand(0.3, 0.7); launchFirework(); }
    if (Math.random() < 0.4) parts.push({ x: rand(0, W), y: -2, vx: rand(-6, 6), vy: rand(18, 36), g: 0, life: 0, max: 6, c: CONF[(Math.random() * CONF.length) | 0], s: Math.random() < 0.3 ? 2 : 1 });
  } else if (mode === 'play') {
    girl.pose = 'idle'; girl.hop = 0;
  }

  parts.forEach((p) => { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; });
  parts = parts.filter((p) => p.life < p.max && p.y < H + 4);
  fireworks.forEach((f) => {
    f.y += f.vy * dt; f.vy += 40 * dt;
    if (!f.boom && (f.vy > -8 || f.y < f.ty)) { f.boom = true; Music.sfx('boom'); burst(f.x, f.y, 46, f.colors, 64, 50, 1.5); }
  });
  fireworks = fireworks.filter((f) => !f.boom);
}
function launchFirework() {
  fireworks.push({ x: rand(W * 0.1, W * 0.9), y: L.floorY, vy: rand(-120, -90), ty: rand(8, L.floorY * 0.6), colors: FWC[(Math.random() * FWC.length) | 0] });
}

/* ============================================================
   flow: opening gifts
   ============================================================ */
function startPlay() {
  busy = false;
  $('hud').classList.remove('hidden');
  updateProg();
  const n = nextIdx();
  if (n < 0) say('Tap any gift to remember it ♥');
  else say(`Happy New Year's Eve, <b>${HER}</b>! Open the glowing gift. One for every month!`);
}
function startOpen(i) {
  if (busy) return;
  busy = true;
  const g = GIFTS[i];
  anim = { i, phase: 'moving', t: 0, fx: g.slotX, fy: g.slotY, x: g.slotX, y: g.slotY, shake: 0, lid: null };
  const line = i === N - 1 ? 'MIDNIGHT!! The biggest one!' : OPEN_LINES[Math.min(OPEN_LINES.length - 2, Math.floor(i / Math.max(1, N - 1) * (OPEN_LINES.length - 1)))];
  say(`<b>${String(g.month).toUpperCase()}</b>... ${line}`);
  Music.sfx('whoosh');
}

/* ---------- memory modal ---------- */
let reviewing = false;
function pixelPhoto(src, box) {
  box.innerHTML = '';
  const cvp = document.createElement('canvas'); cvp.width = 64; cvp.height = 48;
  const c = cvp.getContext('2d');
  for (let y = 0; y < 48; y++) { c.fillStyle = `hsl(${250 + y * 1.4},65%,${24 + y * 0.45}%)`; c.fillRect(0, y, 64, 1); }
  const heart = ['..XXX...XXX..', '.XXXXX.XXXXX.', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', '.XXXXXXXXXXX.', '..XXXXXXXXX..', '...XXXXXXX...', '....XXXXX....', '.....XXX.....', '......X......'];
  heart.forEach((row, ry) => { for (let rx = 0; rx < 13; rx++) if (row[rx] === 'X') { c.fillStyle = '#ff8fb8'; c.fillRect(25 + rx - 6, 12 + ry * 2, 1, 2); } });
  box.appendChild(cvp);
  box.onclick = null;
  const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = src ? 'ADD ' + src.split('/').pop().toUpperCase() : '';
  if (src) box.appendChild(tag);
  if (!src) return;
  const img = new Image();
  img.onload = () => {
    tag.remove();
    if (CONFIG.pixelPhotos === false) { box.innerHTML = ''; box.onclick = null; box.appendChild(img); return; } // pixel effect OFF
    const sc = Math.max(64 / img.width, 48 / img.height), dw = img.width * sc, dh = img.height * sc;
    c.imageSmoothingEnabled = true;
    c.drawImage(img, (64 - dw) / 2, (48 - dh) / 2, dw, dh);
    try {
      const d = c.getImageData(0, 0, 64, 48), a = d.data;
      for (let k = 0; k < a.length; k += 4) { a[k] = Math.round(a[k] / 51) * 51; a[k + 1] = Math.round(a[k + 1] / 51) * 51; a[k + 2] = Math.round(a[k + 2] / 51) * 51; }
      c.putImageData(d, 0, 0);
    } catch (e) { /* local files can't be read back; the downscale alone is still pixelated */ }
    const real = img.cloneNode(); real.style.display = 'none'; box.appendChild(real);
    const t2 = document.createElement('div'); t2.className = 'tag'; t2.textContent = 'TAP: REAL'; box.appendChild(t2);
    let showReal = false;
    box.onclick = () => { showReal = !showReal; cvp.style.display = showReal ? 'none' : 'block'; real.style.display = showReal ? 'block' : 'none'; t2.textContent = showReal ? 'TAP: PIXEL' : 'TAP: REAL'; Music.sfx('tap'); };
  };
  img.src = src;
}
function openModal(i, review) {
  reviewing = review;
  const g = GIFTS[i];
  $('m-badge').textContent = `MEMORY ${i + 1} / ${N}`;
  $('m-title').textContent = fill(g.title);
  const sub = g.subtitle || g.date || '';
  $('m-date').textContent = fill(sub);
  $('m-date').classList.toggle('hidden', !sub);
  $('m-text').textContent = fill(g.text);
  $('m-text').classList.toggle('long', g.text.length > 150);
  document.querySelector('.mcard').classList.toggle('long', g.text.length > 150);
  pixelPhoto(g.img, $('m-photo'));
  $('m-next').textContent = review ? 'CLOSE' : (i === N - 1 ? 'MIDNIGHT ♥' : 'NEXT GIFT ▶');
  $('modal').classList.remove('hidden');
  if (anim) anim.phase = 'modal';
}
$('m-next').addEventListener('click', () => {
  Music.init(); Music.sfx('tap');
  $('modal').classList.add('hidden');
  if (reviewing) { reviewing = false; return; }
  if (anim) { anim.phase = 'returning'; anim.t = 0; Music.sfx('whoosh'); }
});
function finishGift(g) {
  g.done = true; g.open = true;
  anim = null; busy = false; girl.hop = 0;
  saveProgress(); updateProg();
  const n = nextIdx();
  if (n < 0) startFinale();
  else say(`Next month: <b>${String(GIFTS[n].month).toUpperCase()}</b>! Tap the glowing gift.`);
}

/* ---------- finale: midnight ---------- */
function startFinale() {
  mode = 'finale'; busy = false;
  Music.sfx('bell'); setTimeout(() => Music.sfx('fanfare'), 1400);
  $('hint').classList.add('hidden');
  $('f-title').textContent = fill(CONFIG.finale.title);
  $('f-text').textContent = fill(CONFIG.finale.text);
  $('f-text').classList.toggle('long', CONFIG.finale.text.length > 220);
  setTimeout(() => $('finale').classList.remove('hidden'), 1200);
  for (let k = 0; k < 5; k++) setTimeout(launchFirework, k * 220);
  burst(L.clockX, L.clockY, 60, CONF, 80, 90, 1.6);
}
$('f-memories').addEventListener('click', () => {
  $('finale').classList.add('hidden');
  say('Tap any gift to relive a memory ♥');
});
$('f-again').addEventListener('click', () => {
  try { localStorage.removeItem(KEY); } catch (e) {}
  GIFTS.forEach((g) => { g.done = g.open = false; });
  $('finale').classList.add('hidden');
  mode = 'play'; busy = false; anim = null; parts = []; fireworks = []; clockP = 0;
  updateProg(); startPlay();
});

/* ============================================================
   input
   ============================================================ */
cv.addEventListener('pointerdown', (e) => {
  if (mode === 'title' || mode === 'intro' || busy) return;
  Music.init();
  const r = cv.getBoundingClientRect();
  const lx = (e.clientX - r.left) / (r.width / W), ly = (e.clientY - r.top) / (r.height / H);
  for (let k = N - 1; k >= 0; k--) {       // front row first
    const b = giftBox(GIFTS[k]);
    if (lx >= b.l && lx <= b.r && ly >= b.t && ly <= b.b) {
      const g = GIFTS[k];
      if (g.done) { if (mode === 'finale') $('finale').classList.add('hidden'); openModal(k, true); return; }
      if (k === nextIdx()) { startOpen(k); return; }
      g.nudge = 0.4; Music.sfx('no'); say('Not yet! Open the <b>glowing</b> gift first ♥', 2500);
      return;
    }
  }
});

$('go').addEventListener('click', () => {
  Music.start();
  $('start').classList.add('hidden');
  mode = 'intro'; girl.x = -16; girl.pose = 'walk';
  Music.sfx('tap');
});
$('mute').addEventListener('click', () => {
  Music.init();
  Music.setMuted(!Music.muted);
  $('mute').textContent = Music.muted ? '♪ OFF' : '♪ ON';
});

/* ============================================================
   render
   ============================================================ */
function render() {
  drawRoom();
  drawWindow();
  drawBunting();
  drawCalendar();
  drawClock();
  drawTable();

  if (mode !== 'title') drawGirl();
  else { girl.x = -40; }

  const n = nextIdx();
  GIFTS.forEach((g) => {
    if (anim && anim.i === g.i) return;
    const nudge = g.nudge > 0 ? Math.round(Math.sin(g.nudge * 50) * 1.5) : 0;
    drawGift(g, g.slotX + nudge, g.slotY, {});
    if (g.i === n && !busy && mode === 'play') {
      const b = giftBox(g);
      ctx.globalAlpha = 0.45 + 0.35 * Math.sin(time * 6);
      const gx = Math.round(g.slotX - g.w / 2) - 2, gy = Math.round(b.t);
      R(gx, gy, g.w + 4, 1, '#fff6b0'); R(gx, g.slotY + 1, g.w + 4, 1, '#fff6b0');
      R(gx, gy, 1, g.slotY - gy + 2, '#fff6b0'); R(gx + g.w + 3, gy, 1, g.slotY - gy + 2, '#fff6b0');
      ctx.globalAlpha = 1;
      const ay = Math.round(b.t - 9 + Math.abs(Math.sin(time * 5)) * 3), ax = Math.round(g.slotX);
      R(ax - 3, ay, 7, 2, '#ffd76a'); R(ax - 2, ay + 2, 5, 2, '#ffd76a'); R(ax - 1, ay + 4, 3, 2, '#ffd76a'); R(ax, ay + 6, 1, 1, '#ffd76a');
      if (Math.floor(time * 4) % 2) R(gx - 3, gy + 2, 1, 1, '#fff'); else R(gx + g.w + 6, gy + 6, 1, 1, '#fff');
    }
  });

  if (anim) {
    const g = GIFTS[anim.i];
    drawGift(g, anim.x + (anim.shake || 0), anim.y, { glow: anim.phase !== 'moving' });
    if (anim.lid && anim.lid.on) drawLid(anim.lid.x, anim.lid.y, anim.lid.w, anim.lid.lh, g.pal, true);
    if (anim.phase === 'rising' || anim.phase === 'modal') {
      const k = anim.phase === 'rising' ? ease(clamp(anim.t / 1.1, 0, 1)) : 1;
      const hy = anim.y - g.h - 6 - k * 26 + Math.sin(time * 4) * 1.5;
      ctx.globalAlpha = 0.25 + 0.15 * Math.sin(time * 8);
      R(anim.x - 6, hy + 6, 12, anim.y - g.h - hy - 4, '#fff6b0');
      ctx.globalAlpha = 1;
      drawHeart(Math.round(anim.x), Math.round(hy), '#ff4d7a', '#ffb3c8');
    }
  }

  parts.forEach((p) => { ctx.globalAlpha = clamp(1 - p.life / p.max, 0, 1); R(p.x, p.y, p.s, p.s, p.c); });
  ctx.globalAlpha = 1;
  fireworks.forEach((f) => { R(f.x, f.y, 1, 2, '#fff'); R(f.x, f.y + 2, 1, 2, '#ffd76a'); });
  flakes.forEach((f) => { ctx.globalAlpha = 0.6; R(f.x, f.y, 1, 1, f.c); }); ctx.globalAlpha = 1;

  if (mode === 'finale') {
    ctx.globalAlpha = 0.2; R(0, 0, W, H, '#05021a'); ctx.globalAlpha = 1;
    const yr = String(CONFIG.year), sc = 3, bx = L.bannerX - Math.round(textW(yr, sc) / 2), by = 14;
    const hue = ['#ffd76a', '#ff8fb8', '#4cd8ff'][Math.floor(time * 4) % 3];
    drawText(yr, bx + 1, by + 1, sc, '#05021a'); drawText(yr, bx, by, sc, hue);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

/* ============================================================
   boot
   ============================================================ */
$('s-for').textContent = fill(CONFIG.introTitle || ('A NEW YEAR GIFT FOR ' + HER)).toUpperCase();
$('s-tip').textContent = fill(CONFIG.introText || `${N} little gifts, one for every month, from the smallest to the biggest. Open them all before midnight!`);
layout();
window.addEventListener('resize', () => { layout(); });
loadProgress();
if (GIFTS.every((g) => g.done)) { GIFTS.forEach((g) => { g.done = g.open = false; }); }
clockP = doneCount() / N;
requestAnimationFrame(frame);

// tiny read-only hook used for automated testing
window.__ny = () => ({ S, W, H, mode, busy, next: nextIdx(), box: GIFTS.map(giftBox), anim: anim && anim.phase, clock: clockP });

})();
