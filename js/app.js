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
  $('shoulder').hidden = !details.includes(view.dataset.route);
  $('back').hidden = !view.dataset.up;
  if (view.dataset.up) $('back').href = view.dataset.up;
  scrollTo(0, 0);
  if (view.dataset.route.startsWith('about')) {
    document.querySelectorAll('.portrait').forEach((img) => { img.loading = 'eager'; });
  }
  const item = view.querySelector('.item.active') || view.querySelector('.item');
  if (item) select(item);
  if (moveFocus) (item || $('back')).focus({ preventScroll: true });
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
  wipe.classList.toggle('drop', next.dataset.route === 'socials');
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

// LB / RB, arrow keys and swipes replace the URL, so the phone's back button closes the detail in one press.
function step(by) {
  const i = details.indexOf(current.dataset.route);
  if (i >= 0) location.replace('#/' + details[(i + by + details.length) % details.length]);
}
$('shoulder').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button) step(Number(button.dataset.step));
});

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
  if (e.key === 'Escape' || e.key === 'Backspace') {
    if (current.dataset.up) location.hash = current.dataset.up;
  } else if (e.key === 'm' || e.key === 'M') {
    sound.click();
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
  if (!sound.contains(e.target) && !/^m$/i.test(e.key || '') && !leaving && memory.get() !== 'off') setMusic(true);
};
addEventListener('click', firstGesture);
addEventListener('keydown', firstGesture);

// Stop the music while the tab is in the background.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.pause();
  else if (wanted) music.play().catch(() => {});
});
