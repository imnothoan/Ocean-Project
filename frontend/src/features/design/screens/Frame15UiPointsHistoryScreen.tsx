import { tr, uiLocale } from '../../../i18n/messages';
import { Text, View } from 'react-native';
import { ActivityHistory } from '../Learning';
import { Frame } from '../components';
import { FlowSection, useLiveData } from '../live';
import { useMemberLevel } from '../LevelSummary';
import { v, LevelSurface } from '../CitizenKit';
import { k } from '../CommunityKit';

// High Fidelity 2.0 · 7850:1144
export function Frame15UiPointsHistoryScreen() {
  const { data } = useLiveData();
  const { xp, ready, title } = useMemberLevel();
  return (
    <Frame
      toolbar={{ title: 'Points history', backId: '263:2759' }}
      id="263:2756"
      width={393}
      height={852}
      background="white"
    >
      <FlowSection top={133}>
        <LevelSurface>
          <Text testID="lifetime-xp" style={v.head}>
            {ready ? xp.toLocaleString(uiLocale()) + ' XP' : title}
          </Text>
          <Text style={k.text}>{tr('Lifetime experience')}</Text>
          <View style={[v.tag, { paddingVertical: 8 }]}>
            <Text testID="redeemable-points" style={k.link}>
              {ready
                ? tr('{count} points available', { count: data.points.toLocaleString(uiLocale()) })
                : '…'}
            </Text>
          </View>
        </LevelSurface>
      </FlowSection>
      <ActivityHistory top={116} mode="points" />
    </Frame>
  );
}
