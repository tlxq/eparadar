import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { JSDOM } from 'jsdom';

import { MAP_HTML } from '@/features/map/map-html';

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

  const map: Record<string, unknown> = {
    on: (name: string, fn: Handler) => {
      (handlers[name] ??= []).push(fn);
    },
    getContainer: () => container,
    unproject: ([x, y]: [number, number]) => ({ lng: x / 10, lat: y / 10 }),
    getZoom: () => 15,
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
  return { sent, post, container, window };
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
          title: 'Fika',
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

  it('puts the pin where a marker was tapped instead of opening it', () => {
    page.post({ type: 'START_PLACING' });
    tapMeetup();
    expect(page.sent.map((m) => m.type)).not.toContain('MEETUP_TAP');
    expect(page.sent).toContainEqual({ type: 'DRAFT_PIN_SET', lat: 4, lng: 3 });
  });

  it('keeps the first pin when another marker is tapped', () => {
    page.post({ type: 'START_PLACING' });
    tapMeetup();
    tapMeetup();
    expect(page.sent.filter((m) => m.type === 'DRAFT_PIN_SET')).toHaveLength(1);
    expect(page.sent.map((m) => m.type)).not.toContain('MEETUP_TAP');
  });
});
