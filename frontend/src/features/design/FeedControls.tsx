import { Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { ScrollView, useWindowDimensions } from 'react-native';
import { Cover, Segments, foam, reef, v } from './CitizenKit';
import { communityPhoto } from './communityPhotos';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { useCommunity } from './CommunityContext';
import { SearchRow } from './ScreenHeader';
import { Avatar, k, Mark } from './CommunityKit';
import { addPostPhoto } from './community';

export function FeedControls({ groups = false }: { groups?: boolean }) {
  const { controller: c } = useCommunity();
  const { width, fontScale } = useWindowDimensions();
  const active = groups ? 2 : c.values.feedFilter === 'following' ? 1 : 0;
  const select = (index: number) => {
    if (index === active) return;
    if (index === 2) return c.go('115:2686');
    c.setValue('feedFilter', index ? 'following' : 'all');
    if (groups) c.go('101:2769');
  };
  return (
    <View style={{ gap: 12 }}>
      {groups ? (
        <SearchRow
          id="115:2700"
          label={tr('Search groups or causes')}
          placeholder={tr('Search groups')}
          value={c.values.groupSearch}
          change={(v) => c.setValue('groupSearch', v)}
        />
      ) : (
        <SearchRow
          id="701:495"
          label={tr('Search community')}
          placeholder={tr(
            width / fontScale < 370 ? 'Search community' : 'Search posts, groups or people',
          )}
          open={() => c.go('666:2965')}
        />
      )}
      {active === 0 && (
        <Cover
          testID="community-feature"
          source={reef}
          tag={tr('Our coast')}
          title={tr('Beneath the waves at Sơn Trà')}
          subtitle={tr('Meet the green turtle')}
          open={() => c.go('274:297')}
        />
      )}
      <Segments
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
  return (
    <View style={{ gap: 14, paddingTop: 12 }}>
      <Text style={v.sub}>{tr('People and groups you follow')}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
        {people.map((p) => (
          <Pressable
            key={p.id}
            accessibilityRole="button"
            style={{ alignItems: 'center', gap: 6, width: 76 }}
            onPress={() => {
              c.setValue('publicUserId', p.id);
              c.go('666:4125');
            }}
          >
            <Avatar userId={p.id} name={p.display_name || tr('Community member')} size={54} />
            <Text style={[k.meta, { textAlign: 'center' }]} numberOfLines={2}>
              {p.display_name || tr('Community member')}
            </Text>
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
          <View style={[k.center, { backgroundColor: foam, width: 54, height: 54, borderRadius: 27 }]}>
            <Mark name="plus" color={colors.primary} />
          </View>
          <Text style={[k.link, { textAlign: 'center' }]}>{tr('Find groups')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Add photos')}
          onPress={() => {
            c.setValue('postGroup', '');
            c.go('115:422');
            if (c.user) addPostPhoto(c, false);
          }}
          style={{ alignItems: 'center', gap: 6, width: 78 }}
        >
          <View style={[k.center, { backgroundColor: foam, width: 54, height: 54, borderRadius: 27 }]}>
            <Mark name="image" color={colors.primary} />
          </View>
          <Text style={k.link}>{tr('Add photos')}</Text>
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
    <View style={[k.row, v.outline, { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 22 }]}>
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
        style={[k.action, { borderRadius: 22, backgroundColor: foam }]}
      >
        <Mark name="image" size={25} color={colors.primary} />
      </Pressable>
    </View>
  );
}
