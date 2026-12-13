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
  const zoomTo = (next: number) => {
    zoom = next;
    fire('zoom');
  };
  return { sent, post, zoomTo, container, window, document };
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
          time: '18:00',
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
  const me = { lat: 1, lng: 2, ring: '#ff8a3d', fill: '#333', initial: 'T', ghost: false };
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

  it('sends where it was tapped', () => {
    page.post({ type: 'SET_ME', me });
    pin().dispatchEvent(new page.window.MouseEvent('click', { bubbles: true }));
    expect(page.sent).toContainEqual({ type: 'ME_TAP', x: 0, y: 0 });
  });
});
