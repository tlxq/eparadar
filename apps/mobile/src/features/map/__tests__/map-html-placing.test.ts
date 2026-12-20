import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { JSDOM } from 'jsdom';

import { buildMapHtml } from '@/features/map/map-html';

const MAP_HTML = buildMapHtml('dark');

type Handler = (e: unknown) => void;

function loadMapPage() {
  const sent: { type: string; lat?: number; lng?: number; id?: string }[] = [];
  const handlers: Record<string, Handler[]> = {};
  const dom = new JSDOM('<!DOCTYPE html><body><div id="map"></div></body>', {
    runScripts: 'outside-only',
  });
  const { window } = dom;
  const document = window.document;
  const container = document.getElementById('map') as HTMLElement;

  let center = { lng: 0, lat: 0 };
  let zoom = 15;
  const fire = (name: string) => (handlers[name] ?? []).forEach((fn) => fn({}));
  const map: Record<string, unknown> = {
    on: (name: string, fn: Handler) => {
      (handlers[name] ??= []).push(fn);
    },
    getCenter: () => center,
    easeTo: ({ center: [lng, lat] }: { center: [number, number] }) => {
      center = { lng, lat };
      fire('movestart');
      fire('moveend');
    },
    getContainer: () => container,
    unproject: ([x, y]: [number, number]) => ({ lng: x / 10, lat: y / 10 }),
    project: ([lng, lat]: [number, number]) => ({ x: lng * 10, y: lat * 10 }),
    getZoom: () => zoom,
    getPadding: () => ({ top: 0, bottom: 0 }),
  };
  const mapProxy = new Proxy(map, {
    get: (target, key: string) => target[key] ?? (() => undefined),
  });

  class Marker {
    el: HTMLElement;
    ll: unknown;
    constructor(opts?: { element?: HTMLElement }) {
      this.el = opts?.element ?? document.createElement('div');
    }
    setLngLat(ll: unknown) {
      this.ll = ll;
      return this;
    }
    getLngLat() {
      return this.ll;
    }
    addTo() {
      container.appendChild(this.el);
      return this;
    }
    getElement() {
      return this.el;
    }
    remove() {
      this.el.remove();
    }
    on() {
      return this;
    }
  }

  const g = window as unknown as Record<string, unknown>;
  g.maplibregl = {
    Map: function () {
      return mapProxy;
    },
    Marker,
    AttributionControl: function () {},
  };
  g.ReactNativeWebView = { postMessage: (s: string) => sent.push(JSON.parse(s)) };
  g.requestAnimationFrame = () => 0;

  const script = [...MAP_HTML.matchAll(/<script>([\s\S]*?)<\/script>/g)][1][1];
  window.eval(script);

  const post = (msg: object) =>
    window.dispatchEvent(new window.MessageEvent('message', { data: JSON.stringify(msg) }));
  const clickMap = () => (handlers.click ?? []).forEach((fn) => fn({ lngLat: { lng: 0, lat: 0 } }));
  const zoomTo = (next: number) => {
    zoom = next;
    fire('zoom');
  };
  return { sent, post, zoomTo, clickMap, container, window, document };
}

describe('placing a meetup on the map', () => {
  let page: ReturnType<typeof loadMapPage>;
  beforeEach(() => {
    page = loadMapPage();
    page.post({
      type: 'SET_MEETUPS',
      meetups: [
        {
          id: 'm1',
          title: 'Bilträff',
          lat: 1,
          lng: 2,
          interestCount: 0,
          hereNowCount: 0,
        },
      ],
    });
  });
  afterEach(() => page.window.close());

  function tapMeetup() {
    const marker = page.container.querySelector('.mk.meet') as HTMLElement;
    marker.dispatchEvent(
      new page.window.MouseEvent('click', { bubbles: true, clientX: 30, clientY: 40 }),
    );
  }

  it('opens the meetup on a marker tap when not placing', () => {
    tapMeetup();
    expect(page.sent).toContainEqual({ type: 'MEETUP_TAP', id: 'm1' });
  });

  it('moves the pin to a tapped marker instead of opening it', () => {
    page.post({ type: 'START_PLACING' });
    tapMeetup();
    expect(page.sent.map((m) => m.type)).not.toContain('MEETUP_TAP');
    expect(page.sent.at(-1)).toEqual({ type: 'PIN_AT', lat: 4, lng: 3 });
  });

  it('sends where the pin is as soon as placing starts', () => {
    page.post({ type: 'START_PLACING' });
    expect(page.sent).toContainEqual({ type: 'PIN_AT', lat: 0, lng: 0 });
    expect(page.document.body.classList.contains('placing')).toBe(true);
  });

  it('keeps the pin when the map zooms to another level', () => {
    page.post({ type: 'START_PLACING' });
    page.zoomTo(5);
    expect(page.document.body.classList.contains('placing')).toBe(true);
    expect(page.document.body.classList.contains('z-region')).toBe(true);
  });

  it('starts at a given point', () => {
    page.post({ type: 'START_PLACING', lat: 5, lng: 6 });
    expect(page.sent).toContainEqual({ type: 'PIN_AT', lat: 5, lng: 6 });
  });

  it('opens the meetup again after placing is cancelled', () => {
    page.post({ type: 'START_PLACING' });
    page.post({ type: 'CANCEL_PLACING' });
    tapMeetup();
    expect(page.sent).toContainEqual({ type: 'MEETUP_TAP', id: 'm1' });
    expect(page.document.body.classList.contains('placing')).toBe(false);
  });
});

