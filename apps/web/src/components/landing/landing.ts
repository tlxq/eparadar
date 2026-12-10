type FormMessages = Record<
  'sending' | 'done' | 'empty' | 'bad' | 'slow' | 'many' | 'human' | 'fail',
  string
>;

type Turnstile = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
};

function fadeInOnce() {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('on');
        io.unobserve(entry.target);
      }),
    { rootMargin: '0px 0px -15% 0px' },
  );
  document.querySelectorAll('.fade').forEach((el) => io.observe(el));
}

let turnstileScript: Promise<void> | null = null;

function loadTurnstile() {
  turnstileScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      turnstileScript = null;
      reject(new Error('turnstile'));
    };
    document.head.append(script);
  });
  return turnstileScript;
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
  const holder = form.querySelector('.captcha') as HTMLElement;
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
    loadTurnstile().then(render, onProblem);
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

function startForm(form: HTMLFormElement) {
  const email = form.querySelector('input[name="email"]') as HTMLInputElement;
  const honeypot = form.querySelector('input[name="company"]') as HTMLInputElement;
  const done = form.nextElementSibling as HTMLElement;
  const button = form.querySelector('button') as HTMLButtonElement;
  const label = button.textContent;
  const msg = JSON.parse(form.dataset.msg ?? '{}') as FormMessages;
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
  fadeInOnce();
  document.querySelectorAll<HTMLFormElement>('form.form').forEach(startForm);
  const endEmail = document.querySelector<HTMLInputElement>('#vantelista input[name="email"]');
  document
    .querySelectorAll('a[href="#vantelista"]')
    .forEach((a) =>
      a.addEventListener('click', () => setTimeout(() => endEmail?.focus({ preventScroll: true }))),
    );
}
