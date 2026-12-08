import { Platform } from 'react-native';
import { create } from 'zustand';

import { Captcha } from '@/constants/strings';

export const CAPTCHA_SITE_KEY = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? '';
const CAPTCHA_TIMEOUT_MS = 60_000;

class CaptchaCancelled extends Error {}

export function isCaptchaCancelled(err: unknown) {
  return err instanceof CaptchaCancelled;
}

type Waiter = {
  resolve: (token: string) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
};

type CaptchaState = {
  requestId: number | null;
  interactive: boolean;
};

export const useCaptchaStore = create<CaptchaState>(() => ({
  requestId: null,
  interactive: false,
}));

const waiters = new Map<number, Waiter>();
let nextId = 1;
let queue: Promise<unknown> = Promise.resolve();

function captchaEnabled() {
  return Platform.OS !== 'web' && CAPTCHA_SITE_KEY !== '';
}

function open(): Promise<string> {
  const id = nextId++;
  return new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => failCaptcha(id), CAPTCHA_TIMEOUT_MS);
    waiters.set(id, { resolve, reject, timer });
    useCaptchaStore.setState({ requestId: id, interactive: false });
  });
}

function close(id: number) {
  const waiter = waiters.get(id);
  if (!waiter) return null;
  clearTimeout(waiter.timer);
  waiters.delete(id);
  if (useCaptchaStore.getState().requestId === id) {
    useCaptchaStore.setState({ requestId: null, interactive: false });
  }
  return waiter;
}

export function solveCaptcha(id: number, token: string) {
  close(id)?.resolve(token);
}

export function failCaptcha(id: number) {
  close(id)?.reject(new Error(Captcha.failed));
}

export function cancelCaptcha(id: number) {
  close(id)?.reject(new CaptchaCancelled());
}

export function showCaptcha(id: number, interactive: boolean) {
  if (useCaptchaStore.getState().requestId === id) useCaptchaStore.setState({ interactive });
}

export async function requestCaptchaToken(): Promise<string | undefined> {
  if (!captchaEnabled()) return undefined;
  const turn = queue.then(open);
  queue = turn.catch(() => undefined);
  return turn;
}
