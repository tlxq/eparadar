import { describe, expect, it, jest } from '@jest/globals';

jest.mock('expo-router/html', () => ({
  ScrollViewStyleReset: () => null,
  useServerDocumentContext: () => ({
    htmlAttributes: {},
    bodyAttributes: {},
    headNodes: <link rel="icon" href="/favicon.ico" />,
    bodyNodes: <script defer src="/_expo/static/js/web/entry.js" />,
  }),
}));

import Root from '@/app/+html';

const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup: (element: unknown) => string;
}>('react-dom/server');

describe('the web page head', () => {
  const html = renderToStaticMarkup(<Root>{null}</Root>);

  it('is Swedish and has a title', () => {
    expect(html).toContain('<html lang="sv">');
    expect(html).toContain('<title>epaRadar</title>');
  });

  it('keeps the app out of search engines', () => {
    expect(html).toContain('<meta name="robots" content="noindex"/>');
  });

  it('still loads the app: the icon and the scripts Expo adds are kept', () => {
    expect(html).toContain('<link rel="icon" href="/favicon.ico"/>');
    expect(html).toContain('src="/_expo/static/js/web/entry.js"');
  });
});
