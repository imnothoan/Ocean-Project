import { tr } from '../../../i18n/messages';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, SmallButton, useLiveData } from '../live';
import { supabase, type OceanEvent } from '../../../lib/supabase';
import { result } from '../workflow';

const suggestions = [
  ['Reusable gloves', 'Protect your hands while collecting'],
  ['Reusable water bottle', 'Avoid single-use plastic'],
  ['Sunscreen and a hat', 'Stay protected in the sun'],
  ['Suitable footwear', 'Never walk barefoot'],
  ['Fully charged phone', 'For QR check-in and photos'],
];

const art = {
  checked: require('../../../../assets/figma/mobile/f11b8.svg'),
  unchecked: require('../../../../assets/figma/mobile/4979a.svg'),
  tick: require('../../../../assets/figma/mobile/92772.svg'),
  selectedRow: require('../../../../assets/figma/mobile/3417e.svg'),
  row: require('../../../../assets/figma/mobile/813e4.svg'),
  track: require('../../../../assets/figma/mobile/0d71e.svg'),
  fill: require('../../../../assets/figma/mobile/5f958.svg'),
  reminder: require('../../../../assets/figma/mobile/50468.svg'),
  button: require('../../../../assets/figma/mobile/d0739.svg'),
};

// A return to the screen waits for the last write, including edits made just before leaving.
let lastWrite = Promise.resolve();

