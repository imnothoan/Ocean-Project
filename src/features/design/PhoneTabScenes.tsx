import { memo, useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

// Inactive tabs retain their native map, scroll position and last route-specific providers.
const TabContent = memo(
  ({ content }: { active: boolean; content: ReactNode }) => <>{content}</>,
  (_previous, next) => !next.active,
);

export function PhoneTabScenes({ tab, content }: { tab?: string; content: ReactNode }) {
  const [visited, setVisited] = useState<string[]>([]);
  const screens = tab && !visited.includes(tab) ? [...visited, tab] : visited;
  useEffect(() => {
    if (tab) setVisited((old) => (old.includes(tab) ? old : [...old, tab]));
  }, [tab]);
  return (
    <View style={{ flex: 1 }}>
      {screens.map((key) => {
        const active = key === tab;
        return (
          <View
            key={key}
            pointerEvents={active ? 'auto' : 'none'}
            accessibilityElementsHidden={!active}
            importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}
            style={[
              StyleSheet.absoluteFill,
              !active && (Platform.OS === 'web' ? styles.gone : styles.hidden),
            ]}
          >
            <TabContent active={active} content={content} />
          </View>
        );
      })}
      {!tab && content}
    </View>
  );
}
const styles = StyleSheet.create({ hidden: { opacity: 0 }, gone: { display: 'none' } });
