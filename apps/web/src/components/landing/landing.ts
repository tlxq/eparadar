type FormMessages = Record<
  'sending' | 'done' | 'empty' | 'bad' | 'slow' | 'many' | 'human' | 'fail',
  string
>;

type Turnstile = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
};

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

function watchSections() {
  const stage = byId('stage');
  const bar = byId('mbar');
  const stageImgs = [...stage.querySelectorAll<HTMLImageElement>('[data-screen-img]')];
  const sections = [...document.querySelectorAll<HTMLElement>('.sec')];
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const section = entry.target as HTMLElement;
        section.classList.add('on');
        bar.classList.toggle('hide', section.id === 's7');
        const n = Number(section.dataset.screen);
        stage.classList.toggle('off', n < 0);
        if (n >= 0) stageImgs.forEach((img, k) => img.classList.toggle('on', k === n));
      }),
    { rootMargin: '-45% 0px -45% 0px' },
  );
  sections.forEach((s) => io.observe(s));
  requestAnimationFrame(() => sections[0].classList.add('on'));
}

function hideNavOnScrollDown() {
  const nav = document.querySelector<HTMLElement>('.nav');
  if (!nav) return;
  let lastY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (Math.abs(y - lastY) < 6) return;
      nav.classList.toggle('away', y > lastY && y > 80);
      lastY = y;
    },
    { passive: true },
  );
}

function startCaptcha(
  form: HTMLFormElement,
  onProblem: () => void,
  onChallenge: (open: boolean) => void,
) {
  let token = '';
  let widget = '';
  let waiting: (() => void) | null = null;
  let timer = 0;
  const holder = byId('captcha');
  const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
  const restart = () => {
    token = '';
    holder.classList.remove('open');
    onChallenge(false);
    if (widget) turnstile()?.reset(widget);
  };
  const fail = () => {
    restart();
    waiting?.();
    onProblem();
    return true;
  };
  const render = () => {
    const api = turnstile();
    if (!api || widget) return;
    widget = api.render(holder, {
      sitekey: form.dataset.sitekey,
      appearance: 'interaction-only',
      language: document.documentElement.lang || 'sv',
      callback: (value: string) => {
        token = value;
        holder.classList.remove('open');
        onChallenge(false);
        waiting?.();
      },
      'expired-callback': restart,
      'timeout-callback': fail,
      'error-callback': fail,
      'before-interactive-callback': () => {
        holder.classList.add('open');
        onChallenge(true);
        holder.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
      'after-interactive-callback': () => {
        holder.classList.remove('open');
        onChallenge(false);
      },
    });
  };
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = render;
    script.onerror = onProblem;
    document.head.append(script);
  };
  form.addEventListener('focusin', load, { once: true });
  form.addEventListener('pointerdown', load, { once: true });
  return {
    async take() {
      load();
      if (!token)
        await new Promise<void>((resolve) => {
          waiting = resolve;
          timer = window.setTimeout(resolve, 60000);
        });
      window.clearTimeout(timer);
      waiting = null;
      const value = token;
      restart();
      return value;
    },
  };
}

function startForm() {
  const form = byId<HTMLFormElement>('form');
  const email = byId<HTMLInputElement>('email');
  const honeypot = byId<HTMLInputElement>('company');
  const done = byId('done');
  const button = form.querySelector('button') as HTMLButtonElement;
  const label = button.textContent;
  const msg = JSON.parse(form.dataset.msg ?? '{}') as FormMessages;
  document
    .querySelectorAll<HTMLAnchorElement>('a[href="#s7"]')
    .forEach((a) =>
      a.addEventListener('click', () => setTimeout(() => email.focus({ preventScroll: true }))),
    );
  let sending = false;
  const captcha = startCaptcha(
    form,
    () => {
      if (!sending) done.textContent = msg.human;
    },
    (open) => {
      if (sending) button.textContent = open ? label : msg.sending;
    },
  );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending || honeypot.value) return;
    const value = email.value.trim();
    if (!value) return void (done.textContent = msg.empty);
    if (!/.+@.+\..+/.test(value)) return void (done.textContent = msg.bad);

    sending = true;
    button.disabled = true;
    button.textContent = msg.sending;
    done.textContent = '';
    try {
      const token = await captcha.take();
      if (!token) return void (done.textContent = msg.human);
      const res = await fetch(form.dataset.endpoint ?? '', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value, token }),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        form.hidden = true;
        done.textContent = msg.done;
        done.focus();
        return;
      }
      done.textContent =
        res.status === 400
          ? msg.bad
          : res.status === 403
            ? msg.human
            : res.status === 429
              ? msg.many
              : msg.fail;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      done.textContent = name === 'TimeoutError' || name === 'AbortError' ? msg.slow : msg.fail;
    } finally {
      sending = false;
      button.disabled = false;
      button.textContent = label;
    }
  });
}

export function startLanding() {
  document.documentElement.classList.add('js-ready');
  watchSections();
  hideNavOnScrollDown();
  startForm();
}
