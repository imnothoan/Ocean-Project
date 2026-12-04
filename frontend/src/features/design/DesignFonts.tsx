import { createContext, useContext, type ReactNode } from 'react';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import type { TextStyle } from 'react-native';

export const BodyFontsReady = createContext(false);
const InterReady = createContext(false);
const weights: Record<string, TextStyle['fontWeight']> = {
  '400Regular': '400',
  '500Medium': '500',
  '600SemiBold': '600',
  '700Bold': '700',
};
const reportFonts = { Inter_400Regular, Inter_700Bold };

export function ReportFonts({ children }: { children: ReactNode }) {
  const [loaded] = useFonts(reportFonts);
  return <InterReady.Provider value={loaded}>{children}</InterReady.Provider>;
}

export function useDesignTypeface(fontFamily?: string): TextStyle | undefined {
  const bodyReady = useContext(BodyFontsReady);
  const interReady = useContext(InterReady);
  if (!fontFamily) return;
  const inter = fontFamily.startsWith('Inter_');
  if (inter ? interReady : !fontFamily.startsWith('AfacadFlux_') || bodyReady) return;
  if (inter && bodyReady) return { fontFamily: fontFamily.replace('Inter_', 'AfacadFlux_') };
  return { fontFamily: undefined, fontWeight: weights[fontFamily.split('_')[1]] ?? '400' };
}
