const $ = (id) => document.getElementById(id);
const views = [...document.querySelectorAll('.view')];
const details = views.filter((v) => v.classList.contains('detail')).map((v) => v.dataset.route);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let current = views[0];

/* ---------- Screens: the URL hash decides which one is visible ---------- */
const findView = () => {
  const route = location.hash.replace(/^#\/?|\/$/g, '');
  return views.find((v) => v.dataset.route === route) || views[0];
};

function select(item) {
  current.querySelectorAll('.item').forEach((el) => el.classList.toggle('active', el === item));
}

function show(view, moveFocus) {
  current = view;
  views.forEach((v) => { v.hidden = v !== view; });
  $('tabs').hidden = !details.includes(view.dataset.route);
  for (const tab of $('tabs').children) {
    if (tab.hash === '#/' + view.dataset.route) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  scrollTo(0, 0);
  if (view.dataset.route.startsWith('about')) {
    document.querySelectorAll('.portrait').forEach((img) => { img.loading = 'eager'; });
  }
  const item = view.querySelector('.item.active') || view.querySelector('.item');
  if (item) select(item);
  if (moveFocus) (item || view.querySelector('.back')).focus({ preventScroll: true });
}

let swap;
function navigate() {
  const next = findView();
  clearTimeout(swap);
  if (next === current) return;
  const step = details.includes(next.dataset.route) && details.includes(current.dataset.route);
  if (calm.matches || step) return show(next, !step);
  const wipe = $('wipe');
  wipe.classList.remove('run');
  void wipe.offsetWidth; // restart the animation
  wipe.classList.add('run');
  swap = setTimeout(show, 260, next, true);
}
$('wipe').lastElementChild.addEventListener('animationend', () => $('wipe').classList.remove('run'));
addEventListener('hashchange', navigate);
show(findView(), false);

/* ---------- Selection follows the mouse and the keyboard ---------- */
for (const type of ['pointerover', 'focusin']) {
  document.addEventListener(type, (e) => {
    const item = e.target.closest?.('.item');
    if (item && current.contains(item)) select(item);
  });
}

// Tabs, arrow keys and swipes replace the URL, so the phone's back button closes the detail in one press.
function step(by) {
  const i = details.indexOf(current.dataset.route);
  if (i >= 0) location.replace('#/' + details[(i + by + details.length) % details.length]);
}
$('tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('a');
  if (!tab || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  location.replace(tab.hash);
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
  if (e.key === 'Escape' || e.key === 'Backspace') {
    if (current.dataset.up) location.hash = current.dataset.up;
  } else if (by && details.includes(current.dataset.route)) {
    e.preventDefault();
    step(by);
  } else if (by && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    const items = [...current.querySelectorAll('.item')];
    const i = items.findIndex((el) => el.classList.contains('active'));
    items[Math.min(items.length - 1, Math.max(0, i + by))].focus();
  }
});

/* ---------- Swipe left / right on the details ---------- */
let start;
addEventListener('touchstart', (e) => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
addEventListener('touchend', (e) => {
  if (!start) return;
  const dx = e.changedTouches[0].clientX - start.clientX;
  const dy = e.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- Moon calendar: real phase, from Meeus' full moon formula (main terms) ---------- */
const DAY = 864e5;
function fullMoon(n) {
  const k = n + 0.5;
  const sin = (deg) => Math.sin((deg * Math.PI) / 180);
  const m = 2.5534 + 29.1053567 * k;
  const mm = 201.5643 + 385.81693528 * k;
  const f = 160.7108 + 390.67050284 * k;
  const jd = 2451550.09766 + 29.530588861 * k
    - 0.40614 * sin(mm) + 0.17302 * sin(m) + 0.01614 * sin(2 * mm) + 0.01043 * sin(2 * f);
  return (jd - 2440587.5) * DAY;
}

function drawMoon(now = new Date()) {
  const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
  let n = Math.floor((now - Date.UTC(2000, 0, 6)) / DAY / 29.530588861) - 1;
  while (midnight(fullMoon(n)) < midnight(now)) n += 1;
  const days = Math.round((midnight(fullMoon(n)) - midnight(now)) / DAY);

  // 0 and 1 are full moon, 0.5 is new moon
  const last = fullMoon(n) > now ? n - 1 : n;
  const age = (now - fullMoon(last)) / (fullMoon(last + 1) - fullMoon(last));
  const k = -Math.cos(2 * Math.PI * age);
  const waxing = age > 0.5;
  const edge = Number(waxing);
  const inner = Number((k > 0) !== waxing);
  document.querySelector('#moon path').setAttribute('d', `M0-1A1 1 0 0 ${edge} 0 1A${Math.abs(k)} 1 0 0 ${inner} 0-1`);

  $('moon-date').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  $('moon-text').textContent = days === 0 ? 'Full moon tonight' : `Full moon in ${days} day${days === 1 ? '' : 's'}`;
  $('moon').hidden = false;
}
drawMoon();

/* ---------- Background video: skipped for data saver and reduced motion ---------- */
const bg = $('bg');
const playVideo = () => {
  if (calm.matches || navigator.connection?.saveData) bg.pause();
  else bg.play().catch(() => {}); // blocked (e.g. low power mode): the still image stays
};
playVideo();
calm.addEventListener('change', playVideo);
matchMedia('(max-aspect-ratio: 3/4)').addEventListener('change', () => { bg.load(); playVideo(); });

/* ---------- Music: starts on the first tap or key, and remembers being turned off ---------- */
const music = $('music');
const sound = $('sound');
const memory = {
  get: () => { try { return localStorage.getItem('music'); } catch { return null; } },
  set: (v) => { try { localStorage.setItem('music', v); } catch { /* storage blocked */ } },
};
let wanted = false;
music.volume = 0.4;

function setMusic(on) {
  wanted = on;
  if (on) music.play().catch(() => {});
  else music.pause();
}
for (const type of ['play', 'pause']) {
  music.addEventListener(type, () => sound.setAttribute('aria-pressed', String(!music.paused)));
}
sound.addEventListener('click', () => {
  setMusic(music.paused);
  memory.set(wanted ? 'on' : 'off');
});

const firstGesture = (e) => {
  removeEventListener('click', firstGesture);
  removeEventListener('keydown', firstGesture);
  if (bg.paused) playVideo();
  const leaving = e.target.closest?.('a[target=_blank]');
  if (!sound.contains(e.target) && !leaving && memory.get() !== 'off') setMusic(true);
};
addEventListener('click', firstGesture);
addEventListener('keydown', firstGesture);

// Stop the music while the tab is in the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.pause();
  else if (wanted) music.play().catch(() => {});
});
