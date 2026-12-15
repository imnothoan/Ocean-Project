import { edition, tr } from '../../i18n/messages';
import { citedPost } from './postLinks';
import type { CommunityItem } from './data';

export const topics = [
  ['115:473', 'Beach cleanup'],
  ['115:475', 'Wildlife'],
  ['115:477', 'Zero waste'],
  ['115:479', 'Education'],
] as const;

export function postTitle(item: CommunityItem) {
  if (item.article) return edition(item.post.topic, item.article.title_vi);
  return topics.some(([, title]) => title === item.post.topic) ? tr(item.post.topic) : item.post.topic;
}

export function postBody(item: CommunityItem) {
  return item.article ? edition(item.post.body, item.article.body_vi) : citedPost(item.post.body).text;
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return (
    words.length > 1
      ? Array.from(words[0])[0] + Array.from(words[words.length - 1])[0]
      : Array.from(words[0])[0] || '?'
  ).toUpperCase();
}
export function matchesQuery(query: string, ...fields: (string | null | undefined)[]) {
  // Empty searches are the common case on Map, Events and Community.
  if (!query) return fields.some(field => field != null);
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd')
      .replace(/[\u200B-\u200D\uFEFF]/gu, '').replace(/\s+/gu, ' ').trim().toLowerCase();
  const term = normalize(query);
  return fields.some((field) => field != null && normalize(field).includes(term));
}
export function postTags(item: CommunityItem) {
  return [...new Set(item.post.body.match(/#[\p{L}\p{M}\p{N}_]+/gu) || [])];
}
export function commentBody(value: string) {
  const body = value.trim();
  if (!body || [...body].length > 2000) throw new Error('Bình luận cần từ 1 đến 2.000 ký tự.');
  return body;
}

export const reasons = {
  spam: 'Spam or advertising',
  abuse: 'Harassment or abuse',
  unsafe: 'Dangerous content',
  other: 'Other reason',
};
