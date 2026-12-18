// Q-36 place filter: the "Da Nang City" chip (Figma 737:981) and the sheet it opens.
// Choosing a place remembers it on the device and reads the overview again for that place.
import { useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../../i18n/messages';
import { useLiveData } from './live';
import { adminCity, overviewFailed, useAdminCity, useOverviewStatus } from './adminCity';
import { allVietnam, foldPlace, regionChoice, searchRegions, type RegionChoice } from './adminRegions';

const ink = '#222222e6';
const muted = '#222222b3';
const accent = '#0186a8';
const font = 'AfacadFlux_400Regular';
const bold = 'AfacadFlux_700Bold';

function nameOf(city: string) {
  return city === allVietnam ? tr('All Vietnam') : regionChoice(city)?.name ?? tr('All Vietnam');
}

type Row =
  | { type: 'heading'; key: string; label: string }
  | { type: 'place'; key: string; id: string; name: string; note: string };

function rows(query: string): Row[] {
  const found = searchRegions(query);
  const place = (r: RegionChoice): Row => ({
    type: 'place',
    key: r.id,
    id: r.id,
    name: r.name,
    // Searching by a former name shows why the merged unit matched.
    note: query.trim() ? r.aliases.slice(0, 3).join(', ') : '',
  });
  const cities = found.filter((r) => r.kind === 'city');
  const provinces = found.filter((r) => r.kind === 'province');
  const all = !foldPlace(query) || foldPlace(tr('All Vietnam')).includes(foldPlace(query)) || 'all vietnam'.includes(foldPlace(query));
  return [
    ...(all ? [{ type: 'place' as const, key: allVietnam, id: allVietnam, name: tr('All Vietnam'), note: '' }] : []),
    ...(cities.length ? [{ type: 'heading' as const, key: 'h-cities', label: tr('Centrally-run cities') }, ...cities.map(place)] : []),
    ...(provinces.length ? [{ type: 'heading' as const, key: 'h-provinces', label: tr('Provinces') }, ...provinces.map(place)] : []),
  ];
}

function CitySheet({ city, onChoose, onClose }: { city: string; onChoose: (id: string) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const list = rows(query);
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#00000059' }} />
      <View
        accessibilityViewIsModal
        style={{
          height: Math.min(height * 0.78, 640),
          backgroundColor: '#ffffff',
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          paddingBottom: insets.bottom,
          width: '100%',
          maxWidth: 600,
          alignSelf: 'center',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: 8 }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: '#0000001f' }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 10 }}>
          <Text accessibilityRole="header" style={{ flex: 1, fontFamily: bold, fontSize: 20, color: ink }}>{tr('Choose a city or province')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={tr('Close')} onPress={onClose} hitSlop={10} style={{ padding: 4 }}>
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path d="M6 6l12 12M18 6L6 18" stroke="#2f4c59" strokeWidth={2.2} strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginHorizontal: 20,
            marginBottom: 6,
            paddingHorizontal: 12,
            height: 42,
            borderRadius: 10,
            borderWidth: 0.5,
            borderColor: '#00000033',
            backgroundColor: '#f6f9fa',
            gap: 8,
          }}
        >
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" stroke="#22222299" strokeWidth={2} fill="none" strokeLinecap="round" />
          </Svg>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={tr('Search city or province')}
            placeholderTextColor="#22222280"
            accessibilityLabel={tr('Search city or province')}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={{ flex: 1, fontFamily: font, fontSize: 15, color: ink, paddingVertical: 0 }}
          />
        </View>
        <FlatList
          data={list}
          keyExtractor={(r) => r.key}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 16 }}
          ListEmptyComponent={
            <Text style={{ fontFamily: font, fontSize: 14, color: muted, textAlign: 'center', paddingVertical: 24 }}>
              {tr('No matching place')}
            </Text>
          }
          renderItem={({ item }) => {
            if (item.type === 'heading') {
              return (
                <Text style={{ fontFamily: bold, fontSize: 12, color: muted, paddingHorizontal: 8, paddingTop: 14, paddingBottom: 4 }}>
                  {item.label.toUpperCase()}
                </Text>
              );
            }
            const selected = item.id === city;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected, checked: selected }}
                accessibilityLabel={item.name}
                onPress={() => onChoose(item.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: 46,
                  paddingHorizontal: 10,
                  borderRadius: 10,
                  backgroundColor: selected ? '#edfbff' : pressed ? '#f3f6f7' : 'transparent',
                })}
              >
                <View style={{ flex: 1, paddingVertical: 6 }}>
                  <Text style={{ fontFamily: selected ? bold : font, fontSize: 16, color: selected ? accent : ink }}>{item.name}</Text>
                  {!!item.note && <Text numberOfLines={1} style={{ fontFamily: font, fontSize: 12, color: muted }}>{item.note}</Text>}
                </View>
                {selected && (
                  <Svg width={18} height={18} viewBox="0 0 24 24">
                    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={accent} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                )}
              </Pressable>
            );
          }}
        />
      </View>
    </View>
  );
}

