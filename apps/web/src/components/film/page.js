import { autoplay, shut } from './ghost.js';
import carsUrl from '../../assets/film/cars.glb.gz?url';
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const film = $('#film'),
  canvas = $('canvas'),
  phone = innerWidth < 800;
const ghost = $('.ghost');
const ctls = $$('.cta, .ghost, .join, .rx');
const sync = () =>
  ctls.forEach((b) => {
    let o = 1;
    for (let e = b; e && o > 0; e = e.parentElement)
      if (e.style.opacity !== '') o *= +e.style.opacity;
    const off =
      o < 0.02 ||
      (b === ghost &&
        shut({
          live: film.classList.contains('live'),
          calm: calm.matches,
          held: film.classList.contains('held'),
        }));
    if (b.inert === off) return;
    b.inert = off;
    if (off && document.activeElement === b) b.blur();
  });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t);

{
  const b = $('.join'),
    n = $('.count');
  b.onclick = () => {
    const k = b.classList.toggle('in') ? 'on' : 'off';
    b.textContent = b.dataset[k];
    n.textContent = n.dataset[k];
  };
}
const status = $('.panel p'),
  you = $('.me b');
let touched = false,
  played = false,
  timer = 0;
const hide = (on) => {
  ghost.setAttribute('aria-pressed', on);
  film.classList.toggle('hidden-me', on);
  const k = on ? 'off' : 'on';
  status.textContent = status.dataset[k];
  you.textContent = you.dataset[k];
  ghost.classList.remove('tap');
  if (!calm.matches) {
    void ghost.offsetWidth;
    ghost.classList.add('tap');
  }
};
const play = () => {
  clearTimeout(timer);
  played = true;
  hide(true);
};
const showGhost = (held) => {
  const act = autoplay({ calm: calm.matches, held, touched, played });
  if (act === 'now') return play();
  if (act === 'wait') {
    if (!timer)
      timer = setTimeout(() => {
        if (autoplay({ calm: false, held: true, touched, played }) !== 'none') play();
      }, 900);
  } else if (!held) {
    clearTimeout(timer);
    timer = 0;
  }
};
ghost.onclick = () => {
  touched = true;
  clearTimeout(timer);
  hide(ghost.getAttribute('aria-pressed') !== 'true');
};
ghost.onanimationend = () => ghost.classList.remove('tap');
showGhost(false);
{
  const g = $('.g'),
    list = $('.g .list'),
    wrap = $('.feedwrap');
  const feed = () => {
    const r = g.getBoundingClientRect(),
      k = clamp(-r.top / (r.height - innerHeight)),
      v = list.parentElement;
    wrap.style.opacity =
      clamp((innerHeight * 0.45 - r.top) / (innerHeight * 0.4)) *
      (1 - clamp((r.bottom - innerHeight * 0.35) / (-innerHeight * 0.3)));
    list.style.transform = `translateY(${(-ease(k) * Math.max(0, list.scrollHeight - v.clientHeight)).toFixed(1)}px)`;
  };
  const h = $('.h'),
    cw = $('.h .feedwrap'),
    ms = $$('.msgs li');
  const chat = () => {
    const r = h.getBoundingClientRect(),
      k = clamp(-r.top / (r.height - innerHeight));
    cw.style.opacity = clamp((innerHeight * 0.45 - r.top) / (innerHeight * 0.4));
    ms.forEach((m, i) => m.classList.toggle('in', calm.matches || k >= i / (ms.length + 1)));
  };
  const both = () => {
    feed();
    chat();
    sync();
  };
  addEventListener('scroll', both, { passive: true });
  addEventListener('resize', both);
  both();
  $$('.rx').forEach(
    (b) =>
      (b.onclick = () => {
        const on = b.getAttribute('aria-pressed') !== 'true',
          n = +b.dataset.n + (on ? 1 : 0);
        b.setAttribute('aria-pressed', on);
        b.lastChild.textContent = n;
        b.setAttribute('aria-label', `${b.dataset.say}, ${n}`);
      }),
  );
}
const net = navigator.connection || {},
  lite =
    net.saveData ||
    /2g/.test(net.effectiveType || '') ||
    matchMedia('(prefers-reduced-data: reduce)').matches;
