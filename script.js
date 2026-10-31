// KUMOCHAN's web site
// To add a theme: add an entry here AND a matching block in style.css.

const confettiContainer = document.querySelector('#confetti-container');
const showConfetti = () => {
  const confetti = document.createElement('div');
  confetti.textContent = '🎉';
  confetti.classList.add('confetti');
  confetti.style.left = Math.random() * innerWidth + 'px';
  confettiContainer.appendChild(confetti);

  setTimeout(() => {
    confetti.remove();
  }, 5000);
};

setInterval(() => {
  showConfetti();
}, 400);

const THEMES = [
  { id: 'day',       label: 'Day',            emoji: '🏙️' },
  { id: 'night',     label: 'Night',          emoji: '🌌' },
  { id: 'purpur',    label: 'Purpur',         emoji: '💜' },
  { id: 'halloween', label: 'Halloween',      emoji: '🎃' },
  { id: 'holiday',   label: 'Christmas',      emoji: '🎅' },
  { id: 'winter',    label: 'Winter',         emoji: '❄️' },
  { id: 'fall',      label: 'Fall',           emoji: '🍂' },
  { id: 'NULL',      label: 'NULL',           emoji: '🕳️' },
  { id: 'sakura',    label: 'Sakura',         emoji: '🌸' },
  { id: 'matcha',    label: 'Matcha',         emoji: '🍵' },
  { id: 'ocean',     label: 'Ocean',          emoji: '🌊' },
  { id: 'sunset',    label: 'Sunset',         emoji: '🌇' },
  { id: 'bubblegum', label: 'Bubblegum',      emoji: '🎀' },
  { id: 'mint',      label: 'Mint',           emoji: '🌿' },
  { id: 'lavender',  label: 'Lavender',       emoji: '💐' },
  { id: 'vaporwave', label: 'Vaporwave',      emoji: '🌴' },
  { id: 'cyberpunk', label: 'Cyberpunk',      emoji: '🤖' },
  { id: 'coffee',    label: 'Coffee',         emoji: '☕' },
  { id: 'bloodmoon', label: 'Blood Moon',     emoji: '🩸' },
  { id: 'candycorn', label: 'Candy Corn',     emoji: '🍬' },
  { id: 'ghost',     label: 'Ghost',          emoji: '👻' },
  { id: 'gameboy',   label: 'Game Boy',       emoji: '🎮' },
  { id: 'terminal',  label: 'Terminal',       emoji: '💻' },
  { id: 'sky',       label: 'Sky',            emoji: '☁️' },
  { id: 'forest',    label: 'Midnight Forest', emoji: '🌲' },
];

const DEFAULT_THEME = 'day';
const root = document.documentElement;

function isTheme(id) {
  return THEMES.some((t) => t.id === id);
}

function loadTheme() {
  try {
    const saved = localStorage.getItem('theme');
    return isTheme(saved) ? saved : DEFAULT_THEME;
  } catch (e) {
    return DEFAULT_THEME;
  }
}

function saveTheme(id) {
  try { localStorage.setItem('theme', id); } catch (e) {}
}

function setTheme(id) {
  if (!isTheme(id)) id = DEFAULT_THEME;
  root.setAttribute('data-theme', id);

  document.querySelectorAll('.swatch').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.preview === id));
  });

  const theme = THEMES.find((t) => t.id === id);
  const name = document.getElementById('theme-name');
  if (name) name.textContent = 'Current theme: ' + theme.emoji + ' ' + theme.label;

  // tint the browser bar on phones
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
}

function switchTheme(id) {
  setTheme(id);
  saveTheme(id);
}

// build the swatch buttons (only on pages that have the picker)
const box = document.getElementById('swatches');
if (box) THEMES.forEach((t) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'swatch';
  btn.dataset.preview = t.id;
  btn.setAttribute('aria-pressed', 'false');
  btn.innerHTML =
    '<span class="mini" aria-hidden="true"><i></i><i></i><i></i></span>' +
    '<span class="label">' + t.emoji + ' ' + t.label + '</span>';
  btn.addEventListener('click', () => switchTheme(t.id));
  box.appendChild(btn);
});

// surprise me (only on pages that have the button)
const randomBtn = document.getElementById('random');
if (randomBtn) randomBtn.addEventListener('click', () => {
  const current = root.getAttribute('data-theme');
  const others = THEMES.filter((t) => t.id !== current);
  switchTheme(others[Math.floor(Math.random() * others.length)].id);
});

setTheme(loadTheme());

