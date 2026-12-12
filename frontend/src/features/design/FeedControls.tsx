import { Pressable, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { useCommunity } from './CommunityContext';
import { SearchRow } from './ScreenHeader';
import { Avatar, k, Mark } from './CommunityKit';
import { addPostPhoto } from './community';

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
    <View style={{ gap: 6 }}>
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
          placeholder={tr('Search community')}
          open={() => c.go('666:2965')}
        />
      )}
      <View style={[k.row, k.line, { gap: 0, alignItems: 'stretch' }]}>
        {['For you', 'Following', 'Groups'].map((label, i) => (
          <Pressable
            key={label}
            testID={[groups ? '115:2689' : '101:2783', '101:2785', '755:459'][i]}
            accessibilityRole="button"
            accessibilityLabel={tr(i === 2 ? 'Browse groups' : label)}
            accessibilityState={{ selected: i === active }}
            aria-pressed={i === active}
            onPress={() => select(i)}
            style={({ pressed }) => [
              k.action,
              {
                flex: i === 1 ? 1.32 : 1,
                borderBottomWidth: 3,
                borderColor: i === active ? colors.primary : 'transparent',
                paddingVertical: 7,
              },
              pressed && k.press,
            ]}
          >
            <Text
              style={[
                k.link,
                {
                  textAlign: 'center',
                  fontSize: 17,
                  color: i === active ? colors.primary : colors.ink,
                },
              ]}
            >
              {tr(label)}
            </Text>
          </Pressable>
        ))}
      </View>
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
    <View style={[k.row, { paddingBottom: 10, borderBottomWidth: 5, borderBottomColor: '#F0F5F6' }]}>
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
        style={k.action}
      >
        <Mark name="image" size={25} color={colors.primary} />
      </Pressable>
    </View>
  );
}
