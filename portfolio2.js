/* ─────────────────────────────────────────────────────────────────
   PORTFOLIO2.JS  — joshua siegl / sgl studio
   ─────────────────────────────────────────────────────────────────
   Sections:
     1.  Uhrzeit
     2.  Dark Mode
     3.  Logo-Badge  (Regenbogen-Hover)
     4.  Navigation
     5.  WiFi-Gradient
     6.  Desktop-Ordner  (ziehen + Showreel)
     7.  Studio-Blank  (Wort bei Maus-Nähe)
     8.  Projektlisten-Vorschau  (Bild folgt Maus)
     9.  PROJEKTDATEN  ← HIER eigene Projekte eintragen
     10. Projektliste aufbauen
     11. Projektseite aufbauen
     12. Projekt öffnen / navigieren
     13. BLOG-DATEN  ← HIER Blog-Einträge eintragen
     14. Blog-Tags filtern
     15. Seitenleisten-Inhalt
     16. Statische Inhalte (About, Kontakt)
     17. Fenstersystem  (erstellen, schließen, verschieben)
     18. GIF-Sticker
     19. Showreel
   ───────────────────────────────────────────────────────────────── */


/* ─── 1. UHRZEIT ────────────────────────────────────────────────── */
(function tick() {
  const now = new Date();
  const p   = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Berlin',
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(now);
  const g = t => (p.find(x => x.type === t) || { value: '' }).value;
  const hh = g('hour').replace('24','00');
  document.getElementById('clock').textContent =
    `${g('weekday')} ${g('month')} ${g('day')}  ${hh}:${g('minute')}`.toLowerCase();
  setTimeout(tick, 1000 - now.getMilliseconds());
})();


/* ─── 2. SOUND TOGGLE ──────────────────────────────────────────── */
let soundMuted = false;
document.getElementById('sound-btn').addEventListener('click', () => {
  soundMuted = !soundMuted;
  document.getElementById('snd-on').style.display  = soundMuted ? 'none'  : 'block';
  document.getElementById('snd-off').style.display = soundMuted ? 'block' : 'none';
  document.querySelectorAll('video').forEach(v => { v.muted = soundMuted; });
  document.querySelectorAll('audio').forEach(a => { a.muted = soundMuted; });
});


/* ─── PAINT MODE ────────────────────────────────────────────────── */
(function initPaint() {
  const btn    = document.getElementById('paint-btn');
  const canvas = document.getElementById('paint-canvas');
  const ctx    = canvas.getContext('2d');
  let active      = false;
  let rnbFrame    = null;
  const strokes   = [];
  let currentStroke = null;
  let rafPending  = false;

  function resize() {
    canvas.width  = canvas.offsetWidth  || window.innerWidth;
    canvas.height = canvas.offsetHeight || (window.innerHeight - 38);
    // note: resizing clears the canvas — strokes are redrawn via redraw()
  }
  resize();
  window.addEventListener('resize', () => { resize(); scheduleRedraw(); });

  function getBgColor() {
    return document.body.classList.contains('dark') ? '#171A14' : '#C9CEBE';
  }

  const RNB = ['#ff4444','#ff8800','#cccc00','#33ee44','#3388ff','#9933ff','#ff33bb'];
  let rnbIdx = 0;
  function tickRainbow() {
    btn.style.color = RNB[rnbIdx++ % RNB.length];
    rnbFrame = setTimeout(tickRainbow, 180);
  }

  // draw one stroke using quadratic bezier through midpoints for smoothness
  function renderStroke(c, s, alpha) {
    const pts = s.points;
    if (pts.length === 0) return;
    c.save();
    c.globalAlpha  = alpha;
    c.strokeStyle  = s.color;
    c.lineWidth    = 8;
    c.lineCap      = 'round';
    c.lineJoin     = 'round';
    c.shadowColor  = '#00FF15';
    c.shadowBlur   = 28;
    c.beginPath();
    if (pts.length < 3) {
      c.moveTo(pts[0][0], pts[0][1]);
      if (pts.length === 2) c.lineTo(pts[1][0], pts[1][1]);
      c.stroke();
    } else {
      c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      c.stroke();
    }
    c.restore();
  }

  function redraw() {
    rafPending = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const now = Date.now();
    for (let i = strokes.length - 1; i >= 0; i--) {
      const s   = strokes[i];
      const age = (now - s.born) / 1000;
      if (age >= 20) { strokes.splice(i, 1); continue; }
      renderStroke(ctx, s, age > 16 ? 1 - (age - 16) / 4 : 1);
    }
    if (strokes.length > 0) { rafPending = true; requestAnimationFrame(redraw); }
  }

  function scheduleRedraw() {
    if (!rafPending) { rafPending = true; requestAnimationFrame(redraw); }
  }

  async function savePNG() {
    if (strokes.length === 0) return;
    const off = document.createElement('canvas');
    off.width  = canvas.width;
    off.height = canvas.height;
    const oc  = off.getContext('2d');
    strokes.forEach(s => renderStroke(oc, s, 1));
    const data = off.toDataURL('image/png');
    try {
      const res = await fetch('/save-brush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
      });
      if (!res.ok) throw new Error();
    } catch {
      // fallback: browser download if server not running
      const ts = new Date().toISOString().replace(/[T:]/g,'-').replace(/\..+/,'');
      const a  = document.createElement('a');
      a.download = `brush_${ts}.png`;
      a.href = data;
      a.click();
    }
  }

  btn.addEventListener('click', () => {
    active = !active;
    document.body.classList.toggle('paint-mode', active);
    if (active) {
      tickRainbow();
    } else {
      clearTimeout(rnbFrame);
      btn.style.color = '';
      currentStroke = null;
      savePNG();
    }
  });

  const MIN_DIST = 4;
  window.addEventListener('mousemove', e => {
    if (!active) return;
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (!currentStroke) {
      currentStroke = { points: [[x, y]], born: Date.now(), color: getBgColor() };
      strokes.push(currentStroke);
      scheduleRedraw();
    } else {
      const last = currentStroke.points[currentStroke.points.length - 1];
      const dx = x - last[0], dy = y - last[1];
      if (dx * dx + dy * dy >= MIN_DIST * MIN_DIST) {
        currentStroke.points.push([x, y]);
      }
    }
  });

  window.addEventListener('mouseleave', () => { currentStroke = null; });
})();


/* ─── 2. FONT-PAARE ────────────────────────────────────────────── */
/* → Paare hier ergänzen oder tauschen                             */
const FONT_PAIRS = [
  { sans: '"Inter", sans-serif',                adj: 0 },
  { sans: '"DIN 2036", sans-serif',             adj: 8,  lh: '0.88', din: true },
  { sans: '"Snowburst One", cursive',           adj: 3 },
  { sans: '"Bilbo Swash Caps", cursive',        adj: 5,  lh: '0.92' },
  { sans: '"Flavors", cursive',                 adj: 3 },
  { sans: '"Jersey 25", sans-serif',            adj: 7,  lh: '0.92' },
  { sans: '"Instrument Serif", serif',          adj: 3 },
  { sans: '"Bitcount Prop Single", monospace',  adj: 2,  lh: '0.92' },
  { sans: '"Henny Penny", cursive',             adj: 3,  nudge: '4px' },
  { sans: '"Imbue", serif',                     adj: 3 },
  { sans: '"Uncial Antiqua", cursive',          adj: 3,  lh: '0.92' },
];

let fontIdx = 0;
const fontBtn = document.getElementById('font-btn');

fontBtn.addEventListener('click', () => {
  fontIdx = (fontIdx + 1) % FONT_PAIRS.length;
  const pair = FONT_PAIRS[fontIdx];
  document.documentElement.style.setProperty('--sans', pair.sans);
  document.documentElement.style.setProperty('--sans-adj', (pair.adj || 0) + 'px');
  if (pair.lh)    document.documentElement.style.setProperty('--sans-lh', pair.lh);
  else            document.documentElement.style.removeProperty('--sans-lh');
  if (pair.nudge) document.documentElement.style.setProperty('--sans-nudge', pair.nudge);
  else            document.documentElement.style.removeProperty('--sans-nudge');
  document.body.classList.toggle('font-din', !!pair.din);
  fontBtn.classList.toggle('active', fontIdx !== 0);
});


/* ─── 3. DARK MODE ──────────────────────────────────────────────── */
document.getElementById('dm-btn').addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark');
  document.documentElement.classList.toggle('dark', dark);
  document.getElementById('dm-sun').style.display  = dark ? 'none'  : 'block';
  document.getElementById('dm-moon').style.display = dark ? 'block' : 'none';
});



/* ─── FARB-TINT ─────────────────────────────────────────────────── */
(function () {
  const tints = ['', 'tint-pink', 'tint-green', 'tint-yellow', 'tint-blue', 'tint-red'];
  let ti = tints.findIndex(t => t && document.body.classList.contains(t));
  if (ti < 0) ti = 0;
  const btn = document.getElementById('tint-btn');
  btn.addEventListener('click', () => {
    if (tints[ti]) { document.body.classList.remove(tints[ti]); document.documentElement.classList.remove(tints[ti]); }
    ti = (ti + 1) % tints.length;
    if (tints[ti]) { document.body.classList.add(tints[ti]); document.documentElement.classList.add(tints[ti]); }
  });
})();


/* ─── 3. LOGO-BADGE ─────────────────────────────────────────────── */


/* ─── 4. NAVIGATION ─────────────────────────────────────────────── */
const _NAV_COLORS = ['#c05080','#3a7a40','#8060a0','#c04040','#4060c0','#a06020','#20808a'];

function _navApplyRandom(el) {
  let f = 1 + Math.floor(Math.random() * (FONT_PAIRS.length - 1));
  let c = Math.floor(Math.random() * _NAV_COLORS.length);
  el.style.fontFamily = FONT_PAIRS[f].sans;
  el.style.color      = _NAV_COLORS[c];
}
function _navClear(el) { el.style.fontFamily = ''; el.style.color = ''; }

/* Hover-Effekt für alle Leisten-Elemente */
(function () {
  ['nav-about','nav-work','nav-blog','nav-contact','menu-badge'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('mouseenter', () => { if (!el.dataset.locked) _navApplyRandom(el); });
    el.addEventListener('mouseleave', () => { if (!el.dataset.locked) _navClear(el); });
  });
})();

function navClick(el, id) {
  /* Andere entsperren */
  document.querySelectorAll('.menu-nav a').forEach(a => {
    if (a !== el) { delete a.dataset.locked; _navClear(a); }
  });
  /* Aktuelles sperren – falls noch kein Style gesetzt, random wählen */
  if (!el.style.fontFamily) _navApplyRandom(el);
  el.dataset.locked = '1';

  el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 140);
  if (id === 'contact') openContact(); else openWin(id);
}




/* ─── 6. DESKTOP-ORDNER ─────────────────────────────────────────── */
function makeDraggable(el, onClickFn) {
  /* Position EINMALIG beim Init von bottom/right auf left/top umrechnen */
  const r0 = el.getBoundingClientRect();
  el.style.bottom = 'auto'; el.style.right = 'auto';
  el.style.left = r0.left + 'px'; el.style.top = r0.top + 'px';

  let dragging = false, hasMoved = false, ox = 0, oy = 0, startX = 0, startY = 0;

  el.addEventListener('dragstart', e => e.preventDefault());
  el.querySelectorAll('*').forEach(c => c.addEventListener('dragstart', e => e.preventDefault()));

  el.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const r = el.getBoundingClientRect();
    dragging = true; hasMoved = false;
    startX = e.clientX; startY = e.clientY;
    ox = e.clientX - r.left; oy = e.clientY - r.top;
    el.style.cursor = 'grabbing';
  });

  window.addEventListener('mousemove', e => {
    if (!dragging) return;
    if (Math.abs(e.clientX - startX) > 3 || Math.abs(e.clientY - startY) > 3) hasMoved = true;
    el.style.left = Math.max(0, Math.min(e.clientX - ox, window.innerWidth  - el.offsetWidth))  + 'px';
    el.style.top  = Math.max(26, Math.min(e.clientY - oy, window.innerHeight - el.offsetHeight)) + 'px';
  });

  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    el.style.cursor = '';
    if (!hasMoved) onClickFn();
    dragging = false;
  });
}

(function () {
  makeDraggable(document.getElementById('desktop-folder'), toggleShowreel);
  makeDraggable(document.getElementById('sticker-folder'), addSticker);
})();


/* ─── 7. STUDIO-BLANK ───────────────────────────────────────────── */
/* → WORDS: Liste der möglichen Wörter (erscheinen alle mit "L")   */
/* → PROX:  Erkennungsradius in Pixeln                             */
const WORDS = [
  'luftschlösser','liebe','loops and hoops','lücke','leichtigkeit','laiengesang',
  'label','lärm','lunte','löwenzahn','liebesbriefe','lügenmärchen','lackschaden',
  'leitungswasser','liminal spaces','linksdrall','linkshänder','lärmpegel',
  'lichtblick','lava','luftlöcher','luftsprünge','lippenbekenntnisse',
  'leichtsinn','laster','lohnarbeit'
];

(function () {
  const blank = document.getElementById('studio-blank');
  const PROX  = 80;
  let lastIdx = -1, active = false;

  function activate() {
    if (active) return; active = true;
    let idx = Math.floor(Math.random() * WORDS.length);
    if (idx === lastIdx) idx = (idx + 1) % WORDS.length;
    lastIdx = idx;
    blank.style.opacity = '0';
    setTimeout(() => {
      blank.textContent = WORDS[idx];
      blank.classList.add('word-active');
      blank.style.opacity = '1';
    }, 120);
  }

  function deactivate() {
    if (!active) return; active = false;
    blank.style.opacity = '0';
    blank.classList.remove('word-active');
    setTimeout(() => { blank.textContent = '(hover here)'; blank.style.opacity = '1'; }, 220);
  }

  document.addEventListener('mousemove', e => {
    const r  = blank.getBoundingClientRect();
    const cx = (r.left + r.right) / 2;
    const cy = (r.top  + r.bottom) / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) < PROX) activate(); else deactivate();
  });
})();


/* ─── 8. PROJEKTLISTEN-VORSCHAU ─────────────────────────────────── */
/* Bild folgt der Maus mit Federdynamik (Spring-Physics)           */
const listPrevState = {};