describe('the own pin', () => {
  let page: ReturnType<typeof loadMapPage>;
  const me = {
    lat: 1,
    lng: 2,
    fill: '#333',
    initial: 'T',
    ghost: false,
    updatedAt: Date.now(),
  };
  beforeEach(() => {
    page = loadMapPage();
  });
  afterEach(() => page.window.close());

  const pin = () => page.container.querySelector('.mk.me') as HTMLElement;

  it('is full strength with no ghost badge while sharing', () => {
    page.post({ type: 'SET_ME', me });
    expect(pin().classList.contains('is-ghost')).toBe(false);
    expect(pin().querySelector('.ghost-badge')).toBeNull();
  });

  it('is faded and carries a small ghost while hidden', () => {
    page.post({ type: 'SET_ME', me: { ...me, ghost: true } });
    expect(pin().classList.contains('is-ghost')).toBe(true);
    expect(pin().querySelector('.ghost-badge svg')).not.toBeNull();
  });

  it('drops the badge again when sharing resumes', () => {
    page.post({ type: 'SET_ME', me: { ...me, ghost: true } });
    page.post({ type: 'SET_ME', me });
    expect(pin().querySelector('.ghost-badge')).toBeNull();
  });

  it('has a ring only while its position is fresh', () => {
    page.post({ type: 'SET_ME', me });
    expect(pin().querySelector('.ring.live')).not.toBeNull();
    page.post({ type: 'SET_ME', me: { ...me, updatedAt: Date.now() - 6 * 60_000 } });
    expect(pin().querySelector('.ring')).not.toBeNull();
    expect(pin().querySelector('.ring.live')).toBeNull();
  });

  it('has no ring while hidden', () => {
    page.post({ type: 'SET_ME', me: { ...me, ghost: true } });
    expect(pin().querySelector('.ring.live')).toBeNull();
  });

  it('sends where it was tapped', () => {
    page.post({ type: 'SET_ME', me });
    pin().dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    expect(page.sent).toContainEqual({ type: 'ME_TAP', x: 0, y: 0 });
  });
});

describe('the status sign on a friend pin', () => {
  let page: ReturnType<typeof loadMapPage>;
  const HOUR = 3_600_000;
  const friend = (id: string, extra: object) => ({
    id,
    lat: 10 * Number(id),
    lng: 20 * Number(id),
    fill: '#333',
    initial: 'E',
    label: 'Ella Ek',
    updatedAt: Date.now(),
    status: null,
    statusExpiresAt: null,
    ...extra,
  });
  beforeEach(() => {
    page = loadMapPage();
  });
  afterEach(() => page.window.close());

  const pins = () => Array.from(page.container.querySelectorAll<HTMLElement>('.mk.person'));

  it('shows while the status is active and names it in the label', () => {
    page.post({
      type: 'SET_FRIENDS',
      friends: [friend('1', { status: 'Vid macken', statusExpiresAt: Date.now() + HOUR })],
    });
    expect(pins()[0].querySelector('.lgf-sign .tri')).not.toBeNull();
    expect(pins()[0].getAttribute('aria-label')).toContain('Vid macken');
    expect(pins()[0].querySelector('.status-bubble')).toBeNull();
  });

  it('is hidden without a status and once it has expired', () => {
    page.post({
      type: 'SET_FRIENDS',
      friends: [
        friend('1', {}),
        friend('2', { status: 'Vid macken', statusExpiresAt: Date.now() - 1000 }),
      ],
    });
    expect(pins()).toHaveLength(2);
    pins().forEach((pin) => {
      expect(pin.querySelector('.lgf-sign')).toBeNull();
      expect(pin.getAttribute('aria-label')).not.toContain('status');
    });
  });

  it('sends where the friend was tapped', () => {
    page.post({
      type: 'SET_FRIENDS',
      friends: [friend('1', { status: 'Vid macken', statusExpiresAt: Date.now() + HOUR })],
    });
    pins()[0].dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    expect(page.sent).toContainEqual({ type: 'FRIEND_TAP', id: '1', x: 0, y: 0 });
  });
});

