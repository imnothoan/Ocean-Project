import { createContext, useContext } from 'react';
import { Image } from 'expo-image';
import { StyleSheet } from 'react-native';
import { Artwork } from './components';
import type { Box } from './controlGeometry';

export const StartupPaint = createContext<((frame: string) => void) | null>(null);
export function StartupMark({ frame, node, box }: { frame: string; node: string; box: Box }) {
  const painted = useContext(StartupPaint);
  return (
    <Artwork
      node={node}
      box={box}
      radius={100}
      content={
        <Image
          source={require('../../../assets/figma/mobile/5cbcd.png')}
          accessible={false}
          contentFit="cover"
          cachePolicy="memory-disk"
          style={StyleSheet.absoluteFill}
          onDisplay={() => painted?.(frame)}
          onError={() => painted?.(frame)}
        />
      }
    />
  );
}