function initListPreview(wid) {
  setTimeout(() => {
    const wrap = document.querySelector(`#wc-${wid} .plist-wrap`);
    const bg   = document.getElementById('plbg-' + wid);
    if (!wrap || !bg) return;

    let target = { x: wrap.offsetWidth / 2, y: wrap.offsetHeight / 2 };
    let pos    = { x: target.x, y: target.y };
    let vel    = { x: 0, y: 0 };
    let raf    = null;

    const state = {
      active: false,
      show(src) {
        bg.querySelector('img').src = src;
        bg.style.opacity = '1';
        this.active = true;
        if (!raf) raf = requestAnimationFrame(step);
      },
      hide() { bg.style.opacity = '0'; this.active = false; }
    };

    function step() {
      const sp = 0.05, damp = 0.84; /* niedrig = weicher/schwebender */
      const dx = target.x - pos.x, dy = target.y - pos.y;
      vel.x = vel.x * damp + dx * sp;
      vel.y = vel.y * damp + dy * sp;
      pos.x += vel.x; pos.y += vel.y;
      const tilt = Math.max(-7, Math.min(7, vel.x * 0.38));
      bg.style.left      = pos.x + 'px';
      bg.style.top       = pos.y + 'px';
      bg.style.transform = `translate(-50%, -50%) rotate(${tilt}deg)`;
      raf = (state.active || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3)
        ? requestAnimationFrame(step) : null;
    }

    wrap.addEventListener('mousemove', e => {
      const r = wrap.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
      if (state.active && !raf) raf = requestAnimationFrame(step);
    });

    listPrevState[wid] = state;
  }, 0);
}

function showListPrev(el, wid) {
  const p = PROJ[wid][el.dataset.i];
  if (!p) return;
  const s = listPrevState[wid];
  if (!s) return;
  if (p.prevCycle && p.prevCycle.length > 1) {
    let i = 0; s.show(p.prevCycle[0]);
    el._cyc = setInterval(() => { i = (i + 1) % p.prevCycle.length; s.show(p.prevCycle[i]); }, 700);
  } else {
    s.show(p.prev);
  }
}
function hideListPrev(wid) {
  document.querySelectorAll(`#wc-${wid} .plist-row`).forEach(r => {
    if (r._cyc) { clearInterval(r._cyc); r._cyc = null; }
  });
  const s = listPrevState[wid];
  if (s) s.hide();
}


/* ─── 9. PROJEKTDATEN ───────────────────────────────────────────── */
/*
  → HIER eigene Projekte eintragen / bearbeiten
  → PH = Platzhalterbild (Unsplash-URL, bis echte Bilder da sind)

  Felder:
    name     Text    Projektname (Liste + Infoleiste)
    date     Text    Jahr z.B. '2024' oder '2024–2025'
    tag      Text    Projekttyp z.B. 'event series'
    desc     Text    Kurzbeschreibung für die Infoleiste
    credits  Array   Namen der Beteiligten (erscheinen zwischen Fließtext und Jahr)
    tags     Array   Bis zu 3 Tags (nicht mehr in der Infoleiste, nur noch in PROJ-Daten)
    prev     URL     Vorschaubild (Hover in der Liste)
    screens  Zahl    Anzahl Bilder gesamt (1 = nur Titelbild)
*/
const PH = 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&q=85';

const PROJ = {
  work: [
    {
      name:    'kd—lounge',
      date:    '2024',
      tag:     'visual identity<br>motion design',
      desc:    'public lecture series about design and related disciplines. organized by students of communication design in constance.',
      credits: ['w/ Lucian Wahl<br>Anni Hoffmann<br>Tuan Le-Hong<br>Barbara Binner<br>Nicolas Müller<br>Marius Emonts'],
      tags:    ['motion', 'brand', 'event'],
      prev:    '%20kd%20lounge%20fairytale/Kevin%20Moll/Vortrag/_NMZ7878.jpg',
      prevCycle: [
        '%20kd%20lounge%20fairytale/Kevin%20Moll/Vortrag/_NMZ7878.jpg',
        '%20kd%20lounge%20fairytale/Julia%20Von%20Arland/Vortrag/_NMZ8065-2.jpg',
        '%20kd%20lounge%20fairytale/LION%20SAUTERLEUTE/Vortrag/_DSC9157.jpg',
        '%20kd%20lounge%20fairytale/Ines%20Alpha%20-%20Ortreport/Vortrag/_NMZ8355.jpg',
        '%20kd%20lounge%20fairytale/Sarah%20Elawad/Vortrag/_NMZ8626.jpg',
      ],
      screens: 0,
      screenSrcs: ['%20kd%20lounge%20fairytale/lsc/shots/1.jpg'],
      heroShots: (() => {
        const B = '%20kd%20lounge%20fairytale';
        return [
          `${B}/lsc/shots/1.jpg`, `${B}/lsc/shots/2.jpg`, `${B}/lsc/shots/3.jpg`, `${B}/lsc/shots/5.jpg`,
          `${B}/Julia%20Von%20Arland/Plakate/shots/_NMZ7694-Bearbeitet.jpg`,
          `${B}/Julia%20Von%20Arland/Plakate/shots/_NMZ7800-Bearbeitet.jpg`,
          `${B}/LION%20SAUTERLEUTE/Plakat/shots/slide1.jpg`,
          `${B}/LION%20SAUTERLEUTE/Plakat/shots/Slide2.jpg`,
          `${B}/LION%20SAUTERLEUTE/Plakat/shots/Slide3.jpg`,
          `${B}/Ines%20Alpha%20-%20Ortreport/POSTER/shots/slide1.jpg`,
          `${B}/Ines%20Alpha%20-%20Ortreport/POSTER/shots/slide3.jpg`,
          `${B}/Kevin%20Moll/Plakat/shots/_DSC7982.jpg`,
          `${B}/Kevin%20Moll/Plakat/shots/_DSC8140.jpg`,
          `${B}/Sarah%20Elawad/Plakat%20Fotos/shots/_NMZ8419-2.jpg`,
          `${B}/Sarah%20Elawad/Plakat%20Fotos/shots/_NMZ8518.jpg`,
        ];
      })(),
      custom:  'kdl3'
    },
    {
      name:    'de frakto',
      date:    '2022',
      tag:     'short film',
      desc:    'Set around Lake Constance during the time of the COVID-19 pandemic, the film becomes a poetic reflection on identity, place, and personal transformation—capturing the feeling of being trapped in repetition while searching for meaning and a way to step out of one\'s own shadow.',
      credits: ['w/ max fohrer'],
      tags:    ['generativ', 'motion'],
      prev:    'defrakto/cover/defrakto-cover1.png',
      screens: 0,
      custom:  'defrakto'
    },
    {
      name:    'jenny',
      date:    '2025',
      tag:     'magazine<br>editorial',
      desc:    'Jenny has them all: poetry. essay. prose. drama. interviews – young literature beyond the boundaries of genre, edited by students.',
      credits: ['w/ Bella Bečić'],
      tags:    ['editorial', 'print'],
      prev:    'jenny/media/JENNY_POST_generative3.jpg',
      screens: 0,
      custom:  'jenny'
    },
    {
      name:    'we=(!)',
      date:    '2024',
      tag:     'film',
      desc:    'Placeholder — eigene Beschreibung einfügen.',
      credits: ['joshua siegl'],
      tags:    ['film', 'motion'],
      prev:    PH,
      screens: 0,
      custom:  'weq'
    },
    {
      name:    'lowkey freiburg',
      date:    '2024–2025',
      tag:     'event series',
      desc:    'Plakatgestaltung und Reels für Lowkey Freiburg.',
      credits: ['w/', 'christoph seibel'],
      tags:    ['print', 'motion'],
      prev:    'lowkey/poster.jpg',
      screens: 0,
      custom:  'mhp'
    },
    {
      name:    'mahagoni kollektiv',
      date:    '2022–2024',
      tag:     'poster',
      desc:    'Plakatgestaltung für verschiedene Veranstaltungen des Mahagoni Kollektivs.',
      credits: ['joshua siegl'],
      tags:    ['print', 'poster'],
      prev:    'mahagoni%20kollektiv%20/titelbild/Screenshot%202026-05-14%20at%2012.32.28.png',
      titelvid:'mahagoni%20kollektiv%20/titelbild/titelvideo.mp4',
      screens: 0,
      custom:  'mhp'
    },
    {
      name:    'pille palle',
      date:    '2025',
      tag:     'film',
      desc:    'Platzhalter — eigene Beschreibung.',
      credits: ['joshua siegl'],
      tags:    ['film', 'motion'],
      prev:    'pille%20palle/TITELBILDER/Screenshot%202026-05-14%20at%2014.37.06.png',
      heroShots: (() => {
        const B = 'pille%20palle/TITELBILDER';
        return [
          `${B}/Screenshot%202026-05-14%20at%2014.37.06.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.37.41.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.38.14.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.38.27.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.38.50.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.39.01.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.39.26.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.40.03.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.40.17.png`,
          `${B}/Screenshot%202026-05-14%20at%2014.41.01.png`,
        ];
      })(),
      screens: 0,
      custom:  'pp'
    },
    {
      name:    'frames by mahagoni',
      date:    '2024–2025',
      tag:     'film',
      desc:    'DJ set reels für das Mahagoni Kollektiv.',
      credits: ['joshua siegl'],
      tags:    ['motion', 'film'],
      prev:    'Frames/vorschau/maxframes7.2v2_1.jpg',
      screens: 0,
      custom:  'mhp'
    },


    /* ─ NEUES PROJEKT HINZUFÜGEN: diesen Block kopieren und ausfüllen ─
    {
      name:    'projektname',
      date:    '2025',
      tag:     'projekttyp',
      desc:    'Kurzbeschreibung des Projekts für die Infoleiste.',
      tags:    ['tag1', 'tag2'],
      prev:    'URL zum Vorschaubild',
      screens: 3
    },
    ─────────────────────────────────────────────────────────────────── */
  ]
};


/* ─── 10. PROJEKTLISTE AUFBAUEN ─────────────────────────────────── */
function buildList(wid) {
  const list = PROJ[wid] || [];
  const rows = list.map((p, i) => `
    <div class="plist-row" data-i="${i}"
         onmouseenter="showListPrev(this,'${wid}')"
         onmouseleave="hideListPrev('${wid}')"
         onclick="hideListPrev('${wid}');openProj('${wid}',${i})">
      <span class="plist-name">${p.name}</span>
      <span class="plist-tag">${p.tag}</span>
      <span></span>
      <span class="plist-credits">${(p.credits||[]).join('')}</span>
      <span class="plist-date">${p.date}</span>
    </div>`).join('');

  return `<div class="plist-wrap">
    <div class="plist-bg" id="plbg-${wid}"><img src="" alt=""></div>
    <div class="plist">
      <div class="plist-head">
        <span>project</span><span>type</span><span></span><span>credits</span><span style="text-align:right;padding-right:10px">year</span>
      </div>
      ${rows}
    </div>
  </div>`;
}


/* ─── 11a. MAHAGONI POSTER ──────────────────────────────────────── */
const _MHP = 'mahagoni%20kollektiv%20/poster';
const _MHP_REELS = 'mahagoni%20kollektiv%20/reels';
const _MHP_VID = `${_MHP_REELS}/RAVEYARD_AFTERMOVIE_REEL.mp4`;
const MHP_POSTERS = [
  { src:`${_MHP}/24h-flohmarkt.jpg`,         title:'24h Flohmarkt',   date:'2023', video:`${_MHP_REELS}/24h%20flogmarkt-post.mp4` },
  { src:`${_MHP}/FINAL_RAVEYARDP1.jpg`,       title:'Raveyard',        date:'2023', video:_MHP_VID },
  { src:`${_MHP}/PLEASURE_POSTER_FINAL.jpg`,  title:'Pleasure',        date:'2022',
    video:`${_MHP_REELS}/just%20found%20that%20one%20in%20my%20cloud%20%40mahagonikollektiv%20%40official.lumpenbande%20%40canvas.ttt.crew%20%40mi.mp4`,
    variants:['mahagoni%20kollektiv%20/pleasure/KUGEL_PLEASURE_POSTER_FINAL.jpg'] },
  { src:`${_MHP}/POSTER_KATA.jpg`,            title:'Kata',            date:'2024', video:`${_MHP_REELS}/MAHAGONI%20X%20SCHNELLSCHWIMMERWith%20our%20Mannheim%20based%20friends%20of%20%40schnellschwimmer_kollektiv%20%2C%20we%20a.mp4` },
  { src:`${_MHP}/ROOTED_labat.jpg`,           title:'Rooted',          date:'2023', video:`${_MHP_REELS}/ROOTED%2010.mp4` },
  { src:`${_MHP}/rooted%20posterv4.png`,      title:'Rooted v4',       date:'2023', video:`${_MHP_REELS}/09.11.%20ROOTED%20w-%20%40young_lychee%20%40djfuckshimself%20%40julius909_%20Venue%20%40kulakonstanz%20Artwork%20by%20%40coyon.mp4` },
  { src:`${_MHP}/trendpostgruppe_POSTER.jpg`, title:'Trendpostgruppe', date:'2024', video:`${_MHP_REELS}/trendsportgruppe.mp4` },
  { src:`${_MHP}/curated_poster.png`,         title:'Curated',         date:'2024', video:`${_MHP_REELS}/curated_post.mp4` },
];

const _LKY = 'lowkey';
const LKY_POSTERS = [
  { src:`${_LKY}/poster.jpg`,                                    title:'Lowkey x DJ Sportshuh', date:'2024', video:`${_LKY}/LOWKEY%20SPOrtSCHUH1_1.mp4` },
  { src:`${_LKY}/LOWKEY_HUBBA_POSTER-cop2kuztdy.jpg`,             title:'Hubba Bubba',            date:'2025', video:`${_LKY}/LOWKEY_HUBBABUBBA_15.02.25_1.mp4` },
  { src:`${_LKY}/lowkey-halloween_poster.jpg`,                    title:'Halloween',              date:'2024', video:`${_LKY}/LOWKEY_REEL_FINAL_1.mp4` },
  { src:`${_LKY}/lowkey-weihnachten_poster.jpg`,                  title:'Weihnachten',            date:'2024', video:`${_LKY}/Lowkey_Xmas_FInal_VIDEO_1.mp4` },
];

const ALL_POSTERS = [...MHP_POSTERS, ...LKY_POSTERS];

