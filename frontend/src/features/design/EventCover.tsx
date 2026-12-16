import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { tr } from '../../i18n/messages';
import { eventPhotoUrl } from './eventPhotos';
import { albumCard } from '../../lib/storage';

const coastline = require('../../../assets/figma/mobile/7e54a.jpg');

export function EventCover({ path, style }: { path?: string | null; style: StyleProp<ViewStyle> }) {
  const uri = albumCard(eventPhotoUrl(path));
  const [failedUri, setFailedUri] = useState('');
  const hasPhoto = !!uri && uri !== failedUri;
  const source = useMemo(() => hasPhoto ? { uri } : coastline, [hasPhoto, uri]);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={tr(hasPhoto ? 'Event cover photo' : 'Coastal event illustration')}
      style={[style, styles.frame]}
    >
      <Image
        accessible={false}
        source={source}
        cachePolicy="memory-disk"
        recyclingKey={hasPhoto ? uri : 'coastline'}
        contentFit="cover"
        onError={hasPhoto ? () => setFailedUri(uri) : undefined}
        onLoad={hasPhoto ? () => setFailedUri('') : undefined}
        style={StyleSheet.absoluteFill}
      />
      {!hasPhoto && <Text style={styles.caption}>{tr('Illustration')}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden', backgroundColor: '#dceff3', alignItems: 'flex-end', justifyContent: 'flex-end' },
  caption: {
    margin: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#163e50',
    color: '#fff',
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 13,
    lineHeight: 17,
  },
});