/** The chip: current place, a spinner while that place's figures load, an error with a retry, and the sheet. */
export function CityChip() {
  const { c } = useLiveData();
  const city = useAdminCity();
  const status = useOverviewStatus();
  const scale = Math.min(useWindowDimensions().width, 600) / 393;
  const [open, setOpen] = useState(false);
  // Follows the request itself (which times out), never a comparison with the data shown,
  // so a failed or late read cannot leave the spinner running.
  const loading = status?.city === city && status.state === 'loading';
  const failed = status?.city === city && status.state === 'error';
  const choose = (id: string) => {
    setOpen(false);
    if (id === city) return;
    void adminCity.choose(id);
    c.refresh('adminCity');
  };
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 * scale }}>
      <Pressable
        testID="737:981"
        accessibilityRole="button"
        accessibilityLabel={tr('Choose city') + ': ' + nameOf(city)}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          minWidth: 111 * scale,
          height: 27 * scale,
          paddingLeft: 7.9 * scale,
          paddingRight: 9 * scale,
          gap: 5 * scale,
          borderRadius: 8 * scale,
          borderWidth: 0.5,
          borderColor: '#00000033',
          backgroundColor: pressed ? '#edfbff' : '#ffffff',
        })}
      >
        <Image
          source={require('../../../assets/figma/mobile/q36-locate.svg')}
          accessible={false}
          style={{ width: 13.94 * scale, height: 13.94 * scale }}
        />
        <Text numberOfLines={1} style={{ fontFamily: font, fontSize: 13 * scale, color: ink, flexShrink: 1 }}>{nameOf(city)}</Text>
        {loading ? (
          <ActivityIndicator size="small" color={accent} style={{ transform: [{ scale: 0.7 }] }} />
        ) : (
          <Svg width={10 * scale} height={10 * scale} viewBox="0 0 24 24">
            <Path d="M6 9l6 6 6-6" stroke="#22222299" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        )}
      </Pressable>
      {failed && (
        <View accessibilityRole="alert" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 * scale }}>
          <Text numberOfLines={2} style={{ flex: 1, fontFamily: font, fontSize: 11 * scale, lineHeight: 13 * scale, color: '#c0392b' }}>
            {tr(overviewFailed)}
          </Text>
          <Pressable
            testID="q36-city-retry"
            accessibilityRole="button"
            accessibilityLabel={tr('Try again')}
            onPress={() => c.refresh('adminCity')}
            hitSlop={8}
            style={({ pressed }) => ({ paddingHorizontal: 4, opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={{ fontFamily: bold, fontSize: 12 * scale, color: accent }}>{tr('Try again')}</Text>
          </Pressable>
        </View>
      )}
      <Modal visible={open} transparent animationType="slide" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <CitySheet city={city} onChoose={choose} onClose={() => setOpen(false)} />
      </Modal>
    </View>
  );
}