const shots = $$('.still'),
  live = () => film.classList.contains('live');
const intro = $('.intro'),
  lamp = $('.lamp'),
  night = $('.night'),
  tail = $('.f'),
  logo = $('.big svg'),
  slogan = $('.slogan'),
  crew = $$('.crew, .f .cta'),
  frameEl = $('.phone'),
  stage = $('.stage'),
  dEl = $('.d'),
  mapStill = $('.still.map'),
  abc = $$('.abc'),
  triEl = $('.tri');
const leave = () => {
  if (intro.classList.contains('go') || intro.classList.contains('fade')) return;
  intro.classList.add('fade');
  setTimeout(() => intro.classList.add('gone'), 800);
};
const outGoal = () => clamp((scrollY - tail.offsetTop + innerHeight) / tail.offsetHeight);
const finale = (o, fly, dark = '#0b0f18', shade = 0) => {
  film.classList.toggle('fly', fly);
  $('.e').style.opacity = 1 - clamp((o - 0.01) / 0.08);
  if (fly) {
    night.style.background = dark;
    night.style.opacity = shade;
    abc.forEach((e) => (e.style.opacity = clamp((o - 0.74) / 0.1)));
    slogan.style.opacity = clamp((o - 0.8) / 0.08);
    crew.forEach((e) => (e.style.opacity = clamp((o - 0.88) / 0.08)));
    triEl.style.opacity = clamp((o - 0.76) / 0.07);
  } else {
    night.style.background = '#0b0f18';
    night.style.opacity = o > 0.16 ? 1 : 0;
    for (const e of [...abc, slogan, triEl, ...crew]) e.style.opacity = o > 0.34 ? 1 : 0;
  }
  sync();
};
const slot = () => {
  const w = stage.clientWidth,
    h = stage.clientHeight,
    top = $('header').offsetHeight;
  if (w >= 1000) {
    const b = Math.min(h - top - 40, 820),
      a = b * 0.474;
    return { x: (w - a) / 2, y: top + (h - top - b) / 2, w: a, h: b, wide: 1 };
  }
  const room = h - top - 14 - 112,
    a = Math.min(room * 0.5, w - 56, 400),
    b = Math.min(room, a * 2.12);
  return { x: (w - a) / 2, y: top + 14 + (room - b) / 2, w: a, h: b };
};
const frame = (c) => {
  const f = frameEl.style,
    on = c > 0;
  film.classList.toggle('held', c > 0.6);
  showGhost(c > 0.6);
  dEl.style.opacity =
    clamp((c - 0.85) / 0.15) *
    (1 - clamp((scrollY - $('.e').offsetTop + innerHeight) / (innerHeight * 0.1)));
  sync();
  if (!on) {
    f.visibility = 'hidden';
    f.opacity = 0;
    return;
  }
  const w = stage.clientWidth,
    h = stage.clientHeight,
    q = slot(),
    e = w * 0.09 + 60;
  f.visibility = 'visible';
  f.opacity = clamp(c * 8);
  f.left = mix(-e, q.x, c) + 'px';
  f.top = mix(-e, q.y, c) + 'px';
  f.width = mix(w + 2 * e, q.w, c) + 'px';
  f.height = mix(h + 2 * e, q.h, c) + 'px';
  frameEl.classList.toggle('mini', q.w < 270);
  film.style.setProperty('--pw', q.w + 'px');
};
const seat0 = () => {
  const q = slot(),
    m = mapStill.style,
    k = 5;
  m.left = q.x + k + 'px';
  m.top = q.y + k + 'px';
  m.width = q.w - 2 * k + 'px';
  m.height = q.h - 2 * k + 'px';
};
const say = $('.say'),
  fades = $$('.a>*,.b h2,.c h2,.panel,.meetup,.say');
