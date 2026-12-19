import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import type { ProfileSummary } from '@/features/profile/api';
import { t } from '@/i18n';
import { ON_WEB } from '@/lib/platform';
import { supabase } from '@/lib/supabase';
import { showToast } from '@/store/toast';

const LINK_BASE = 'https://www.eparadar.se/u/';
const USERNAME = /^[a-z0-9._]{3,20}$/;
const LINK = /^(?:https?:\/\/(?:www\.)?eparadar\.se\/|eparadar:\/\/)u\/([^/?#]+)\/?(?:[?#].*)?$/i;

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@/, '').toLowerCase();
}

export function isUsername(input: string): boolean {
  return USERNAME.test(input);
}

export function polareLink(username: string): string {
  return `${LINK_BASE}${username}`;
}

export function parsePolareLink(data: string): string | null {
  const match = LINK.exec(data.trim());
  if (!match) return null;
  let raw: string;
  try {
    raw = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  const username = normalizeUsername(raw);
  return isUsername(username) ? username : null;
}

export async function sharePolareLink(username: string): Promise<void> {
  const message = t('addFriend.shareMessage', { url: polareLink(username) });
  if (ON_WEB && typeof navigator !== 'undefined' && !navigator.share) {
    await Clipboard.setStringAsync(message);
    showToast({ message: t('addFriend.linkCopied') });
    return;
  }
  await Share.share({ message });
}

export async function findPolare(username: string): Promise<ProfileSummary | null> {
  const { data, error } = await supabase.rpc('find_polare', { p_username: username });
  if (error) throw error;
  return data?.[0] ?? null;
}
