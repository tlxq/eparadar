import type { Message } from '@/features/chat/api';
import { isReplyNotSendable, toQuote } from '@/features/chat/reply';

type DraftInput = {
  id: string;
  conversationId: string;
  senderId: string;
  caption: string;
  uri: string;
  sender: Message['sender'];
  replyTo?: Message | null;
  now?: Date;
};

export function buildImageDraft(input: DraftInput): Message {
  return {
    id: input.id,
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    body: input.caption,
    image_path: null,
    post_id: null,
    meetup_id: null,
    reply_to_id: input.replyTo?.id ?? null,
    reply: input.replyTo ? toQuote(input.replyTo) : null,
    created_at: (input.now ?? new Date()).toISOString(),
    sender: input.sender,
    reactions: [],
    pending: true,
    localImageUri: input.uri,
  };
}

export async function deliverDraft(
  draft: Message,
  deps: {
    upload: (uri: string) => Promise<string>;
    send: (input: {
      id: string;
      conversationId: string;
      senderId: string;
      body: string;
      imagePath: string | null;
      replyToId: string | null;
    }) => Promise<void>;
  },
) {
  const imagePath = draft.localImageUri ? await deps.upload(draft.localImageUri) : null;
  const input = {
    id: draft.id,
    conversationId: draft.conversation_id,
    senderId: draft.sender_id,
    body: draft.body,
    imagePath,
    replyToId: draft.reply_to_id,
  };
  try {
    await deps.send(input);
    return { replyDropped: false };
  } catch (error) {
    if (!input.replyToId || !isReplyNotSendable(error)) throw error;
    await deps.send({ ...input, replyToId: null });
    return { replyDropped: true };
  }
}
