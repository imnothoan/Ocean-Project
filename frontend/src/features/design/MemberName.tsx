import { StyleSheet, Text, View, type TextProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import type { Profile } from './data';

// Neither the handle nor the display name is proof of volunteer approval.
type Identity = Pick<Profile, 'verified_volunteer' | 'demo_avatar_path'>;

export function MemberName({
  profile,
  centered,
  style,
  children,
  ...props
}: TextProps & { profile?: Identity | null; centered?: boolean }) {
  if (!profile?.verified_volunteer && !profile?.demo_avatar_path)
    return <Text {...props} style={style}>{children}</Text>;
  return (
    <View style={[s.row, centered && s.center]}>
      <Text {...props} style={[s.name, style]}>{children}</Text>
      {profile.verified_volunteer && (
        <View
          testID="volunteer-check"
          accessible
          accessibilityRole="image"
          accessibilityLabel={tr('Approved BlueCitizen volunteer')}
        >
          <Svg accessible={false} width={19} height={19} viewBox="0 0 24 24">
            <Path fill="#0878DC" d="M8.79 2.11 Q12.0 -1.32 15.21 2.11 Q19.83 1.22 20.41 5.89 Q24.67 7.88 22.4 12.0 Q24.67 16.12 20.41 18.11 Q19.83 22.78 15.21 21.89 Q12.0 25.32 8.79 21.89 Q4.17 22.78 3.59 18.11 Q-0.67 16.12 1.6 12.0 Q-0.67 7.88 3.59 5.89 Q4.17 1.22 8.79 2.11Z" />
            <Path d="m7 12 3.2 3.2L17 8.6" stroke="white" strokeWidth={2.5}
              strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </Svg>
        </View>
      )}
      {!!profile.demo_avatar_path && (
        <Text style={s.demo} accessibilityLabel={tr('Demo account')}>Demo</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  center: { justifyContent: 'center' },
  name: { minWidth: 0, flexShrink: 1 },
  demo: { fontFamily: 'AfacadFlux_500Medium', fontSize: 13, lineHeight: 17, color: '#42586A' },
});