const _FRM = 'Frames';
const FRM_ITEMS = [
  { src:`${_FRM}/vorschau/coochie.png`,                title:'Coochie',            date:'2024', video:`${_FRM}/COOCHIE_FRAMES_SHORT1_1.mp4`,      noZoom:true },
  { src:`${_FRM}/vorschau/dj%20r%C3%BCckbank.png`,     title:'DJ Rückbank',        date:'2024', video:`${_FRM}/DJ_RUECKBANK_SET_1.mp4`,           noZoom:true },
  { src:`${_FRM}/vorschau/nicokola%20fabifanta.png`,   title:'Nicokola Fabifanta', date:'2024', video:`${_FRM}/FINAL_9DEZ_SET_NICOFABI_1.mp4`,    noZoom:true },
  { src:`${_FRM}/vorschau/linus%20ben.png`,            title:'Linus &amp; Ben',    date:'2024', video:`${_FRM}/LINUSBEN_FINAL_1.mp4`,             noZoom:true },
  { src:`${_FRM}/vorschau/pablo.png`,                  title:'Pablo',              date:'2024', video:`${_FRM}/PABLO_SET_REEL_1.mp4`,             noZoom:true },
  { src:`${_FRM}/vorschau/cringy%20toxicmami.png`,     title:'Cringy Toxicmami',   date:'2024', video:`${_FRM}/final_cringey_toxic_plus_m_1.mp4`, noZoom:true },
  { src:`${_FRM}/vorschau/skimask.png`,                title:'Skimask',            date:'2024', video:`${_FRM}/maxframes7.2v2_1.mp4`,             noZoom:true },
  { src:`${_FRM}/vorschau/dj%20nesa.png`,              title:'DJ Nesa',            date:'2024', video:`${_FRM}/nesa_Set_frames_vol1_1.mp4`,       noZoom:true },
];

/* inject prevCycle after poster arrays exist */
(function() {
  const mhp = (PROJ.work || []).find(p => p.name === 'mahagoni kollektiv');
  if (mhp) mhp.prevCycle = MHP_POSTERS.filter(p => p.src).map(p => p.src);
  const lky = (PROJ.work || []).find(p => p.name === 'lowkey freiburg');
  if (lky) lky.prevCycle = LKY_POSTERS.filter(p => p.src).map(p => p.src);
  const frm = (PROJ.work || []).find(p => p.name === 'frames by mahagoni');
  if (frm) frm.prevCycle = FRM_ITEMS.map(f => f.src);
})();

const POSTER_SETS = {
  'lowkey freiburg':    LKY_POSTERS,
  'frames by mahagoni': FRM_ITEMS,
};

function buildMHP(p, wid) {
  const posters = POSTER_SETS[p.name] || MHP_POSTERS;
  const hero    = p.prev || `${_MHP}/PLEASURE_POSTER_FINAL.jpg`;
  const items   = posters.map(({src,title,date,video,igreel,variants,noZoom}) => `
    <div class="mhp-item">
      <div class="mhp-col-name"><div class="mhp-title">${title}</div></div>
      ${src ? `<img class="mhp-poster" src="${src}" loading="lazy"${video?` data-video="${video}"`:''}${igreel?` data-igreel="${igreel}"`:''}${variants?` data-variants="${variants.join(',')}"`:''}${noZoom?` data-nozoom="1"`:''}>`
            : video ? `<video class="mhp-poster" src="${video}" muted playsinline loop></video>` : ''}<div class="mhp-col-with">w/christoph seibel</div>
      <div class="mhp-col-date">${date}</div>
    </div>`).join('');

  return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img">
        ${p.titelvid
          ? `<video src="${p.titelvid}" autoplay muted loop playsinline></video>`
          : `<img src="${hero}" alt="${p.name}">`}
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits||[]).join('')}</div><div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"><polyline points="2,3 14,13 26,3"/></svg>
    </div>
    <div class="mhp-grid">${items}</div>
    <div class="kdl2-end-text">
      <p>Platzhalter — eigenen Text erste Spalte.</p>
      <p>Platzhalter — eigenen Text zweite Spalte.</p>
    </div>`;
}

function initMHP(wid) {
  const wc  = document.getElementById('wc-' + wid);
  if (!wc) return;

  /* Standard-Hero + Titelscroll wie alle anderen Projekte */
  adjustProjHeights(wid);
  const heroEl = wc.querySelector('.proj-hero-img');
  _initKDLTitle(wid, heroEl);

  /* Poster-Hover: vollflächig, im Viewport, Pleasure-Varianten */
  let ov = null, ovv = null, varTimer = null;
  wc.querySelectorAll('.mhp-poster').forEach(img => {
    img.addEventListener('mouseenter', () => {
      const r      = img.getBoundingClientRect();
      const noZoom = !!img.dataset.nozoom;

      if (noZoom) {
        /* Bild wächst im Document-Flow → schiebt Zeilen weg */
        const naturalRatio = (img.naturalWidth && img.naturalHeight)
          ? img.naturalWidth / img.naturalHeight : 9 / 16;
        const maxH = wc.offsetHeight * 0.82;
        const maxW = wc.offsetWidth  - 40;
        let h = maxH, w = h * naturalRatio;
        if (w > maxW) { w = maxW; h = w / naturalRatio; }
        w = Math.round(w); h = Math.round(h);

        const item = img.closest('.mhp-item');
        item.style.position = 'relative';

        /* Position des imgs relativ zum item (für Video-Overlay) */
        const itemRect = item.getBoundingClientRect();
        const imgRect  = img.getBoundingClientRect();
        const imgLeft  = Math.round(imgRect.left - itemRect.left);
        const imgTop   = Math.round(imgRect.top  - itemRect.top);

        /* Startgröße fixieren damit transition funktioniert */
        img._origW = img.offsetWidth;
        img._origH = img.offsetHeight;
        img.style.width    = img._origW + 'px';
        img.style.height   = img._origH + 'px';
        img.style.position = 'relative';
        img.style.zIndex   = '9998';

        /* Credits in dieser Zeile nach rechts schieben */
        const creditsEl = item.querySelector('.mhp-col-with');
        if (creditsEl) {
          creditsEl.style.transition = 'padding-left .42s cubic-bezier(.2,0,.2,1)';
          creditsEl.style.paddingLeft = (w - img._origW) + 'px';
        }

        requestAnimationFrame(() => {
          img.style.width     = w + 'px';
          img.style.height    = h + 'px';
          img.style.boxShadow = '0 14px 40px rgba(0,0,0,.28)';
        });

        /* Video als absolutes Overlay über dem expandierten Bild */
        if (img.dataset.video) {
          ovv = document.createElement('video');
          ovv.src = img.dataset.video;
          ovv.muted = soundMuted; ovv.loop = true; ovv.playsInline = true;
          ovv.style.cssText = `position:absolute;left:${imgLeft}px;top:${imgTop}px;
            width:${w}px;height:${h}px;object-fit:cover;z-index:9999;
            border-radius:2px;border:1px solid var(--bd);
            opacity:0;transition:opacity .35s .15s;pointer-events:none;`;
          item.appendChild(ovv);
          ovv.play().catch(() => {});
          requestAnimationFrame(() => { if (ovv) ovv.style.opacity = '1'; });
        }
        return;
      }

      if (!noZoom) {
        const scale = 3.2;
        const iS    = (1/scale).toFixed(4);
        const sfx = (r.left + scale*r.width/2  - window.innerWidth/2)  / (scale - 1);
        const sfy = (r.top  + scale*r.height/2 - window.innerHeight/2) / (scale - 1);
        ov = document.createElement('img');
        ov.src = img.src;
        ov.style.cssText = `
          position:fixed;left:${r.left}px;top:${r.top}px;
          width:${r.width}px;height:${r.height}px;
          z-index:9998;pointer-events:none;
          border-radius:${2*iS}px;border:${iS}px solid var(--bd);
          transition:transform .42s cubic-bezier(.2,0,.2,1),box-shadow .42s;
          transform-origin:0 0;object-fit:contain;`;
        document.body.appendChild(ov);
        requestAnimationFrame(() => {
          ov.style.transform =
            `translate(${sfx}px,${sfy}px) scale(${scale}) translate(${-sfx}px,${-sfy}px)`;
          ov.style.boxShadow = '0 14px 40px rgba(0,0,0,.28)';
        });
        if (img.dataset.variants && ov) {
          const srcs = [img.src, ...img.dataset.variants.split(',')];
          let vi = 0;
          varTimer = setInterval(() => {
            vi = (vi + 1) % srcs.length;
            if (ov) ov.src = srcs[vi];
          }, 3000);
        }
      }

      /* Video / Instagram-Reel (nur für normale Poster, nicht noZoom) */
      const hasMedia = img.dataset.video || img.dataset.igreel;
      if (hasMedia) {

        const scaledW = r.width  * 3.2;
        const scaledH = r.height * 3.2;
        const posterCX = window.innerWidth / 2;
        const posterCY = window.innerHeight / 2;
        const posterLeft  = posterCX - scaledW / 2;
        const posterRight = posterCX + scaledW / 2;

        const vidH   = scaledH * 0.9;
        const gap    = 20;
        const vidTop = posterCY - vidH / 2;

        if (img.dataset.video) {
          ovv = document.createElement('video');
          ovv.src = img.dataset.video;
          ovv.muted = soundMuted; ovv.loop = true; ovv.playsInline = true;
          const defaultW    = vidH * 9 / 16;
          const spaceR      = window.innerWidth - posterRight - gap;
          const defaultLeft = spaceR >= defaultW ? posterRight + gap : posterLeft - defaultW - gap;
          ovv.style.cssText = `position:fixed;left:${defaultLeft}px;top:${vidTop}px;
            width:${defaultW}px;height:${vidH}px;z-index:9997;border-radius:6px;
            border:1px solid var(--bd);opacity:0;pointer-events:none;object-fit:cover;`;
          document.body.appendChild(ovv);
          ovv.addEventListener('loadedmetadata', () => {
            if (!ovv) return;
            const ratio   = ovv.videoWidth / ovv.videoHeight;
            const spaceR2 = window.innerWidth - posterRight - gap - 12;
            let w = vidH * ratio;
            let h = vidH;
            if (w > spaceR2) { w = spaceR2; h = w / ratio; }
            ovv.style.width  = w + 'px';
            ovv.style.height = h + 'px';
            ovv.style.left   = (posterRight + gap) + 'px';
            ovv.style.top    = (posterCY - h / 2) + 'px';
            ovv.style.transition = 'opacity .4s .15s';
            requestAnimationFrame(() => { if (ovv) ovv.style.opacity = '1'; });
          }, {once: true});
          ovv.play().catch(() => {});
        } else {
          const vidW    = vidH * 9 / 16;
          const spaceR  = window.innerWidth - posterRight - gap;
          const vidLeft = spaceR >= vidW ? posterRight + gap : posterLeft - vidW - gap;
          ovv = document.createElement('iframe');
          ovv.src = `https://www.instagram.com/reel/${img.dataset.igreel}/embed/`;
          ovv.setAttribute('frameborder', '0');
          ovv.setAttribute('scrolling', 'no');
          ovv.setAttribute('allowtransparency', 'true');
          ovv.setAttribute('allow', 'encrypted-media');
          ovv.style.cssText = `position:fixed;left:${vidLeft}px;top:${vidTop}px;
            width:${vidW}px;height:${vidH}px;z-index:9997;border-radius:6px;
            border:1px solid var(--bd);opacity:0;transition:opacity .4s .15s;background:#000;`;
          document.body.appendChild(ovv);
          requestAnimationFrame(() => { ovv.style.opacity = '1'; });
        }
      }
    });

    img.addEventListener('mouseleave', () => {
      clearInterval(varTimer); varTimer = null;
      if (ov) {
        const el = ov; ov = null;
        el.style.transform = 'scale(1) rotate(0deg)';
        el.style.boxShadow = '';
        el.addEventListener('transitionend', () => el.remove(), {once:true});
      }
      if (ovv) {
        const el = ovv; ovv = null;
        if (el.tagName === 'VIDEO') el.pause();
        el.style.opacity = '0';
        el.addEventListener('transitionend', () => el.remove(), {once:true});
      }
      if (img.dataset.nozoom) {
        const item = img.closest('.mhp-item');
        const creditsEl = item?.querySelector('.mhp-col-with');
        if (creditsEl) creditsEl.style.paddingLeft = '';
        img.style.width     = (img._origW || '') + 'px';
        img.style.height    = (img._origH || '') + 'px';
        img.style.boxShadow = '';
        img.addEventListener('transitionend', () => {
          img.style.width = img.style.height = img.style.zIndex =
            img.style.position = img.style.boxShadow = '';
          if (item) item.style.position = '';
        }, {once: true});
      }
    });
  });
}


/* ─── 11b. PILLE PALLE ──────────────────────────────────────────── */
const _PP     = 'pille%20palle';
const _PP_VID = `${_PP}/pillepalle_trailer_klein.mp4`;

