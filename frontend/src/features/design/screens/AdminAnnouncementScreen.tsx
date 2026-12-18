import { useRef, useState, type ComponentRef } from 'react';
import { Alert, Keyboard, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { tr, trCount } from '../../../i18n/messages';
import type { OceanNotification } from '../../../lib/services';
import { DetailPage } from '../DetailPage';
import { k } from '../EventFormKit';
import { useLiveData } from '../live';
import { NoticeCard } from '../NoticeCard';
import { formStyles as f, placeholderColor } from '../announcementFormStyles';
import {
  ANNOUNCEMENT_BODY_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  RECRUIT_TEMPLATE,
  notSetUp,
  sendAnnouncement,
  type AnnouncementKind,
} from '../announcementApi';

/** Asks before replacing or clearing what the admin typed. Native Alert, browser confirm on web. */
function ask(heading: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(heading + '\n\n' + message)) onYes();
    return;
  }
  Alert.alert(heading, message, [
    { text: tr('Cancel'), style: 'cancel' },
    { text: action, onPress: onYes },
  ]);
}

// Admin → every regular member (not admin, not ctv). Opened from Q-37 ("Send announcement").
// The server picks the recipients and writes the notifications.
// Form styling follows Figma Q-39 (Volunteer Application); see announcementFormStyles.ts.
export function AdminAnnouncementScreen() {
  const { c } = useLiveData();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [pinned, setPinned] = useState(false);
  // 'recruit' only after the recruiting template; it stays through manual edits until the
  // template is cleared or both fields are emptied.
  const [kind, setKind] = useState<AnnouncementKind>('announcement');
  const [focused, setFocused] = useState<'' | 'title' | 'body'>('');
  const [sending, setSending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string } | null>(null);
  // A ref, not only state: two taps in the same frame both see sending === false.
  const lock = useRef(false);
  const bodyInput = useRef<ComponentRef<typeof TextInput> | null>(null);

  const hasText = !!title.trim() || !!body.trim();
  const ready = !!title.trim() && !!body.trim() && !sending;
  const preview: OceanNotification = {
    id: 'announcement-preview',
    user_id: c.user?.id ?? '',
    title: title.trim() || tr('Announcement title'),
    body: body.trim() || tr('Your message appears here.'),
    report_id: null,
    read_at: null,
    created_at: new Date().toISOString(),
    kind,
    pinned,
  };

  function edit(nextTitle: string, nextBody: string) {
    setTitle(nextTitle);
    setBody(nextBody);
    if (!nextTitle.trim() && !nextBody.trim()) setKind('announcement');
  }

  function applyRecruitTemplate() {
    const apply = () => {
      setTitle(RECRUIT_TEMPLATE.title);
      setBody(RECRUIT_TEMPLATE.body);
      setPinned(RECRUIT_TEMPLATE.pinned);
      setKind(RECRUIT_TEMPLATE.kind);
      setOutcome(null);
    };
    if (!hasText) return apply();
    ask(tr('Recruit volunteers'), tr('Replace the current text with this template?'), tr('Replace'), apply);
  }

  function clearTemplate() {
    const clear = () => {
      setTitle('');
      setBody('');
      setPinned(false);
      setKind('announcement');
    };
    if (!hasText) return clear();
    ask(tr('Clear template'), tr('Clear the title and message?'), tr('Clear template'), clear);
  }

  async function send() {
    if (lock.current) return;
    lock.current = true;
    setSending(true);
    setOutcome(null);
    try {
      const { data, error } = await sendAnnouncement({ title, body, pinned, kind });
      if (error) {
        setOutcome({
          ok: false,
          text: notSetUp(error)
            ? tr('This feature is not set up on the server yet.')
            : error.status === 409
              ? tr('This announcement was just sent. Wait a minute before sending it again.')
              : error.status === 403
                ? tr('Only administrators can send announcements.')
                : tr('Could not send the announcement: {message}', { message: error.message }),
        });
        return;
      }
      setOutcome({ ok: true, text: trCount(data.recipients, 'Sent to {count} user', 'Sent to {count} users') });
      setTitle('');
      setBody('');
      setPinned(false);
      setKind('announcement');
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  function confirm() {
    if (!ready || lock.current) return;
    ask(
      tr('Send this announcement?'),
      tr('Every regular member will see “{title}” in their notifications. This cannot be undone.', {
        title: tr(title.trim()),
      }),
      tr('Send'),
      () => void send(),
    );
  }

  const bottom = (
    <View style={k.footer}>
      <Pressable
        testID="announcement-send"
        accessibilityRole="button"
        accessibilityState={{ disabled: !ready, busy: sending }}
        disabled={!ready}
        onPress={confirm}
        style={[f.submit, !ready && s.disabled]}
      >
        <Text style={f.buttonText}>{sending ? tr('Sending…') : tr('Send')}</Text>
      </Pressable>
    </View>
  );

  const templates = [
    {
      id: 'announcement-template-recruit',
      label: tr('Recruit volunteers'),
      selected: kind === 'recruit',
      disabled: false,
      press: applyRecruitTemplate,
    },
    {
      id: 'announcement-template-clear',
      label: tr('Clear template'),
      selected: false,
      disabled: kind === 'announcement' && !hasText && !pinned,
      press: clearTemplate,
    },
  ];

  return (
    <DetailPage title={tr('Send announcement')} back={() => c.go('722:6967')} bottomControls={bottom}>
      <View style={f.form}>
        <View style={f.field}>
          <Text style={f.label}>{tr('Quick templates')}</Text>
          <View style={f.segments}>
            {templates.map((t) => (
              <Pressable
                key={t.id}
                testID={t.id}
                accessibilityRole="button"
                accessibilityState={{ selected: t.selected, disabled: t.disabled }}
                disabled={t.disabled}
                onPress={t.press}
                hitSlop={{ top: 3, bottom: 3 }}
                style={[f.segment, t.selected && f.selectedSegment, t.disabled && s.disabled]}
              >
                <Text style={[f.segmentText, t.selected && f.selectedText]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={f.field}>
          <Text style={f.label}>{tr('Title')}</Text>
          <View style={[f.inputBox, focused === 'title' && f.focused]}>
            <TextInput
              testID="announcement-title"
              accessibilityLabel={tr('Title')}
              value={title}
              onChangeText={(text) => edit(text, body)}
              maxLength={ANNOUNCEMENT_TITLE_MAX}
              placeholder={tr('Announcement title')}
              placeholderTextColor={placeholderColor}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => bodyInput.current?.focus()}
              onFocus={() => setFocused('title')}
              onBlur={() => setFocused('')}
              style={f.input}
            />
            <Text style={f.counter}>
              {title.length}/{ANNOUNCEMENT_TITLE_MAX}
            </Text>
          </View>
        </View>

        <View style={f.field}>
          <Text style={f.label}>{tr('Announcement message')}</Text>
          <View style={[f.inputBox, f.notes, focused === 'body' && f.focused]}>
            <TextInput
              ref={bodyInput}
              testID="announcement-body"
              accessibilityLabel={tr('Announcement message')}
              value={body}
              onChangeText={(text) => edit(title, text)}
              maxLength={ANNOUNCEMENT_BODY_MAX}
              placeholder={tr('Your message appears here.')}
              placeholderTextColor={placeholderColor}
              multiline
              onFocus={() => setFocused('body')}
              onBlur={() => setFocused('')}
              style={[f.input, f.multiline]}
            />
            <View style={f.notesFooter}>
              <Text style={f.counter}>
                {body.length}/{ANNOUNCEMENT_BODY_MAX}
              </Text>
              <Pressable
                testID="announcement-body-done"
                accessibilityRole="button"
                accessibilityLabel={tr('Done')}
                onPress={() => {
                  bodyInput.current?.blur();
                  Keyboard.dismiss();
                }}
                style={f.keyAction}
              >
                <Text style={f.keyText}>{tr('Done')}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Pressable
          accessibilityRole="switch"
          accessibilityLabel={tr('Pin to top')}
          accessibilityState={{ checked: pinned }}
          onPress={() => setPinned((on) => !on)}
          style={s.switchRow}
        >
          <View style={s.switchText}>
            <Text style={f.label}>{tr('Pin to top')}</Text>
            <Text style={f.terms}>{tr('Pinned announcements stay at the top of the inbox.')}</Text>
          </View>
          <Switch
            testID="announcement-pinned"
            value={pinned}
            onValueChange={setPinned}
            trackColor={{ true: '#43c4d6', false: '#d9e1e4' }}
            thumbColor="#fff"
          />
        </Pressable>
      </View>

      <View style={s.section}>
        <Text style={f.label}>{tr('Preview')}</Text>
        <NoticeCard notice={preview} preview />
      </View>

      {outcome && (
        <Text
          testID="announcement-outcome"
          accessibilityLiveRegion="assertive"
          style={[s.outcome, outcome.ok ? s.success : s.failure]}
        >
          {outcome.text}
        </Text>
      )}
    </DetailPage>
  );
}

const s = StyleSheet.create({
  section: { gap: 10 },
  switchRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { flex: 1, gap: 4 },
  outcome: { padding: 12, borderRadius: 12, fontSize: 15, lineHeight: 20, fontFamily: 'AfacadFlux_600SemiBold' },
  success: { backgroundColor: '#e4f5f1', color: '#1f6b55' },
  failure: { backgroundColor: '#fbeae8', color: '#a74a45' },
  disabled: { opacity: 0.45 },
});
