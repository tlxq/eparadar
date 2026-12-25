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
  });

  it('opens adding a polare, a shared polare link and the scan route, so an iPhone user can add from a link', () => {
    for (const name of ['friends/add', 'friends/scan', 'u/[username]'])
      expect(onWeb('root', name)).toBe(true);
  });

  it('opens the map on the web', () => {
    expect(onWeb('tabs', 'karta')).toBe(true);
  });

  it('shows the not-found page for a link that leads nowhere', () => {
    expect(onWeb('root', '+not-found')).toBe(true);
  });

  it('lets a web user put out and edit a häng', () => {
    expect(onWeb('root', 'meetups/create')).toBe(true);
    expect(onWeb('root', 'meetups/edit')).toBe(true);
  });

  it('lets a web user make a post and add a car', () => {
    expect(onWeb('root', 'post/new')).toBe(true);
    expect(onWeb('root', 'cars/new')).toBe(true);
  });

  it('opens every screen the web settings link to', () => {
    for (const name of ['blocked', 'change-password', 'change-email', 'delete-account'])
      expect(onWeb('root', name)).toBe(true);
  });

  it('opens chat on the web, one to one and in groups', () => {
    expect(onWeb('tabs', 'chat')).toBe(true);
    for (const name of ['chat/[id]', 'chat/new', 'group/[id]', 'group/add-members'])
      expect(onWeb('root', name)).toBe(true);
  });
});
