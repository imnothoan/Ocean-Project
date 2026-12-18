import { MemberName } from '../MemberName';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Pressable, Text, TextInput, View } from 'react-native';
import { tr } from '../../../i18n/messages';
import { colors } from '../../../theme/tokens';
import { PostDestination, useMyGroups } from '../PostDestination';
import { v } from '../CitizenKit';
import { PostTopics } from '../FormChoices';
import { Frame } from '../components';
import { FlowSection } from '../live';
import { useCommunity } from '../CommunityContext';
import { Album, Avatar, k, Mark, Primary } from '../CommunityKit';
import type { Photo } from '../media';
import type { Controller } from '../workflow';

function ready(body: string) {
  return body.trim().length >= 3 && body.length <= 2000;
}

// The live character count belongs to the editor. The album, destination,
// navigation and submit button only need to know if the draft is valid.
function PostBody({ draft, setValid }: {
  draft: Controller['postDraft'];
  setValid: (value: boolean) => void;
}) {
  const editor = useRef<ComponentRef<typeof TextInput>>(null);
  const [body, setBody] = useState(() => draft.get('body') ?? '');
  const [writing, setWriting] = useState(false);
  function update(text: string) {
    draft.set('body', text);
    setBody(text);
    if (ready(body) !== ready(text)) setValid(ready(text));
  }
  return (
    <>
      {body.length > 2000 && (
        <Text style={k.error}>{tr('Shorten the post to 2,000 characters.')}</Text>
      )}
      <View style={k.line}>
        <TextInput
          ref={editor}
          testID="115:451"
          accessibilityLabel={tr('What would you like to share?')}
          placeholder={tr('What would you like to share?')}
          placeholderTextColor={colors.ink}
          multiline
          maxLength={2000}
          value={body}
          onChangeText={update}
          onFocus={() => setWriting(true)}
          onBlur={() => setWriting(false)}
          style={[
            k.text,
            { minHeight: 90, textAlignVertical: 'top', paddingVertical: 10, fontSize: 18 },
          ]}
        />
        {writing && (
          <View style={[k.row, { justifyContent: 'space-between' }]}>
            <Text style={k.meta}>{body.length} / 2000</Text>
            <Pressable
              testID="post-finish-writing"
              accessibilityRole="button"
              accessibilityLabel={tr('Finish writing')}
              style={k.action}
              onPress={() => {
                editor.current?.blur();
                Keyboard.dismiss();
              }}
            >
              <Text style={k.link}>{tr('Done')}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </>
  );
}

// High Fidelity 2.0 · 7841:299, 7841:344
export function Frame03UiCreatePostScreen() {
  const { controller: c, loading, profile } = useCommunity();
  const groups = useMyGroups();
  const [choosing, setChoosing] = useState(false);
  const { actions, labels } = c.binding;
  const [valid, setValid] = useState(() => ready(c.postDraft.get('body') ?? ''));
  const photos = useMemo<Photo[]>(() => JSON.parse(c.values.postPhotos || '[]'), [c.values.postPhotos]);
  const count = tr('{length}/4 photos', { length: photos.length });
  const group = groups.find((g) => g.id === c.values.postGroup);
  const destination = c.values.postGroup
    ? group?.name || tr(loading ? 'Loading…' : 'Choose a group')
    : tr('Community');
  const full = photos.length >= 4;
  return (
    <Frame
      toolbar={{ title: 'Create a post', backId: '115:425' }}
      id="115:422"
      width={393}
      height={852}
      background="#fff"
      bottomControls={
        <View style={v.dock}>
          <Primary
            id="115:502"
            label={tr('Publish post')}
            press={actions['115:502']}
            disabled={!valid || !!(c.values.postGroup && !group)}
          />
        </View>
      }
    >
      <FlowSection top={122} padding={20}>
        <Pressable
          testID="choose-post-destination"
          accessibilityRole="button"
          onPress={() => {
            Keyboard.dismiss();
            setChoosing(true);
          }}
          style={({ pressed }) => [
            k.row,
            k.line,
            { paddingBottom: 14, minHeight: 56 },
            pressed && k.press,
          ]}
        >
          <Avatar userId={c.user?.id} name={labels['115:447']} size={40} />
          <View style={k.grow}>
            <MemberName profile={profile} style={k.strong}>{labels['115:447']}</MemberName>
            <Text testID="post-destination" style={k.link}>
              {destination} · {tr('Public')}
            </Text>
          </View>
          <View style={{ transform: [{ rotate: '90deg' }] }}>
            <Mark name="arrow" size={18} />
          </View>
        </Pressable>
        {choosing && (
          <PostDestination
            current={c.values.postGroup || ''}
            choose={(group) => c.setValue('postGroup', group)}
            onClose={() => setChoosing(false)}
          />
        )}
        <PostBody draft={c.postDraft} setValid={setValid} />
        {!!photos.length && (
          <View style={[k.row, { justifyContent: 'space-between' }]}>
            <Text style={v.sub}>{tr('Selected photos')}</Text>
            <Text style={k.link}>{count}</Text>
          </View>
        )}
        <Album
          uris={photos.map((p) => p.uri)}
          remove={(i) => c.setValue('postPhotos', JSON.stringify(photos.filter((_, j) => j !== i)))}
        />
        <View style={[k.row, k.line, { flexWrap: 'wrap', paddingBottom: 4 }]}>
          {(
            [
              ['115:460', 'Add photo', 'image', 'Library'],
              ['115:466', 'Take photo', 'camera', 'Camera'],
            ] as const
          ).map(([id, label, icon, title]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              accessibilityLabel={tr(label)}
              accessibilityState={{ disabled: full }}
              onPress={actions[id]}
              disabled={full}
              style={[k.row, k.action, { gap: 6, paddingRight: 8, opacity: full ? 0.45 : 1 }]}
            >
              <Mark name={icon} color={colors.primary} />
              <Text style={k.link}>{tr(title)}</Text>
            </Pressable>
          ))}
          <Text style={[k.meta, { marginLeft: 'auto' }]}>
            {photos.length > 1 ? tr('Swipe to view') : !photos.length ? count : ''}
          </Text>
        </View>
        <Text style={k.strong}>{tr('Post topic')}</Text>
        <PostTopics />
        {(
          [
            ['115:486', 'Add location', 'pin', 'location'],
            ['115:494', 'Mention a person or group', 'people', 'mention'],
          ] as const
        ).map(([id, label, icon, key]) => (
          <View key={id} style={[k.row, k.line]}>
            <Mark name={icon} />
            <TextInput
              testID={id}
              accessibilityLabel={tr(key === 'location' ? 'Add location' : 'Mention your cleanup team')}
              placeholder={tr(label)}
              maxLength={150}
              defaultValue={c.postDraft.get(key) ?? ''}
              onChangeText={(text) => c.postDraft.set(key, text)}
              returnKeyType="done"
              placeholderTextColor={colors.ink}
              style={[k.text, k.grow, { minHeight: 52 }]}
            />
          </View>
        ))}
      </FlowSection>
    </Frame>
  );
}
