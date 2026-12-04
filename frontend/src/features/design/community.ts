import { tr } from '../../i18n/messages';
import { createElement } from 'react';
import { PhotoSelection } from './CommunityContent';
import { action, field, required, type Controller } from './workflow';
import type { Post, Profile } from './data';
import { pickPhoto, publishPost, type Photo } from './media';

export function addPostPhoto(c: Controller, camera: boolean) {
  c.run(async () => {
    const photos: Photo[] = JSON.parse(c.values.postPhotos || '[]');
    if (photos.length >= 4) throw new Error('Tối đa 4 ảnh.');
    const picked = await pickPhoto(camera);
    if (picked) c.setValue('postPhotos', JSON.stringify([...photos, picked]));
  }, true);
}

export function community(c: Controller, profile: Profile, showPublishedPost: (post: Post, author: Profile) => void) {
  const { id, values: v, binding: b } = c;
  const own = profile.display_name || tr(c.user ? 'Community member' : 'Guest');
  if (id === '115:422') {
    const photos: Photo[] = JSON.parse(v.postPhotos || '[]');
    b.labels['115:447'] = own;
    b.labels['115:446'] = own[0];
    b.labels['115:455'] = tr('{length}/4 photos', { length: photos.length });
    if (photos.length) b.replacements['115:459'] = createElement(PhotoSelection);
    else b.hidden.add('115:459');
    b.hidden.add('115:452');
    field(c, '115:451', 'postBody', tr('What would you like to share?'), { multiline: true });
    field(c, '115:486', 'postLocation', tr('Add a location'));
    field(c, '115:494', 'mention', tr('Mention your cleanup team'));
    action(c, ['115:460', '115:461', '115:465'], () => addPostPhoto(c, false));
    action(c, ['115:466', '115:467', '115:471'], () => addPostPhoto(c, true));
    action(c, ['115:502', '115:505'], () =>
      c.run(async () => {
        const post = await publishPost(
          c.user!.id,
          required(v.postBody, 'Nhập nội dung bài viết.'),
          v.topic || 'Beach cleanup',
          v.postLocation || '',
          v.mention || '',
          photos,
        );
        for (const key of ['postBody', 'postPhotos', 'postLocation', 'mention', 'postId', 'topic'])
          c.setValue(key, '');
        c.setValue('feedFilter', 'all');
        c.setValue('publishedPostId', post.id);
        showPublishedPost(post, profile);
        c.go('101:2769');
      }, true),
    );
  }
  if (id === '666:2965') {
    field(c, '666:2990', 'search', tr('Search posts, groups or people'));
    action(c, ['666:2968'], c.back);
  }
  if (id === '105:2895') action(c, ['105:2898'], c.back);
  if (id === '666:4125') action(c, ['666:4128'], c.back);
  if (id === '666:3366') field(c, '666:3387', 'memberSearch', tr('Search members'));
  if (id === '115:2686') field(c, '115:2700', 'groupSearch', tr('Search groups or causes'));
  if (id === '119:3037' || id === '666:3366')
    action(c, [id === '119:3037' ? '119:3040' : '666:3369'], c.back);
}
