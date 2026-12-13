import { postBody, postTitle } from '../communityView';
import { Cover, v } from '../CitizenKit';
import { PostDestination } from '../PostDestination';
import { SlidingSheet } from '../SlidingSheet';
import { Primary, k, Mark } from '../CommunityKit';
import { tr, uiLocale } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { Linking, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Frame } from '../components';
import { FlowSection, SmallButton } from '../live';
import { useCommunity } from '../CommunityContext';
import { communityPhoto } from '../communityPhotos';
import { shareText } from '../share';
import { storage } from '../../../lib/storage';

const destinations = [
  ['Community', require('../../../../assets/figma/mobile/bb78d.svg')],
  ['Group', null],
  ['Message', require('../../../../assets/figma/mobile/4ceb2.svg')],
  ['More', require('../../../../assets/figma/mobile/57472.svg')],
] as const;

// Figma 666:3173 · 09_UI_Share_Activity
export function Frame09UiShareActivityScreen() {
  const { controller: c, items } = useCommunity();
  const { shareCaption: caption = '', shareAuthor, shareLocation, postId } = c.values;
  const item = items.find((row) => row.post.id === postId);
  const [choosing, setChoosing] = useState(false);
  const [replace, setReplace] = useState<string>();
  const [copied, setCopied] = useState('');
  const author = item?.publisher?.name || item?.profile?.display_name || '';
  const location = (item?.post.location || '').trim();
  const includeAuthor = !!author && shareAuthor !== 'off';
  const includeLocation = !!location && shareLocation === 'on';
  const picture = communityPhoto(item?.article?.image_key);
  const path = item?.post.photo_paths?.[0];
  const image =
    picture?.source ||
    (path ? { uri: storage.from('community-photos').getPublicUrl(path).data.publicUrl } : undefined);
  const source = item?.article?.source_url;
  const message = [
    caption.trim(),
    item && postBody(item),
    includeAuthor && author,
    includeLocation && location,
    source,
  ]
    .filter(Boolean)
    .join('\n');
  function compose(groupId = '', confirmed = false) {
    if (
      !confirmed &&
      (c.values.postBody?.trim() ||
        (c.values.postPhotos && c.values.postPhotos !== '[]') ||
        c.values.postLocation ||
        c.values.mention)
    ) {
      setReplace(groupId);
      return;
    }
    if (!item) return;
    c.setValue(
      'postBody',
      [caption.trim(), postBody(item), includeAuthor && author, source].filter(Boolean).join('\n'),
    );
    c.setValue('postGroup', groupId);
    c.setValue('postPhotos', '[]');
    c.setValue('postLocation', includeLocation ? location : '');
    c.setValue('mention', '');
    c.setValue('topic', item.article ? 'Education' : item.post.topic);
    c.go('115:422');
  }
  function select(destination: string) {
    if (destination === 'Community') return compose();
    if (destination === 'Group') return setChoosing(true);
    c.run(async () => {
      if (destination === 'Copy text') {
        if (!(await Clipboard.setStringAsync(message)))
          throw new Error('Could not copy the post. Use More to share it.');
        setCopied(message);
      } else if (destination === 'Message' && Platform.OS !== 'web') {
        const sms = (Platform.OS === 'ios' ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent(message);
        await Linking.openURL(sms).catch(() => shareText(message));
      } else {
        await shareText(message);
      }
    });
  }
  return (
    <Frame
      toolbar={{ title: 'Share', backId: '666:3176' }}
      bottomControls={
        item && (
          <View style={v.dock}>
            <Primary press={() => compose()} label={tr('Share to Community')} />
          </View>
        )
      }
      id="666:3173"
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={130}>
        {item ? (
          <>
            <Cover
              photoID="share-post-photo"
              height={231}
              source={image}
              tag={postTitle(item) || tr('Community')}
              title={postBody(item)}
              subtitle={[
                includeAuthor && author,
                includeLocation && location,
                new Date(item.post.created_at).toLocaleDateString(uiLocale(), {
                  day: 'numeric',
                  month: 'long',
                }),
              ]
                .filter(Boolean)
                .join(' · ')}
            />
            <View style={s.card}>
              <Text style={s.title}>{tr('Add a caption')}</Text>
              <TextInput
                testID="666:3201"
                accessibilityLabel={tr('Add a caption')}
                multiline
                maxLength={200}
                value={caption}
                placeholder={tr("Tell your neighbors why you're sharing this…")}
                placeholderTextColor="#587080"
                onChangeText={(value) => c.setValue('shareCaption', value)}
                style={s.input}
              />
              <Text style={s.counter}>{caption.length} / 200</Text>
            </View>
            <Text accessibilityRole="header" style={s.title}>
              {tr('Share to')}
            </Text>
            <View style={s.destinations}>
              {destinations.map(([label, icon]) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityLabel={tr(String(label))}
                  onPress={() => select(label)}
                  style={s.destination}
                >
                  <View style={[s.circle, label === 'Community' && s.primaryCircle]}>
                    {icon ? (
                      <Image accessible={false} source={icon} contentFit="contain" style={s.icon} />
                    ) : (
                      <Mark name="people" size={24} color="#00768B" />
                    )}
                  </View>
                  <Text style={s.destinationName}>{tr(String(label))}</Text>
                </Pressable>
              ))}
            </View>
            {choosing && (
              <PostDestination choose={(group) => compose(group)} onClose={() => setChoosing(false)} />
            )}
            {replace !== undefined && (
              <SlidingSheet
                title={tr('Replace your draft?')}
                id="replace-post"
                edge="bottom"
                onClose={() => setReplace(undefined)}
              >
                {(dismiss) => (
                  <>
                    <Text style={k.text}>
                      {tr(
                        'Sharing this post will replace the text and photos in your unfinished post.',
                      )}
                    </Text>
                    <Primary
                      label={tr('Replace draft')}
                      press={() => dismiss(() => compose(replace, true))}
                    />
                    <Pressable accessibilityRole="button" onPress={() => dismiss()} style={k.action}>
                      <Text style={k.link}>{tr('Keep draft')}</Text>
                    </Pressable>
                  </>
                )}
              </SlidingSheet>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tr('Copy text')}
              onPress={() => select('Copy text')}
              style={[k.row, k.line, { minHeight: 48 }]}
            >
              <Image
                source={require('../../../../assets/figma/mobile/5c2b1.svg')}
                accessible={false}
                style={s.icon}
              />
              <Text style={k.link}>{tr('Copy text')}</Text>
            </Pressable>
            {!!message && copied === message && (
              <Text accessibilityLiveRegion="polite" style={s.note}>
                {tr('Post text copied')}
              </Text>
            )}
            <View style={s.card}>
              <View style={s.setting}>
                <View style={s.settingText}>
                  <Text style={s.title}>{tr('Include author')}</Text>
                  <Text style={s.note}>{author || tr('No public author name')}</Text>
                </View>
                <Switch
                  testID="share-author-switch"
                  accessibilityLabel={tr('Include author')}
                  disabled={!author}
                  value={includeAuthor}
                  onValueChange={(on) => c.setValue('shareAuthor', on ? 'on' : 'off')}
                  trackColor={{ true: '#43c4d6' }}
                />
              </View>
              <View style={[s.setting, s.divider]}>
                <View style={s.settingText}>
                  <Text style={s.title}>{tr('Include location')}</Text>
                  <Text style={s.note}>{location || tr('No location on this post')}</Text>
                </View>
                <Switch
                  accessibilityLabel={tr('Include location')}
                  disabled={!location}
                  value={includeLocation}
                  onValueChange={(on) => c.setValue('shareLocation', on ? 'on' : 'off')}
                  trackColor={{ true: '#43c4d6' }}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            <Text style={s.title}>{tr('Choose a community post to share')}</Text>
            <SmallButton label={tr('Browse posts')} onPress={() => c.go('101:2769')} />
          </>
        )}
      </FlowSection>
    </Frame>
  );
}

const bold = 'AfacadFlux_700Bold',
  regular = 'AfacadFlux_400Regular';
const s = StyleSheet.create({
  card: { gap: 6, marginVertical: 8 },
  title: { fontSize: 17, lineHeight: 22, fontFamily: bold, color: '#112c3b' },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#F1F6F8',
    borderRadius: 16,
    minHeight: 66,
    color: '#112c3b',
    textAlignVertical: 'top',
    fontSize: 16,
    lineHeight: 21,
    fontFamily: regular,
  },
  counter: { alignSelf: 'flex-end', color: '#526e7e', fontFamily: regular, fontSize: 14 },
  destinations: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  destination: { flex: 1, minWidth: 62, alignItems: 'center', gap: 5, paddingVertical: 4 },
  circle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e4f7fa',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCircle: { backgroundColor: '#43c4d6' },
  icon: { width: 23, height: 23 },
  destinationName: { fontFamily: regular, fontSize: 14, textAlign: 'center', color: '#213f4e' },
  setting: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 10, paddingVertical: 4 },
  settingText: { flex: 1 },
  divider: { borderTopWidth: 1, borderColor: '#dce6e9' },
  note: { fontSize: 14, lineHeight: 18, color: '#526e7e', fontFamily: regular },
});
