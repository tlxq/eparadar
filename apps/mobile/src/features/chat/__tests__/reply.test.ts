import { describe, expect, it } from '@jest/globals';

import {
  canReplyTo,
  isReplyTargetGone,
  quoteName,
  quoteState,
  quoteText,
  replyBarName,
  REPLY_MAX_PULL,
  REPLY_THRESHOLD,
  swipePull,
  toQuote,
} from '@/features/chat/reply';

const base = {
  id: 'm1',
  body: 'Hej där',
  sender_id: 'u2',
  image_path: null,
  post_id: null,
  meetup_id: null,
  reply_to_id: null,
  sender: { display_name: 'Ella' },
};

describe('quoteText', () => {
  it('shows the text of a message', () => {
    expect(quoteText(base)).toBe('Hej där');
  });

  it('names a picture without text', () => {
    expect(quoteText({ ...base, body: '', image_path: 'c1/a.jpg' })).toBe('Bild');
    expect(quoteText({ ...base, body: ' ', localImageUri: 'file:///a.jpg' })).toBe('Bild');
  });

  it('names a shared post and a hang', () => {
    expect(quoteText({ ...base, body: '', post_id: 'p1' })).toBe('Inlägg');
    expect(quoteText({ ...base, body: 'x', meetup_id: 'h1' })).toBe('Häng');
  });
});

describe('quoteName and replyBarName', () => {
  it('says Du for my own message', () => {
    expect(quoteName('me', 'Tom', 'me')).toBe('Du');
    expect(quoteName('u2', 'Ella', 'me')).toBe('Ella');
    expect(quoteName('u2', null, 'me')).not.toBe('');
  });

  it('says who the bar answers', () => {
    expect(replyBarName(base, 'me')).toBe('Svarar Ella');
    expect(replyBarName({ ...base, sender_id: 'me' }, 'me')).toBe('Svarar dig själv');
  });
});

describe('quoteState', () => {
  const quote = toQuote(base);

  it('has no quote for an ordinary message', () => {
    expect(quoteState({ reply_to_id: null, reply: null }, new Set())).toEqual({ kind: 'none' });
  });

  it('is gone when the pointer is set but the original is not readable', () => {
    expect(quoteState({ reply_to_id: 'm1', reply: null }, new Set())).toEqual({ kind: 'gone' });
  });

  it('knows whether the original is loaded', () => {
    expect(quoteState({ reply_to_id: 'm1', reply: quote }, new Set(['m1']))).toEqual({
      kind: 'quote',
      quote,
      loaded: true,
    });
    expect(quoteState({ reply_to_id: 'm1', reply: quote }, new Set())).toMatchObject({
      loaded: false,
    });
  });
});

describe('canReplyTo', () => {
  it('refuses pending and failed messages', () => {
    expect(canReplyTo(base)).toBe(true);
    expect(canReplyTo({ ...base, pending: true })).toBe(false);
    expect(canReplyTo({ ...base, failed: true })).toBe(false);
  });
});

describe('swipePull', () => {
  it('only follows a pull to the left and arms past the threshold', () => {
    expect(swipePull(30)).toEqual({ offset: 0, armed: false });
    expect(swipePull(-REPLY_THRESHOLD + 1).armed).toBe(false);
    expect(swipePull(-REPLY_THRESHOLD).armed).toBe(true);
    expect(swipePull(-500).offset).toBe(-REPLY_MAX_PULL);
  });
});

describe('isReplyTargetGone', () => {
  it('recognises a missing original and a refused pointer', () => {
    expect(isReplyTargetGone({ code: '23503' })).toBe(true);
    expect(isReplyTargetGone({ code: '42501' })).toBe(true);
    expect(isReplyTargetGone({ code: '08006' })).toBe(false);
    expect(isReplyTargetGone(null)).toBe(false);
  });
});
