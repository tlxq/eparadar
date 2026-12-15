import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';

import { supabase } from '@/lib/supabase';
import { ON_WEB } from '@/lib/platform';

const CONTENT_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function extensionFromUri(uri: string): string {
  const match = /\.([a-zA-Z0-9]+)(?:\?.*)?$/.exec(uri);
  return match ? match[1].toLowerCase() : 'jpg';
}

async function readImage(uri: string) {
  if (ON_WEB) {
    const body = await (await fetch(uri)).blob();
    const ext = EXTENSIONS[body.type] ?? 'jpg';
    return { body, ext, contentType: CONTENT_TYPES[ext] };
  }
  const ext = extensionFromUri(uri);
  const body = decode(await FileSystem.readAsStringAsync(uri, { encoding: 'base64' }));
  return { body, ext, contentType: CONTENT_TYPES[ext] ?? 'image/jpeg' };
}

export async function uploadFile(bucket: string, pathPrefix: string, uri: string): Promise<string> {
  const { body, ext, contentType } = await readImage(uri);
  const path = `${pathPrefix}.${ext}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

async function uploadImage(bucket: string, pathPrefix: string, uri: string): Promise<string> {
  const path = await uploadFile(bucket, pathPrefix, uri);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
}

export function uploadAvatar(userId: string, uri: string): Promise<string> {
  return uploadFile('avatars', `${userId}/avatar-${Date.now()}`, uri);
}

export function uploadCarPhoto(userId: string, uri: string): Promise<string> {
  return uploadImage('car-photos', `${userId}/${Date.now()}`, uri);
}

export function uploadPostImage(userId: string, uri: string): Promise<string> {
  return uploadFile('post-images', `${userId}/${Date.now()}`, uri);
}

export function uploadChatImage(conversationId: string, uri: string): Promise<string> {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return uploadFile('chat-images', `${conversationId}/${unique}`, uri);
}

export function uploadProblemScreenshot(userId: string, uri: string): Promise<string> {
  return uploadFile('problem-screenshots', `${userId}/${Date.now()}`, uri);
}
