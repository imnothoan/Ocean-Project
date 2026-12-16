import { tr } from '../../i18n/messages';

import { action, field, required, type Controller } from './workflow';
import type { Post, Profile } from './data';
import { pickPhotos, publishPost, type Photo } from './media';

export function addPostPhoto(c: Controller, camera: boolean) {
  c.run(async () => {
    const photos: Photo[] = JSON.parse(c.values.postPhotos || '[]');
    if (photos.length >= 4) throw new Error('Tối đa 4 ảnh.');
    const picked = await pickPhotos(camera, 4 - photos.length);
    if (picked.length) c.setValue('postPhotos', JSON.stringify([...photos, ...picked]));
  }, true);
}

export function community(
  c: Controller,
  profile: Profile,
  showPublishedPost: (post: Post, author: Profile) => void,
) {
  const { id, values: v, binding: b } = c;
  const own = profile.display_name || tr(c.user ? 'Community member' : 'Guest');
  if (id === '115:422') {
    b.labels['115:447'] = own;
    b.labels['115:446'] = own[0];
    action(c, ['115:460', '115:461', '115:465'], () => addPostPhoto(c, false));
    action(c, ['115:466', '115:467', '115:471'], () => addPostPhoto(c, true));
    action(c, ['115:502', '115:505'], () =>
      c.run(async () => {
        const post = await publishPost(
          c.user!.id,
          required(c.postDraft.get('body'), 'Nhập nội dung bài viết.'),
          v.topic || 'Beach cleanup',
          c.postDraft.get('location') || '',
          c.postDraft.get('mention') || '',
          JSON.parse(v.postPhotos || '[]'),
          v.postGroup,
        );
        c.postDraft.clear();
        for (const key of ['postPhotos', 'topic', 'postGroup'])
          c.setValue(key, '');
        c.setValue('feedFilter', 'all');
        c.setValue('publishedPostId', post.id);
        showPublishedPost(post, profile);
        if (post.group_id) {
          c.setValue('groupId', post.group_id);
          c.go('119:3037');
        } else {
          c.setValue('postId', '');
          c.go('101:2769');
        }
      }, true),
    );
  }
  if (id === '666:3366') field(c, '666:3387', 'memberSearch', tr('Search members'));
}
