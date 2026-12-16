import { ScreenHeader } from '../ScreenHeader';
import { tr, uiLocale } from '../../../i18n/messages';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Image } from 'expo-image';
import {
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { editEventMessage, removeEventMessage, sendEventMessage, type OceanEvent } from '../../../lib/services';
import { initials } from '../communityView';
import { useKeyboardOpen } from '../components';
import { styles as type, useLiveData } from '../live';
import { SlidingSheet } from '../SlidingSheet';
import { useEventConversation } from '../useEventConversation';
import { useMemberAvatars } from '../useMemberAvatars';
import { result } from '../workflow';

const menuIcon = require('../../../../assets/figma/mobile/57e4f.svg');
const sendIcon = require('../../../../assets/figma/mobile/b9588.svg');

const dayKey = (timestamp: string) => new Date(timestamp).toDateString();
function dayLabel(timestamp: string) {
  const date = new Date(timestamp);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Today';
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Yesterday';
  return date.toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

function Composer({ eventId, editing, submit, finish }: {
  eventId: string;
  editing: string | null;
  submit: (text: string) => Promise<void>;
  finish: () => void;
}) {
  const { c } = useLiveData();
  const [draft, setDraft] = useState(() => c.chatDrafts.get(eventId) ?? '');
  function update(value: string) {
    if (value) c.chatDrafts.set(eventId, value);
    else c.chatDrafts.delete(eventId);
    setDraft(value);
  }
  const send = () => c.run(async () => {
    if (!draft.trim()) return;
    await submit(draft.trim());
    // A slow response must not erase text typed after the send.
    if (c.chatDrafts.get(eventId) === draft) update('');
    finish();
  }, true);
  return (
    <>
      {!!editing && (
        <View style={s.editing}>
          <Text style={s.link}>{tr('Editing message')}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Cancel')}
            onPress={() => {
              update('');
              finish();
            }}
          >
            <Text style={s.link}>✕</Text>
          </Pressable>
        </View>
      )}
      <View style={s.composer}>
        <TextInput
          testID="event-chat-input"
          accessibilityLabel={tr('Message')}
          multiline
          maxLength={2000}
          placeholder={tr('Type a message…')}
          placeholderTextColor="#526873"
          value={draft}
          onChangeText={update}
          style={s.input}
        />
        <Pressable
          testID="event-chat-send"
          accessibilityLabel={tr('Send')}
          accessibilityRole="button"
          accessibilityState={{ disabled: !draft.trim() }}
          disabled={!draft.trim()}
          onPress={send}
          style={s.iconButton}
        >
          <View style={[s.send, !draft.trim() && s.sendDisabled]}>
            <Image source={sendIcon} style={s.sendArt} contentFit="contain" />
          </View>
        </Pressable>
      </View>
    </>
  );
}

function Conversation({ event }: { event: OceanEvent }) {
  const { c } = useLiveData();
  const chat = useEventConversation(event.id, c.user!.id);
  const [editing, setEditing] = useState<string | null>(null);
  const avatars = useMemberAvatars(chat.messages.filter(m => m.user_id !== c.user?.id).map(m => m.user_id));
  const submit = async (text: string) => {
    if (editing) chat.accept(result(await editEventMessage(event.id, editing, text))!);
    else chat.accept(result(await sendEventMessage(event.id, text))!);
  };
  const options = (item: (typeof chat.messages)[number]) =>
    Alert.alert(tr('Message options'), undefined, [
      {
        text: tr('Edit'),
        onPress: () => {
          if (editing === item.id) return;
          c.chatDrafts.set(event.id, item.body);
          setEditing(item.id);
        },
      },
      {
        text: tr('Remove'),
        style: 'destructive',
        onPress: () =>
          c.run(async () => {
            chat.accept(result(await removeEventMessage(event.id, item.id))!);
            if (editing === item.id) {
              setEditing(null);
              c.chatDrafts.delete(event.id);
            }
          }, true),
      },
      { text: tr('Cancel'), style: 'cancel' },
    ]);
  return (
    <>
      <FlatList
        testID="event-chat-timeline"
        inverted={chat.messages.length > 0}
        style={s.timeline}
        contentContainerStyle={s.messages}
        data={chat.messages}
        keyExtractor={(message) => message.id}
        keyboardShouldPersistTaps="handled"
        maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 48 }}
        ListEmptyComponent={
          <Text style={s.notice}>
            {chat.loading ? tr('Loading messages…') : chat.error ? '' : tr('No messages yet.')}
          </Text>
        }
        ListFooterComponent={
          chat.hasEarlier ? (
            <Pressable
              disabled={chat.loadingEarlier}
              accessibilityRole="button"
              onPress={chat.loadEarlier}
              style={s.earlier}
            >
              <Text style={s.link}>
                {chat.loadingEarlier
                  ? tr('Loading…')
                  : chat.historyError
                    ? tr('Retry loading earlier messages')
                    : tr('Earlier messages')}
              </Text>
            </Pressable>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const mine = item.user_id === c.user?.id;
          const author = mine
            ? 'You'
            : item.name || (event.owner_id === item.user_id ? 'Organizer' : 'Participant');
          const older = chat.messages[index + 1];
          return (
            <View>
              {(!older || dayKey(older.created_at) !== dayKey(item.created_at)) && (
                <Text style={s.day}>{dayLabel(item.created_at)}</Text>
              )}
              <View style={[s.message, mine && s.alignRight]}>
                {!mine && (
                  <View accessible={false} style={s.avatar}>
                    {avatars[item.user_id] ? (
                      <Image cachePolicy="memory" source={{ uri: avatars[item.user_id] }} contentFit="cover" style={s.avatarPhoto} />
                    ) : (
                      <Text style={s.initial}>{initials(author)}</Text>
                    )}
                  </View>
                )}
                <Pressable
                  disabled={!mine || !!item.deleted_at}
                  onLongPress={() => options(item)}
                  delayLongPress={350}
                  accessibilityHint={mine && !item.deleted_at ? tr('Long press to edit or remove') : undefined}
                  style={[s.bubble, mine && s.ownBubble, !!item.deleted_at && s.removedBubble]}
                >
                  <Text style={[s.author, mine && !item.deleted_at && s.ownText, !!item.deleted_at && { color: '#8a99a1' }]}>{author}</Text>
                  {item.deleted_at ? (
                    <Text style={[s.body, s.removed]}>{tr('This message was removed')}</Text>
                  ) : (
                    <Text selectable style={[s.body, mine && s.ownText]}>
                      {item.body}
                    </Text>
                  )}
                  <Text style={[s.time, mine && !item.deleted_at && s.ownText]}>
                    {new Date(item.created_at).toLocaleTimeString(uiLocale(), {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {item.edited_at && !item.deleted_at ? ' · ' + tr('Edited') : ''}
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        }}
      />
      {!!chat.error && (
        <Pressable accessibilityRole="button" onPress={chat.refresh} style={s.earlier}>
          <Text style={s.link}>{tr('Could not refresh the conversation. Retry')}</Text>
        </Pressable>
      )}
      <Composer
        key={editing ?? 'compose'}
        eventId={event.id}
        editing={editing}
        submit={submit}
        finish={() => setEditing(null)}
      />
    </>
  );
}

// Figma 258:1078 · Event Group Chat
export function EventGroupChatScreen() {
  const { c, data, loading } = useLiveData();
  const [menu, setMenu] = useState(false);
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardOpen();
  const event = data.events.find((row) => row.id === c.values.eventId);
  const member =
    !!event &&
    !!c.user &&
    (event.owner_id === c.user.id ||
      data.registrations.some(
        (r) => r.event_id === event.id && r.owner_id === c.user?.id && r.status === 'approved',
      ));
  return (
    <KeyboardAvoidingView
      testID="frame-258:1078"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={s.screen}
    >
      <View
        style={[
          s.page,
          {
            paddingTop: insets.top + 10,
            paddingBottom: keyboard ? 6 : Math.max(insets.bottom, 12),
          },
        ]}
      >
        <ScreenHeader
          title={tr('Group Chat')}
          backId="258:1098"
          trailing={
            event ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={tr('Conversation options')}
                onPress={() => {
                  Keyboard.dismiss();
                  setMenu(true);
                }}
                style={[s.iconButton, s.menu]}
              >
                <Image source={menuIcon} style={s.menuArt} contentFit="contain" />
              </Pressable>
            ) : (
              <View style={s.iconButton} />
            )
          }
        />
        {event && (
          <Text style={[s.subtitle, { textAlign: 'center' }]} numberOfLines={2}>
            {event.title}
          </Text>
        )}
        {member && event ? (
          <Conversation key={c.user!.id + event.id} event={event} />
        ) : (
          <Text style={s.notice}>
            {loading
              ? tr('Loading the event…')
              : tr('The conversation is open to the organizer and approved participants.')}
          </Text>
        )}
      </View>
      {menu && event && (
        <SlidingSheet
          id="event-chat-menu"
          title={tr('Conversation options')}
          edge="bottom"
          onClose={() => setMenu(false)}
        >
          {(dismiss) => (
            <>
              <Text style={type.title}>{event.title}</Text>
              <Pressable
                accessibilityRole="button"
                style={s.option}
                onPress={() => dismiss(() => c.go('258:735'))}
              >
                <Text style={s.link}>{tr('Event details')}</Text>
              </Pressable>
              {member && (
                <Pressable
                  accessibilityRole="button"
                  style={s.option}
                  onPress={() => dismiss(() => c.go('258:978'))}
                >
                  <Text style={s.link}>{tr('Participants')}</Text>
                </Pressable>
              )}
            </>
          )}
        </SlidingSheet>
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff', alignItems: 'center' },
  page: { width: '100%', maxWidth: 600, flex: 1, minHeight: 0 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  menu: { backgroundColor: '#a5e0f2', borderRadius: 22 },
  menuArt: { width: 24, height: 24 },
  subtitle: {
    fontFamily: 'AfacadFlux_400Regular',
    color: '#334e5b',
    fontSize: 13,
    textAlign: 'center',
  },
  timeline: { flex: 1, minHeight: 0 },
  messages: { paddingHorizontal: 18, paddingVertical: 6 },
  day: {
    textAlign: 'center',
    fontFamily: 'AfacadFlux_600SemiBold',
    color: '#526873',
    fontSize: 14,
    marginVertical: 10,
  },
  message: { flexDirection: 'row', alignItems: 'center', gap: 7, marginVertical: 5 },
  alignRight: { justifyContent: 'flex-end' },
  bubble: {
    flexShrink: 1,
    maxWidth: '80%',
    minWidth: 72,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0dce2',
    backgroundColor: '#fff',
  },
  ownBubble: { backgroundColor: '#43c4d6', borderColor: '#43c4d6' },
  ownText: { color: '#fff' },
  removedBubble: { backgroundColor: '#eef2f4', borderColor: '#dde5e9' },
  avatar: {
    overflow: 'hidden',
    height: 32,
    width: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e0f4f8',
  },
  avatarPhoto: { width: 32, height: 32, borderRadius: 16 },
  removed: { fontStyle: 'italic', color: '#8a99a1' },
  editing: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 22,
    marginTop: 4,
  },
  initial: { color: '#246074', fontFamily: 'AfacadFlux_700Bold', fontSize: 14 },
  author: { fontFamily: 'AfacadFlux_700Bold', color: '#193e4b', fontSize: 16 },
  body: { fontFamily: 'AfacadFlux_400Regular', color: '#0e2932', fontSize: 16 },
  time: {
    fontFamily: 'AfacadFlux_400Regular',
    color: '#314f59',
    fontSize: 12,
    alignSelf: 'flex-end',
    marginTop: 3,
  },
  composer: {
    flexDirection: 'row',
    paddingLeft: 14,
    paddingRight: 3,
    marginHorizontal: 18,
    marginTop: 4,
    alignItems: 'flex-end',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#bacbd1',
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    maxHeight: 100,
    paddingVertical: 10,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#16323b',
  },
  send: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#108097',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { backgroundColor: '#7a969f' },
  sendArt: { width: 20, height: 20 },
  earlier: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  link: { fontFamily: 'AfacadFlux_600SemiBold', color: '#075e74', fontSize: 16 },
  option: { minHeight: 46, justifyContent: 'center' },
  notice: {
    margin: 20,
    textAlign: 'center',
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 16,
    color: '#526873',
  },
});