describe('labels on the map', () => {
  let page: ReturnType<typeof loadMapPage>;
  const MIN = 60_000;
  const friend = (id: string, extra: object = {}) => ({
    id,
    lat: 10 * Number(id),
    lng: 20 * Number(id),
    fill: '#333',
    initial: 'E',
    label: `Ella ${id}`,
    updatedAt: Date.now(),
    status: null,
    statusExpiresAt: null,
    ...extra,
  });
  beforeEach(() => {
    page = loadMapPage();
  });
  afterEach(() => page.window.close());

  const pins = () => Array.from(page.container.querySelectorAll<HTMLElement>('.mk.person'));
  const click = (el: HTMLElement) =>
    el.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));

  it('carries no name on a friend pin until it is tapped', () => {
    page.post({ type: 'SET_FRIENDS', friends: [friend('1'), friend('2')] });
    expect(page.container.querySelectorAll('.label')).toHaveLength(0);
    click(pins()[0]);
    const labels = page.container.querySelectorAll('.label');
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent).toBe('Ella 1');
    expect(pins()[0].contains(labels[0])).toBe(true);
  });

  it('moves the name to the next tapped pin and drops it on a tap on the map', () => {
    page.post({ type: 'SET_FRIENDS', friends: [friend('1'), friend('2')] });
    click(pins()[0]);
    click(pins()[1]);
    const labels = page.container.querySelectorAll('.label');
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent).toBe('Ella 2');
    page.clickMap();
    expect(page.container.querySelectorAll('.label')).toHaveLength(0);
  });

  it('carries no title chip on spots, meetups or posts until tapped', () => {
    page.post({
      type: 'SET_MEETUPS',
      meetups: [
        {
          id: 'm1',
          title: 'Bilträff',
          time: '18:00',
          lat: 1,
          lng: 2,
          interestCount: 0,
          hereNowCount: 0,
        },
      ],
    });
    expect(page.container.querySelectorAll('.pill')).toHaveLength(0);
    click(page.container.querySelector('.mk.meet') as HTMLElement);
    const chip = page.container.querySelector('.pill') as HTMLElement;
    expect(chip.textContent).toBe('Bilträff');
  });

  it('keeps a pin at full strength when its plats is 29 minutes old', () => {
    page.post({
      type: 'SET_FRIENDS',
      friends: [friend('1', { updatedAt: Date.now() - 29 * MIN })],
    });
    expect(pins()[0].classList.contains('is-stale')).toBe(false);
  });

  it('dims a pin once its plats is 30 minutes old and says how old on tap', () => {
    page.post({
      type: 'SET_FRIENDS',
      friends: [friend('1', { updatedAt: Date.now() - 180 * MIN })],
    });
    expect(pins()[0].classList.contains('is-stale')).toBe(true);
    click(pins()[0]);
    expect(page.container.querySelector('.label')?.textContent).toBe('Ella 1 · för 3 h sedan');
  });

  it('rings a pin updated 4 minutes ago and drops the ring at 5', () => {
    page.post({ type: 'SET_FRIENDS', friends: [friend('1', { updatedAt: Date.now() - 4 * MIN })] });
    expect(pins()[0].querySelector('.ring.live')).not.toBeNull();
    page.post({ type: 'SET_FRIENDS', friends: [friend('1', { updatedAt: Date.now() - 5 * MIN })] });
    expect(pins()[0].querySelector('.ring.live')).toBeNull();
    expect(pins()[0].querySelector('.ring img, .ring .initials')).not.toBeNull();
  });
});
