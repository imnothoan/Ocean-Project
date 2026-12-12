import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { tr } from '../../i18n/messages';
import { useLiveData } from './live';
import { draftItems, itemLimit, itemLength, itemProblem, type PackingItem } from './preparation';

export function EventPreparation({ stored }: { stored?: string[] }) {
  const { c } = useLiveData();
  const key = stored ? 'editPreparation' : 'createPreparation';
  const items = draftItems(c.values[key], stored);
  const [focus, setFocus] = useState<number>();
  const problem = itemProblem(items);
  function update(rows: PackingItem[]) {
    c.setValue(key, JSON.stringify(rows));
  }
  function append() {
    const next = Math.max(-1, ...items.map((i) => i.key)) + 1;
    setFocus(next);
    update([...items, { key: next, name: '' }]);
  }
  const full = items.length >= itemLimit;
  return (
    <View style={s.panel}>
      <Text style={s.title}>{tr('What to bring')}</Text>
      <Text style={s.note}>{tr('Participants will see these items on their checklist.')}</Text>
      {items.map((row, i) => (
        <View key={row.key} style={s.row}>
          <TextInput
            testID={'supply-' + i}
            autoFocus={focus === row.key}
            accessibilityLabel={tr('Item {index}', { index: i + 1 })}
            style={s.input}
            placeholder={tr('Item name')}
            placeholderTextColor="#536e7c"
            value={row.name}
            maxLength={itemLength}
            onChangeText={(name) =>
              update(items.map((item) => (item.key === row.key ? { ...item, name } : item)))
            }
            returnKeyType="done"
          />
          <Pressable
            accessibilityRole="button"
            testID={'remove-supply-' + i}
            accessibilityLabel={tr('Remove {item}', {
              item: row.name.trim() || tr('Item {index}', { index: i + 1 }),
            })}
            onPress={() => update(items.filter((item) => item.key !== row.key))}
            style={({ pressed }) => [s.remove, pressed && s.active]}
          >
            <Svg
              width={21}
              height={21}
              viewBox="0 0 24 24"
              stroke="#9c3442"
              fill="none"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
            </Svg>
          </Pressable>
        </View>
      ))}
      {!!problem && (
        <Text accessibilityLiveRegion="polite" style={s.warning}>
          {problem}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        testID="add-supply"
        disabled={full || !!problem}
        accessibilityState={{ disabled: full || !!problem }}
        style={s.add}
        onPress={append}
      >
        <Text style={[s.link, (full || !!problem) && s.disabled]}>＋ {tr('Add an item')}</Text>
      </Pressable>
    </View>
  );
}
const s = StyleSheet.create({
  panel: { borderRadius: 16, backgroundColor: '#edf8fa', padding: 14, gap: 9, marginVertical: 6 },
  title: { fontSize: 19, fontFamily: 'AfacadFlux_700Bold', color: '#183744' },
  note: { fontSize: 16, lineHeight: 21, fontFamily: 'AfacadFlux_400Regular', color: '#385867' },
  row: { gap: 6, flexDirection: 'row', alignItems: 'center' },
  input: {
    minWidth: 0,
    flex: 1,
    minHeight: 46,
    fontSize: 17,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: 'AfacadFlux_400Regular',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#b6cfd8',
    color: '#123343',
  },
  remove: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: '#fbe0e3' },
  warning: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 16, color: '#922737' },
  add: {
    minHeight: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#92b8c4',
    backgroundColor: '#fff',
  },
  link: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#00657b' },
  disabled: { color: '#667783' },
});
