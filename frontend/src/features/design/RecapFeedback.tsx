import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import { Avatar } from './CommunityKit';
import { useMemberAvatars } from './useMemberAvatars';

export type FeedbackNote = { user_id: string; display_name: string; rating: number; thoughts: string };
const star = 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3 6.3 20.3l1.1-6.3L2.8 9.5l6.4-.9L12 2.8Z';

// Written feedback as cards: avatar, name, stars, note. The parent card scrolls them vertically.
export function RecapFeedback({ notes }: { notes: FeedbackNote[] }) {
  const avatars = useMemberAvatars(notes.map((n) => n.user_id));
  return (
    <>
      {notes.map((n) => (
        <View key={n.user_id} style={s.card}>
          <View style={s.head}>
            {avatars[n.user_id] ? (
              <Image accessible={false} cachePolicy="memory" source={{ uri: avatars[n.user_id] }} contentFit="cover" style={s.avatar} />
            ) : (
              <Avatar name={n.display_name} size={40} userId={n.user_id} />
            )}
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={s.name}>
                {n.display_name}
              </Text>
              <View accessible accessibilityLabel={tr('{rating} out of 5 stars', { rating: n.rating })} style={s.stars}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <Svg key={v} width={16} height={16} viewBox="0 0 24 24">
                    <Path
                      d={star}
                      fill={v <= n.rating ? '#f5b301' : 'none'}
                      stroke={v <= n.rating ? '#f5b301' : '#a9bcc5'}
                      strokeWidth={1.6}
                      strokeLinejoin="round"
                    />
                  </Svg>
                ))}
              </View>
            </View>
          </View>
          <Text style={s.body}>{n.thoughts}</Text>
        </View>
      ))}
    </>
  );
}

const s = StyleSheet.create({
  card: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#43c4d6',
    backgroundColor: '#ffffff',
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20 },
  name: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#202b31' },
  stars: { flexDirection: 'row', gap: 2, marginTop: 2 },
  body: { fontSize: 16, lineHeight: 22, fontFamily: 'AfacadFlux_400Regular', color: '#213e51' },
});
