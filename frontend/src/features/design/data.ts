import { supabase } from '../../lib/supabase';
import type { Session } from '@supabase/supabase-js';

export type Profile = {
  display_name: string;
  handle: string | null;
  bio: string;
  location: string;
  public_ranking?: boolean;
  interests: string[];
};
export const emptyProfile: Profile = {
  display_name: '',
  handle: null,
  bio: '',
  location: '',
  interests: [],
};
export type Post = {
  id: string;
  author_id: string | null;
  body: string;
  topic: string;
  created_at: string;
  location: string;
  mention: string;
  photo_paths?: string[];
};
export type Comment = { id: string; body: string; body_vi?: string | null; author_id: string | null; created_at: string };
export type CommunityItem = {
  post: Post;
  profile: Profile | null;
  publisher?: { id: string; name: string; image_key: string | null };
  article?: {
    source_name: string;
    source_url: string;
    image_key: string;
    title_vi?: string | null;
    body_vi?: string | null;
  };
  likes: number;
  liked: boolean;
  comments: Comment[];
};
export async function fetchProfile(session: Session | null) {
  if (!session) return emptyProfile;
  const { data, error } = await supabase
    .from('ocean_profiles')
    .select('display_name,handle,bio,location,interests,public_ranking')
    .eq('id', session.user.id)
    .maybeSingle();
  if (error) throw error;
  return (data as Profile | null) ?? emptyProfile;
}
async function fetchMemberPosts(session: Session | null) {
  const posts = await supabase
    .from('community_posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  if (posts.error) throw posts.error;
  const rows: Post[] = posts.data ?? [];
  if (!rows.length) return [];
  const ids = rows.map((row) => row.id);
  const [profiles, likes, comments] = await Promise.all([
    supabase
      .from('ocean_profiles')
      .select('id,display_name,handle,bio,location,interests')
      .in('id', [...new Set(rows.flatMap((p) => p.author_id ? [p.author_id] : []))]),
    supabase.from('post_likes').select('user_id,post_id').in('post_id', ids),
    supabase
      .from('post_comments')
      .select('id,body,author_id,created_at,post_id')
      .in('post_id', ids)
      .order('created_at', { ascending: false }),
  ]);
  for (const result of [profiles, likes, comments]) if (result.error) throw result.error;
  return rows.map(
    (post) =>
      ({
        post,
        profile: profiles.data?.find((p) => p.id === post.author_id) ?? null,
        likes: likes.data?.filter((x) => x.post_id === post.id).length ?? 0,
        liked: !!likes.data?.some((x) => x.post_id === post.id && x.user_id === session?.user.id),
        comments: comments.data?.filter((x) => x.post_id === post.id) ?? [],
      }) as CommunityItem,
  );
}

type NoteRow = {
  id: string;
  title_vi: string | null;
  body_vi: string | null;
  title: string;
  body: string;
  created_at: string;
  source_name: string;
  source_url: string;
  image_key: string;
  publisher: NonNullable<CommunityItem['publisher']>;
  replies: Comment[];
  reactions: { user_id: string }[];
};

async function fetchGroupNotes(userId?: string): Promise<CommunityItem[]> {
  const { data, error } = await supabase.from('community_field_notes')
    .select('id,title,body,title_vi,body_vi,created_at,source_name,source_url,image_key,' +
      'publisher:community_groups(id,name,image_key),replies:field_note_comments(id,body,body_vi,author_id,created_at),' +
      'reactions:field_note_likes(user_id)')
    .order('created_at', { ascending: false })
    .order('created_at', { referencedTable: 'replies', ascending: false })
    .limit(30);
  if (error) throw error;
  return ((data ?? []) as unknown as NoteRow[]).map(note => ({
    post: {
      id: note.id, author_id: null, body: note.body, topic: note.title,
      created_at: note.created_at, location: '', mention: '',
    },
    publisher: note.publisher,
    article: {
      source_name: note.source_name, source_url: note.source_url, image_key: note.image_key,
      title_vi: note.title_vi, body_vi: note.body_vi,
    },
    profile: null,
    likes: note.reactions.length,
    liked: note.reactions.some(reaction => reaction.user_id === userId),
    comments: note.replies,
  }));
}

export async function fetchFeed(session: Session | null): Promise<CommunityItem[]> {
  const [members, groups] = await Promise.all([fetchMemberPosts(session), fetchGroupNotes(session?.user.id)]);
  return [...members, ...groups].sort((a, b) =>
    b.post.created_at.localeCompare(a.post.created_at) || a.post.id.localeCompare(b.post.id));
}
