import type { AccessibilityActionEvent } from 'react-native';

import { t } from '@/i18n';
import { openLink } from '@/lib/open-link';

export type ReplyQuote = {
  id: string;
  body: string;
  sender_id: string;
  image_path: string | null;
  post_id: string | null;
  meetup_id: string | null;
  sender: { display_name: string } | null;
};

type Message = ReplyQuote & {
  reply_to_id: string | null;
  reply?: ReplyQuote | null;
  pending?: boolean;
  failed?: boolean;
  localImageUri?: string;
};

export const REPLY_QUOTE_SELECT =
  'id, body, sender_id, image_path, post_id, meetup_id, sender:profiles!messages_sender_id_fkey(display_name)';

type Quotable = Pick<Message, 'body' | 'image_path' | 'post_id' | 'meetup_id'> & {
  localImageUri?: string;
};

export function quoteText(message: Quotable): string {
  if (message.meetup_id) return t('chat.quoteMeetup');
  const body = message.body.trim();
  if (body) return body;
  if (message.image_path || message.localImageUri) return t('chat.photo');
  if (message.post_id) return t('chat.quotePost');
  return '';
}

export function quoteName(
  senderId: string,
  senderName: string | null | undefined,
  myUserId: string | undefined,
): string {
  if (senderId === myUserId) return t('chat.you');
  return senderName ?? t('words.unknownUser');
}

export function toQuote(message: Message): ReplyQuote {
  return {
    id: message.id,
    body: message.body,
    sender_id: message.sender_id,
    image_path: message.image_path,
    post_id: message.post_id,
    meetup_id: message.meetup_id,
    sender: message.sender ? { display_name: message.sender.display_name } : null,
  };
}

export function quoteLabel(quote: ReplyQuote, myUserId: string | undefined): string {
  const text = quoteText(quote);
  if (quote.sender_id === myUserId) return t('chat.quoteLabelSelf', { text });
  return t('chat.quoteLabel', {
    name: quoteName(quote.sender_id, quote.sender?.display_name, myUserId),
    text,
  });
}

export function replyBarName(message: Message, myUserId: string | undefined): string {
  if (message.sender_id === myUserId) return t('chat.replyingToSelf');
  return t('chat.replyingTo', {
    name: message.sender?.display_name ?? t('words.unknownUser'),
  });
}

export type QuoteState =
  | { kind: 'none' }
  | { kind: 'gone' }
  | { kind: 'unknown' }
  | { kind: 'quote'; quote: ReplyQuote; loaded: boolean };

export function quoteState(
  message: Pick<Message, 'reply_to_id' | 'reply'>,
  loadedIds: ReadonlySet<string>,
): QuoteState {
  if (!message.reply_to_id) return { kind: 'none' };
  if (message.reply === undefined) return { kind: 'unknown' };
  if (!message.reply) return { kind: 'gone' };
  return { kind: 'quote', quote: message.reply, loaded: loadedIds.has(message.reply_to_id) };
}

export function canReplyTo(message: Message): boolean {
  return !message.pending && !message.failed;
}

const REPLY_ACTION = 'reply';

export function replyAccessibility(onReply: (() => void) | undefined, links: string[] = []) {
  if (!onReply && links.length === 0) return {};
  return {
    accessibilityActions: [
      ...(onReply ? [{ name: REPLY_ACTION, label: t('chat.reply') }] : []),
      ...links.map((url) => ({ name: url, label: t('links.open', { url }) })),
    ],
    onAccessibilityAction: (event: AccessibilityActionEvent) => {
      const { actionName } = event.nativeEvent;
      if (actionName === REPLY_ACTION) onReply?.();
      else if (links.includes(actionName)) openLink(actionName);
    },
  };
}

export const REPLY_THRESHOLD = 64;
export const REPLY_MAX_PULL = 88;

export function swipePull(translationX: number) {
  'worklet';
  const offset = Math.max(-REPLY_MAX_PULL, Math.min(0, translationX));
  return { offset, armed: -translationX >= REPLY_THRESHOLD };
}

const FOREIGN_KEY_VIOLATION = '23503';
const POLICY_VIOLATION = '42501';
const COLUMN_NOT_IN_CACHE = 'PGRST204';
const UNDEFINED_COLUMN = '42703';

export function isReplyNotSendable(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === FOREIGN_KEY_VIOLATION ||
    code === POLICY_VIOLATION ||
    code === COLUMN_NOT_IN_CACHE ||
    code === UNDEFINED_COLUMN
  );
}