function buildPP(p, wid) {
  const heroSrc = (p.heroShots && p.heroShots[0]) || p.prev || PH;
  return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img">
        <img src="${heroSrc}" alt="${p.name}">
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits||[]).join('')}</div><div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"><polyline points="2,3 14,13 26,3"/></svg>
    </div>
    <div class="kdl-txt kdl-txt-lg">
      <p>Platzhalter — eigenen Text einfügen.</p>
    </div>
    <div class="pp-video">
      <video src="${_PP_VID}" muted playsinline loop></video>
    </div>
    <div class="kdl2-end-text">
      <p>Platzhalter — eigenen Text erste Spalte.</p>
      <p>Platzhalter — eigenen Text zweite Spalte.</p>
    </div>`;
}

function initPP(wid, p) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;

  adjustProjHeights(wid);

  /* Titelbilder-Slideshow */
  if (p && p.heroShots && p.heroShots.length > 1) {
    const heroEl = wc.querySelector('.proj-hero-img');
    const img    = heroEl?.querySelector('img');
    if (img) {
      const shots = [...p.heroShots];
      let i = 0, timer = null;
      const SLOW = 2800, FAST = 500;
      img.style.transition = 'none';
      img.addEventListener('error', () => {
        shots.splice(i, 1);
        if (!shots.length) return;
        i = i % shots.length; img.src = shots[i];
      });
      const cycle = ms => {
        clearInterval(timer);
        timer = setInterval(() => {
          i = (i + 1) % shots.length; img.src = shots[i];
        }, ms);
      };
      cycle(SLOW);
      heroEl.addEventListener('mouseenter', () => cycle(FAST));
      heroEl.addEventListener('mouseleave', () => cycle(SLOW));
    }
  }

  /* Titelscroll */
  const heroEl = wc.querySelector('.proj-hero-img');
  _initKDLTitle(wid, heroEl);

  /* Video: erst abspielen wenn sichtbar */
  const vid = wc.querySelector('.pp-video video');
  if (vid) {
    vid.muted = soundMuted;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { vid.muted = soundMuted; vid.play().catch(() => {}); }
      else                  { vid.pause(); }
    }, { threshold: 0.25 });
    io.observe(vid);
  }
}

/* ─── 11a. DEFRAKTO ─────────────────────────────────────────────── */
const _DF = 'defrakto';

const _DF_INDENT = 179;

function buildDEFRAKTO(p, wid) {
  const _V  = `${_DF}/videos`;
  const seq = ['02','03','04','05','07','08','09','010','012','013','014','015','016','017'];

  const vidItems = seq.map(n => `
    <div class="df-sitem">
      <video class="df-simg" src="${_V}/${n}.mp4" muted playsinline preload="metadata" loop></video>
    </div>`).join('');

  return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img">
        <video src="${_V}/01.mp4" autoplay muted loop playsinline></video>
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits||[]).join('')}</div><div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"><polyline points="2,3 14,13 26,3"/></svg>
    </div>
    <div class="df-content">
      <div class="df-stack">${vidItems}
        <div class="df-sitem">
          <video class="df-simg df-outro-vid" src="${_V}/outro.mp4" muted playsinline preload="metadata" loop></video>
        </div>
      </div>
      <div class="kdl-txt-lg" style="padding:56px 28px">
        <p>Absurdity accompanies us in life at every step, and how we deal with it lies entirely within ourselves. Absurd, too, is the idea that situations repeat themselves, as if we were trapped in a circle, turning around ourselves again and again. And if we are honest with each other, everyone knows those moments—somewhere along the line of our circle—when we can no longer recognize ourselves, even in our own shadow. But we define our circles ourselves, and so, whenever we choose, we can step out of the shadow, accept absurdity, and redefine it for ourselves.</p>
      </div>
      <div class="df-video">
        <iframe src="https://www.youtube.com/embed/6tVwbzU47oU"
          allowfullscreen allow="autoplay; encrypted-media"></iframe>
      </div>
      <div style="height:60px"></div>
      <div class="kdl2-end-text">
        <p>check out our instagram channel:<br><a href="https://www.instagram.com/defrakto/" target="_blank" rel="noopener" style="color:inherit">@defrakto</a></p>
        <p>This short film was inspired by Albert Camus' essay <em>The Myth of Sisyphus</em> and follows its core principles, reinterpreted and placed into a contemporary context. The COVID-19 pandemic gave all of us time to reflect on our present situation. What do we have, what do we want, what is missing in our society, and what can we do to change the absurdity that already exists? From the very beginning of the project, it was important for us to connect it to Lake Constance—the water, the city we grew up in, and the people and places we came to know and appreciate here. Our short film is not a critique of society; we do not claim to know what is right or wrong. We do not want to judge. All we aim for is the process of confronting one's own self. "I know that I exist, and the rest is merely construction," Camus wrote—and so all construction lies in our hands.</p>
      </div>
    </div>`;
}

function initDEFRAKTO(wid) {
  const wc  = document.getElementById('wc-' + wid);
  const bar = document.getElementById('pibar-' + wid);
  if (!wc || !bar) return;

  /* Hero identisch wie kd-lounge */
  adjustProjHeights(wid);
  const heroEl = wc.querySelector('.proj-hero-img');

  /* Safari-Fix: ersten Frame sichtbar machen (preload="metadata" zeigt kein Frame) */
  if (_isSafari) {
    wc.querySelectorAll('.df-sitem video').forEach(v => {
      v.addEventListener('loadedmetadata', () => { v.currentTime = 0.001; }, { once: true });
      v.load();
    });
  }

  /* Kacheln: beim Hover abspielen */
  wc.querySelectorAll('.df-sitem').forEach(item => {
    const vid = item.querySelector('video');
    if (!vid) return;
    const isOutro = vid.classList.contains('df-outro-vid');
    item.addEventListener('mouseenter', () => {
      vid.muted = true;
      vid.play().catch(() => {});
      if (isOutro) setTimeout(() => { vid.muted = false; }, 80);
    });
    item.addEventListener('mouseleave', () => {
      vid.muted = true;
      vid.pause();
      vid.currentTime = 0;
    });
  });


  /* Titelscroll identisch wie kd-lounge */
  _initKDLTitle(wid, heroEl);
}


