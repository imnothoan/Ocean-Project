import { Pressable, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { useCommunity } from './CommunityContext';
import { k, Mark } from './CommunityKit';
import { SlidingSheet } from './SlidingSheet';

export function useMyGroups() {
  const { controller: c, groups, members } = useCommunity();
  const joined = new Set(members.filter((m) => m.user_id === c.user?.id).map((m) => m.group_id));
  return groups.filter((g) => joined.has(g.id));
}

type Props = { current?: string; onClose: () => void; choose: (id: string) => void };

export function PostDestination({ current, onClose, choose }: Props) {
  const { controller: c, loading, error, retry } = useCommunity();
  const groups = useMyGroups();
  return (
    <SlidingSheet
      edge="bottom"
      id="post-destinations"
      title={tr(current === undefined ? 'Share to a group' : 'Post to')}
      onClose={onClose}
    >
      {(dismiss) => (
        <>
          <Text style={k.meta}>
            {tr('Anyone can read these posts. Only group members can post in a group.')}
          </Text>
          {[...(current === undefined ? [] : [{ id: '', name: tr('Community') }]), ...groups].map(
            ({ id, name }) => (
              <Pressable
                key={id}
                testID={'destination-' + (id || 'community')}
                accessibilityRole="button"
                accessibilityState={{ selected: id === current }}
                onPress={() => dismiss(() => choose(id))}
                style={({ pressed }) => [
                  k.row,
                  k.line,
                  { minHeight: 55, paddingVertical: 10 },
                  pressed && k.press,
                ]}
              >
                <Mark name={id ? 'people' : 'leaf'} color={colors.primary} />
                <Text style={[k.strong, k.grow]}>{name}</Text>
                {id === current && <Mark name="check" color={colors.primary} />}
              </Pressable>
            ),
          )}
          {error ? (
            <Pressable accessibilityRole="button" onPress={retry} style={k.action}>
              <Text style={k.link}>{tr(error)}</Text>
            </Pressable>
          ) : loading ? (
            <Text style={k.meta}>{tr('Loading…')}</Text>
          ) : (
            !groups.length && (
              <View style={{ gap: 8, paddingTop: 10 }}>
                <Text style={k.text}>{tr('Join a group to share a post with its members.')}</Text>
                <Pressable
                  accessibilityRole="button"
                  style={k.action}
                  onPress={() =>
                    dismiss(() => {
                      c.setValue('groupSearch', '');
                      c.go('115:2686');
                    })
                  }
                >
                  <Text style={k.link}>{tr('Browse groups')}</Text>
                </Pressable>
              </View>
            )
          )}
        </>
      )}
    </SlidingSheet>
  );
}
