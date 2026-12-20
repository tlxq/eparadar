import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from '@jest/globals';

import { withWebBridge } from '@/features/map/components/map-frame.web';
import { buildMapHtml } from '@/features/map/map-html';

const vercel = JSON.parse(readFileSync(path.join(__dirname, '../../../../vercel.json'), 'utf8'));
const csp: string = vercel.headers[0].headers.find(
  (h: { key: string }) => h.key === 'Content-Security-Policy',
).value;

const directive = (name: string) =>
  csp
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `)) ?? '';

const scriptHashes = (html: string) =>
  [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, body]) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`,
  );

describe('withWebBridge', () => {
  it('gives the map page a bridge to the web page before any map script runs', () => {
    const html = withWebBridge(buildMapHtml('dark'));
    const bridge = html.indexOf('window.ReactNativeWebView={postMessage');
    expect(bridge).toBeGreaterThan(html.indexOf('<head>'));
    expect(bridge).toBeLessThan(html.indexOf('<script', html.indexOf('</script>', bridge)));
    expect(html).toContain('window.parent.postMessage(d,"*")');
  });

  it('keeps the map talking through the bridge', () => {
    expect(buildMapHtml('light')).toContain('window.ReactNativeWebView.postMessage(');
  });
});

describe('the web app CSP lets the map frame run', () => {
  it.each(['dark', 'light'] as const)('allows every script of the %s map', (scheme) => {
    const missing = scriptHashes(withWebBridge(buildMapHtml(scheme))).filter(
      (hash) => !directive('script-src').includes(hash),
    );
    expect(missing).toEqual([]);
  });

  it('keeps the router script of every web page allowed', () => {
    const [hydrate] = scriptHashes('<script>globalThis.__EXPO_ROUTER_HYDRATE__=true;</script>');
    expect(directive('script-src')).toContain(hydrate);
  });

  it('lets the map fetch tiles and start its workers', () => {
    expect(directive('connect-src')).toContain('https://tiles.openfreemap.org');
    expect(directive('connect-src')).toContain('blob:');
    expect(directive('worker-src')).toContain('blob:');
    expect(directive('worker-src')).toContain('data:');
  });
});
