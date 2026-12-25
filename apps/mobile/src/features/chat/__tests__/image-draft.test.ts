import { describe, expect, it, jest } from '@jest/globals';

import { buildImageDraft, deliverDraft } from '@/features/chat/image-draft';

const draft = buildImageDraft({
  id: 'm1',
  conversationId: 'c1',
  senderId: 'u1',
  caption: 'Kolla!',
  uri: 'file:///bild.jpg',
  sender: null,
  now: new Date('2026-11-12T10:00:00Z'),
});

type Send = (input: {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  imagePath: string | null;
  replyToId: string | null;
}) => Promise<void>;

describe('buildImageDraft', () => {
  it('is pending and shows the local picture at once', () => {
    expect(draft.pending).toBe(true);
    expect(draft.localImageUri).toBe('file:///bild.jpg');
    expect(draft.image_path).toBeNull();
    expect(draft.body).toBe('Kolla!');
    expect(draft.created_at).toBe('2026-11-12T10:00:00.000Z');
  });
});

describe('deliverDraft', () => {
  it('uploads the picture and sends the message with the same id', async () => {
    const upload = jest.fn<(uri: string) => Promise<string>>().mockResolvedValue('c1/x.jpg');
    const send = jest.fn<Send>().mockResolvedValue(undefined);
    await deliverDraft(draft, { upload, send });
    expect(upload).toHaveBeenCalledWith('file:///bild.jpg');
    expect(send).toHaveBeenCalledWith({
      id: 'm1',
      conversationId: 'c1',
      senderId: 'u1',
      body: 'Kolla!',
      imagePath: 'c1/x.jpg',
      replyToId: null,
    });
  });

  it('does not send when the upload fails', async () => {
    const upload = jest.fn<(uri: string) => Promise<string>>().mockRejectedValue(new Error('nät'));
    const send = jest.fn<Send>();
    await expect(deliverDraft(draft, { upload, send })).rejects.toThrow('nät');
    expect(send).not.toHaveBeenCalled();
  });

  it('sends plain text without uploading', async () => {
    const upload = jest.fn<(uri: string) => Promise<string>>();
    const send = jest.fn<Send>().mockResolvedValue(undefined);
    await deliverDraft({ ...draft, localImageUri: undefined }, { upload, send });
    expect(upload).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ imagePath: null }));
  });

  const reply = {
    id: 'o1',
    conversation_id: 'c1',
    sender_id: 'u2',
    body: 'Hej',
    image_path: null,
    post_id: null,
    meetup_id: null,
    reply_to_id: null,
    created_at: '2026-11-12T09:00:00Z',
    sender: null,
    reactions: [],
  };

  it('sends the reply pointer along', async () => {
    const send = jest.fn<Send>().mockResolvedValue(undefined);
    const replying = buildImageDraft({
      id: 'm2',
      conversationId: 'c1',
      senderId: 'u1',
      caption: '',
      uri: 'file:///b.jpg',
      sender: null,
      replyTo: reply,
    });
    expect(replying.reply_to_id).toBe('o1');
    expect(replying.reply?.id).toBe('o1');
    const result = await deliverDraft(replying, { upload: async () => 'c1/y.jpg', send });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ replyToId: 'o1' }));
    expect(result.replyDropped).toBe(false);
  });

  it.each(['23503', '42501', 'PGRST204', '42703'])(
    'sends a reply as an ordinary message when it cannot be linked (%s)',
    async (code) => {
      const send = jest.fn<Send>().mockRejectedValueOnce({ code }).mockResolvedValueOnce(undefined);
      const failed = { ...draft, localImageUri: undefined, reply_to_id: 'o1' };
      const result = await deliverDraft(failed, {
        upload: jest.fn<(uri: string) => Promise<string>>(),
        send,
      });
      expect(send).toHaveBeenCalledTimes(2);
      expect(send.mock.calls[1][0].replyToId).toBeNull();
      expect(result.replyDropped).toBe(true);
    },
  );

  it('does not drop the reply for other errors', async () => {
    const send = jest.fn<Send>().mockRejectedValue({ code: '08006' });
    const failed = { ...draft, localImageUri: undefined, reply_to_id: 'o1' };
    await expect(
      deliverDraft(failed, { upload: jest.fn<(uri: string) => Promise<string>>(), send }),
    ).rejects.toEqual({
      code: '08006',
    });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('does not retry a plain message that was refused', async () => {
    const send = jest.fn<Send>().mockRejectedValue({ code: '42501' });
    await expect(
      deliverDraft(
        { ...draft, localImageUri: undefined },
        { upload: jest.fn<(uri: string) => Promise<string>>(), send },
      ),
    ).rejects.toEqual({ code: '42501' });
    expect(send).toHaveBeenCalledTimes(1);
  });
});
