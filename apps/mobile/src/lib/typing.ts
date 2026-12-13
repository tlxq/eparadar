import type { RealtimeChannel } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';
import { useTypingStore } from '@/store/typing';

const SEND_INTERVAL_MS = 2000;
const channels = new Map<string, RealtimeChannel>();
const lastSent = new Map<string, number>();

const peers = new Map<string, Map<string, string>>();

type TypingEvent = { userId: string; name: string; stopped: boolean };

export function setTypingPeers(conversationId: string, members: Map<string, string>) {
  peers.set(conversationId, members);
}

export function parseTypingPayload(
  payload: unknown,
  knownPeers: Map<string, string> | undefined,
): TypingEvent | null {
  if (!payload || typeof payload !== 'object' || !knownPeers) return null;
  const { userId, stopped } = payload as { userId?: unknown; stopped?: unknown };
  if (typeof userId !== 'string') return null;
  const name = knownPeers.get(userId);
  if (name === undefined) return null;
  return { userId, name, stopped: stopped === true };
}

export function subscribeTyping(conversationId: string): () => void {
  if (channels.has(conversationId)) return () => undefined;

  const channel = supabase
    .channel(`typing:${conversationId}`, { config: { private: true, broadcast: { self: false } } })
    .on('broadcast', { event: 'typing' }, ({ payload }) => {
      const event = parseTypingPayload(payload, peers.get(conversationId));
      if (!event) return;
      const { userId, name, stopped } = event;
      const store = useTypingStore.getState();
      if (stopped) store.clear(conversationId, userId);
      else store.mark(conversationId, userId, name);
    })
    .subscribe();

  channels.set(conversationId, channel);
  return () => {
    channels.delete(conversationId);
    peers.delete(conversationId);
    supabase.removeChannel(channel);
  };
}

export function sendTyping(conversationId: string, userId: string, name: string) {
  const channel = channels.get(conversationId);
  const now = Date.now();
  if (!channel || now - (lastSent.get(conversationId) ?? 0) < SEND_INTERVAL_MS) return;
  lastSent.set(conversationId, now);
  channel.send({ type: 'broadcast', event: 'typing', payload: { userId, name } });
}

export function sendStoppedTyping(conversationId: string, userId: string, name: string) {
  const channel = channels.get(conversationId);
  lastSent.delete(conversationId);
  channel?.send({
    type: 'broadcast',
    event: 'typing',
    payload: { userId, name, stopped: true },
  });
}