function PackingList({ event, storageKey }: { event: OceanEvent; storageKey: string }) {
  const { c } = useLiveData();
  const [packed, setPacked] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [attempt, retry] = useState(0);
  const [saving, setSaving] = useState(0);
  const userId = c.user?.id;
  const latest = useRef<string[]>([]);
  const current = useRef(true);
  const supplies = [...new Set((event.preparation || []).map((name) => name.trim()).filter(Boolean))];
  const items = supplies.length ? supplies.map((name) => [name, '']) : suggestions;
  const count = items.filter(([name]) => packed.includes(name)).length;
  const percent = Math.round((count / items.length) * 100);

  useEffect(() => {
    let active = true;
    current.current = true;
    setReady(false);
    setStorageError(false);
    lastWrite
      .then(async () => {
        if (userId) {
          const rows = result(
            await supabase
              .from('event_packing_items')
              .select('item_name')
              .eq('owner_id', userId)
              .eq('event_id', event.id),
          );
          return (rows ?? []).map((row) => row.item_name as string);
        }
        const raw = await AsyncStorage.getItem(storageKey);
        const stored: unknown = raw ? JSON.parse(raw) : [];
        return Array.isArray(stored)
          ? stored.filter((name): name is string => typeof name === 'string')
          : [];
      })
      .then((names) => {
        if (!active) return;
        latest.current = names;
        setPacked(names);
        setReady(true);
      })
      .catch(() => {
        if (active) setStorageError(true);
      });
    return () => {
      active = false;
      current.current = false;
    };
  }, [storageKey, userId, event.id, attempt]);

  function toggle(name: string) {
    const before = latest.current;
    const after = before.includes(name) ? before.filter((item) => item !== name) : [...before, name];
    latest.current = after;
    setPacked(after);
    setSaving((n) => n + 1);
    lastWrite = lastWrite
      .then(async () => {
        if (!userId) {
          await AsyncStorage.setItem(storageKey, JSON.stringify(after));
        } else if (before.includes(name)) {
          result(
            await supabase
              .from('event_packing_items')
              .delete()
              .eq('owner_id', userId)
              .eq('event_id', event.id)
              .eq('item_name', name),
          );
        } else {
          const response = await supabase
            .from('event_packing_items')
            .upsert({ event_id: event.id, item_name: name }, { ignoreDuplicates: true });
          result(response);
        }
      })
      .catch(() => {
        if (current.current) {
          setStorageError(true);
          setReady(false);
        }
      })
      .finally(() => {
        if (current.current) setSaving((n) => n - 1);
      });
  }

  return (
    <FlowSection top={131} padding={28}>
      <Text style={s.heading}>{tr('Ready for cleanup day?')}</Text>
      <Text style={s.subtitle}>
        {supplies.length
          ? tr('Pack the supplies listed by the organizer.')
          : tr('Suggested supplies for a coastal cleanup.')}
      </Text>
      <View style={s.list}>
        {items.map(([name, note], index) => {
          const checked = packed.includes(name);
          return (
            <Pressable
              key={name}
              testID={'checklist-item-' + index}
              accessibilityRole="checkbox"
              accessibilityLabel={tr(name)}
              accessibilityState={{ checked, disabled: !ready }}
              aria-checked={checked}
              disabled={!ready}
              onPress={() => toggle(name)}
              style={s.row}
            >
              <Image
                accessible={false}
                source={checked ? art.selectedRow : art.row}
                contentFit="fill"
                style={StyleSheet.absoluteFill}
              />
              <View style={s.box}>
                <Image
                  accessible={false}
                  source={checked ? art.checked : art.unchecked}
                  style={StyleSheet.absoluteFill}
                />
                {checked && <Image accessible={false} source={art.tick} style={s.tick} />}
              </View>
              <View style={s.copy}>
                <Text style={[s.item, checked && s.selected]}>{tr(name)}</Text>
                {!!note && <Text style={s.note}>{tr(note)}</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
      <Text style={s.progressLabel}>
        {tr('{count} of {length} items prepared', { count, length: items.length })}
      </Text>
      <View
        accessible
        accessibilityRole="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        style={s.track}
      >
        <Image accessible={false} source={art.track} contentFit="fill" style={StyleSheet.absoluteFill} />
        {count > 0 && (
          <Image
            accessible={false}
            source={art.fill}
            contentFit="fill"
            style={{ width: `${percent}%`, height: 5 }}
          />
        )}
      </View>
      {storageError && (
        <Text accessibilityRole="alert" style={s.note}>
          {tr('Could not sync the checklist. Reload to see the saved items.')}
        </Text>
      )}
      {storageError && (
        <SmallButton label={tr('Reload checklist')} onPress={() => retry((n) => n + 1)} />
      )}
      <View style={s.reminder}>
        <Image
          accessible={false}
          source={art.reminder}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
        />
        <Text style={s.safetyTitle}>{tr('Safety reminder')}</Text>
        <Text style={s.safety}>
          {event.safety?.trim() || tr('Do not handle sharp objects or medical waste.')}
        </Text>
      </View>
      <Pressable
        testID="258:872"
        accessibilityRole="button"
        disabled={!ready || saving > 0}
        onPress={c.back}
        style={s.primary}
      >
        <Image
          accessible={false}
          source={art.button}
          contentFit="fill"
          style={StyleSheet.absoluteFill}
        />
        <Text style={s.primaryLabel}>
          {saving > 0
            ? tr('Saving…')
            : count === items.length
              ? tr('Complete checklist')
              : tr('Save and return')}
        </Text>
      </Pressable>
    </FlowSection>
  );
}

// Figma 258:842 · Event Checklist
export function EventChecklistScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((item) => item.id === c.values.eventId);
  const storageKey = 'ocean:packing:' + (c.user?.id || 'guest') + ':' + c.values.eventId;
  return (
    <Frame id="258:842" width={393} height={852} background="#fff">
      <Surface node="258:875" box={[95, 69, 203, 43]} fill="#a5e0f2" radius={20} />
      <Copy
        node="258:882"
        box={[101, 76, 191, 27]}
        text="Preparation Checklist"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Artwork
        node="258:876"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/ecd92.svg')}
      />
      <Link node="258:876" box={[23, 69, 43, 43]} to="back" label="Back" />
      {event && (
        <Artwork
          node="258:879"
          box={[330, 69, 43, 43]}
          source={require('../../../../assets/figma/mobile/520e5.svg')}
        />
      )}
      {event && <Link node="258:879" box={[330, 69, 43, 43]} to="258:978" label="Event participants" />}
      {event ? (
        <PackingList key={storageKey} event={event} storageKey={storageKey} />
      ) : (
        <FlowSection top={137}>
          <Text style={s.subtitle}>
            {loading ? tr('Loading event…') : tr('Choose an event to see its preparation checklist.')}
          </Text>
          <SmallButton label={tr('Browse events')} onPress={() => c.go('258:426')} />
        </FlowSection>
      )}
    </Frame>
  );
}

const s = StyleSheet.create({
  heading: { fontFamily: 'AfacadFlux_700Bold', fontSize: 26, lineHeight: 31, color: '#202326' },
  subtitle: { fontFamily: 'AfacadFlux_400Regular', fontSize: 16, color: '#58616a' },
  list: { gap: 9, marginTop: 9 },
  row: {
    minHeight: 68,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  box: { width: 25, height: 25, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 20, height: 20 },
  copy: { flex: 1 },
  item: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, lineHeight: 23, color: '#59636a' },
  selected: { color: '#007d96' },
  note: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19, color: '#58616a' },
  progressLabel: { marginTop: 6, fontFamily: 'AfacadFlux_700Bold', fontSize: 16, color: '#59636a' },
  track: { height: 5 },
  reminder: { marginVertical: 16, padding: 16, minHeight: 74, gap: 3 },
  safetyTitle: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#aa3c23' },
  safety: { fontFamily: 'AfacadFlux_400Regular', fontSize: 15, color: '#853e2e' },
  primary: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -8,
    padding: 10,
  },
  primaryLabel: { fontFamily: 'AfacadFlux_700Bold', fontSize: 18, color: '#fff' },
});
