import { postBody, postTitle } from '../communityView';
import { tr } from '../../../i18n/messages';
import { useState } from 'react';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { Linking, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { supabase } from '../../../lib/supabase';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, SmallButton } from '../live';
import { useCommunity } from '../CommunityContext';
import { communityPhoto } from '../communityPhotos';
import { shareText } from '../share';

const destinations = [
  ['Community', require('../../../../assets/figma/mobile/bb78d.svg')],
  ['Message', require('../../../../assets/figma/mobile/4ceb2.svg')],
  ['Copy text', require('../../../../assets/figma/mobile/5c2b1.svg')],
  ['More', require('../../../../assets/figma/mobile/57472.svg')],
] as const;

// Figma 666:3173 · 09_UI_Share_Activity
export function Frame09UiShareActivityScreen() {
  const { controller: c, items } = useCommunity();
  const { shareCaption: caption = '', shareAuthor, shareLocation, postId } = c.values;
  const item = items.find((row) => row.post.id === postId);
  const [copied, setCopied] = useState('');
  const author = item?.publisher?.name || item?.profile?.display_name || '';
  const location = (item?.post.location || '').trim();
  const includeAuthor = !!author && shareAuthor !== 'off';
  const includeLocation = !!location && shareLocation === 'on';
  const picture = communityPhoto(item?.article?.image_key);
  const path = item?.post.photo_paths?.[0];
  const image =
    picture?.source ||
    (path
      ? { uri: supabase.storage.from('community-photos').getPublicUrl(path).data.publicUrl }
      : undefined);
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
  function compose() {
    if (!item) return;
    c.setValue(
      'postBody',
      [caption.trim(), postBody(item), includeAuthor && author, source].filter(Boolean).join('\n'),
    );
    c.setValue('postPhotos', '[]');
    c.setValue('postLocation', includeLocation ? location : '');
    c.setValue('mention', '');
    c.setValue('topic', item.article ? postTitle(item) : item.post.topic);
    c.go('115:422');
  }
  function select(destination: string) {
    if (destination === 'Community') return compose();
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
    <Frame id="666:3173" width={393} height={852} background="#fff">
      <Surface node="666:3175" box={[121, 69, 151, 43]} fill="#a5e0f2" radius={20} />
      <Copy
        node="666:3182"
        box={[130, 77, 133, 27]}
        text="Share"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Artwork
        node="666:3176"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/a84e1.svg')}
      />
      <Link node="666:3176" box={[23, 69, 43, 43]} to="back" label="Back" />
      <FlowSection top={130}>
        {item ? (
          <>
            <View style={s.preview}>
              {image && (
                <Image
                  testID="share-post-photo"
                  source={image}
                  accessible={false}
                  contentFit="cover"
                  style={StyleSheet.absoluteFill}
                />
              )}
              {image && <View style={s.shade} />}
              <View style={s.byline}>
                <Text style={s.tag}>{postTitle(item) || tr('Community')}</Text>
                {includeAuthor && <Text style={s.author}>{author}</Text>}
              </View>
              <Text style={s.excerpt} numberOfLines={4}>
                {postBody(item)}
              </Text>
              {includeLocation && <Text style={s.light}>{location}</Text>}
              <View style={s.stats}>
                {[
                  [item.likes, 'Likes'],
                  [item.comments.length, 'Comments'],
                  [(picture ? 1 : 0) + (item.post.photo_paths?.length || 0), 'Photos'],
                ].map(([n, label]) => (
                  <View key={label} style={s.stat}>
                    <Text style={s.count}>{n}</Text>
                    <Text style={s.light}>{tr(String(label))}</Text>
                  </View>
                ))}
              </View>
            </View>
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
                    <Image accessible={false} source={icon} contentFit="contain" style={s.icon} />
                  </View>
                  <Text style={s.destinationName}>{tr(String(label))}</Text>
                </Pressable>
              ))}
            </View>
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
            <Pressable accessibilityRole="button" onPress={compose} style={s.primary}>
              <Image
                source={require('../../../../assets/figma/mobile/b3689.svg')}
                accessible={false}
                style={s.sendIcon}
              />
              <Text style={s.primaryText}>{tr('Share to Community')}</Text>
            </Pressable>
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
  preview: {
    minHeight: 230,
    padding: 16,
    gap: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: '#134657',
  },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,27,38,0.66)' },
  byline: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 'auto' },
  tag: {
    flexShrink: 1,
    borderRadius: 14,
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: '#fff',
    color: '#087088',
    fontFamily: bold,
    fontSize: 14,
  },
  author: { flex: 1, textAlign: 'right', color: '#fff', fontFamily: bold, fontSize: 15 },
  excerpt: { color: '#fff', fontFamily: bold, fontSize: 22, lineHeight: 27 },
  stats: { flexDirection: 'row', gap: 10, paddingTop: 3 },
  stat: { flex: 1 },
  count: { fontFamily: bold, color: '#fff', fontSize: 19 },
  light: { fontFamily: regular, color: '#d6f6ff', fontSize: 14 },
  card: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderColor: '#c3d4df',
    borderWidth: 1,
    borderRadius: 16,
    marginVertical: 4,
  },
  title: { fontSize: 17, lineHeight: 22, fontFamily: bold, color: '#112c3b' },
  input: {
    paddingHorizontal: 0,
    minHeight: 44,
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
  primary: {
    minHeight: 50,
    borderRadius: 14,
    marginVertical: 8,
    backgroundColor: '#43c4d6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryText: { fontFamily: bold, fontSize: 17, color: '#083744' },
  sendIcon: { width: 16, height: 16 },
});
