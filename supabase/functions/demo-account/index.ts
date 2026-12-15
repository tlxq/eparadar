import '@supabase/functions-js/edge-runtime.d.ts';
import { withSupabase } from '@supabase/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { CARS, type DemoCar } from './cars.ts';

const BIRTH_YEAR = 2000;
const TRIES = 3;
const DOMAIN = '@demo.eparadar.se';
const LIMIT = 60;
const CAP = 60;
const PAGE = 1000;
const TALK_CHAT = 'de000000-0000-4000-c000-000000000001';

function clientIp(req: Request): string | null {
  const cloudflare = req.headers.get('cf-connecting-ip')?.trim();
  if (cloudflare) return cloudflare;
  const hops = req.headers.get('x-forwarded-for')?.split(',') ?? [];
  return hops[hops.length - 1]?.trim() || null;
}

function isOpen(code: unknown): boolean {
  const expected = Deno.env.get('DEMO_CODE');
  const until = Date.parse(Deno.env.get('DEMO_UNTIL') ?? '');
  return !!expected && code === expected && Number.isFinite(until) && Date.now() < until;
}

function randomSecret(bytes: number): string {
  const buffer = crypto.getRandomValues(new Uint8Array(bytes));
  return btoa(String.fromCharCode(...buffer)).replace(/[+/=]/g, '');
}

function usernameFor(car: DemoCar): string {
  const base = car.nickname
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')
    .slice(0, 14);
  const digits = crypto.getRandomValues(new Uint16Array(1))[0] % 10000;
  return `${base}${String(digits).padStart(4, '0')}`;
}

async function createDemoUser(admin: SupabaseClient, car: DemoCar) {
  for (let attempt = 1; ; attempt++) {
    const username = usernameFor(car);
    const email = `demo-${username}${DOMAIN}`;
    const password = randomSecret(24);
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, display_name: car.nickname, birth_year: String(BIRTH_YEAR) },
    });
    if (!error && data.user) return { userId: data.user.id, email, password };
    if (attempt >= TRIES) throw error ?? new Error('no user');
  }
}

async function demoUserIds(admin: SupabaseClient): Promise<string[]> {
  const ids: string[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PAGE });
    if (error) throw error;
    for (const user of data.users) if (user.email?.endsWith(DOMAIN)) ids.push(user.id);
    if (data.users.length < PAGE) return ids;
  }
}

async function signIn(email: string, password: string) {
  const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw error ?? new Error('no session');
  return client;
}

async function giveCar(user: SupabaseClient, userId: string, car: DemoCar): Promise<void> {
  const photo = await Deno.readFile(new URL(`./assets/${car.photo}`, import.meta.url));
  const upload = { contentType: 'image/jpeg', upsert: true };
  const carPath = `${userId}/car.jpg`;
  const avatarPath = `${userId}/avatar.jpg`;
  const [carUpload, avatarUpload] = await Promise.all([
    user.storage.from('car-photos').upload(carPath, photo, upload),
    user.storage.from('avatars').upload(avatarPath, photo, upload),
  ]);
  if (carUpload.error) throw carUpload.error;
  if (avatarUpload.error) throw avatarUpload.error;
  const photoUrl = user.storage.from('car-photos').getPublicUrl(carPath).data.publicUrl;
  const { error: carError } = await user.from('cars').insert({
    owner_id: userId,
    make: car.make,
    model: car.model,
    year: car.year,
    nickname: car.nickname,
    color: car.color,
    photo_url: photoUrl,
  });
  if (carError) throw carError;
  const { error: avatarError } = await user
    .from('profiles')
    .update({ avatar_url: avatarPath })
    .eq('id', userId);
  if (avatarError) throw avatarError;
}

async function befriend(admin: SupabaseClient, userId: string, others: string[]): Promise<void> {
  if (others.length === 0) return;
  const now = new Date().toISOString();
  const { error } = await admin.from('friendships').insert(
    others.map((other) => ({
      requester_id: userId,
      addressee_id: other,
      status: 'accepted',
      responded_at: now,
    })),
  );
  if (error) throw error;
}

async function joinTalkChat(admin: SupabaseClient, userId: string): Promise<void> {
  const { data, error } = await admin.from('conversations').select('id').eq('id', TALK_CHAT).maybeSingle();
  if (error) throw error;
  if (!data) return;
  const { error: joinError } = await admin
    .from('conversation_members')
    .upsert(
      { conversation_id: TALK_CHAT, user_id: userId, role: 'member' },
      { onConflict: 'conversation_id,user_id', ignoreDuplicates: true },
    );
  if (joinError) throw joinError;
}

export default {
  fetch: withSupabase({ auth: 'publishable' }, async (req, ctx) => {
    const admin = ctx.supabaseAdmin;
    const { data: limited, error: limitError } = await admin.rpc('hit_rate_limit', {
      p_scope: 'demo-account',
      p_ip: clientIp(req),
      p_max: LIMIT,
    });
    if (limitError) {
      console.error('demo rate limit failed', limitError.message);
      return Response.json({ error: 'failed' }, { status: 502 });
    }
    if (limited === true) return Response.json({ error: 'rate_limited' }, { status: 429 });

    const { code } = (await req.json().catch(() => ({}))) as { code?: unknown };
    if (!isOpen(code)) return Response.json({ error: 'closed' }, { status: 403 });

    try {
      const others = await demoUserIds(admin);
      if (others.length >= CAP) return Response.json({ error: 'full' }, { status: 403 });

      const car = CARS[Math.floor(Math.random() * CARS.length)];
      const { userId, email, password } = await createDemoUser(admin, car);
      const { error: onboardError } = await admin
        .from('profiles')
        .update({ onboarded_at: new Date().toISOString() })
        .eq('id', userId);
      if (onboardError) throw onboardError;

      await befriend(admin, userId, others);
      await joinTalkChat(admin, userId);
      const client = await signIn(email, password);
      await giveCar(client, userId, car);
      return Response.json({ email, password });
    } catch (error) {
      console.error('demo account failed', error instanceof Error ? error.message : error);
      return Response.json({ error: 'failed' }, { status: 500 });
    }
  }),
};
