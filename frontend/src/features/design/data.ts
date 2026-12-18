import { api, type Session } from '../../lib/api';

export type Profile = {
  display_name: string;
  handle: string | null;
  bio: string;
  location: string;
  public_ranking?: boolean;
  readonly verified_volunteer?: boolean;
  readonly demo_avatar_path?: string | null;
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
  group_id?: string | null;
  photo_paths?: string[];
};
export type Comment = {
  id: string;
  parent_id?: string | null;
  body: string;
  body_vi?: string | null;
  author_id: string | null;
  created_at: string;
};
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
  const { data, error } = await api.get<Profile | null>('/api/profiles/me');
  if (error) throw error;
  return data ?? emptyProfile;
}

/** Member posts and partner field notes, newest first, built by the API. */
export async function fetchFeed(_session: Session | null, query = ''): Promise<CommunityItem[]> {
  const { data, error } = await api.get<CommunityItem[]>('/api/community/feed' + query);
  if (error) throw error;
  return data;
}
