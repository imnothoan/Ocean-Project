import { createContext, useContext } from 'react';
import type { TextStyle } from 'react-native';

export const BodyFontsReady = createContext(false);
const weights: Record<string, TextStyle['fontWeight']> = {
  '400Regular': '400',
  '500Medium': '500',
  '600SemiBold': '600',
  '700Bold': '700',
};

export function useDesignTypeface(fontFamily?: string): TextStyle | undefined {
  const bodyReady = useContext(BodyFontsReady);
  if (bodyReady || !fontFamily?.startsWith('AfacadFlux_')) return;
  return { fontFamily: undefined, fontWeight: weights[fontFamily.split('_')[1]] ?? '400' };
}