const turn = () => {
  document.body.classList.toggle('past', scrollY > 12);
  say.classList.toggle('on', scrollY > $('.e').offsetTop + innerHeight * 1.05);
  fades.forEach((e) => {
    const y = e.getBoundingClientRect().top;
    const lo = Math.min(e === say ? 42 : 64, y + scrollY - 60);
    e.style.opacity =
      y > lo + 60 || (e === say && !e.classList.contains('on')) ? '' : clamp((y - lo) / 60);
  });
  sync();
  if (live() && !calm.matches) return;
  finale(outGoal(), false);
  if (live()) return;
  const h = $('.e').offsetTop - innerHeight,
    n = scrollY < h - innerHeight * 1.5 ? 0 : scrollY < h + innerHeight * 0.9 ? 1 : 2;
  seat0();
  frame(n === 1 ? 1 : 0);
  if (scrollY > 40)
    shots.slice(1, n + 2).forEach((e) => {
      if (!e.getAttribute('src')) {
        const w = e.previousElementSibling;
        if (w && w.dataset.srcset) w.srcset = w.dataset.srcset;
        e.src = e.dataset.src;
      }
    });
  shots.forEach((e, i) => e.classList.toggle('on', i === n));
};
addEventListener('scroll', turn, { passive: true });
turn();
canvas.addEventListener('webglcontextlost', () => {
  film.classList.remove('live');
  $('.pins').style.opacity = 0;
  turn();
});
const loader = $('.load'),
  part0 = { lib: 0, cars: 0, build: 0 };
const loaded = (k, v) => {
  part0[k] = v;
  const n = part0.lib * 0.15 + part0.cars * 0.45 + part0.build * 0.4;
  loader.style.setProperty('--n', n);
  lamp.style.setProperty('--n', n);
  loader.setAttribute('aria-valuenow', Math.round(n * 100));
};
const breath = () => new Promise((ok) => setTimeout(ok));
const quiet = () =>
  new Promise((ok) => {
    const go = () =>
      'requestIdleCallback' in window
        ? requestIdleCallback(ok, { timeout: 1200 })
        : setTimeout(ok, 200);
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  });
const webgl = () => {
  try {
    const c = document.createElement('canvas'),
      g = c.getContext('webgl2') || c.getContext('webgl');
    g && g.getExtension('WEBGL_lose_context')?.loseContext();
    return !!g;
  } catch {
    return false;
  }
};
const plain = lite || !webgl();
if (plain || scrollY > innerHeight * 0.5) leave();
document.documentElement.classList.add('run');

const gz = async (r) => {
  const b = new Uint8Array(await r.arrayBuffer());
  return b[0] === 31 && b[1] === 139
    ? new Response(
        new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).arrayBuffer()
    : b.buffer;
};
const fetchCars = () =>
  fetch(carsUrl).then(async (r) => {
    if (!r.ok) throw Error(r.status);
    const R = r.body.getReader(),
      all = [];
    let n = 0;
    for (;;) {
      const { done, value } = await R.read();
      if (done) break;
      all.push(value);
      n += value.length;
      loaded('cars', Math.min(1, n / 503612));
    }
    return gz(new Response(new Blob(all)));
  });
if (!plain)
  (async () => {
    const skip = () => {
        leave();
        loader.classList.add('on');
      },
      late = setTimeout(() => (part0.build < 0.3 ? skip() : 0), 3000),
      later = setTimeout(() => part0.build < 1 && skip(), 4500),
      stop = () => {
        clearTimeout(late);
        clearTimeout(later);
        loader.classList.remove('on');
      };
    await quiet();
    const carFile = fetchCars();
    carFile.catch(() => {});
    try {
      const { start } = await import('./scene.js');
      loaded('lib', 1);
      await start({
        $,
        $$,
        breath,
        calm,
        canvas,
        carFile,
        clamp,
        ease,
        film,
        finale,
        frame,
        intro,
        lamp,
        leave,
        live,
        loaded,
        logo,
        mix,
        night,
        outGoal,
        phone,
        slot,
        stop,
      });
    } catch (e) {
      stop();
      leave();
      console.warn('Showing the still pictures instead', e);
    }
  })();
