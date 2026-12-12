import { topics } from './communityView';
import { tr } from '../../i18n/messages';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLiveData } from './live';

const interests = [
  ['666:4400', 'Beach cleanup'],
  ['666:4402', 'Wildlife'],
  ['666:4404', 'Zero waste'],
  ['666:4406', 'Education'],
  ['666:4408', 'Recycling'],
] as const;

export function formatInterest(value: string) {
  return interests.some(([, label]) => label === value) ? tr(value) : value;
}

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
  const draft = c.values['profile:interests'];
  const selected: string[] = draft ? JSON.parse(draft) : data.profile.interests;
  const options: (readonly [string, string])[] = [
    ...interests,
    ...data.profile.interests
      .filter((value) => !interests.some(([, name]) => name === value))
      .map((value, i) => ['custom-interest-' + i, value] as const),
  ];
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.heading}>{tr('Interests')}</Text>
      <View style={s.wrap}>
        {options.map(([id, label]) => (
          <Chip
            key={id}
            id={id}
            label={formatInterest(label)}
            role="checkbox"
            selected={selected.includes(label)}
            choose={() =>
              c.setValue(
                'profile:interests',
                JSON.stringify(
                  selected.includes(label)
                    ? selected.filter((name) => name !== label)
                    : [...selected, label],
                ),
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
        <Text style={[s.heading, s.white]}>{tr('Save changes')}</Text>
      </Pressable>
    </View>
  );
}

export function PostTopics() {
  const { c } = useLiveData();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={tr('Post topic')} style={s.wrap}>
      {topics.map(([id, label]) => (
        <Chip
          key={id}
          id={id}
          label={tr(label)}
          role="radio"
          selected={(c.values.topic || 'Beach cleanup') === label}
          choose={() => c.setValue('topic', label)}
        />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    maxWidth: '100%',
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#edfbff',
    borderWidth: 1,
    borderColor: '#a5e0f2',
    borderRadius: 17,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  on: { backgroundColor: '#076e85', borderColor: '#076e85' },
  label: { fontSize: 16, fontFamily: 'AfacadFlux_700Bold', color: '#0a6379' },
  white: { color: '#fff' },
  heading: { fontSize: 17, fontFamily: 'AfacadFlux_700Bold', color: '#3f596b' },
  save: {
    marginTop: 9,
    minHeight: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    backgroundColor: '#076e85',
  },
});
