import { eventPhotoUrl } from './eventPhotos';
import { Image } from 'expo-image';
import { Text, TextInput, View } from 'react-native';
import { useLiveData, FlowSection, ListRow, SmallButton, styles } from './live';
import { supabase, moderateEventParticipant, type OceanEvent } from '../../lib/supabase';
import { useState } from 'react';
import { matchesQuery } from './communityView';
import { result } from './workflow';

export function EventList({ organizer = false }: { organizer?: boolean }) {
  const { c, data, loading } = useLiveData();
  const today = Date.now();
  const registrations = data.registrations.filter((r) => r.owner_id === c.user?.id);
  const list = organizer
    ? data.events.filter((e) => e.owner_id === c.user?.id)
    : data.events.filter((e) => registrations.some((r) => r.event_id === e.id));
  const open = (event: OceanEvent, id: string) => {
    c.setValue('eventId', event.id);
    c.go(id);
  };
  const group = (title: string, upcoming: boolean) => {
    const filtered = list.filter(
      (e) => (!e.ended_at && Date.parse(e.event_date) >= today) === upcoming,
    );
    return (
      <>
        <Text style={styles.heading}>{title}</Text>
        {filtered.map((e) => {
          const reg = registrations.find((r) => r.event_id === e.id);
          const checked = data.checkins.some((r) => r.event_id === e.id);
          return (
            <ListRow
              key={e.id}
              media={
                <Image
                  accessibilityLabel={
                    e.cover_path ? 'Event cover photo' : 'Coastal event illustration'
                  }
                  source={
                    e.cover_path
                      ? {
                          uri: supabase.storage.from('event-photos').getPublicUrl(e.cover_path).data
                            .publicUrl,
                        }
                      : require('../../../assets/figma/mobile/7e54a.jpg')
                  }
                  contentFit="cover"
                  style={{ height: 116, borderRadius: 10 }}
                />
              }
              title={e.title}
              description={[
                new Date(e.event_date).toLocaleString(),
                e.location,
                organizer ? '' : reg?.status,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              <View style={styles.actions}>
                <SmallButton
                  label={organizer ? 'Manage event' : 'View details'}
                  onPress={() => open(e, organizer ? '258:1389' : '258:735')}
                />
                {reg?.status === 'approved' && (
                  <>
                    <SmallButton label="Checklist" onPress={() => open(e, '258:842')} />
                    <SmallButton label="Group chat" onPress={() => open(e, '258:1078')} />
                  </>
                )}
                {reg?.status === 'approved' && !checked && (
                  <SmallButton label="Check-in" onPress={() => open(e, '258:1135')} />
                )}
                {checked && (
                  <>
                    <SmallButton label="Certificate" onPress={() => open(e, '258:1450')} />
                    <SmallButton label="Feedback" onPress={() => open(e, '258:1500')} />
                  </>
                )}
                {!upcoming && (
                  <SmallButton
                    label={organizer ? 'Post recap' : 'View recap'}
                    onPress={() => open(e, organizer ? '1356:310' : '1356:3049')}
                  />
                )}
              </View>
            </ListRow>
          );
        })}
        {!filtered.length && (
          <Text style={styles.body}>{loading ? 'Loading events…' : 'No events here yet.'}</Text>
        )}
      </>
    );
  };
  return (
    <FlowSection top={124}>
      <View style={styles.actions}>
        <SmallButton label="Calendar" onPress={() => c.go('258:614')} />
        <SmallButton
          label={organizer ? 'Create event' : 'Organizer'}
          onPress={() => c.go(organizer ? '258:1226' : '564:290')}
        />
      </View>
      {group(organizer ? 'Your events' : 'Your next events', true)}
      {group('Past activities', false)}
    </FlowSection>
  );
}

export function RegistrationReview() {
  const { c, data, loading } = useLiveData();
  const event = data.events.find((e) => e.id === c.values.eventId);
  const owner = !!c.user && event?.owner_id === c.user.id;
  const [search, setSearch] = useState('');
  const people = data.registrations.filter(
    (r) =>
      r.event_id === event?.id &&
      matchesQuery(search, r.participant_name, r.volunteer_role, r.status),
  );
  const approve = (id: string, status: 'approved' | 'rejected') =>
    c.run(async () => {
      result(await moderateEventParticipant(id, status));
      c.refresh();
    }, true);
  return (
    <FlowSection top={128}>
      {event?.cover_path && (
        <Image
          accessible={false}
          source={{ uri: eventPhotoUrl(event.cover_path) }}
          contentFit="cover"
          style={{ width: '100%', aspectRatio: 353 / 186, borderRadius: 10 }}
        />
      )}
      {event && <Text style={styles.heading}>{event.title}</Text>}
      {owner && (
        <TextInput
          accessibilityLabel="Search registrations"
          placeholder="Search by name, activity role or status"
          placeholderTextColor="#526873"
          value={search}
          onChangeText={setSearch}
          style={[styles.row, styles.body, { minHeight: 44 }]}
        />
      )}
      {people.map((p) => (
        <ListRow
          key={p.id}
          title={p.participant_name}
          description={[p.volunteer_role, p.status].filter(Boolean).join(' · ')}
        >
          {owner && (
            <View style={styles.actions}>
              {p.status !== 'approved' && (
                <SmallButton label="Approve" onPress={() => approve(p.id, 'approved')} />
              )}
              {p.status !== 'rejected' && (
                <SmallButton label="Reject" onPress={() => approve(p.id, 'rejected')} />
              )}
            </View>
          )}
        </ListRow>
      ))}
      {!people.length && (
        <Text style={styles.body}>
          {loading ? 'Loading participants…' : 'No participants to display.'}
        </Text>
      )}
    </FlowSection>
  );
}

export function EventRecapMemories() {
  const { c, data, loading } = useLiveData();
  const eventId = c.values.eventId;
  const checked = data.checkins.some((r) => r.event_id === eventId);
  const recaps = data.recaps.filter((r) => r.event_id === eventId);
  return (
    <>
      <Text style={[styles.heading, { textAlign: 'center' }]}>Some memories…</Text>
      {recaps.map((r) => (
        <View key={r.id} style={{ gap: 10 }}>
          <Text style={styles.body}>{r.body}</Text>
          {r.photo_path && (
            <Image
              accessible
              accessibilityLabel="Event recap photo"
              source={{ uri: eventPhotoUrl(r.photo_path) }}
              contentFit="cover"
              style={{ aspectRatio: 285 / 165, width: '88%', borderRadius: 16 }}
            />
          )}
        </View>
      ))}
      {!recaps.length && (
        <Text style={styles.body}>{loading ? 'Loading recap…' : 'No recap published yet.'}</Text>
      )}
      {checked && (
        <View style={styles.actions}>
          <SmallButton label="View certificate" selected onPress={() => c.go('258:1450')} />
          <SmallButton label="Add feedback" onPress={() => c.go('258:1500')} />
        </View>
      )}
    </>
  );
}
