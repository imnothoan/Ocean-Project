import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { colors } from '../../../theme/tokens';
import { CommunitySection, PostDetail } from '../CommunityContent';
import { useCommunity } from '../CommunityContext';
import { Avatar, k, Mark } from '../CommunityKit';
import { CommentThread } from '../CommentThread';
import { v } from '../CitizenKit';
import { Frame } from '../components';

// High Fidelity 2.0 · 7839:206
export function Frame02UiPostDetailsScreen() {
  const { controller: c, items, profile } = useCommunity();
  const item = items.find((i) => i.post.id === c.values.postId);
  const [write, setWrite] = useState(false);
  return (
    <Frame
      key={c.values.postId}
      toolbar={{ title: 'Post details', backId: '105:2898' }}
      id="105:2895"
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        item && (
          <View style={[k.row, v.dock]}>
            <Avatar
              name={profile.display_name || tr(c.user ? 'Community member' : 'Guest')}
              userId={c.user?.id}
              size={36}
            />
            <Pressable
              accessibilityRole="button"
              testID="write-comment"
              accessibilityLabel={tr('Write a comment…')}
              style={[
                k.grow,
                k.row,
                { backgroundColor: colors.surface, borderRadius: 24, padding: 5, paddingLeft: 14 },
              ]}
              onPress={() => (c.user ? setWrite(true) : c.run(async () => {}, true))}
            >
              <Text style={[k.meta, k.grow]}>{tr('Write a comment…')}</Text>
              <View
                style={[
                  k.center,
                  { height: 34, width: 34, borderRadius: 17, backgroundColor: colors.aqua },
                ]}
              >
                <Mark name="send" size={19} color={colors.navy} />
              </View>
            </Pressable>
            {write && <CommentThread item={item} close={() => setWrite(false)} />}
          </View>
        )
      }
    >
      <CommunitySection top={123} padding={20}>
        <PostDetail />
      </CommunitySection>
    </Frame>
  );
}
