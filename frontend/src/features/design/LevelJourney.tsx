import { tr } from '../../i18n/messages';
import { Image } from 'expo-image';
import { Text, View, useWindowDimensions } from 'react-native';
import { levels } from './activity';

export function LevelJourney({ level }: { level: number }) {
  const { width, fontScale } = useWindowDimensions();
  const s = Math.min(width, 600) / 393;
  const itemWidth = 46;
  const available = (353 * s) / Math.max(1, fontScale);
  const columns = available >= itemWidth * levels.length ? levels.length : available >= 200 ? 3 : 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
      {levels.map(([name], i) => {
        const done = i + 1 < level,
          current = i + 1 === level;
        return (
          <View
            key={name}
            accessible
            accessibilityLabel={
              tr('Level {number}', { number: i + 1 }) +
              ' · ' +
              tr(name) +
              ' · ' +
              tr(current ? 'Now' : done ? 'Done' : 'Next')
            }
            style={{
              width: (100 / columns + '%') as `${number}%`,
              alignItems: 'center',
              gap: 3 * s,
            }}
          >
            {(i + 1) % columns !== 0 && i < levels.length - 1 && (
              <View
                style={{
                  position: 'absolute',
                  top: 16 * s,
                  left: '50%',
                  width: '100%',
                  height: 3 * s,
                  backgroundColor: done ? '#43c4d6' : '#d8e5ec',
                }}
              />
            )}
            <View
              style={{
                width: 34 * s,
                height: 34 * s,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={
                  done || current
                    ? require('../../../assets/figma/mobile/22464.svg')
                    : require('../../../assets/figma/mobile/85a70.svg')
                }
                style={{ width: 34 * s, height: 34 * s, position: 'absolute' }}
              />
              <Image
                source={
                  done
                    ? require('../../../assets/figma/mobile/68ca9.svg')
                    : current
                      ? require('../../../assets/figma/mobile/5482e.svg')
                      : require('../../../assets/figma/mobile/00434.svg')
                }
                contentFit="contain"
                style={{ width: 12 * s, height: 13 * s }}
              />
            </View>
            <Text
              style={{
                fontFamily: current ? 'AfacadFlux_700Bold' : 'AfacadFlux_400Regular',
                color: '#3f596b',
                fontSize: 14,
                textAlign: 'center',

                lineHeight: 17,
              }}
            >
              {tr('Level {number}', { number: i + 1 })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
