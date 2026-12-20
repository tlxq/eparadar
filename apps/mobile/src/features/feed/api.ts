import { t } from '@/i18n';
import type { Car } from '@/features/cars/api';
import {
  type ProfileSummary,
  PROFILE_CARD,
  PROFILE_CARD_NO_USERNAME,
} from '@/features/profile/api';
import type { DbRow } from '@/lib/db-types';
import { deleteOwnRow } from '@/lib/delete-own';
import { signedUrls } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

export async function addPostReaction(postId: string, userId: string, emoji: string) {
  const { error } = await supabase
    .from('post_reactions')
    .insert({ post_id: postId, user_id: userId, emoji });
  if (error && error.code !== '23505') throw error;
}

export async function removePostReaction(postId: string, userId: string, emoji: string) {
  const { error } = await supabase
    .from('post_reactions')
    .delete()
    .eq('post_id', postId)
    .eq('user_id', userId)
    .eq('emoji', emoji);
  if (error) throw error;
}

export async function dropPostOnMap(input: {
  postId: string;
  authorId: string;
  lat: number;
  lng: number;
}) {
  const { error } = await supabase.from('post_places').insert({
    post_id: input.postId,
    author_id: input.authorId,
    lat: input.lat,
    lng: input.lng,
  });
  if (error) throw error;
}

export type MapPost = {
  post_id: string;
  lat: number;
  lng: number;
  expires_at: string;
  image_url: string | null;
  image_signed_url?: string | null;
  author: Pick<ProfileSummary, 'id' | 'display_name' | 'avatar_url'> | null;
};

export async function fetchMapPosts(): Promise<MapPost[]> {
  const { data, error } = await supabase
    .from('post_places')
    .select(
      `post_id, lat, lng, expires_at, post:posts!inner(image_url, author:profiles!posts_author_id_fkey(${PROFILE_CARD_NO_USERNAME}))`,
    )
    .gt('expires_at', new Date().toISOString());
  if (error) throw error;
  const rows = (data ?? []).map((row) => {
    const post = row.post as unknown as {
      image_url: string | null;
      author: MapPost['author'];
    };
    return {
      post_id: row.post_id,
      lat: row.lat,
      lng: row.lng,
      expires_at: row.expires_at,
      image_url: post.image_url,
      author: post.author,
    };
  });
  return signPostImages(rows);
}

export async function sharePostToChat(input: {
  conversationId: string;
  senderId: string;
  postId: string;
}) {
  const { error } = await supabase.from('messages').insert({
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    body: '',
    post_id: input.postId,
  });
  if (error) throw error;
}

export type PostReaction = {
  user_id: string;
  emoji: string;
  profile: Pick<DbRow<'profiles'>, 'id' | 'display_name' | 'avatar_url'> | null;
};

export type PostPlace = Pick<DbRow<'post_places'>, 'lat' | 'lng' | 'expires_at'>;

export type Post = DbRow<'posts'> & {
  image_signed_url?: string | null;
  author: ProfileSummary | null;
  car: Pick<Car, 'id' | 'make' | 'model' | 'nickname' | 'photo_url'> | null;
  reactions: PostReaction[];
  place: PostPlace | null;
  comments: { count: number }[];
};

const POST_SELECT =
  `*, author:profiles!posts_author_id_fkey(${PROFILE_CARD}), car:cars(id, make, model, nickname, photo_url), reactions:post_reactions(user_id, emoji, profile:profiles!post_reactions_user_id_fkey(${PROFILE_CARD_NO_USERNAME})), place:post_places(lat, lng, expires_at), comments:post_comments(count)` as const;

export const POSTS_PAGE_SIZE = 20;

export async function fetchPosts(page = 0, authorId?: string, carId?: string): Promise<Post[]> {
  const from = page * POSTS_PAGE_SIZE;
  let query = supabase
    .from('posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .range(from, from + POSTS_PAGE_SIZE - 1);
  if (authorId) query = query.eq('author_id', authorId);
  if (carId) query = query.eq('car_id', carId);
  const { data, error } = await query;
  if (error) throw error;
  return signPostImages((data ?? []) as unknown as Post[]);
}

export async function fetchPost(postId: string): Promise<Post | null> {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SELECT)
    .eq('id', postId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const [post] = await signPostImages([data as unknown as Post]);
  return post;
}

async function signPostImages<T extends { image_url: string | null }>(
  posts: T[],
): Promise<(T & { image_signed_url?: string | null })[]> {
  const paths = posts.map((post) => post.image_url).filter((path): path is string => !!path);
  if (paths.length === 0) return posts;
  const byPath = await signedUrls('post-images', paths);
  return posts.map((post) => ({
    ...post,
    image_signed_url: post.image_url ? (byPath.get(post.image_url) ?? null) : null,
  }));
}

export async function countMyPosts(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('author_id', userId);
  if (error) throw error;
  return count ?? 0;
}

export async function createPost(input: {
  body: string;
  carId: string | null;
  imageUrl?: string | null;
}): Promise<string> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const authorId = userData.user?.id;
  if (!authorId) throw new Error(t('postActions.notLoggedIn'));

  const { data, error } = await supabase
    .from('posts')
    .insert({
      author_id: authorId,
      car_id: input.carId,
      body: input.body || null,
      image_url: input.imageUrl ?? null,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function updatePostBody(postId: string, body: string | null): Promise<void> {
  const { data, error } = await supabase
    .from('posts')
    .update({ body })
    .eq('id', postId)
    .select('id');
  if (error) throw error;
  if (!data?.length) throw new Error(t('errors.deleteOwn'));
}

export async function deletePost(post: Pick<Post, 'id' | 'image_url'>): Promise<void> {
  await deleteOwnRow('posts', post.id);
  if (post.image_url) await supabase.storage.from('post-images').remove([post.image_url]);
}

export const MAX_COMMENT_LENGTH = 500;

export type PostComment = Pick<
  DbRow<'post_comments'>,
  'id' | 'post_id' | 'author_id' | 'body' | 'created_at'
> & {
  author: ProfileSummary | null;
};

export function commentCount(post: Pick<Post, 'comments'>) {
  return post.comments?.[0]?.count ?? 0;
}

export async function fetchComments(postId: string): Promise<PostComment[]> {
  const { data, error } = await supabase
    .from('post_comments')
    .select(
      `id, post_id, author_id, body, created_at, author:profiles!post_comments_author_id_fkey(${PROFILE_CARD})`,
    )
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as PostComment[];
}

export async function addComment(input: { postId: string; authorId: string; body: string }) {
  const { error } = await supabase
    .from('post_comments')
    .insert({ post_id: input.postId, author_id: input.authorId, body: input.body.trim() });
  if (error) throw error;
}

export async function deleteComment(commentId: string) {
  const { error } = await supabase.from('post_comments').delete().eq('id', commentId);
  if (error) throw error;
}
