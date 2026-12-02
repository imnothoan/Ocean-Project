import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlowSection, useLiveData } from './live';

const interests = [
  ['666:4400', 'Beach cleanup'],
  ['666:4402', 'Wildlife'],
  ['666:4404', 'Zero waste'],
  ['666:4406', 'Education'],
  ['666:4408', 'Recycling'],
] as const;
const topics = [
  ['115:473', 'Beach cleanup'],
  ['115:475', 'Wildlife'],
  ['115:477', 'Zero waste'],
  ['115:479', 'Education'],
] as const;

function Chip({
  id,
  label,
  selected,
  choose,
  role,
}: {
  id: string;
  label: string;
  selected: boolean;
  choose: () => void;
  role: 'checkbox' | 'radio';
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      onPress={choose}
      style={[s.chip, selected && s.on]}
    >
      <Text style={[s.label, selected && s.white]}>{label}</Text>
    </Pressable>
  );
}

export function ProfileInterests() {
  const { c, data } = useLiveData();
  const selected = (c.values['profile:interests'] ?? data.profile.interests.join('|'))
    .split('|')
    .filter(Boolean);
  return (
    <FlowSection top={633}>
      <Text style={s.heading}>Interests</Text>
      <View style={s.wrap}>
        {interests.map(([id, label]) => (
          <Chip
            key={id}
            id={id}
            label={label}
            role="checkbox"
            selected={selected.includes(label)}
            choose={() =>
              c.setValue(
                'profile:interests',
                (selected.includes(label)
                  ? selected.filter((name) => name !== label)
                  : [...selected, label]
                ).join('|'),
              )
            }
          />
        ))}
      </View>
      <Pressable
        testID="666:4411"
        accessibilityRole="button"
        onPress={c.binding.actions['666:4411']}
        style={s.save}
      >
        <Text style={[s.heading, s.white]}>Save changes</Text>
      </Pressable>
    </FlowSection>
  );
}

export function PostTopics() {
  const { c } = useLiveData();
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="handled"
      showsHorizontalScrollIndicator
      contentContainerStyle={s.rail}
    >
      {topics.map(([id, label]) => (
        <Chip
          key={id}
          id={id}
          label={label}
          role="radio"
          selected={(c.values.topic || 'Beach cleanup') === label}
          choose={() => c.setValue('topic', label)}
        />
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  rail: { alignItems: 'center', columnGap: 7, paddingRight: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#edfbff',
    borderWidth: 1,
    borderColor: '#a5e0f2',
    borderRadius: 17,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  on: { backgroundColor: '#0186a8', borderColor: '#0186a8' },
  label: { fontSize: 14, fontFamily: 'AfacadFlux_700Bold', color: '#0a6379' },
  white: { color: '#fff' },
  heading: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#3f596b' },
  save: {
    marginTop: 9,
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#0186a8',
  },
});
