import { tr } from '../../../i18n/messages';
import { useRef, useState, type ComponentRef } from 'react';
import { Image } from 'expo-image';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PostTopics } from '../FormChoices';
import { Artwork, Copy, Frame, Link, Surface } from '../components';
import { FlowSection, styles, useLiveData } from '../live';

// Figma 115:422 · 03_UI_Create_Post
export function Frame03UiCreatePostScreen() {
  const { c, data } = useLiveData();
  const { fields, actions, labels, replacements } = c.binding;
  const editor = useRef<ComponentRef<typeof TextInput>>(null);
  const [writing, setWriting] = useState(false);
  const draft = fields['115:451'];
  function finishWriting() {
    editor.current?.blur();
    Keyboard.dismiss();
  }
  return (
    <Frame id="115:422" width={393} height={852} background="#fff">
      <Surface node="115:424" box={[121, 69, 151, 43]} fill="#a5e0f2" radius={20} />
      <Artwork
        node="115:425"
        box={[23, 69, 43, 43]}
        source={require('../../../../assets/figma/mobile/60e00.svg')}
      />
      <Copy
        node="115:444"
        box={[121, 77, 151, 28]}
        text="Create a post"
        typeStyle={{
          fontFamily: 'AfacadFlux_700Bold',
          fontSize: 20,
          color: '#3f596b',
          textAlign: 'center',
        }}
      />
      <Link node="115:425" box={[23, 69, 43, 43]} to="101:2769" label="Back to community" />
      <FlowSection top={126}>
        <View style={s.byline}>
          <View style={s.avatar}>
            {data.avatarUrl ? (
              <Image accessible={false} source={{ uri: data.avatarUrl }} cachePolicy="memory" contentFit="cover" style={StyleSheet.absoluteFill} />
            ) : <Text style={styles.title}>{labels['115:446']}</Text>}
          </View>
          <View style={s.grow}>
            <Text style={styles.title}>{labels['115:447']}</Text>
            <Text style={styles.body}>{tr('Posting to Community')}</Text>
          </View>
          <Text style={s.public}>{tr('Public')}</Text>
        </View>
        <View style={s.editor}>
          <TextInput
            ref={editor}
            testID="115:451"
            accessibilityLabel={draft.placeholder}
            placeholder={draft.placeholder}
            placeholderTextColor="#526d79"
            multiline
            value={draft.value}
            onChangeText={draft.update}
            onFocus={() => setWriting(true)}
            onBlur={() => setWriting(false)}
            style={[s.input, s.body]}
          />
          {writing && (
            <Pressable
              testID="post-finish-writing"
              accessibilityRole="button"
              accessibilityLabel={tr('Finish writing')}
              onPress={finishWriting}
              style={s.done}
            >
              <Text style={s.action}>{tr('Done')}</Text>
            </Pressable>
          )}
        </View>
        <View style={s.byline}>
          <Text style={[styles.title, s.grow]}>{tr('Add photos')}</Text>
          <Text style={styles.body}>{labels['115:455']}</Text>
        </View>
        <View style={s.photoRow}>
          {replacements['115:459'] && <View style={[s.photo, { alignItems: 'stretch' }]}>{replacements['115:459']}</View>}
          {(
            [
              ['115:460', 'Add photo', require('../../../../assets/figma/mobile/60cd9.svg')],
              ['115:466', 'Take photo', require('../../../../assets/figma/mobile/804ac.svg')],
            ] as const
          ).map(([id, label, art]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              onPress={actions[id]}
              style={s.photo}
            >
              <Image source={art} accessible={false} contentFit="contain" style={s.icon} />
              <Text style={s.action}>{tr(label)}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.title}>{tr('Choose a topic')}</Text>
        <PostTopics />
        {(
          [
            ['115:486', 'Add location', require('../../../../assets/figma/mobile/bb413.svg')],
            [
              '115:494',
              'Mention a person or group',
              require('../../../../assets/figma/mobile/0c38b.svg'),
            ],
          ] as const
        ).map(([id, title, art]) => (
          <View style={s.field} key={id}>
            <Image accessible={false} source={art} contentFit="contain" style={s.icon} />
            <View style={s.grow}>
              <Text style={styles.title}>{tr(title)}</Text>
              <TextInput
                testID={id}
                accessibilityLabel={fields[id].placeholder}
                placeholder={fields[id].placeholder}
                placeholderTextColor="#526d79"
                value={fields[id].value}
                onChangeText={fields[id].update}
                returnKeyType="done"
                style={s.input}
              />
            </View>
          </View>
        ))}
        <Pressable
          testID="115:502"
          accessibilityRole="button"
          onPress={actions['115:502']}
          style={s.publish}
        >
          <Image
            accessible={false}
            source={require('../../../../assets/figma/mobile/7b19a.svg')}
            style={s.icon}
          />
          <Text style={s.publishLabel}>{tr('Publish post')}</Text>
        </Pressable>
      </FlowSection>
    </Frame>
  );
}
const s = StyleSheet.create({
  byline: { flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 0 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d3dade',
  },
  public: {
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 14,
    color: '#395362',
    backgroundColor: '#eef4f6',
    borderRadius: 16,
    overflow: 'hidden',
    paddingHorizontal: 13,
    paddingVertical: 5,
  },
  editor: { borderBottomWidth: 1, borderColor: '#d4e0e6', paddingVertical: 4 },
  body: { minHeight: 70, textAlignVertical: 'top' },
  input: {
    minHeight: 44,
    fontFamily: 'AfacadFlux_400Regular',
    fontSize: 17,
    color: '#203f50',
    paddingVertical: 6,
  },
  done: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  action: { fontSize: 15, fontFamily: 'AfacadFlux_600SemiBold', color: '#086779', textAlign: 'center' },
  photoRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 5 },
  photo: {
    flex: 1,
    minWidth: 74,
    height: 94,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#edfbff',
    borderColor: '#c3dce2',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 6,
    borderTopWidth: 1,
    borderColor: '#dbe6eb',
  },
  icon: { width: 22, height: 22 },
  publish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 53,
    borderRadius: 16,
    paddingHorizontal: 18,
    backgroundColor: '#0186a8',
    marginVertical: 8,
  },
  publishLabel: { fontFamily: 'AfacadFlux_700Bold', fontSize: 17, color: '#fff' },
});
