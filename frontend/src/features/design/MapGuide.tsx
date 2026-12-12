import { Pressable, Text, View } from 'react-native';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { k, Mark } from './CommunityKit';
import { useLiveData } from './live';
import { SlidingSheet } from './SlidingSheet';

const choices = [
  ['map-guide-explore', 'pin', 'Explore the map', 'Find places that need help.', '403:2759'],
  ['map-guide-report', 'plus', 'Report a sighting', 'Add a photo and mark the location.', '230:1093'],
  ['map-guide-events', 'people', 'Join a cleanup', 'Choose a time and check what to bring.', '258:426'],
] as const;

export function MapGuide() {
  const { c } = useLiveData();
  return (
    <SlidingSheet
      id="map-guide"
      title={tr('Start here')}
      edge="bottom"
      onClose={() => c.setValue('showMapGuide', '')}
    >
      {(dismiss) => (
        <View style={{ paddingTop: 8 }}>
          {choices.map(([id, icon, label, description, route]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              style={({ pressed }) => [
                k.row,
                k.line,
                { minHeight: 76, paddingVertical: 13, gap: 14 },
                pressed && k.press,
              ]}
              onPress={() =>
                dismiss(() => {
                  if (c.id !== route) c.go(route);
                })
              }
            >
              <Mark name={icon} size={24} color={colors.primary} />
              <View style={[k.grow, { gap: 3 }]}>
                <Text style={k.strong}>{tr(label)}</Text>
                <Text style={k.meta}>{tr(description)}</Text>
              </View>
              <Mark name="arrow" size={19} />
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            testID="map-guide-skip"
            style={[k.action, { marginTop: 16 }]}
            onPress={() => dismiss()}
          >
            <Text style={k.link}>{tr('Skip guide')}</Text>
          </Pressable>
        </View>
      )}
    </SlidingSheet>
  );
}
