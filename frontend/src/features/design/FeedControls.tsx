import { MemberName } from './MemberName';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { Segments, foam, reef, v } from './CitizenKit';
import { communityPhoto } from './communityPhotos';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { useCommunity } from './CommunityContext';
import { SearchRow } from './ScreenHeader';
import { Avatar, k, Mark } from './CommunityKit';
import { addPostPhoto } from './community';

// Keep keystrokes in the field. Updating the shared controller also rebuilds
// navigation bindings and the results, so publish only after a short pause.
export function CommunityQuery({ groups = false }: { groups?: boolean }) {
  const { controller: c } = useCommunity();
  const key = groups ? 'groupSearch' : 'search';
  const query = c.values[key] || '';
  const [input, setInput] = useState(query);
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; publish: () => void } | null>(null);
  function cancel() {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
  }
  useEffect(() => {
    // A recent search or a hashtag takes precedence over an unfinished query.
    cancel();
    setInput(query);
  }, [query]);
  // A tap on a suggestion can unmount the field before native onEndEditing.
  // Preserve the last keystroke for Back without keeping a timer alive.
  useEffect(() => () => pending.current?.publish(), []);
  function change(value: string) {
    setInput(value);
    cancel();
    if (query === value) return;
    function publish() {
      cancel();
      c.setValue(key, value);
    }
    if (value) pending.current = { timer: setTimeout(publish, 120), publish };
    else publish();
  }
  return (
    <SearchRow
      id={groups ? '115:2700' : '666:2990'}
      label={tr(groups ? 'Search groups or causes' : 'Search posts, groups or people')}
      placeholder={tr(groups ? 'Search groups' : 'Search community')}
      autoFocus={!groups && !query}
      value={input}
      onFinish={() => pending.current?.publish()}
      change={change}
    />
  );
}

export function CommunitySearch({ groups = false }: { groups?: boolean }) {
  const { controller: c } = useCommunity();
  const { width, fontScale } = useWindowDimensions();
  return groups ? (
    <CommunityQuery groups />
  ) : (
    <SearchRow
      id="701:495"
      label={tr('Search community')}
      placeholder={tr(
        width / fontScale < 370 ? 'Search community' : 'Search posts, groups or people',
      )}
      open={() => c.go('666:2965')}
    />
  );
}

export function FeedControls({ groups = false }: { groups?: boolean }) {
  const { controller: c } = useCommunity();
  const active = groups ? 2 : c.values.feedFilter === 'following' ? 1 : 0;
  const select = (index: number) => {
    if (index === active) return;
    if (index === 2) return c.go('115:2686');
    c.setValue('feedFilter', index ? 'following' : 'all');
    if (groups) c.go('101:2769');
  };
  return (
    <View style={{ gap: 12 }}>
      <Segments
        shortcuts
        active={active}
        select={select}
        choices={[
          { label: tr('For you'), id: groups ? '115:2689' : '101:2783' },
          { label: tr('Following'), id: '101:2785', weight: 1.37 },
          { label: tr('Groups'), name: tr('Browse groups'), id: '755:459' },
        ]}
      />
      {active === 1 && <Following />}
    </View>
  );
}

function Following() {
  const { controller: c, profiles, groups, followed, members } = useCommunity();
  const people = profiles.filter((p) => followed.includes(p.id));
  const teams = groups.filter((g) =>
    members.some((m) => m.user_id === c.user?.id && m.group_id === g.id),
  );
  if (!people.length && !teams.length) return null;
  return (
    <View style={{ gap: 12, paddingTop: 4 }}>
      <Text style={v.sub}>{tr('People and groups you follow')}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 6 }}
      >
        {people.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            style={{ alignItems: 'center', gap: 6, width: p.verified_volunteer ? 112 : 88 }}
            onPress={() => {
              c.setValue('publicUserId', p.id);
              c.go('666:4125');
            }}
          >
            <Avatar userId={p.id} portrait={p.demo_avatar_path} name={p.display_name || tr('Community member')} size={54} />
            <MemberName profile={p} centered style={[k.meta, { textAlign: 'center' }]} numberOfLines={2}>
              {p.display_name || tr('Community member')}
            </MemberName>
          </Pressable>
        ))}
        {teams.map((g) => (
          <Pressable
            key={g.id}
            accessibilityRole="button"
            style={{ alignItems: 'center', gap: 6, width: 80 }}
            onPress={() => {
              c.setValue('groupId', g.id);
              c.go('119:3037');
            }}
          >
            <Image
              source={communityPhoto(g.image_key)?.source || reef}
              style={{ height: 54, width: 54, borderRadius: 27 }}
            />
            <Text style={[k.meta, { textAlign: 'center' }]} numberOfLines={2}>
              {g.name}
            </Text>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          style={{ alignItems: 'center', gap: 6, width: 78 }}
          onPress={() => c.go('115:2686')}
        >
          <View
            style={[k.center, { backgroundColor: foam, width: 54, height: 54, borderRadius: 27 }]}
          >
            <Mark name="plus" color={colors.primary} />
          </View>
          <Text style={[k.link, { textAlign: 'center' }]}>{tr('Find groups')}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
export function ComposeRow({ groupId = '' }: { groupId?: string }) {
  const { controller: c, profile } = useCommunity();
  function compose(pick: boolean) {
    c.setValue('postGroup', groupId);
    c.go('115:422');
    if (pick && c.user) addPostPhoto(c, false);
  }
  return (
    <View
      style={[
        k.row,
        v.outline,
        {
          paddingHorizontal: 9,
          paddingVertical: 4,
          borderRadius: 14,
          backgroundColor: '#EDFBFF',
          borderColor: '#CADBE2',
        },
      ]}
    >
      <Pressable
        testID="101:2793"
        accessibilityRole="button"
        onPress={() => compose(false)}
        style={[k.row, k.grow, { minHeight: 48 }]}
      >
        <Avatar
          userId={c.user?.id}
          name={profile.display_name || tr(c.user ? 'Community member' : 'Guest')}
        />
        <Text style={[k.text, k.grow, { color: colors.ink }]}>
          {tr(groupId ? 'Write in this group' : 'What would you like to share?')}
        </Text>
      </Pressable>
      <Pressable
        testID="101:2794"
        accessibilityRole="button"
        accessibilityLabel={tr('Add photos')}
        onPress={() => compose(true)}
        style={({ pressed }) => [
          k.action,
          { borderRadius: 22, backgroundColor: pressed ? colors.sky : 'white' },
        ]}
      >
        <Mark name="image" size={25} color={colors.primary} />
      </Pressable>
    </View>
  );
}