/* ─── 11a. JENNY ────────────────────────────────────────────────── */
function buildJENNY(p, wid) {
  return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="jenny-hero" id="jenny-hero-${wid}">
      <video src="jenny/media/JENNY_animation-cover.mp4"
        autoplay muted loop playsinline class="jenny-video"></video>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div>
      <div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits||[]).join('')}</div>
      <div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2"
        stroke-linecap="round" stroke-linejoin="round"><polyline points="2,3 14,13 26,3"/></svg>
    </div>
    <div class="jenny-hscroll" id="jenny-hs-${wid}">
      <div class="jenny-hs-sticky" id="jenny-hss-${wid}">
        <div class="jenny-hs-inner" id="jenny-hsi-${wid}">
          <img src="jenny/media/JENNY_POST_generative3.jpg" class="jenny-img">
          <div class="jenny-gap" id="jenny-gap-${wid}"></div>
          <div class="jenny-txt-h" id="jenny-txth-${wid}">
            <p>Published in Edition Angewandte<br>ISBN: 978-3-701718054<br>Ed.: Fausto Bradke, Paula van Well,<br>Veronika Zorn, Étienne Thierry<br>Publisher: Residenz Verlag, 2025<br>Design: Bella Bečić &amp; Joshua Witt<br>Language: German</p>
            <p>Jenny goes looking for looted art, finds Ronja and love and sixteen great texts. What are the points of departure? The references? What is attached to the concept of stealing? Copyright, plagiarism, colonialism, cultural appropriation, exploitation, ChatGPT, AI, the list goes on and on. <strong>Räuberjenny</strong> does not close her eyes – she engages with these topics, takes a stance, but insists on unconditional openness and honesty. She herself opens up to all genres and languages and receives texts, among others, somewhere between poetry and prose, fanfiction and photo love story, and as a little extra, a commissioned text about actual stealing. Sixteen honest originals written with human intelligence. Ronja &amp; Jenny are satisfied as they gaze upon the loot.<br><br>With texts by Sigune Schnabel, Anna Horak, Sará Köhnlein, Olga Wawracz, Katrin Krause, Anush Hovhannnes, Gahar Sharyan, Grace Oberholzer, Nicole Collignon, Nick Horter, Amy Wittenberg, Leh-Wei Liao, Jonathan Löffelbein, Sarah Hensel, Nina Lenz, and many more.</p>
          </div>
        </div>
      </div>
    </div>`;
}

function initJENNY(wid) {
  const wc     = document.getElementById('wc-' + wid);
  const hero   = document.getElementById('jenny-hero-' + wid);
  const bar    = document.getElementById('pibar-' + wid);
  const hint   = document.getElementById('scroll-hint-' + wid);
  const hs     = document.getElementById('jenny-hs-' + wid);
  const sticky = document.getElementById('jenny-hss-' + wid);
  const inner  = document.getElementById('jenny-hsi-' + wid);
  if (!wc || !hero || !bar || !hs || !sticky || !inner) return;

  const barH  = bar.offsetHeight;
  const hintH = hint ? hint.offsetHeight : 38;
  /* +28px kompensiert das 14px top+bottom padding von .jenny-hero */
  const heroH = Math.max(120, wc.offsetHeight - barH - hintH - 14) + 28;
  hero.style.height = heroH + 'px';

  /* Sticky-Container: beginnt unterhalb der Info-Bar */
  const viewH = wc.offsetHeight - barH;
  sticky.style.top    = barH + 'px';
  sticky.style.height = viewH + 'px';
  inner.style.height  = viewH + 'px';

  /* Horizontale Reise mit Kurve (smoothstep) */
  requestAnimationFrame(() => {
    /* Gap = Viewport-Breite → Bild scrollt komplett raus, Text erscheint von rechts */
    const gap = document.getElementById('jenny-gap-' + wid);
    if (gap) gap.style.width = '130px';
    /* Breite des Zweispalters = Viewport minus Seitenabstände → gleiche Ausrichtung */
    const txtH = document.getElementById('jenny-txth-' + wid);
    if (txtH) txtH.style.width = wc.offsetWidth + 'px';

    requestAnimationFrame(() => {
    const travel = Math.max(0, inner.scrollWidth - wc.offsetWidth);
    hs.style.height = (viewH + travel) + 'px';

    /* Smoothstep-Kurve: weicher Übergang vertical→horizontal */
    const ease = t => t * t * (3 - 2 * t);

    wc.addEventListener('scroll', () => {
      const hsTop = hs.offsetTop;
      const raw   = Math.max(0, Math.min(1, (wc.scrollTop - hsTop) / Math.max(1, travel)));
      inner.style.transform = `translateX(-${ease(raw) * travel}px)`;
    }, { passive: true });

    /* Titelscroll nach Layout-Stabilisierung */
    _initKDLTitle(wid, hero);
    }); /* inner requestAnimationFrame */
  });
}


/* ─── 11a. WE=(!) ───────────────────────────────────────────────── */
const _WB = 'we%20=';
const _WM = `${_WB}/media`;

const _WEQ_TXT = [
  'Wenn wir darüber reden wie wir es besser machen könnten, fangen wir an die Dinge zu sehen wie sie sein könnten — nicht wie sie sind. Das ist der Anfang von allem.',
  'Es geht nicht darum fertig zu werden. Es geht darum anzufangen, weiterzumachen, und im Prozess etwas zu finden das größer ist als der ursprüngliche Plan.',
  'Zusammenarbeit ist kein Kompromiss. Sie ist die Erweiterung dessen was alleine nicht möglich wäre — eine Form von Mut die Ergebnisse erzeugt die keiner alleine hätte denken können.',
];

function buildWEQ(wid) {
  const mv = src => `<video src="${src}" loop playsinline muted preload="metadata"></video>`;
  const scenesArr = [1,2,3,4].map(n => {
    const pad = String(n).padStart(2,'0');
    return `<div class="weq-scene">
      <div class="weq-vid">${mv(`${_WM}/szene%20${n}/we%20szene${pad}%20links.mp4`)}</div>
      <div class="weq-vid">${mv(`${_WM}/szene%20${n}/we%20szene${pad}%20mitte.mp4`)}</div>
      <div class="weq-vid">${mv(`${_WM}/szene%20${n}/we%20szene%20${pad}%20rechts.mp4`)}</div>
    </div>`;
  });
  /* Texte zwischen den Szenen */
  const body = scenesArr.map((s, i) =>
    i < 3 ? s + `<div class="kdl-txt-lg"><p>${_WEQ_TXT[i]}</p></div>` : s
  ).join('');
  return `<div class="weq">
    <audio id="weq-audio-${wid}" src="${_WM}/audio/audio.mp3" loop></audio>
    ${body}
    <div class="kdl2-end-text">
      <p>Platzhalter — eigenen Text hier einfügen. Erste Spalte, bündig mit dem Titel der Infozeile bis zum Ende von Art des Projekts.</p>
      <p>Platzhalter — eigenen Text hier einfügen. Zweite Spalte, bündig mit dem Infotext bis zum Ende der Datumsspalte.</p>
    </div>
  </div>`;
}

function initWEQ(wid) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;
  adjustProjHeights(wid);
  const heroEl = wc.querySelector('.proj-hero-img');
  _initKDLTitle(wid, heroEl);

  /* Hintergrund-Audio — direkt im User-Gesture-Kontext starten */
  const audio = document.getElementById('weq-audio-' + wid);
  if (audio) {
    audio.muted = false;
    audio.volume = 0.6;
    audio.play().catch(() => {
      /* Fallback: bei erstem Klick ins Fenster starten */
      wc.addEventListener('click', () => audio.play().catch(() => {}), { once: true });
    });
  }

  /* Autoplay via IntersectionObserver — stoppt nur wenn nicht sichtbar */
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const vid = e.target;
      if (e.isIntersecting) { vid.currentTime = 0; vid.muted = true; vid.play().catch(() => {}); }
      else { vid.pause(); vid.currentTime = 0; }
    });
  }, { root: wc, threshold: 0.1 });
  wc.querySelectorAll('.weq-vid video').forEach(v => obs.observe(v));

  /* Hover: aktives Video wächst, keine Verzögerung */
  wc.querySelectorAll('.weq-scene').forEach(scene => {
    const cells = [...scene.querySelectorAll('.weq-vid')];
    cells.forEach(cell => {
      cell.addEventListener('mouseenter', () => cells.forEach(c => c.classList.toggle('active', c === cell)));
      cell.addEventListener('mouseleave', () => cells.forEach(c => c.classList.remove('active')));
    });
  });

  /* Feste min-height auf Szenen — Text darunter bleibt immer an seiner Position */
  requestAnimationFrame(() => {
    wc.querySelectorAll('.weq-scene').forEach(scene => {
      const availW = scene.offsetWidth - 56; /* 2×28px padding */
      const activeW = (availW - 24) * 2.5 / 4.5; /* 2 gaps à 12px, flex 2.5/4.5 */
      const activeH = Math.round(activeW * 3 / 4); /* 4:3 */
      scene.style.minHeight = (activeH + 80) + 'px'; /* + top/bottom padding */
    });
  });
}


/* ─── 11a. KD-LOUNGE — gemeinsame Daten & Renderer ──────────────── */
const _KDL_B = '%20kd%20lounge%20fairytale';
const _KDL_A = `${_KDL_B}/animationen%20`;
const _KDL_V = `${_KDL_A}/vorschau`;
const KDL_SPEAKERS = [
  { name: 'lion sauterleute',
    reel:  `${_KDL_A}/KD_LOUNGE_Lion_Animation_1.mp4`,
    thumb: `${_KDL_V}/lion%20sauterleute.png`,
    poster:`${_KDL_B}/LION%20SAUTERLEUTE/Plakat/LION_LAYOUT_FINAL.jpg`,
    photos:[`${_KDL_B}/LION%20SAUTERLEUTE/Vortrag/_DSC9138.jpg`,
            `${_KDL_B}/LION%20SAUTERLEUTE/Vortrag/_DSC9157.jpg`,
            `${_KDL_B}/LION%20SAUTERLEUTE/Vortrag/_DSC9188-2.jpg`,
            `${_KDL_B}/LION%20SAUTERLEUTE/Vortrag/_DSC9277.jpg`]},
  { name: 'kevin moll',
    reel:  `${_KDL_A}/KD_LOUNGE_Kevin_Animation_1.mp4`,
    thumb: `${_KDL_V}/kevin%20moll%20.png`,
    poster:`${_KDL_B}/Kevin%20Moll/Plakat/KEVIN_FINAL_ohnerand.jpg`,
    photos:[`${_KDL_B}/Kevin%20Moll/Vortrag/_NMZ7835.jpg`,
            `${_KDL_B}/Kevin%20Moll/Vortrag/_NMZ7878.jpg`,
            `${_KDL_B}/Kevin%20Moll/Vortrag/_NMZ7915.jpg`,
            `${_KDL_B}/Kevin%20Moll/Vortrag/_NMZ7968.jpg`]},
  { name: 'julia von arland',
    reel:  `${_KDL_A}/KD_LOUNGE_Julia_Animation_1.mp4`,
    thumb: `${_KDL_V}/julia%20von%20arland.png`,
    poster:`${_KDL_B}/Julia%20Von%20Arland/Plakate/JULIA_DRUCK_FINAL_20.6.jpg`,
    photos:[`${_KDL_B}/Julia%20Von%20Arland/Vortrag/_NMZ8025.jpg`,
            `${_KDL_B}/Julia%20Von%20Arland/Vortrag/_NMZ8065-2.jpg`,
            `${_KDL_B}/Julia%20Von%20Arland/Vortrag/_NMZ8082.jpg`,
            `${_KDL_B}/Julia%20Von%20Arland/Vortrag/_NMZ8093.jpg`]},
  { name: 'ortreport',
    reel:  `${_KDL_A}/KD_Lounge_Ines_Ortreport_final_1.mp4`,
    thumb: `${_KDL_V}/ortreport.png`,
    poster:`${_KDL_B}/Ines%20Alpha%20-%20Ortreport/POSTER/INES_ORTREPORT_LAYOUT_NEU_3.jpg`,
    photos:[`${_KDL_B}/Ines%20Alpha%20-%20Ortreport/Vortrag/_NMZ8309-2.jpg`,
            `${_KDL_B}/Ines%20Alpha%20-%20Ortreport/Vortrag/_NMZ8339.jpg`,
            `${_KDL_B}/Ines%20Alpha%20-%20Ortreport/Vortrag/_NMZ8355.jpg`,
            `${_KDL_B}/Ines%20Alpha%20-%20Ortreport/Vortrag/_NMZ8380.jpg`]},
  { name: 'sarah elawad',
    reel:  `${_KDL_A}/KD_Lounge_Sarah_Elawad_1.mp4`,
    thumb: `${_KDL_V}/sarah%20elawad.png`,
    poster:`${_KDL_B}/Sarah%20Elawad/Plakat%20Fotos/SARAH_LAYOUT_final.jpg`,
    photos:[`${_KDL_B}/Sarah%20Elawad/Vortrag/_NMZ8567-2.jpg`,
            `${_KDL_B}/Sarah%20Elawad/Vortrag/_NMZ8605.jpg`,
            `${_KDL_B}/Sarah%20Elawad/Vortrag/_NMZ8626.jpg`,
            `${_KDL_B}/Sarah%20Elawad/Vortrag/_NMZ8639.jpg`]},
];
const _kdlMv = (src, thumb) =>
  `<video src="${src}" loop playsinline muted preload="metadata"${thumb ? ` poster="${thumb}"` : ''}></video>`;
const _kdlReels = () => KDL_SPEAKERS.map(s =>
  `<div class="kdl-reel">${_kdlMv(s.reel, s.thumb)}</div>`).join('');
const _kdlGallery = () => KDL_SPEAKERS.map(s =>
  `<div class="kdl-tile" data-poster="${s.poster}" data-photos='${JSON.stringify(s.photos)}'>
    <img class="kdl-poster" src="${s.poster}"><img class="kdl-slide" src=""></div>`).join('');

function buildKDL2(p) {
  return `<div class="kdl2">
    <div class="kdl-txt"><p>Fünf Vorträge, fünf Stimmen aus der Gestaltungspraxis. Jede Ausgabe der KD-Lounge brachte eine Designerin oder einen Designer aus unterschiedlichen Feldern an die Hochschule — für einen Abend offen, diskursiv und ohne Bewertung.</p></div>
    <div class="kdl-row">${_kdlReels()}</div>
    <div class="kdl-txt"><p>Die Animationen entstanden als Ankündigung jeder Ausgabe — visuell eigenständig, in der Summe eine Serie.</p></div>
    <div class="kdl-row kdl-row-gal">${_kdlGallery()}</div>
    <div class="kdl2-end-text">
      <p>Die Plakate entstanden projektbegleitend — eine Übersetzung des Vortrags, die ankündigt und dokumentiert. Einzel- und Serienidentität greifen dabei ineinander.</p>
      <p>Das visuelle System ist offen genug für eigene Haltung je Ausgabe, und konsequent genug, um als Serie erkennbar zu bleiben. Format folgt Inhalt.</p>
    </div>
  </div>`;
}

function buildKDL3(p) {
  return `<div class="kdl3">
    <div class="kdl-txt kdl-txt-lg">
      <p>Once upon a time in a magical land far from here, there was a hero who rescued princesses and slayed dragons with only his man power – but those days are gone. Ahead of us lies a dark, misty forest called "future". It is important to find companions in this place. The story of the brave hero who saved the princess is just as outdated as the one of designers who can master everything on their own. The time has come for us to reach out and join forces to fight the dragon at the end of the forest. We must leave behind the tale of the lone warrior. Fairytales are there to be rewritten. Let's do that together.</p>
    </div>
    <div class="kdl-row">${_kdlReels()}</div>
    <div class="kdl-txt kdl-txt-lg">
      <p>This season's theme is Cooperation — and to translate that idea into a narrative, we chose the world of fairytales as our visual language. Every designer participating in the KD-Lounge was assigned a magical being, forming a cast of characters that reflects the diversity of their work. Each guest was matched with a creature that mirrors their personal style and aesthetic. In addition, every guest selected a fairytale object. These objects were generated using AI and then transformed into both a poster and an animated piece, expanding the concept into a small visual universe.</p>
    </div>
    <div class="kdl-row kdl-row-gal">${_kdlGallery()}</div>
    <div class="kdl2-end-text">
      <p>KD-Lounge Season 22<br>public lecture series<br>HTWG Konstanz<br>SoSe 2024</p>
      <p>KD–Lounge is a public lecture series about design and its related disciplines. It aims to inspire, educate and entertain by creating a platform to learn from first hand experiences. The series offers creators a stage to express themselves. Its value comes from the high individuality of lecturers revealing new perspectives regarding creative process, style and philosophy as well as the general work as a designer. KD—Lounge is independently organized by students of communication design in Constance, Germany since 2008, and grants an exclusive insight into the current design industry.</p>
    </div>
  </div>`;
}

/* Dimensionen berechnen und setzen — wird auch bei Resize aufgerufen */
function _setKDLDims(wc, bar, reelsEl, galEl) {
  const maxH = wc.offsetHeight - (bar?.offsetHeight || 74) - 60;
  if (reelsEl) {
    const aw = Math.round(maxH * 9 / 16 * 1.17);
    const dw = Math.round(aw * 0.38);
    reelsEl.style.setProperty('--kdl-reel-aw', aw + 'px');
    reelsEl.style.setProperty('--kdl-reel-w',  dw + 'px');
    reelsEl.style.minHeight = (Math.round(aw * 16 / 9) + 40) + 'px';
  }
  if (galEl) {
    const aw = Math.round(maxH * 2 / 3 * 1.17);
    const dw = Math.round(aw * 0.38);
    galEl.style.setProperty('--kdl-tile-aw', aw + 'px');
    galEl.style.setProperty('--kdl-tile-w',  dw + 'px');
    galEl.style.minHeight = (Math.round(aw * 3 / 2) + 40) + 'px';
  }
}

/* Gemeinsame Hover-Interaktionen für alle KDL-Projekte */
function _initKDLHover(wid) {
  const wc      = document.getElementById('wc-' + wid);
  const bar     = document.getElementById('pibar-' + wid);
  const reelsEl = wc?.querySelector('.kdl-row:not(.kdl-row-gal)');
  const galEl   = wc?.querySelector('.kdl-row-gal');
  if (!wc) return;

  /* Initial berechnen */
  _setKDLDims(wc, bar, reelsEl, galEl);

  /* Bei Fenster-Resize neu berechnen */
  let resizeTimer = null;
  const ro = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => _setKDLDims(wc, bar, reelsEl, galEl), 60);
  });
  ro.observe(wc);

  /* Reel-Hover: spielt ab Frame 1 */
  const reels = [...(reelsEl?.querySelectorAll('.kdl-reel') || [])];
  reels.forEach(reel => {
    const vid = reel.querySelector('video');
    if (!vid) return;
    reel.addEventListener('mouseenter', () => {
      reels.forEach(r => r.classList.toggle('active', r === reel));
      vid.muted = true;
      vid.currentTime = 0;
      vid.play()
        .then(() => { if (!soundMuted) vid.muted = false; })
        .catch(() => {});
    });
    reel.addEventListener('mouseleave', () => {
      reels.forEach(r => r.classList.remove('active'));
      vid.pause(); vid.muted = true; vid.load();
    });
  });

  /* Galerie: Impressionen → Plakat */
  const tiles = [...(galEl?.querySelectorAll('.kdl-tile') || [])];
  tiles.forEach(tile => {
    const photos = JSON.parse(tile.dataset.photos || '[]');
    const poster = tile.querySelector('.kdl-poster');
    const slide  = tile.querySelector('.kdl-slide');
    let timer = null, idx = 0;
    tile.addEventListener('mouseenter', () => {
      tiles.forEach(t => t.classList.toggle('active', t === tile));
      if (!photos.length) return;
      idx = 0; slide.src = photos[0];
      slide.style.opacity = '1'; poster.style.opacity = '0';
      poster.style.objectFit = 'cover';
      timer = setInterval(() => {
        idx++;
        if (idx >= photos.length) {
          clearInterval(timer); timer = null;
          slide.style.opacity = '0';
          poster.style.opacity = '1';
        } else { slide.src = photos[idx]; }
      }, 200);
    });
    tile.addEventListener('mouseleave', () => {
      tiles.forEach(t => t.classList.remove('active'));
      clearInterval(timer); timer = null;
      slide.style.opacity = '0'; poster.style.opacity = '1';
      poster.style.objectFit = 'cover';
    });
  });
}

const _isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
if (_isSafari) document.body.classList.add('safari-mode');

function _initKDLTitle(wid, refEl) {
  const wc      = document.getElementById('wc-' + wid);
  const titleEl = document.getElementById('pht-' + wid);
  const bar     = document.getElementById('pibar-' + wid);
  if (!wc || !titleEl || !bar || !refEl) return;

  const BIG  = parseFloat(getComputedStyle(titleEl).fontSize);
  const lerp = (a, b, t) => a + (b - a) * t;

  const place = () => {
    const r = wc.getBoundingClientRect();
    titleEl.style.position = 'fixed';
    titleEl.style.top      = (r.top + 22) + 'px';
    titleEl.style.left     = (r.left + 24) + 'px';
  };
  place();
  titleEl.style.transformOrigin = 'left top';
  titleEl.style.willChange = 'transform';

  const refH = refEl.offsetTop + refEl.offsetHeight;

  const update = () => {
    const t = Math.max(0, Math.min(1, wc.scrollTop / Math.max(1, refH)));
    titleEl.style.transform = `translateY(${(-8 * t).toFixed(1)}px) scale(${lerp(1, 12 / BIG, t).toFixed(4)})`;
  };
  update();
  wc.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', place);
}

function initKDL2(wid) {
  _initKDLHover(wid);
  const wc      = document.getElementById('wc-' + wid);
  const reelsEl = wc?.querySelector('.kdl-row:not(.kdl-row-gal)');
  _initKDLTitle(wid, reelsEl);
}

function initKDL3(wid, p) {
  const wc     = document.getElementById('wc-' + wid);
  if (!wc) return;

  adjustProjHeights(wid);
  const heroEl = wc.querySelector('.proj-hero-img');

  /* Titelbild-Slideshow — kein Fade, keine Bewegung, Fehler überspringen */
  if (p && p.heroShots && p.heroShots.length > 1 && heroEl) {
    const img = heroEl.querySelector('img');
    if (img) {
      const shots = [...p.heroShots];
      let i = 0, timer = null;
      const SLOW = 3000, FAST = 600;
      img.style.transition = 'none';
      img.addEventListener('error', () => {
        shots.splice(i, 1);
        if (!shots.length) return;
        i = i % shots.length;
        img.src = shots[i];
      });
      const cycle = ms => {
        clearInterval(timer);
        timer = setInterval(() => {
          if (!shots.length) return;
          i = (i + 1) % shots.length;
          img.src = shots[i];
        }, ms);
      };
      cycle(SLOW);
      heroEl.addEventListener('mouseenter', () => cycle(FAST));
      heroEl.addEventListener('mouseleave', () => cycle(SLOW));
    }
  }

  _initKDLHover(wid);
  _initKDLTitle(wid, heroEl);
}


/* ─── 11. PROJEKTSEITE AUFBAUEN ─────────────────────────────────── */
/*
  adjustProjHeights() misst nach dem Rendern die realen Höhen und
  setzt das Titelbild so, dass es den ersten Viewport exakt füllt.
  Das nächste Bild bleibt unsichtbar bis zum Scrollen.
*/
function buildProj(wid, idx) {
  const p   = PROJ[wid][idx];
  if (p.custom === 'pp')       return buildPP(p, wid);
  if (p.custom === 'mhp')      return buildMHP(p, wid);
  if (p.custom === 'defrakto') return buildDEFRAKTO(p, wid);
  if (p.custom === 'jenny') return buildJENNY(p, wid);
  if (p.custom === 'weq') {
    return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img">
        <video src="${_WM}/intro/intro.mp4" autoplay muted loop playsinline style="width:100%;height:100%;object-fit:cover;display:block"></video>
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits||[]).join('')}</div><div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2,3 14,13 26,3"/></svg>
    </div>
    ${buildWEQ(wid)}`;
  }
  if (p.custom === 'kdl2') {
    return `<div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits || []).join('')}</div><div class="pi-year">${p.date}</div>
    </div>${buildKDL2(p)}`;
  }
  if (p.custom === 'kdl3') {
    /* Gleiche Reihenfolge wie Gaussian Yapp: Titel → Hero → Infozeile unten */
    const heroSrc = (p.screenSrcs && p.screenSrcs[0]) || PH;
    return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img">
        <img src="${heroSrc}" alt="${p.name}">
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div><div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits || []).join('')}</div><div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="2,3 14,13 26,3"/>
      </svg>
    </div>
    ${buildKDL3(p)}`;
  }
  const wc  = document.getElementById('wc-' + wid);
  const wcH = wc ? wc.offsetHeight : 480;

  const heroH   = Math.max(120, wcH - 44 - 38 - 14);
  const screenH = wcH - 56;

  const screensHtml = Array.from({ length: Math.max(0, p.screens - 1) }, (_, i) => {
    const src = (p.screenSrcs && p.screenSrcs[i + 1]) || PH;
    const isVideo = /\.(mp4|webm|mov)$/i.test(src);
    const media = isVideo
      ? `<video src="${src}" loop playsinline onclick="this.paused?this.play():this.pause()"></video>`
      : `<img src="${src}" alt="${p.name} ${i + 2}" loading="lazy">`;
    const heightStyle = isVideo ? '' : `style="height:${screenH}px"`;
    return `<div class="pscreen-inset${isVideo ? ' pscreen-video' : ''}" ${heightStyle}>${media}</div>`;
  }).join('');

  const heroSrc = (p.screenSrcs && p.screenSrcs[0]) || PH;

  return `
    <div class="proj-hero-title" id="pht-${wid}">${p.name}</div>
    <div class="proj-hero-wrap">
      <div class="proj-hero-img" style="height:${heroH}px">
        <img src="${heroSrc}" alt="${p.name}">
      </div>
    </div>
    <div class="proj-info-bar" id="pibar-${wid}">
      <div class="pi-type">${p.tag}</div>
      <div class="pi-desc">${p.desc}</div>
      <div class="pi-credits">${(p.credits || []).join('')}</div>
      <div class="pi-year">${p.date}</div>
    </div>
    <div class="proj-scroll-hint" id="scroll-hint-${wid}">
      <svg viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="2,3 14,13 26,3"/>
      </svg>
    </div>
    ${screensHtml}
    <div class="proj-end-wrap" id="endwrap-${wid}" style="height:${wcH}px">
      <div class="proj-end-text">
        <!-- → Hier den echten Projekttext einfügen -->
        <p>Kontext, Intention und Entstehungsprozess. Der zweispaltige Blocksatz gibt dem Text eine ruhige, gedruckte Anmutung. Die Struktur bleibt lesbar, auch wenn mehrere Absätze folgen. Das Raster hält zusammen, was inhaltlich zusammengehört.</p>
        <p>Ein weiterer Absatz — über Zusammenarbeit, verwendete Materialien und Methoden. Über die Entscheidungen, die während des Prozesses getroffen wurden, und warum sie so und nicht anders ausgefallen sind.</p>
        <p>Die Wirkung des Projekts im öffentlichen Raum oder innerhalb einer bestimmten Zielgruppe. Was bleibt, wenn das Projekt abgeschlossen ist. Welche Fragen es aufwirft und welche es beantwortet.</p>
        <p>Formale Entscheidungen entstehen selten aus dem Nichts. Sie sind Reaktion auf Material, Raum, Kontext — auf das, was vorher da war und auf das, was kommen soll. Diese Spannung ist der eigentliche Ausgangspunkt.</p>
        <p>Typografie als Haltung. Die Wahl einer Schrift ist keine neutrale Entscheidung. Sie sagt etwas über Ton, über Distanz, über das Verhältnis zum Leser. Manche Projekte beginnen genau hier.</p>
        <p>Farbe, Fläche, Rhythmus. Das visuelle System eines Projekts entsteht im Dialog zwischen diesen drei Kräften. Keiner dominiert vollständig — das Gleichgewicht ist das Ergebnis.</p>
        <p>Was am Ende sichtbar ist, ist das Destillat langer Prozesse. Verworfenem, Überarbeitetem, Wiederentdecktem. Das Endprodukt trägt diese Geschichte in sich, auch wenn man sie nicht mehr sieht.</p>
      </div>
    </div>`;
}

function adjustProjHeights(wid) {
  const wc      = document.getElementById('wc-' + wid);
  const infoBar = document.getElementById('pibar-' + wid);
  const hero    = wc && wc.querySelector('.proj-hero-img');
  const endWrap = document.getElementById('endwrap-' + wid);
  if (!wc || !infoBar || !hero) return;

  const wcH    = wc.offsetHeight;
  const infoH  = infoBar.offsetHeight;
  const hint   = document.getElementById('scroll-hint-' + wid);
  const arrowH = hint ? hint.offsetHeight : 38;

  hero.style.height = Math.max(120, wcH - infoH - arrowH - 14) + 'px';

  wc.querySelectorAll('.pscreen-inset').forEach(s => {
    s.style.height         = (wcH - 56) + 'px';
    s.style.scrollMarginTop = infoH + 'px';
  });

  if (endWrap) endWrap.style.height = wcH + 'px';

  if (hint) {
    const hide = () => {
      hint.style.opacity = '0'; hint.style.pointerEvents = 'none';
      wc.removeEventListener('scroll', hide);
    };
    wc.addEventListener('scroll', hide);
  }
}



/* Screens sanft einblenden wenn sie in den Viewport scrollen       */
function initScreenReveal(wid) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
  }, { root: wc, threshold: 0.1 });
  wc.querySelectorAll('.pscreen-inset').forEach(el => observer.observe(el));
}

/* Video play/pause basierend auf Scroll-Sichtbarkeit              */
function initVideoPlayback(wid) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const vid = e.target.querySelector('video');
      if (!vid) return;
      if (e.isIntersecting) { vid.muted = soundMuted; vid.play(); }
      else { vid.pause(); vid.currentTime = 0; }
    });
  }, { root: wc, threshold: 0.65 });
  wc.querySelectorAll('.pscreen-inset').forEach(el => observer.observe(el));
}


/* Titel scrollt von Hero-Unterkante in die Info-Bar               */
function initTitleScroll(wid) {
  const wc    = document.getElementById('wc-' + wid);
  const title = document.getElementById('pht-' + wid);
  const hero  = wc && wc.querySelector('.proj-hero-img');
  const bar   = document.getElementById('pibar-' + wid);
  if (!wc || !title || !hero || !bar) return;

  const BIG  = parseFloat(getComputedStyle(title).fontSize);
  const lerp = (a, b, t) => a + (b - a) * t;

  const place = () => {
    const r = wc.getBoundingClientRect();
    title.style.position = 'fixed';
    title.style.top      = (r.top + 22) + 'px';
    title.style.left     = (r.left + 24) + 'px';
  };
  place();
  title.style.transformOrigin = 'left top';
  title.style.willChange = 'transform';

  const heroH0 = hero.offsetHeight;

  function update() {
    const t = Math.max(0, Math.min(1, wc.scrollTop / Math.max(1, heroH0)));
    title.style.transform = `translateY(${(-8 * t).toFixed(1)}px) scale(${lerp(1, 12 / BIG, t).toFixed(4)})`;
  }
  update();
  wc.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', place);
}


/* ─── 12. PROJEKT ÖFFNEN / NAVIGIEREN ───────────────────────────── */
function openProj(wid, idx) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;
  wstate[wid] = { mode: 'project', idx };

  const sb = document.getElementById('sb-' + wid);
  if (sb) sb.classList.add('hide');
  wc.classList.remove('blurred');
  wc.classList.add('proj-mode');
  wc.innerHTML  = buildProj(wid, idx);
  wc.scrollTop  = 0;
  requestAnimationFrame(() => {
    if (PROJ[wid][idx].custom === 'pp')        { initPP(wid, PROJ[wid][idx]); }
    else if (PROJ[wid][idx].custom === 'mhp') { initMHP(wid); }
    else if (PROJ[wid][idx].custom === 'defrakto') { initDEFRAKTO(wid); }
    else if (PROJ[wid][idx].custom === 'jenny') { initJENNY(wid); }
    else if (PROJ[wid][idx].custom === 'weq')  { initWEQ(wid); }
    else if (PROJ[wid][idx].custom === 'kdl3') { initKDL3(wid, PROJ[wid][idx]); }
    else if (PROJ[wid][idx].custom === 'kdl2')   { initKDL2(wid); }

    else { adjustProjHeights(wid); initScreenReveal(wid); initVideoPlayback(wid); initTitleScroll(wid); }

    /* Infozeilen-Blur nur wenn über Content */
    const bar  = document.getElementById('pibar-' + wid);
    const hero = wc.querySelector('.proj-hero-img');
    if (bar && wc) {
      const check = () => {
        const threshold = hero ? hero.offsetHeight - 10 : 0;
        bar.classList.toggle('over-content', wc.scrollTop > threshold);
      };
      check();
      wc.addEventListener('scroll', check, { passive: true });
    }
  });
  updateArrows(wid);

  if (sb) sb.querySelectorAll('.si.sub').forEach((el, i) => el.classList.toggle('active', i === idx));
  const tit = document.getElementById('tbtit-' + wid);
  if (tit) tit.textContent = PROJ[wid][idx].name;
}

function openList(wid) {
  const wc = document.getElementById('wc-' + wid);
  if (!wc) return;
  wstate[wid] = { mode: 'list', idx: -1 };
  wc.classList.remove('proj-mode', 'blurred');
  wc.innerHTML = buildList(wid);
  initListPreview(wid);

  const sb = document.getElementById('sb-' + wid);
  if (sb) sb.classList.add('hide');
  const tit = document.getElementById('tbtit-' + wid);
  if (tit) tit.textContent = CFG[wid].title;
  updateArrows(wid);
}

function updateArrows(wid) {
  const inProj = wstate[wid] && wstate[wid].mode === 'project';
  ['prev', 'next'].forEach(d => {
    const el = document.getElementById(`arr-${d}-${wid}`);
    if (el) el.classList.toggle('dim', !inProj);
  });
}

function navProj(wid, dir) {
  const st = wstate[wid];
  if (!st || st.mode !== 'project') return;
  openProj(wid, (st.idx + dir + PROJ[wid].length) % PROJ[wid].length);
}


/* ─── 13. BLOG-DATEN ────────────────────────────────────────────── */
/*
  → BLOG_TAG_COLORS: Tag-Name → Hex-Farbe
  → BLOG_POSTS: Array der Blog-Einträge

  Felder:
    title   Text    Titel des Eintrags
    date    Text    Datum z.B. '16.sept.24'
    tags    Array   1–3 Tags (müssen in BLOG_TAG_COLORS stehen)
    body    Text    Fließtext

  → NEUEN EINTRAG HINZUFÜGEN: Block am Ende des Arrays kopieren
*/
const BLOG_TAG_COLORS = {
  'Design':           '#ff4444',
  'Designgeschichte': '#ff8800',
  'Typografie':       '#cccc00',
  'Fotografie':       '#33bb44',
  'Visuelle Kultur':  '#00bbcc',
  'Ästhetik':         '#3388ff',
  'Medientheorie':    '#9933ff',
  'Philosophie':      '#cc33ff',
  'Gesellschaft':     '#ff3399',
  'Praxis & Prozess': '#ff6644'
};
const BLOG_TAGS = Object.keys(BLOG_TAG_COLORS);
let activeBlogTag = null;

const BLOG_POSTS = [
  { title: 'design und ästhetik',       date: '16.sept.24', tags: ['Design','Ästhetik'],
    body: 'Wenn wir über Design reden, meinen wir immer auch Ästhetik — die Frage nach dem Schönen, dem Stimmigen, dem Überzeugenden.' },
  { title: 'über typografie',           date: '03.apr.24',  tags: ['Typografie','Design'],
    body: 'Typografie ist mehr als Schriftauswahl. Sie ist das Rückgrat visueller Kommunikation. Die Wahl einer Type entscheidet über Ton, Rhythmus und Gewicht eines Textes.' },
  { title: 'das bild als argument',     date: '19.feb.24',  tags: ['Fotografie','Visuelle Kultur'],
    body: 'Fotografie lügt nicht — aber sie wählt aus. Was im Rahmen ist und was draußen bleibt, ist keine neutrale Entscheidung.' },
  { title: 'schrift im raum',           date: '07.jan.24',  tags: ['Typografie','Praxis & Prozess'],
    body: 'Wenn Schrift auf Architektur trifft, verändert sich beides. Der Maßstab zwingt zur Reduktion, und genau dort entsteht Klarheit.' },
  { title: 'systemdenken im entwurf',   date: '14.nov.23',  tags: ['Design','Philosophie'],
    body: 'Ein gutes System ist unsichtbar. Es ermöglicht, ohne aufzufallen. Konsistenz nicht als Einschränkung, sondern als Freiheit.' },
  { title: 'medien als botschaft',      date: '28.okt.23',  tags: ['Medientheorie','Gesellschaft'],
    body: 'McLuhans These klingt abstrakt — bis man merkt, wie unterschiedlich dieselbe Information wirkt, je nachdem ob sie gedruckt, gesendet oder gepostet wird.' },
  { title: 'grid und freiheit',         date: '11.sept.23', tags: ['Designgeschichte','Praxis & Prozess'],
    body: 'Das Raster ist kein Käfig. Müller-Brockmann hat das gewusst. Das Raster ist der Untergrund, von dem aus Abweichung erst sichtbar wird.' },
  { title: 'farbe als sprache',         date: '22.jul.23',  tags: ['Ästhetik','Visuelle Kultur'],
    body: 'Farbe kommuniziert, bevor der Inhalt gelesen wird. Sie setzt Temperatur, Energie, Zugehörigkeit.' },
  { title: 'von der skizze zum konzept',date: '05.mai.23',  tags: ['Praxis & Prozess','Design'],
    body: 'Der Sprung von der Skizze zum Konzept ist selten linear. Meistens läuft man dreimal im Kreis, bevor man merkt, dass die erste Idee richtig war.' },
  { title: 'fotografie als erinnerung', date: '17.mär.23',  tags: ['Fotografie','Philosophie','Ästhetik'],
    body: 'Was hält ein Foto fest? Einen Moment, eine Stimmung, eine Interpretation. Was wir nicht fotografieren, verblasst schneller.' },

  /* ─ NEUEN EINTRAG HINZUFÜGEN: Block kopieren ─────────────────────
  { title: 'titel',  date: 'TT.mmm.JJ',  tags: ['Tag1','Tag2'],
    body: 'Text des Eintrags.' },
  ─────────────────────────────────────────────────────────────────── */
];


/* ─── 14. BLOG-TAGS FILTERN ─────────────────────────────────────── */
function filterBlogPosts(tag) {
  activeBlogTag = activeBlogTag === tag ? null : tag;

  document.querySelectorAll('#wc-blog .blog-post').forEach(p => {
    if (!activeBlogTag) p.classList.remove('hidden');
    else p.classList.toggle('hidden', !p.dataset.tags.split(',').includes(activeBlogTag));
  });
  document.querySelectorAll('#sb-blog .tag-filter').forEach(el => {
    el.classList.toggle('active', el.dataset.tag === activeBlogTag);
  });
  document.querySelectorAll('#wc-blog .bp-tag').forEach(el => {
    el.classList.toggle('active', el.dataset.tag === activeBlogTag);
  });
}

function buildBlogTagsHtml(tags) {
  return `<div class="bp-tags">${tags.map(t =>
    `<span class="bp-tag" data-tag="${t}" style="--tc:${BLOG_TAG_COLORS[t] || '#888'}"
      onclick="filterBlogPosts('${t}')">${t}</span>`
  ).join('')}</div>`;
}


/* ─── 15. SEITENLEISTEN-INHALT ──────────────────────────────────── */
function buildSB(wid) {
  if (wid === 'blog') {
    return `<div class="si" style="font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);padding-bottom:4px">tags</div>` +
      BLOG_TAGS.map(t =>
        `<div class="si tag-filter" data-tag="${t}" style="--c:${BLOG_TAG_COLORS[t]}"
          onclick="filterBlogPosts('${t}')">${t}</div>`
      ).join('');
  }
  const list = PROJ[wid] || [];
  return `<div class="si" onclick="openList('${wid}')">home</div>` +
    list.map((p, i) =>
      `<div class="si sub" onclick="openProj('${wid}',${i})">${p.name}</div>`
    ).join('');
}


/* ─── 16. STATISCHE INHALTE ─────────────────────────────────────── */
function buildStatic(wid) {
  if (wid === 'blog') {
    return `<div class="blog-posts">` +
      BLOG_POSTS.map(p => `
        <div class="blog-post" data-tags="${p.tags.join(',')}">
          <div class="bp-head">
            <span class="bp-title">${p.title}</span>
            <span class="bp-date">${p.date}</span>
          </div>
          <div class="bp-body">${p.body}</div>
          ${buildBlogTagsHtml(p.tags)}
        </div>`).join('') +
      `</div>`;
  }
  if (wid === 'sgl-win') {
    return `<div class="sgl-win-wrap">
      <p>sgl stands for: studio<br>für gestaltung und <span id="sgl-blank">(hover here)</span></p>
    </div>`;
  }
  if (wid === 'about') {
    return `<div class="about-wrap">
      <h1>joshua<br>siegl.</h1><!-- → Name anpassen -->
      <p>B.A. Kommunikationsdesign — Graphic &amp; Concept Design</p>
      <p>Freiburg im Breisgau</p>
    </div>`;
  }
  if (wid === 'c-inf') {
    return `<div class="cinfo">
      <div style="margin-bottom:14px">
        <a href="#">joshua siegl</a><br><!-- → Name / Link anpassen -->
        b.a. kommunikationsdesign<br>
        graphic and concept design
      </div>
      <div>
        +49 xxx xxx xxxx<br><!-- → Telefon anpassen -->
        <a href="mailto:joshua@sgl-design.com">joshua@sgl-design.com</a>
      </div>
    </div>`;
  }
  if (wid === 'c-frm') {
    return `<div class="cform">
      <h3>leave a note here:</h3>
      <div class="frow"><label>email:</label><input type="email"></div>
      <div class="frow top"><label>note:</label><textarea></textarea></div>
      <div class="frow" style="justify-content:flex-end;margin-top:6px">
        <button class="submit-btn"
          onclick="this.textContent='gesendet ✓';this.disabled=true;
                   setTimeout(()=>{this.textContent='absenden';this.disabled=false;},3000)">
          absenden
        </button>
      </div>
    </div>`;
  }
  return '';
}


/* ─── 17. FENSTERSYSTEM ─────────────────────────────────────────── */
/*
  CFG: Standardgröße + Eigenschaften jedes Fensters
  → W / H in Pixeln anpassen
  → hasSB: true = Seitenleiste vorhanden
*/
const CFG = {
  work:      { title: 'work',     W: 1032, H: 672, hasSB: true  },
  blog:      { title: 'blog',     W: 720,  H: 490, hasSB: true  },
  about:     { title: 'about',    W: 560,  H: 430, hasSB: false },
  'c-inf':   { title: 'personal', W: 330,  H: 250, hasSB: false },
  'c-frm':   { title: 'contact',  W: 490,  H: 370, hasSB: false },
  'sgl-win': { title: 'sgl*',     W: 500,  H: 175, hasSB: false },
};

let zTop = 200;
const wins = {}, wstate = {};

function createWin(wid, posOver) {
  if (wins[wid]) { bringF(wid); return; }

  const c  = CFG[wid];
  const vw = window.innerWidth, vh = window.innerHeight - 28;
  const W  = Math.min(c.W, vw * .94);
  const H  = Math.min(c.H, vh * .93);
  const n  = Object.keys(wins).length;
  const mh      = 36; /* --mh */
  const centerY = Math.round((vh + mh - H) / 2) + n * 20;
  const pos = posOver || {
    x: Math.round((vw - W) / 2) + n * 24,
    y: wid === 'work' ? Math.max(mh + 10, centerY - 100) + n * 20 : centerY
  };

  const hasPROJ       = wid === 'work';
  const sbHidden      = wid === 'work' || wid === 'blog';
  const sbHTML        = c.hasSB
    ? `<div class="wsb${sbHidden ? ' hide' : ''}" id="sb-${wid}">${buildSB(wid)}</div>`
    : '';
  const initHTML = hasPROJ ? buildList(wid) : buildStatic(wid);
  const sbToggle = c.hasSB
    ? `<div class="tb-sbtog" onclick="toggleSB('${wid}')">
         <svg viewBox="0 0 14 14"><rect x="1" y="1" width="12" height="12" rx="1.5"/>
         <line x1="5" y1="1" x2="5" y2="13"/></svg>
       </div>`
    : '';

  const el = document.createElement('div');
  el.className = 'window';
  el.dataset.id = wid; el.dataset.bW = W; el.dataset.bH = H; el.dataset.step = 0;
  el.style.cssText = `left:${pos.x}px;top:${pos.y}px;width:${W}px;height:${H}px;z-index:${++zTop}`;

  el.innerHTML = `
    <div class="tb" id="tb-${wid}">
      <div class="tls">
        <div class="tl tl-r" onclick="closeWin('${wid}')"></div>
        <div class="tl tl-y" onclick="rsz('${wid}',-1)"></div>
        <div class="tl tl-g" onclick="rsz('${wid}',1)"></div>
      </div>
      ${sbToggle}
      <div class="tb-arrows">
        <div class="tb-arr dim" id="arr-prev-${wid}" onclick="navProj('${wid}',-1)">
          <svg viewBox="0 0 9 9"><polyline points="6,1 3,4.5 6,8"/></svg>
        </div>
        <div class="tb-arr dim" id="arr-next-${wid}" onclick="navProj('${wid}',1)">
          <svg viewBox="0 0 9 9"><polyline points="3,1 6,4.5 3,8"/></svg>
        </div>
      </div>
      <div class="tb-title" id="tbtit-${wid}">${c.title}</div>
    </div>
    <div class="win-body">
      ${sbHTML}
      <div class="wc" id="wc-${wid}">${initHTML}</div>
    </div>`;

  document.getElementById('wlayer').appendChild(el);
  /* Lazy Inter-Hover für alle Sans-Texte im Fenster */
  const _INTER_SEL = '.plist-name,.kdl-txt-lg p,.mhp-title,.about-wrap h1,.about-wrap p,.sgl-win-wrap p,.kdl2-end-text p';
  el.addEventListener('mouseover', function _lazyIH(e) {
    const t = e.target.closest(_INTER_SEL);
    if (t && !t.dataset.wh) { t.dataset.wh = '1'; initWordHover(t); }
  });
  wins[wid] = el;
  if (hasPROJ) { wstate[wid] = { mode: 'list', idx: -1 }; initListPreview(wid); }
  if (wid === 'sgl-win') setTimeout(initSGLBlank, 40);
  setupDrag(el, wid);
  updateNav();
}

function closeWin(wid) {
  const el = wins[wid]; if (!el) return;
  delete listPrevState[wid];
  el.style.transition = 'transform .17s, opacity .17s';
  el.style.transform = 'scale(.93)'; el.style.opacity = '0';
  setTimeout(() => { el.remove(); delete wins[wid]; delete wstate[wid]; updateNav(); }, 175);
}

function bringF(wid) {
  const el = wins[wid]; if (!el) return;
  el.style.zIndex = ++zTop;
  updateNav();
}

function rsz(wid, dir) {
  const el = wins[wid]; if (!el) return;
  const step = Math.max(-3, Math.min(3, +el.dataset.step + dir));
  el.dataset.step = step;
  const f = 1 + step * .1;
  const W = Math.min(Math.max(+el.dataset.bW * f, 280), window.innerWidth * .97);
  const H = Math.min(Math.max(+el.dataset.bH * f, 100), (window.innerHeight - 28) * .97);
  el.style.transition = 'width .18s, height .18s';
  el.style.width = W + 'px'; el.style.height = H + 'px';
  setTimeout(() => {
    el.style.transition = '';
    requestAnimationFrame(() => {
      if (wstate[wid] && wstate[wid].mode === 'project') adjustProjHeights(wid);
    });
  }, 200);
}

function toggleSB(wid) {
  const sb = document.getElementById('sb-' + wid);
  const wc = document.getElementById('wc-' + wid);
  if (!sb) return;
  wc.classList.toggle('blurred', !sb.classList.toggle('hide'));
}

function setupDrag(el, wid) {
  const tb = document.getElementById('tb-' + wid);
  let on = false, ox = 0, oy = 0;

  tb.addEventListener('mousedown', e => {
    if (e.target.closest('.tl,.tb-sbtog,.tb-arr')) return;
    on = true; bringF(wid);
    const r = el.getBoundingClientRect();
    ox = e.clientX - r.left; oy = e.clientY - r.top;
    el.style.transition = 'none'; e.preventDefault();
  });
  window.addEventListener('mousemove', e => {
    if (!on) return;
    el.style.left = Math.max(0, Math.min(e.clientX - ox, window.innerWidth  - el.offsetWidth))  + 'px';
    el.style.top  = Math.max(0, Math.min(e.clientY - oy - 28, window.innerHeight - 28 - el.offsetHeight)) + 'px';
  });
  window.addEventListener('mouseup', () => on = false);
  el.addEventListener('mousedown', () => bringF(wid));
}

function openWin(wid)  { createWin(wid); }

function openContact() {
  const vw = window.innerWidth, vh = window.innerHeight - 28;
  const w1 = 330, w2 = 490, h2 = 370;
  const sx = Math.max(16, (vw - (w1 + w2 + 20)) / 2);
  const cy = Math.max(16, (vh - h2) / 2);
  createWin('c-inf', { x: sx,          y: cy + 44 });
  createWin('c-frm', { x: sx + w1 + 20, y: cy });
}

function closeAll() { Object.keys(wins).forEach(closeWin); }

function updateNav() {
  const m = { work: 'work', blog: 'blog', 'c-inf': 'contact', 'c-frm': 'contact', about: 'about' };
  /* nur das oberste Fenster (höchster z-index) gilt als aktiv */
  let topWid = null, topZ = -1;
  Object.entries(wins).forEach(([id, el]) => {
    const z = parseInt(el.style.zIndex) || 0;
    if (z > topZ) { topZ = z; topWid = id; }
  });
  const activeKey = topWid ? m[topWid] : null;
  ['about', 'work', 'blog', 'contact'].forEach(k => {
    const el = document.getElementById('nav-' + k);
    if (!el) return;
    const isActive = k === activeKey;
    el.classList.toggle('active', isActive);
    if (!isActive) { delete el.dataset.locked; _navClear(el); }
  });
}


/* ─── 18. GIF-STICKER ───────────────────────────────────────────── */
/* Klick auf Lupen-Icon holt zufälliges GIF von Giphy              */
/* Drag = verschieben, Doppelklick = entfernen                     */
(function () {
  const trash = document.getElementById('desktop-trash');

  /* ── Trash draggable ── */
  let trashDragging = false, trashOx = 0, trashOy = 0;
  let trashAbsLeft = null, trashAbsTop = null;

  trash.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const r  = trash.getBoundingClientRect();
    if (trashAbsLeft === null) {
      trashAbsLeft = r.left;
      trashAbsTop  = r.top;
      trash.style.position = 'fixed';
      trash.style.bottom   = 'auto';
      trash.style.right    = 'auto';
      trash.style.left     = trashAbsLeft + 'px';
      trash.style.top      = trashAbsTop  + 'px';
    }
    trashDragging = true;
    trashOx = e.clientX - trashAbsLeft;
    trashOy = e.clientY - trashAbsTop;
  });

  window.addEventListener('mousemove', e => {
    if (!trashDragging) return;
    trashAbsLeft = Math.max(0, Math.min(e.clientX - trashOx, window.innerWidth  - trash.offsetWidth));
    trashAbsTop  = Math.max(0, Math.min(e.clientY - trashOy, window.innerHeight - trash.offsetHeight));
    trash.style.left = trashAbsLeft + 'px';
    trash.style.top  = trashAbsTop  + 'px';
  });

  window.addEventListener('mouseup', () => { trashDragging = false; });

  function overTrash(x, y) {
    const r = trash.getBoundingClientRect();
    return x >= r.left - 20 && x <= r.right + 20 && y >= r.top - 20 && y <= r.bottom + 20;
  }

  document.getElementById('desktop').addEventListener('mousedown', e => {
    const s = e.target.closest('.desktop-sticker');
    if (!s) return;
    e.preventDefault();
    const r  = s.getBoundingClientRect();
    const dr = document.getElementById('desktop').getBoundingClientRect();
    let ox = e.clientX - r.left, oy = e.clientY - r.top;
    s.style.cursor = 'grabbing';
    s.style.zIndex = Math.min(++zTop, 40);

    const mv = e => {
      s.style.left = (e.clientX - ox - dr.left) + 'px';
      s.style.top  = (e.clientY - oy - dr.top)  + 'px';
      trash.classList.toggle('hover', overTrash(e.clientX, e.clientY));
    };
    const up = e => {
      trash.classList.remove('hover');
      window.removeEventListener('mousemove', mv);
      window.removeEventListener('mouseup', up);
      if (overTrash(e.clientX, e.clientY)) {
        s.style.transition = 'transform .2s, opacity .2s';
        s.style.transform  = 'scale(0)';
        s.style.opacity    = '0';
        setTimeout(() => s.remove(), 200);
      } else {
        s.style.cursor = 'grab';
      }
    };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
  });
})();

const STICKER_IMGS = [
  "sticker/13022681_shift-1240x0_1BkTuT_xSQnJj.jpg",
  "sticker/78299.webp",
  "sticker/Bildschirmfoto%202024-05-23%20um%2009.43.18.png",
  "sticker/Bildschirmfoto%202024-05-23%20um%2009.48.53.png",
  "sticker/STICKERPACK_CTTTC.jpg",
  "sticker/STICKERPACK_CTTTC10.jpg",
  "sticker/STICKERPACK_CTTTC1111.jpg",
  "sticker/STICKERPACK_CTTTC2.jpg",
  "sticker/Screenshot%202024-01-10%20at%2011.11.24.PNG",
  "sticker/Screenshot%202025-01-28%20at%2021.35.59.png",
  "sticker/Screenshot%202025-02-28%20at%2013.27.21.png",
  "sticker/Screenshot%202025-03-01%20at%2015.07.30.png",
  "sticker/Screenshot%202025-12-10%20at%2018.23.43.png",
  "sticker/Screenshot%202026-01-14%20at%2015.21.41.png",
  "sticker/Screenshot%202026-01-14%20at%2021.37.00.png",
  "sticker/Screenshot%202026-02-04%20at%2013.53.43.png",
  "sticker/Screenshot%202026-04-09%20at%2014.17.17.png",
  "sticker/Screenshot%202026-04-28%20at%2016.23.54.png",
  "sticker/Screenshot%202026-04-29%20at%2008.53.46.png",
  "sticker/gettyimages-sb10069424c-001-612x612.jpg",
  "sticker/untitled%20Kopie.png",
];

function addSticker() {
  const btn      = document.getElementById('sticker-folder');
  const desk     = document.getElementById('desktop');
  const deskRect = desk.getBoundingClientRect();
  const btnRect  = btn.getBoundingClientRect();
  const dw = desk.offsetWidth, dh = desk.offsetHeight;

  btn.classList.add('pop');
  setTimeout(() => btn.classList.remove('pop'), 320);

  const sx  = btnRect.left + btnRect.width / 2 - deskRect.left - 8;
  const sy  = btnRect.top  + btnRect.height / 2 - deskRect.top  - 8;
  const targetW = Math.round(70 + Math.random() * 230); /* 70–300px */
  const tx  = Math.round(Math.random() * Math.max(10, dw - targetW));
  const ty  = Math.round(Math.random() * Math.max(10, dh - 300));
  const rot = (Math.random() - 0.5) * 40; /* -20° bis +20° */
  const zi  = Math.min(++zTop, 49);
  const src = STICKER_IMGS[Math.floor(Math.random() * STICKER_IMGS.length)];

  const el = document.createElement('img');
  el.className = 'desktop-sticker';
  el.src = src;

  el.title = 'doppelklick zum entfernen';
  el.addEventListener('dblclick', () => el.remove());

  /* Start: winzig am Ordner */
  /* Start: am Ordner, unsichtbar, klein */
  el.style.left       = sx + 'px';
  el.style.top        = sy + 'px';
  el.style.width      = targetW + 'px';
  el.style.height     = 'auto';
  el.style.opacity    = '0';
  el.style.transform  = 'scale(.1) rotate(' + rot + 'deg)';
  el.style.zIndex     = zi;
  el.style.transition = 'none';
  desk.appendChild(el);

  /* Fallen zum Zielpunkt */
  requestAnimationFrame(() => requestAnimationFrame(() => {
    el.style.transition = 'left .52s cubic-bezier(.22,1,.36,1), top .52s cubic-bezier(.22,1,.36,1), opacity .2s, transform .52s cubic-bezier(.22,1,.36,1)';
    el.style.left      = tx + 'px';
    el.style.top       = ty + 'px';
    el.style.opacity   = '1';
    el.style.transform = 'scale(1) rotate(' + rot + 'deg)';
  }));

  setTimeout(() => { el.style.transition = ''; }, 580);
}


/* ─── 19. SHOWREEL ──────────────────────────────────────────────── */
function toggleShowreel() {
  const sr = document.getElementById('showreel');
  if (sr.classList.contains('on')) {
    closeShowreel();
  } else {
    /* → YouTube-Video-ID hier anpassen */
    document.getElementById('sr-iframe').src =
      'https://www.youtube.com/embed/nnkyInAj6Z8?autoplay=1&rel=0&modestbranding=1';
    sr.classList.add('on');
  }
}

function closeShowreel() {
  document.getElementById('showreel').classList.remove('on');
  document.getElementById('sr-iframe').src = '';
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeShowreel(); });


/* ─── WORD HOVER (Text-Spalten) ──────────────────────────────────── */
function initWordHover(col) {
  const COLORS = ['#c05080','#3a7a40','#8060a0','#c04040','#4060c0','#a06020','#20808a'];
  const nodes  = [...col.childNodes];
  col.innerHTML = '';
  nodes.forEach(node => {
    if (node.nodeType === 1 && node.tagName === 'BR') {
      col.appendChild(document.createElement('br'));
    } else if (node.nodeType === 3) {
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { col.appendChild(document.createTextNode(part)); return; }
        const s = document.createElement('span');
        s.className = 'hover-word'; s.textContent = part;
        let lastF = -1, lastC = -1;
        s.addEventListener('mouseenter', () => {
          let f = 1 + Math.floor(Math.random() * (FONT_PAIRS.length - 1));
          if (f === lastF) f = (f % (FONT_PAIRS.length - 1)) + 1; lastF = f;
          let c = Math.floor(Math.random() * COLORS.length);
          if (c === lastC) c = (c + 1) % COLORS.length; lastC = c;
          s.style.fontFamily = FONT_PAIRS[f].sans; s.style.color = COLORS[c];
        });
        s.addEventListener('mouseleave', () => { s.style.fontFamily = ''; s.style.color = ''; });
        col.appendChild(s);
      });
    }
  });
}

/* ─── SGL LETTER EFFECTS ─────────────────────────────────────────── */
function initSGLLetters(col) {
  col.innerHTML = '';
  const COLORS = ['#c05080','#3a7a40','#8060a0','#c04040','#4060c0','#a06020','#20808a'];
  ['s','g','l'].forEach(ch => {
    const s = document.createElement('span');
    s.className = 'sgl-letter';
    s.textContent = ch;
    let lastF = -1, lastC = -1;
    s.addEventListener('mouseenter', () => {
      let f = 1 + Math.floor(Math.random() * (FONT_PAIRS.length - 1));
      if (f === lastF) f = (f % (FONT_PAIRS.length - 1)) + 1;
      lastF = f;
      let c = Math.floor(Math.random() * COLORS.length);
      if (c === lastC) c = (c + 1) % COLORS.length;
      lastC = c;
      s.style.fontFamily = FONT_PAIRS[f].sans;
      s.style.color = COLORS[c];
    });
    s.addEventListener('mouseleave', () => { s.style.fontFamily = ''; s.style.color = ''; });
    col.appendChild(s);
  });
  /* * mit Tooltip (schnell wechselnde L-Wörter) */
  const star = document.createElement('span');
  star.textContent = '*';
  col.appendChild(star);

  const tip = document.createElement('div');
  tip.style.cssText = 'position:fixed;pointer-events:none;z-index:10002;' +
    'font-family:var(--mono);font-size:10px;letter-spacing:.03em;' +
    'color:var(--text);white-space:nowrap;opacity:0;transition:opacity .15s;';
  document.body.appendChild(tip);
  let lastW = -1, tipTimer = null;
  function setTipWord() {
    let w = Math.floor(Math.random() * WORDS.length);
    if (w === lastW) w = (w + 1) % WORDS.length;
    lastW = w;
    tip.textContent = 'studio für gestaltung und ' + WORDS[w];
  }
  star.addEventListener('mouseenter', () => {
    setTipWord(); tip.style.opacity = '1';
    tipTimer = setInterval(setTipWord, 620);
  });
  star.addEventListener('mouseleave', () => { clearInterval(tipTimer); tip.style.opacity = '0'; });
  star.addEventListener('mousemove', e => {
    tip.style.left = (e.clientX + 14) + 'px';
    tip.style.top  = (e.clientY + 14) + 'px';
  });
}

/* ─── SGL BLANK EFFECT ───────────────────────────────────────────── */
function initSGLBlank() {
  const blank = document.getElementById('sgl-blank');
  if (!blank) return;
  const PROX = 90;
  let lastWIdx = -1, lastFIdx = -1, active = false;
  const fonts = FONT_PAIRS.slice(1);

  function activate() {
    if (active) return; active = true;
    let w = Math.floor(Math.random() * WORDS.length);
    if (w === lastWIdx) w = (w + 1) % WORDS.length;
    lastWIdx = w;
    let f = Math.floor(Math.random() * fonts.length);
    if (f === lastFIdx) f = (f + 1) % fonts.length;
    lastFIdx = f;
    blank.style.opacity = '0';
    setTimeout(() => {
      blank.textContent = WORDS[w];
      blank.style.fontFamily = fonts[f].sans;
      blank.classList.add('word-active');
      blank.style.opacity = '1';
    }, 120);
  }
  function deactivate() {
    if (!active) return; active = false;
    blank.style.opacity = '0';
    blank.classList.remove('word-active');
    blank.style.fontFamily = '';
    setTimeout(() => { blank.textContent = '(hover here)'; blank.style.opacity = '1'; }, 220);
  }
  function handler(e) {
    if (!blank.isConnected) { document.removeEventListener('mousemove', handler); return; }
    const r = blank.getBoundingClientRect();
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    Math.hypot(e.clientX - cx, e.clientY - cy) < PROX ? activate() : deactivate();
  }
  document.addEventListener('mousemove', handler);
}

/* ─── INTRO ──────────────────────────────────────────────────────── */
(function() {
  const intro = document.getElementById('intro');
  const cols  = [...document.querySelectorAll('.intro-col')];
  const cta   = document.getElementById('intro-cta');
  if (!intro) return;

  /* Desktop-Elemente initial unter den Viewport schieben */
  const _desktopEls = ['menubar','desktop','desktop-trash','studio-txt']
    .map(id => document.getElementById(id)).filter(Boolean);
  _desktopEls.forEach(el => { el.style.transform = 'translateY(100vh)'; });

  const EASE = '.9s cubic-bezier(.76,0,.24,1)';

  /* Typewriter Sound — startet ab Sek. 2, läuft während Typing */
  const _twSnd = new Audio('soundeffekt/freesound_community-typewriter-170428_1482-22815.mp3');
  _twSnd.loop = true; _twSnd.volume = 0.4;
  function _twPlay()  {
    const dur = _twSnd.duration || 30;
    _twSnd.currentTime = 2 + Math.random() * Math.max(1, dur - 4);
    _twSnd.play().catch(() => {});
  }
  function _twStop()  { _twSnd.pause(); }
  let dismissed = false, animating = false;
  const DUR = 920;

  function dismiss() {
    if (dismissed || animating) return;
    dismissed = true; animating = true; scrollAcc = 0;

    intro.style.transition = `transform ${EASE}`;
    intro.style.transform  = 'translateY(-100vh)';

    _desktopEls.forEach(el => {
      el.style.transition = `transform ${EASE}`;
      el.style.transform  = 'translateY(0)';
    });
    setTimeout(() => {
      _desktopEls.forEach(el => { el.style.transform = ''; el.style.transition = ''; });
      animating = false;
    }, DUR);
  }

  function returnToIntro() {
    if (!dismissed || animating) return;
    dismissed = false; animating = true; scrollAcc = 0;

    _desktopEls.forEach(el => {
      el.style.transition = `transform ${EASE}`;
      el.style.transform  = 'translateY(100vh)';
    });
    intro.style.transition = `transform ${EASE}`;
    intro.style.transform  = 'translateY(0)';

    setTimeout(() => { animating = false; }, DUR);
  }

  function typeCol(col, onDone) {
    const raw = col.dataset.text || '';
    if (!raw) { if (onDone) onDone(); return; }
    const isSGL = col.classList.contains('intro-sgl');
    col.classList.add('typing');
    col.innerHTML = '';
    const text = raw.split('|').join('\n');
    let node = document.createTextNode('');
    col.appendChild(node);
    let i = 0;
    _twPlay();
    const iv = setInterval(() => {
      if (i >= text.length) {
        clearInterval(iv);
        _twStop();
        if (isSGL) initSGLLetters(col);
        else if (raw) initWordHover(col);
        if (onDone) onDone();
        return;
      }
      if (text[i] === '\n') {
        col.appendChild(document.createElement('br'));
        node = document.createTextNode('');
        col.appendChild(node);
      } else {
        node.textContent += text[i];
      }
      i++;
    }, 18);
  }

  function runSequential(i) {
    if (i >= cols.length) { setTimeout(() => { cta.style.opacity = '1'; }, 260); return; }
    const pause = (i <= 1) ? 200 : 350;
    typeCol(cols[i], () => setTimeout(() => runSequential(i + 1), pause));
  }
  setTimeout(() => runSequential(0), 380);
  /* sgl in Intro: keine Aktion */

  cta.addEventListener('click', dismiss);

  let scrollAcc = 0;
  window.addEventListener('wheel', e => {
    if (!dismissed) {
      scrollAcc += e.deltaY;
      if (scrollAcc > 180) dismiss();
    } else if (e.deltaY < -30 && !e.target.closest('.window, .wc')) {
      returnToIntro();
    }
  }, {passive: true});

  let _ty = 0;
  window.addEventListener('touchstart', e => { _ty = e.touches[0].clientY; }, {passive: true});
  window.addEventListener('touchend', e => {
    const dy = e.changedTouches[0].clientY - _ty;
    if (!dismissed && dy < -60) dismiss();
    if (dismissed && dy > 60 && !e.target.closest('.window, .wc')) returnToIntro();
  }, {passive: true});
})();
