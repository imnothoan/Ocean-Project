import { MemberName } from './MemberName';
import { useRef, useState } from 'react';
import {
  Keyboard,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { tr } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { useCommunity } from './CommunityContext';
import { communityPhoto } from './communityPhotos';
import { postBody, postTitle } from './communityView';
import { k, Mark, postPreview, Primary, type SymbolName } from './CommunityKit';
import { useLiveData } from './live';
import { useMyGroups } from './PostDestination';
import { SlidingSheet } from './SlidingSheet';
import { postLink, withCitation } from './postLinks';
import { shareLinkOptions, shareText } from './share';
import { publishPost } from './media';
import type { CommunityItem } from './data';

type Step = 'send' | 'copy' | 'repost' | 'posted';
type Destination = { id: string; name: string };
type Action = 'link' | 'sms' | 'apps' | 'text';

function Choice({
  id,
  icon,
  image,
  label,
  color,
  press,
  disabled,
  fixed,
}: {
  id: string;
  icon: SymbolName;
  image?: number;
  label: string;
  color: string;
  press: () => void;
  disabled: boolean;
  fixed?: boolean;
}) {
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [s.choice, fixed ? { width: 95 } : k.grow, pressed && { opacity: 0.6 }]}
    >
      {image ? (
        <Image accessible={false} source={image} contentFit="cover" style={s.circle} />
      ) : (
        <View style={[s.circle, k.center, { backgroundColor: color }]}>
          <Mark name={icon} color={colors.navy} size={25} />
        </View>
      )}
      <Text numberOfLines={fixed ? 3 : undefined} style={s.label}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SharePostSheet({ item, close }: { item: CommunityItem; close: () => void }) {
  const { controller: c, profile } = useCommunity();
  const { applyDiscussion } = useLiveData();
  const groups = useMyGroups();
  const { post, article } = item;
  const [step, setStep] = useState<Step>('send');
  const [target, setTarget] = useState<Destination>({ id: '', name: tr('Community') });
  const [caption, setCaption] = useState('');
  const [note, setNote] = useState('');
  const [author, setAuthor] = useState(true);
  const [location, setLocation] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const thumbnail =
    communityPhoto(article?.image_key)?.source ??
    (post.photo_paths?.[0] ? { uri: postPreview(post.photo_paths[0]) } : undefined);
  const name = item.publisher?.name || item.profile?.display_name;
  const text = postBody(item);
  const expo = Constants.executionEnvironment === 'storeClient';
  const community = { id: '', name: tr('Community') };
  const url = postLink(post.id, shareLinkOptions());
  const title = { send: 'Send to', copy: 'Copy text', repost: 'Repost', posted: 'Post published' };

  function go(next: Step) {
    Keyboard.dismiss();
    setFeedback('');
    setError(false);
    setStep(next);
  }

  async function send(action: Action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback('');
    setError(false);
    try {
      if (action === 'link' || action === 'text') {
        const content =
          action === 'link'
            ? url
            : [note.trim(), text, author && name && (item.profile?.demo_avatar_path ? name + ' (Demo)' : name), location && post.location, article?.source_url]
                .filter(Boolean)
                .join('\n');
        if (!(await Clipboard.setStringAsync(content))) throw new Error();
        setFeedback(tr(action === 'link' ? 'Link copied' : 'Post text copied'));
      } else {
        const message = ['BlueCitizen', postTitle(item), url].filter(Boolean).join('\n');
        if (action === 'sms') {
          const prefix = Platform.OS === 'ios' ? 'sms:&body=' : 'sms:?body=';
          await Linking.openURL(prefix + encodeURIComponent(message));
        } else if ((await shareText(message)) === 'copied') {
          setFeedback(tr('Link copied'));
        }
      }
    } catch {
      setError(true);
      setFeedback(tr('Could not share. Try another option.'));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  async function publish() {
    if (lock.current || !c.user || caption.trim().length < 3) return;
    lock.current = true;
    setBusy(true);
    setError(false);
    setFeedback('');
    try {
      // The note is the member's own contribution. The referenced post retains its owner and media.
      const saved = await publishPost(
        c.user.id,
        withCitation(caption, post.id),
        article ? 'Education' : post.topic,
        '',
        '',
        [],
        target.id,
      );
      applyDiscussion(saved.id, {
        type: 'repost',
        item: { post: saved, profile, liked: false, likes: 0, comments: [] },
      });
      go('posted');
    } catch {
      setError(true);
      setFeedback(tr('Could not publish. Your note is still here.'));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  function destination(group: Destination) {
    setTarget(group);
    go('repost');
  }

  return (
    <SlidingSheet
      id="666:3173"
      edge="bottom"
      title={tr(title[step])}
      onClose={close}
      dismissible={!busy}
      leading={
        step === 'copy' || step === 'repost' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('Back')}
            style={k.action}
            disabled={busy}
            onPress={() => go('send')}
          >
            <Mark name="back" />
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )
      }
    >
      {(dismiss) => (
        <>
          {step !== 'posted' && (
            <View style={[k.row, k.line, { paddingVertical: 13 }]}>
              {thumbnail ? (
                <Image
                  testID="share-post-photo"
                  accessible={false}
                  source={thumbnail}
                  style={{ width: 52, height: 52, borderRadius: 10 }}
                  contentFit="cover"
                />
              ) : null}
              <View style={k.grow}>
                <MemberName profile={item.profile} style={k.strong} numberOfLines={1}>
                  {name || tr('Community member')}
                </MemberName>
                <Text style={k.meta} numberOfLines={2}>
                  {article ? postTitle(item) : text}
                </Text>
              </View>
            </View>
          )}
          {step === 'send' && (
            <>
              <View style={[k.row, { alignItems: 'flex-start', gap: 4 }]}>
                <Choice
                  icon="link"
                  label={tr('Copy link')}
                  color={colors.sky}
                  id="copy-post-link"
                  press={() => send('link')}
                  disabled={busy}
                />
                {Platform.OS !== 'web' && (
                  <Choice
                    icon="chat"
                    label={tr('Message')}
                    color={colors.mint}
                    id="sms-post"
                    press={() => send('sms')}
                    disabled={busy}
                  />
                )}
                <Choice
                  icon="share"
                  label={tr('Other apps')}
                  color={colors.aqua}
                  id="send-post"
                  press={() => send('apps')}
                  disabled={busy}
                />
                <Choice
                  icon="copy"
                  label={tr('Copy text')}
                  color={colors.surface}
                  id="copy-post-options"
                  press={() => go('copy')}
                  disabled={busy}
                />
              </View>
              <Text style={[k.meta, { textAlign: 'center' }]} accessibilityLiveRegion="polite">
                {feedback ? (
                  <Text style={error ? k.error : k.link}>{feedback}</Text>
                ) : (
                  tr(
                    expo
                      ? 'Expo Go links work on the same Wi-Fi and don’t create a post.'
                      : 'Sending a link won’t publish a post.',
                  )
                )}
              </Text>
              {c.user && !groups.length ? (
                <Pressable
                  testID="repost-community"
                  accessibilityRole="button"
                  accessibilityLabel={tr('Repost publicly')}
                  disabled={busy}
                  onPress={() => destination(community)}
                  style={({ pressed }) => [s.destinations, k.row, pressed && k.press]}
                >
                  <View style={[k.center, s.circle, { backgroundColor: colors.warning }]}>
                    <Mark name="repost" size={25} color={colors.navy} />
                  </View>
                  <View style={k.grow}>
                    <Text style={k.strong}>{tr('Repost publicly')}</Text>
                    <Text style={k.meta}>{tr('Add a note for the community')}</Text>
                  </View>
                  <Mark name="arrow" size={17} />
                </Pressable>
              ) : c.user ? (
                <View style={[s.destinations, { gap: 10 }]}>
                  <Text style={k.strong}>{tr('Repost publicly')}</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                    keyboardShouldPersistTaps="handled"
                  >
                    <Choice
                      fixed
                      id="repost-community"
                      icon="repost"
                      color={colors.warning}
                      disabled={busy}
                      label={tr('Community')}
                      press={() => destination(community)}
                    />
                    {groups.map((group) => (
                      <Choice
                        fixed
                        key={group.id}
                        id={'repost-' + group.id}
                        icon="people"
                        color={colors.sky}
                        image={communityPhoto(group.image_key)?.source}
                        label={group.name}
                        disabled={busy}
                        press={() => destination(group)}
                      />
                    ))}
                  </ScrollView>
                  <Text style={k.meta}>{tr('Choose where to add your note before publishing.')}</Text>
                </View>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  style={[s.destinations, k.action]}
                  onPress={() => dismiss(() => c.run(async () => {}, true))}
                >
                  <Text style={k.link}>{tr('Sign in to repost')}</Text>
                </Pressable>
              )}
            </>
          )}
          {step === 'copy' && (
            <>
              <TextInput
                testID="666:3201"
                accessibilityLabel={tr('Add a caption')}
                value={note}
                placeholder={tr('Add a caption')}
                placeholderTextColor={colors.ink}
                maxLength={200}
                multiline
                style={k.input}
                onChangeText={(value) => {
                  setNote(value);
                  setFeedback('');
                }}
              />
              {!!name && (
                <View style={k.row}>
                  <Text style={[k.text, k.grow]}>{tr('Include author')}</Text>
                  <Switch
                    testID="share-author-switch"
                    accessibilityLabel={tr('Include author')}
                    value={author}
                    onValueChange={(v) => {
                      setAuthor(v);
                      setFeedback('');
                    }}
                    trackColor={{ true: colors.aqua }}
                  />
                </View>
              )}
              {!!post.location && (
                <View style={k.row}>
                  <View style={k.grow}>
                    <Text style={k.text}>{tr('Include location')}</Text>
                    <Text style={k.meta}>{post.location}</Text>
                  </View>
                  <Switch
                    accessibilityLabel={tr('Include location')}
                    value={location}
                    onValueChange={(v) => {
                      setLocation(v);
                      setFeedback('');
                    }}
                    trackColor={{ true: colors.aqua }}
                  />
                </View>
              )}
              <Primary
                label={tr('Copy text')}
                id="copy-post-text"
                press={() => send('text')}
                disabled={busy}
              />
            </>
          )}
          {step === 'repost' && (
            <>
              <View style={k.row}>
                <Mark name="people" />
                <Text style={[k.strong, k.grow]}>
                  {target.name} · {tr('Public')}
                </Text>
              </View>
              <TextInput
                testID="repost-note"
                accessibilityLabel={tr('Your note')}
                placeholder={tr('What would you like others to know?')}
                placeholderTextColor={colors.ink}
                multiline
                style={[k.input, { minHeight: 94, textAlignVertical: 'top' }]}
                value={caption}
                maxLength={500}
                editable={!busy}
                onChangeText={(v) => {
                  setCaption(v);
                  setFeedback('');
                }}
              />
              <Text style={k.meta}>
                {caption.length > 0 && caption.trim().length < 3
                  ? tr('Write at least 3 characters.')
                  : tr('Everyone can see your note and a link to the original post.')}
              </Text>
              <Primary
                id="publish-repost"
                disabled={busy || caption.trim().length < 3}
                label={tr('Publish post')}
                press={publish}
              />
            </>
          )}
          {step === 'posted' && (
            <>
              <Text accessibilityLiveRegion="polite" style={k.text}>
                {tr('Your note and the original link are now visible in {name}.', {
                  name: target.name,
                })}
              </Text>
              <Primary label={tr('Done')} press={() => dismiss()} />
            </>
          )}
          {step !== 'send' && !!feedback && (
            <Text accessibilityLiveRegion="polite" style={error ? k.error : k.link}>
              {feedback}
            </Text>
          )}
        </>
      )}
    </SlidingSheet>
  );
}

const s = StyleSheet.create({
  choice: { gap: 7, alignItems: 'center', paddingVertical: 2 },
  circle: { width: 52, height: 52, borderRadius: 26 },
  label: { ...k.meta, textAlign: 'center', color: colors.navy },
  destinations: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 14,
  },
});
