import { describe, expect, it } from '@jest/globals';

import { onWeb } from '@/lib/web-routes';

describe('onWeb', () => {
  it('lets the bare address send a visitor to log in or sign up', () => {
    expect(onWeb('root', 'index')).toBe(true);
  });

  it('opens the feed, the meetups and the profiles', () => {
    expect(onWeb('tabs', 'feed')).toBe(true);
    expect(onWeb('root', 'meetups/index')).toBe(true);
    expect(onWeb('root', 'meetups/[id]')).toBe(true);
    expect(onWeb('root', 'person/[id]')).toBe(true);
  });

  it('lets a new web account give its name after the code', () => {
    expect(onWeb('root', 'onboarding')).toBe(true);
  });

  it('opens the admin screen so an admin can add new members from the web', () => {
    expect(onWeb('root', 'admin')).toBe(true);
  });

  it('opens Polare so a class mate can accept a request on the web', () => {
    expect(onWeb('tabs', 'friends')).toBe(true);
    expect(onWeb('root', 'friends/add')).toBe(false);
  });

  it('keeps the map, chat and new things in the app', () => {
    for (const name of ['chat', 'karta']) expect(onWeb('tabs', name)).toBe(false);
    for (const name of ['meetups/create', 'meetups/edit', 'post/create', 'chat/[id]'])
      expect(onWeb('root', name)).toBe(false);
  });
});
