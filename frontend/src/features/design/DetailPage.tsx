import { tr } from '../../i18n/messages';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Frame } from './components';
import { FlowSection, useLiveData } from './live';

export function DetailPage({ title, children }: { title: string; children: ReactNode }) {
  const { c } = useLiveData();
  return (
    <Frame id={c.id} width={393} height={852} background="#fff">
      <FlowSection top={68} padding={24}>
        <View style={s.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Back')}
            onPress={c.back}
            style={s.back}
          >
            <Image source={require('../../../assets/figma/mobile/9e88c.svg')} style={s.backIcon} />
          </Pressable>
          <Text accessibilityRole="header" style={s.headerTitle}>
            {title}
          </Text>
          <View style={s.back} />
        </View>
        {children}
      </FlowSection>
    </Frame>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  headerTitle: {
    flexShrink: 1,
    backgroundColor: '#a5e0f2',
    borderRadius: 20,
    overflow: 'hidden',
    textAlign: 'center',
    paddingVertical: 9,
    paddingHorizontal: 17,
    color: '#304f61',
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 20,
  },
  back: { width: 44, minHeight: 44, justifyContent: 'center' },
  backIcon: { width: 43, height: 43 },
});
