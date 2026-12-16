import { tr } from '../../i18n/messages';
import { api, auth } from '../../lib/api';
import { uploadPhoto, pickPhoto, type Photo } from './media';
import type { ProjectData } from './useProjectData';
import type { Profile } from './data';
import { action, field, required, type Controller } from './workflow';
import { openPhoto, storage } from '../../lib/storage';

export const guideNames: Record<string, string> = {
  '269:124': 'Plastic bottle',
  '274:297': 'Green sea turtle',
  '682:5569': '5 easy ways to cut single-use plastic',
};

export function account(c: Controller, data: ProjectData, signIn: () => void,
  applyProfile: (profile: Profile, avatarUrl?: string) => void) {
  const { id, values: v, binding: b, user } = c;
  const profile = data.profile;
  const name = profile.display_name || tr(user ? 'Community member' : 'Guest');
  if (id === '666:3592') {
    b.labels['666:3898'] = name;
    if (!user) {
      b.labels['666:3961'] = tr('Sign in or create an account');
      action(c, ['666:3961'], signIn);
    }
    if (user?.app_metadata?.role !== 'admin') b.hidden.add('737:908');
  }
  if (id !== '666:4366' || !user) return;
  action(c, ['signOut'], () => c.run(async () => {
    const { error } = await auth.signOut();
    if (error) throw error;
  }, true));
  const cols = { name: 'display_name', handle: 'handle', place: 'location', bio: 'bio' } as const;
  const fields = [
    ['666:4384', 'name', 'Full name'],
    ['666:4387', 'handle', 'Username'],
    ['666:4392', 'place', 'Location'],
    ['666:4395', 'bio', 'Bio'],
  ] as const;
  for (const [node, key, label] of fields)
    field(c, node, 'profile:' + key, label, {
      value: v['profile:' + key] ?? profile[cols[key]] ?? '',
      multiline: key === 'bio',
    });
  b.labels['666:4397'] = (v['profile:bio'] ?? profile.bio).length + ' / 150';
  const selected: string[] = v['profile:interests']
    ? JSON.parse(v['profile:interests'])
    : profile.interests;
  const avatar = v['profile:avatar'];
  b.images['666:4376'] =
    avatar === 'remove' ? '' : avatar ? (JSON.parse(avatar) as Photo).uri : data.avatarUrl;
  action(c, ['666:4381', '666:4376'], () =>
    c.run(async () => {
      const photo = await pickPhoto(false);
      if (photo) c.setValue('profile:avatar', JSON.stringify(photo));
    }, true),
  );
  action(c, ['removeAvatar'], () => c.setValue('profile:avatar', data.avatarUrl ? 'remove' : ''));
  action(c, ['666:4411', '666:4412'], () =>
    c.run(async () => {
      const display_name = required(v['profile:name'] ?? profile.display_name, 'Nhập tên hiển thị.');
      const handle = (v['profile:handle'] ?? profile.handle ?? '')
        .trim()
        .replace(/^@/, '')
        .toLowerCase();
      const bio = (v['profile:bio'] ?? profile.bio).trim(),
        location = (v['profile:place'] ?? profile.location).trim();
      if (display_name.length > 80 || bio.length > 150 || location.length > 150)
        throw new Error('Tên tối đa 80 ký tự. Tiểu sử và địa điểm tối đa 150 ký tự.');
      if (handle && !/^[a-z0-9_]{3,30}$/.test(handle))
        throw new Error('Tên người dùng cần 3–30 chữ thường, số hoặc dấu gạch dưới.');
      const photo: Photo | undefined = avatar && avatar !== 'remove' ? JSON.parse(avatar) : undefined;
      const bytes = photo && (await openPhoto(photo.uri));
      if (photo && (!bytes?.size || bytes.size > 10485760))
        throw new Error('Chọn ảnh nhỏ hơn 10 MB.');
      const saved = await api.put<Profile>('/api/profiles/me', {
        display_name,
        handle: handle || null,
        bio,
        location,
        interests: selected,
      });
      if (saved.error?.code === '23505') throw new Error('Tên người dùng này đã có người sử dụng.');
      if (saved.error) throw saved.error;
      const updated = saved.data;
      let avatarUrl: string | undefined;
      if (avatar) {
        const bucket = storage.from('profile-photos');
        const path = user.id + '/avatar';
        const change =
          photo && bytes
            ? await uploadPhoto('profile-photos', path, photo, bytes)
            : await bucket.remove([path]);
        if (change.error) {
          applyProfile(updated);
          throw new Error(tr('Your details were saved. The photo could not be updated. Try again.'));
        }
        avatarUrl = photo && change.data && 'avatarUri' in change.data ? change.data.avatarUri : '';
      }
      applyProfile(updated, avatarUrl);
      c.go('666:3592');
    }, true),
  );
}