// header dropdowns: tap or press Enter on a menu button to open it,
// tap elsewhere or press Escape to close. (hover and Tab also open menus via CSS.)
// the header is loaded after the page, so this listens on the whole document.
function closeMenus(except) {
  document.querySelectorAll('.has-menu.open').forEach((item) => {
    if (item === except) return;
    item.classList.remove('open');
    const trigger = item.querySelector('.nav-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  });
}

document.addEventListener('click', (e) => {
  const trigger = e.target.closest('.nav-trigger');
  const item = trigger ? trigger.closest('.has-menu') : null;
  closeMenus(item);
  if (item) {
    const open = item.classList.toggle('open');
    trigger.setAttribute('aria-expanded', String(open));
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenus(null);
});

// ---------------------------------------------------------------
// music player: playlist from /web-assets/aud/tracks.json, shuffle + loop,
// vinyl spin-up / spin-down done by ramping playbackRate (pitch follows).
// ---------------------------------------------------------------
const AUDIO_DIR = '/web-assets/aud/';
const RATE_FLOOR = 0.25;      // browsers mute below this, so we fade out as we approach it
const SPIN_UP_MS = 1400;      // full stop -> full speed
const SPIN_DOWN_MS = 1100;    // full speed -> full stop
const SKIP_DOWN_MS = 450;     // quicker slow-down when skipping tracks
const DISC_DEG_PER_SEC = 200; // ~33 rpm
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pl = {
  audio: new Audio(),
  tracks: [], order: [], pos: -1,
  shuffle: false, loop: false,
  playing: false,           // intent: the record is spinning (or spinning up)
  rate: 0, ramp: null, raf: 0, last: 0, angle: 0,
  ui: null, ready: false,
};
pl.audio.preload = 'metadata';
pl.audio.preservesPitch = false;
pl.audio.mozPreservesPitch = false;
pl.audio.webkitPreservesPitch = false;

function plLoadFlag(key) {
  try { return localStorage.getItem(key) === '1'; } catch (e) { return false; }
}
function plSaveFlag(key, val) {
  try { localStorage.setItem(key, val ? '1' : '0'); } catch (e) {}
}

function plShuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// rebuild play order; `first` (a track index) is placed at the front if given
function plBuildOrder(first) {
  const all = pl.tracks.map((_, i) => i);
  if (pl.shuffle) {
    const rest = plShuffled(all.filter((i) => i !== first));
    pl.order = first == null ? plShuffled(all) : [first].concat(rest);
  } else {
    pl.order = all;
  }
  pl.pos = first == null ? 0 : pl.order.indexOf(first);
}

function plCurrentIndex() { return pl.order[pl.pos]; }

function plSelect(pos) {
  pl.pos = pos;
  const t = pl.tracks[plCurrentIndex()];
  pl.audio.src = AUDIO_DIR + encodeURI(t.file);
  pl.audio.playbackRate = 1;
  pl.audio.volume = 1;
  plRender();
}

// ---- the vinyl effect --------------------------------------------------
function plApplyRate() {
  const r = pl.rate;
  pl.audio.playbackRate = Math.max(RATE_FLOOR, r);
  // fade in/out while the pitch is at its lowest, so the floor never clicks
  pl.audio.volume = Math.min(1, Math.max(0, (r - RATE_FLOOR) / (0.6 - RATE_FLOOR)));
}

const easeOut = (t) => 1 - Math.pow(1 - t, 3); // platter catches up fast, then settles
const linear = (t) => t;                       // friction slows it at a steady rate

function plRamp(to, fullMs, done) {
  const from = pl.rate;
  const ms = Math.max(60, fullMs * Math.abs(to - from));
  pl.ramp = { from, to, ms, start: performance.now(), ease: to > from ? easeOut : linear, done };
  plKick();
}

function plSchedule(fn) {
  // rAF doesn't fire in background tabs; keep ramps moving there too
  if (document.hidden) setTimeout(() => fn(performance.now()), 50);
  else requestAnimationFrame(fn);
}

function plTick(now) {
  const dt = Math.min(0.1, (now - pl.last) / 1000);
  pl.last = now;

  if (pl.ramp) {
    const r = pl.ramp;
    const t = Math.min(1, (now - r.start) / r.ms);
    pl.rate = r.from + (r.to - r.from) * r.ease(t);
    if (t >= 1) {
      pl.rate = r.to;
      pl.ramp = null;
      plApplyRate();
      if (r.done) r.done();
    }
  }
  plApplyRate();

  if (pl.ui && !reduceMotion) {
    pl.angle = (pl.angle + pl.rate * dt * DISC_DEG_PER_SEC) % 360;
    pl.ui.record.style.transform = 'rotate(' + pl.angle + 'deg)';
  }

  if (pl.ramp || pl.rate > 0) plSchedule(plTick);
  else pl.raf = 0;
}

function plKick() {
  if (pl.raf) return;
  pl.last = performance.now();
  pl.raf = 1;
  plSchedule(plTick);
}

// ---- transport ---------------------------------------------------------
function plStart() {
  if (!pl.tracks.length) return;
  if (pl.pos < 0) plBuildOrder(null), plSelect(0);
  pl.playing = true;
  plRender();
  if (pl.audio.paused) {
    pl.rate = 0;
    plApplyRate();
    pl.audio.play().then(() => plRamp(1, SPIN_UP_MS)).catch(plFail);
  } else {
    plRamp(1, SPIN_UP_MS); // was still slowing down: wind back up
  }
}

function plStop(done) {
  pl.playing = false;
  plRender();
  plRamp(0, SPIN_DOWN_MS, () => {
    pl.audio.pause();
    pl.audio.playbackRate = 1;
    pl.audio.volume = 1;
    if (done) done();
  });
}

function plToggle() {
  if (pl.playing) plStop(); else plStart();
}

// next / previous. dir: +1 or -1. `natural` = the track just ended by itself.
function plStep(dir, natural) {
  if (!pl.tracks.length) return;
  if (pl.pos < 0) { plBuildOrder(null); plSelect(0); return; }

  let next = pl.pos + dir;
  if (next >= pl.order.length) {
    if (!pl.loop) {
      if (natural) {               // playlist finished: stop and rewind to the top
        pl.playing = false;
        pl.ramp = null;
        pl.rate = 0;
        plBuildOrder(null);
        plSelect(0);
        return;
      }
      return;                      // skipping past the end without loop does nothing
    }
    plBuildOrder(null);            // loop: fresh shuffle (or same order) from the top
    next = 0;
  } else if (next < 0) {
    next = pl.loop ? pl.order.length - 1 : 0;
  }

  const go = () => {
    plSelect(next);
    if (pl.playing) {
      pl.rate = 0;
      pl.audio.play().then(() => plRamp(1, SPIN_UP_MS)).catch(plFail);
    }
  };

  if (!natural && pl.playing && !pl.audio.paused) {
    plRamp(0, SKIP_DOWN_MS, () => { pl.audio.pause(); go(); });
  } else {
    go();
  }
}

function plFail() {
  pl.playing = false;
  pl.ramp = null;
  pl.rate = 0;
  plRender('couldn\u2019t play that one :(');
}

// ---- UI ----------------------------------------------------------------
function plTitle(i) {
  const t = pl.tracks[i];
  return t ? t.title : '';
}

function plRender(message) {
  if (!pl.ui) return;
  const ui = pl.ui;
  ui.play.textContent = pl.playing ? '⏸' : '▶';
  ui.play.setAttribute('aria-label', pl.playing ? 'Pause' : 'Play');
  ui.shuffle.setAttribute('aria-pressed', String(pl.shuffle));
  ui.loop.setAttribute('aria-pressed', String(pl.loop));
  ui.record.classList.toggle('spinning', pl.playing);
  if (message) ui.title.textContent = message;
  else if (!pl.tracks.length) ui.title.textContent = 'no tracks found';
  else if (pl.pos < 0) ui.title.textContent = 'press play';
  else ui.title.textContent = plTitle(plCurrentIndex());
}

function plPrettyTitle(file) {
  return file.replace(/^.*\//, '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

function plLoadTracks() {
  return fetch(AUDIO_DIR + 'tracks.json')
    .then((r) => r.json())
    .then((list) => {
      pl.tracks = list.map((item) =>
        typeof item === 'string'
          ? { file: item, title: plPrettyTitle(item) }
          : { file: item.file, title: item.title || plPrettyTitle(item.file) });
      plBuildOrder(null);
      pl.pos = -1; // nothing selected until first play
      plRender();
    })
    .catch((e) => {
      console.error('ERROR FETCHING PLAYLIST "' + AUDIO_DIR + 'tracks.json" !!!', e);
      plRender('no tracks found');
    });
}

// the player fragment is fetched after the page loads, so this is safe to call
// more than once: it only wires things up the first time it finds the buttons.
function initPlayer() {
  const play = document.getElementById('pl-play');
  if (!play || play.dataset.ready) return;
  play.dataset.ready = '1';

  pl.ui = {
    play,
    prev: document.getElementById('pl-prev'),
    next: document.getElementById('pl-next'),
    shuffle: document.getElementById('pl-shuffle'),
    loop: document.getElementById('pl-loop'),
    record: document.getElementById('record'),
    title: document.getElementById('track-title'),
  };

  pl.shuffle = plLoadFlag('shuffle');
  pl.loop = plLoadFlag('loop');

  play.addEventListener('click', plToggle);
  pl.ui.next.addEventListener('click', () => plStep(1, false));
  pl.ui.prev.addEventListener('click', () => {
    // like a CD player: more than 3s in = restart this track, otherwise go back
    if (pl.audio.currentTime > 3) pl.audio.currentTime = 0;
    else plStep(-1, false);
  });
  pl.ui.shuffle.addEventListener('click', () => {
    pl.shuffle = !pl.shuffle;
    plSaveFlag('shuffle', pl.shuffle);
    if (pl.pos >= 0) plBuildOrder(plCurrentIndex()); // keep current track, reorder the rest
    plRender();
  });
  pl.ui.loop.addEventListener('click', () => {
    pl.loop = !pl.loop;
    plSaveFlag('loop', pl.loop);
    plRender();
  });

  if (!pl.ready) {
    pl.ready = true;
    pl.audio.addEventListener('ended', () => plStep(1, true));
    pl.audio.addEventListener('error', () => { if (pl.audio.src) plFail(); });
  }

  plRender();
  plLoadTracks();
}

initPlayer(); // in case /player.html was already injected before this script ran
