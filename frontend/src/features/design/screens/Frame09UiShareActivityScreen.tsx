import { Text } from 'react-native';
import { tr } from '../../../i18n/messages';
import { useCommunity } from '../CommunityContext';
import { Frame } from '../components';
import { FlowSection, SmallButton } from '../live';
import { k } from '../CommunityKit';

// The legacy Figma frame link has no post ID. Actual shares open SharePostSheet in place.
export function Frame09UiShareActivityScreen() {
  const { controller: c } = useCommunity();
  return (
    <Frame
      toolbar={{ title: 'Share', backId: '666:3176' }}
      id="666:3173"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={130}>
        <Text style={k.strong}>{tr('Choose a community post to share')}</Text>
        <SmallButton label={tr('Browse posts')} onPress={() => c.go('101:2769')} />
      </FlowSection>
    </Frame>
  );
}
