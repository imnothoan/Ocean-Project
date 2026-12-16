import { tr } from '../../../i18n/messages';
import { useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { type OceanEvent } from '../../../lib/services';
import { api } from '../../../lib/api';
import { result } from '../workflow';
import { Frame } from '../components';
import { initials, matchesQuery } from '../communityView';
import { useMemberAvatars } from '../useMemberAvatars';
import { FlowSection, SmallButton, styles as text, useLiveData } from '../live';

type TeamMember = {
  member_id: string;
  display_name: string;
  team_role: string;
  is_organizer: boolean;
};

function TeamDirectory({ event }: { event: OceanEvent }) {
  const { c } = useLiveData();
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setError(false);
    async function read() {
      const rows = result(await api.get<TeamMember[]>(`/api/events/${event.id}/team`, request.signal)) ?? [];
      if (!request.signal.aborted) setTeam(rows);
    }
    read()
      .catch(() => {
        if (!request.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [event.id, attempt]);
  const avatars = useMemberAvatars(team.map((person) => person.member_id));
  const registered = team.filter((person) => !person.is_organizer).length;
  const filtered = team.filter((person) =>
    matchesQuery(search, person.display_name, person.team_role),
  );
  function mention(name: string) {
    const prefix = '@' + name + ' ';
    const previous = c.chatDrafts.get(event.id) ?? '';
    if (!previous.includes(prefix) && (prefix + previous).length <= 2000)
      c.chatDrafts.set(event.id, prefix + previous);
    c.go('258:1078');
  }
  return (
    <>
      <Text style={s.title}>{event.title}</Text>
      {loading ? (
        <Text style={s.count}>{tr('Loading participants…')}</Text>
      ) : error ? (
        <SmallButton
          label={tr('Could not load the team. Retry')}
          onPress={() => setAttempt((n) => n + 1)}
        />
      ) : team.length ? (
        <>
          <Text style={s.count}>
            {tr('{registered} approved{value}', {
              registered,
              value:
                event.capacity != null
                  ? tr(' · {value} spots available', { value: Math.max(0, event.capacity - registered) })
                  : '',
            })}
          </Text>
          <View style={s.search}>
            <TextInput
              testID="258:983"
              placeholder={tr('Search participants')}
              placeholderTextColor="#526873"
              accessibilityLabel={tr('Search participants')}
              value={search}
              onChangeText={setSearch}
              style={s.input}
            />
            <Image
              accessible={false}
              source={require('../../../../assets/figma/mobile/75b76.svg')}
              style={s.searchIcon}
            />
          </View>
          {filtered.map((person) => (
            <View style={s.row} key={person.member_id}>
              <View style={s.avatar}>
                {avatars[person.member_id] ? (
                  <Image
                    accessible={false}
                    cachePolicy="memory" source={{ uri: avatars[person.member_id] }}
                    contentFit="cover"
                    style={s.photo}
                  />
                ) : (
                  <Text style={s.initial}>{initials(person.display_name)}</Text>
                )}
              </View>
              <View style={s.byline}>
                <Text style={text.title}>{person.display_name}</Text>
                <Text style={text.body}>{tr(person.team_role)}</Text>
              </View>
              {person.member_id !== c.user?.id && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('Mention {display_name} in group chat', {
                    display_name: person.display_name,
                  })}
                  onPress={() => mention(person.display_name)}
                  style={s.mention}
                >
                  <Text style={s.link}>{tr('Mention')}</Text>
                </Pressable>
              )}
            </View>
          ))}
          {!filtered.length && <Text style={text.body}>{tr('No matching participants.')}</Text>}
        </>
      ) : (
        <Text style={text.body}>
          {tr('The team list is available to the organizer and approved participants.')}
        </Text>
      )}
    </>
  );
}

// Figma 258:978 · Event Participants
export function EventParticipantsScreen() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((row) => row.id === c.values.eventId);
  const checked = !!event && data.checkins.some((item) => item.event_id === event.id);
  return (
    <Frame
      toolbar={{ title: 'Participants', backId: '258:1025' }}
      id="258:978"
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        event && c.user ? (
          <View style={s.footer}>
            <Pressable accessibilityRole="button" onPress={() => c.go('258:1078')} style={s.primary}>
              <Text style={s.primaryLabel}>{tr('Open group chat')}</Text>
            </Pressable>
            {event.owner_id !== c.user.id && (
              <Pressable
                accessibilityRole="button"
                onPress={() => c.go(checked ? '258:1450' : '258:1135')}
                style={s.outline}
              >
                <Text style={s.outlineLabel}>{checked ? tr('View certificate') : tr('Check-in')}</Text>
              </Pressable>
            )}
          </View>
        ) : undefined
      }
    >
      <FlowSection top={128}>
        {event && c.user ? (
          <TeamDirectory key={c.user.id + event.id} event={event} />
        ) : (
          <>
            <Text style={s.count}>
              {loading ? tr('Loading event…') : tr('Choose an event to see its team.')}
            </Text>
            {!loading && <SmallButton label={tr('Find events')} onPress={() => c.go('258:426')} />}
          </>
        )}
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  title: { ...text.heading, textAlign: 'center', fontSize: 26, marginTop: 0 },
  count: { ...text.body, textAlign: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#eef1f2',
    marginVertical: 6,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#233b47',
  },
  searchIcon: { height: 18, width: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#d9e2e6',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#ddf4f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { ...text.title, color: '#195c73', fontSize: 14 },
  byline: { flex: 1, minWidth: 0 },
  mention: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e0f5fb',
  },
  link: { color: '#075e74', fontSize: 16, fontFamily: 'AfacadFlux_700Bold' },
  primary: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: '#43c4d6',
  },
  footer: { paddingHorizontal: 20, paddingTop: 8, gap: 10, backgroundColor: '#fff' },
  photo: { width: 36, height: 36, borderRadius: 18 },
  primaryLabel: { ...text.title, color: '#fff' },
  outlineLabel: { color: '#43c4d6', fontSize: 16, fontFamily: 'AfacadFlux_700Bold' },
  outline: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#43c4d6',
  },
});
