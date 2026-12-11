type Rgb = [number, number, number];

const hex = (value: string): Rgb => {
  const n = parseInt(value.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const mix = (a: Rgb, b: Rgb, t: number) =>
  `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

function startSky(root: HTMLElement) {
  const stops = [...document.querySelectorAll<HTMLElement>('[data-sky]')].map((el) => ({
    el,
    rgb: hex(el.dataset.sky ?? '#000000'),
  }));
  if (!stops.length) return;

  return () => {
    const mid = innerHeight / 2;
    const max = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--p', String(max > 0 ? Math.min(1, scrollY / max) : 0));

    const centers = stops.map(({ el }) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    let i = centers.findIndex((c) => c > mid);
    if (i === -1) i = stops.length;
    const last = stops.length - 1;
    const color =
      i === 0 || i > last
        ? mix(stops[Math.min(i, last)].rgb, stops[0].rgb, 0)
        : mix(
            stops[i - 1].rgb,
            stops[i].rgb,
            (mid - centers[i - 1]) / (centers[i] - centers[i - 1]),
          );
    root.style.setProperty('--sky', color);
  };
}

function startHeader(header: HTMLElement) {
  const heroCta = document.getElementById('hero-cta');
  const hero = document.getElementById('top');
  const btn = header.querySelector<HTMLAnchorElement>('.btn');
  if (heroCta && btn) {
    new IntersectionObserver(([entry]) => {
      const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
      header.classList.toggle('cta', show);
      btn.tabIndex = show ? 0 : -1;
    }).observe(heroCta);
  }
  if (hero) {
    new IntersectionObserver(
      ([entry]) => header.classList.toggle('solid', entry.intersectionRatio < 0.85),
      { threshold: [0, 0.85, 1] },
    ).observe(hero);
  }
}

function startMenu(header: HTMLElement) {
  const chip = header.querySelector<HTMLButtonElement>('.chip');
  const nav = header.querySelector<HTMLElement>('nav');
  if (!chip || !nav) return;
  const cur = chip.querySelector<HTMLElement>('.cur');
  const count = chip.querySelector<HTMLElement>('.n');
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  const sections = links
    .map((a) => document.getElementById(a.hash.slice(1)))
    .filter((el): el is HTMLElement => !!el);
  const explore = chip.dataset.explore ?? '';
  let current = -1;

  const show = (index: number) => {
    if (index === current) return;
    current = index;
    links.forEach((a, i) =>
      i === index ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'),
    );
    if (cur) {
      cur.textContent = index < 0 ? explore : (links[index].lastChild?.textContent ?? '').trim();
      cur.classList.remove('swap');
      void cur.offsetWidth;
      cur.classList.add('swap');
    }
    if (count) count.textContent = index < 0 ? '' : `${index + 1}/${links.length}`;
  };

  const open = (focus: boolean) => {
    nav.classList.add('open');
    chip.setAttribute('aria-expanded', 'true');
    links.forEach((a) => (a.tabIndex = 0));
    if (focus) (links[current] ?? links[0]).focus();
  };

  const close = (refocus: boolean) => {
    if (!nav.classList.contains('open')) return;
    nav.classList.remove('open');
    chip.setAttribute('aria-expanded', 'false');
    links.forEach((a) => (a.tabIndex = -1));
    if (refocus) chip.focus();
  };

  chip.addEventListener('click', () =>
    nav.classList.contains('open') ? close(false) : open(chip.matches(':focus-visible')),
  );
  links.forEach((a) => a.addEventListener('click', () => close(false)));
  nav.addEventListener('keydown', (e) => {
    const at = links.indexOf(document.activeElement as HTMLAnchorElement);
    const go = (i: number) => {
      e.preventDefault();
      links[(i + links.length) % links.length].focus();
    };
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(links.length - 1);
  });
  header.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close(true);
    if (e.key === 'ArrowDown' && document.activeElement === chip) {
      e.preventDefault();
      open(true);
    }
  });
  header.addEventListener('focusout', (e) => {
    if (!header.contains(e.relatedTarget as Node | null)) close(false);
  });
  document.addEventListener('click', (e) => {
    if (!header.contains(e.target as Node)) close(false);
  });

  return () => {
    const line = innerHeight * 0.4;
    let index = -1;
    sections.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) index = i;
    });
    show(index);
  };
}

export function startLanding() {
  const root = document.querySelector<HTMLElement>('.lp');
  const header = document.querySelector<HTMLElement>('.lp header.top');
  if (!root || !header) return;
  document.documentElement.style.scrollPaddingTop = '72px';

  const sky = startSky(root);
  startHeader(header);
  const menu = startMenu(header);

  let queued = false;
  const update = () => {
    queued = false;
    sky?.();
    menu?.();
  };
  const queue = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
}
