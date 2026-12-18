import { MemberName } from './MemberName';
import { useMemo, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../../lib/api';
import { colors } from '../../theme/tokens';
import { tr, trCount, uiLocale } from '../../i18n/messages';
import { useCommunity } from './CommunityContext';
import { useLiveData } from './live';
import { result } from './workflow';
import type { CommunityItem, Post } from './data';
import { postTitle, postBody, reasons } from './communityView';
import { communityPhoto } from './communityPhotos';
import { Album, Avatar, DemoPhotoCredits, k, Mark, Option, postPreview, postUrl, Primary } from './CommunityKit';
import { InlineComments, useOpenThread, type CommentMode } from './CommentThread';
import { SharePostSheet } from './SharePostSheet';
import { citedPost, withCitation } from './postLinks';
import { SlidingSheet } from './SlidingSheet';

type Action = 'options' | 'report' | 'reported' | 'edit' | 'delete';

function PostOptions({ post, close, detail }: { post: Post; close: () => void; detail: boolean }) {
  const { controller: c } = useCommunity();
  const { applyDiscussion } = useLiveData();
  const owner = post.author_id === c.user?.id;
  const canDelete = owner || c.user?.app_metadata?.role === 'admin';
  const [mode, select] = useState<Action>('options');
  const citation = citedPost(post.body);
  const [fields, change] = useState({
    body: citation.text,
    topic: post.topic,
    location: post.location || '',
    mention: post.mention || '',
  });
  const [selected, choose] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, fail] = useState('');
  const path = '/api/community/posts/' + post.id;
  const title = {
    options: owner ? 'Your post' : 'Post options',
    report: 'Report post',
    reported: 'Report sent',
    edit: 'Edit post',
    delete: 'Delete post?',
  };
  async function apply(reason?: string) {
    if (saving) return;
    setSaving(true);
    fail('');
    try {
      if (mode === 'report') {
        result(await api.post(path + '/flags', { reason }));
        select('reported');
        return;
      }
      const edited = { ...fields, body: withCitation(fields.body, citation.original) };
      if (mode === 'delete') result(await api.delete(path));
      else result(await api.patch(path, edited));
      close();
      if (mode === 'delete' && detail) c.back();
      applyDiscussion(
        post.id,
        mode === 'delete' ? { type: 'deletePost' } : { type: 'editPost', fields: edited },
      );
    } catch {
      fail(tr('Could not save. Please try again.'));
    } finally {
      setSaving(false);
    }
  }
  return (
    <SlidingSheet
      edge="bottom"
      id="post-options"
      title={tr(title[mode])}
      onClose={close}
      dismissible={!saving}
    >
      {(dismiss) => (
        <>
          {mode === 'options' && (
            <View>
              {owner && <Option label={tr('Edit post')} icon="edit" press={() => select('edit')} />}
              {canDelete ? (
                <Option
                  label={tr('Delete post')}
                  icon="trash"
                  danger
                  press={() => select('delete')}
                />
              ) : (
                <Option
                  label={tr('Report post')}
                  icon="flag"
                  danger
                  press={() => select('report')}
                />
              )}
            </View>
          )}
          {mode === 'edit' && (
            <>
              {(
                [
                  ['body', 'Post content', citation.original ? 500 : 2000],
                  ['topic', 'Post topic', 80],
                  ['location', 'Location', 150],
                  ['mention', 'Mention a person or group', 150],
                ] as const
              ).map(([key, label, max]) => (
                <View key={key} style={{ gap: 5 }}>
                  {key !== 'body' && <Text style={k.strong}>{tr(label)}</Text>}
                  <TextInput
                    testID={'edit-post-' + key}
                    accessibilityLabel={tr(label)}
                    style={[
                      k.input,
                      key === 'body' && { minHeight: 110, textAlignVertical: 'top' },
                    ]}
                    multiline={key === 'body'}
                    maxLength={max}
                    value={fields[key]}
                    editable={!saving}
                    onChangeText={(v) => change((prev) => ({ ...prev, [key]: v }))}
                  />
                </View>
              ))}
              <Primary
                id="save-post"
                label={tr('Save changes')}
                disabled={saving || fields.body.trim().length < 3}
                press={() => apply()}
              />
            </>
          )}
          {mode === 'delete' && (
            <>
              <Text style={k.text}>
                {tr('The post, photos and discussion will be removed. This cannot be undone.')}
              </Text>
              <Primary
                id="confirm-post-delete"
                label={tr('Delete post')}
                disabled={saving}
                danger
                press={() => apply()}
              />
              <Pressable accessibilityRole="button" style={k.action} onPress={() => dismiss()}>
                <Text style={k.link}>{tr('Cancel')}</Text>
              </Pressable>
            </>
          )}
          {mode === 'report' && (
            <>
              <Text style={k.text}>
                {tr('Choose a reason to send this post to the moderators.')}
              </Text>
              <View>
                {Object.entries(reasons).map(([reason, label]) => (
                  <Pressable
                    key={reason}
                    testID={'flag-' + reason}
                    disabled={saving}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected === reason }}
                    aria-checked={selected === reason}
                    style={[k.row, k.option, k.line]}
                    onPress={() => choose(reason)}
                  >
                    <Text style={[k.strong, k.grow]}>{tr(label)}</Text>
                    <View
                      style={[
                        k.center,
                        {
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: selected === reason ? colors.primary : colors.muted,
                        },
                      ]}
                    >
                      {selected === reason && (
                        <View
                          style={{
                            width: 14,
                            height: 14,
                            borderRadius: 7,
                            backgroundColor: colors.primary,
                          }}
                        />
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
              <Primary
                id="send-post-report"
                label={tr('Send report')}
                press={() => apply(selected)}
                disabled={!selected || saving}
              />
            </>
          )}
          {mode === 'reported' && (
            <>
              <Text accessibilityLiveRegion="polite" style={k.text}>
                {tr('A moderator will review this post. Your name is kept private.')}
              </Text>
              <Primary label={tr('Done')} press={() => dismiss()} />
            </>
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={k.error}>
              {error}
            </Text>
          )}
        </>
      )}
    </SlidingSheet>
  );
}

function OriginalLink({ id, source }: { id: string; source: string }) {
  const { c, homeItems } = useLiveData();
  const item = homeItems.find((entry) => entry.post.id === source);
  const photo = communityPhoto(item?.article?.image_key)?.source;
  const path = item?.post.photo_paths?.[0];
  const author = item?.publisher?.name || item?.profile?.display_name;
  return (
    <Pressable
      accessibilityRole="link"
      testID={'original-' + id}
      onPress={() => {
        c.setValue('postId', source);
        c.go('105:2895');
      }}
      style={({ pressed }) => [
        k.row,
        {
          minHeight: 52,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: 14,
          backgroundColor: colors.surface,
        },
        pressed && k.press,
      ]}
    >
      {photo || path ? (
        <Image
          accessible={false}
          source={photo || { uri: postPreview(path!) }}
          contentFit="cover"
          style={{ width: 58, height: 58, borderRadius: 10 }}
        />
      ) : (
        <Mark name="repost" color={colors.primary} size={21} />
      )}
      <View style={k.grow}>
        <MemberName profile={item?.profile} style={k.link} numberOfLines={2}>
          {author ? tr('Post by {name}', { name: author }) : tr('Open original post')}
        </MemberName>
        {item && (
          <Text style={k.text} numberOfLines={2}>
            {item.article ? postTitle(item) : postBody(item)}
          </Text>
        )}
      </View>
      <Mark name="arrow" size={16} />
    </Pressable>
  );
}

export function PostCard({
  item,
  detail = false,
  stream = false,
}: {
  item: CommunityItem;
  detail?: boolean;
  stream?: boolean;
}) {
  const { controller: c, groups } = useCommunity();
  const { applyDiscussion } = useLiveData();
  const [pendingLike, setPendingLike] = useState<boolean | null>(null);
  const [likeError, setLikeError] = useState(false);
  const liked = pendingLike ?? item.liked;
  const likes = Math.max(0, item.likes + Number(liked) - Number(item.liked));
  const [options, setOptions] = useState(false);
  const [sharing, setSharing] = useState(false);
  const openThread = useOpenThread();
  const { post, publisher, article } = item;
  const group = c.id !== '119:3037' && groups.find((g) => g.id === post.group_id);
  const date = new Date(post.created_at).toLocaleDateString(uiLocale(), {
    day: 'numeric',
    month: 'short',
  });
  const name = publisher?.name || item.profile?.display_name || tr('Community member');
  const picture = communityPhoto(article?.image_key);
  const publisherPhoto = communityPhoto(publisher?.image_key);
  const original = !article && citedPost(post.body).original;
  const title = postTitle(item);
  const source = picture?.source;
  const media = useMemo(
    () => source != null ? [source] : (post.photo_paths || []).map(postUrl),
    [source, post.photo_paths],
  );
  const body = postBody(item);
  const showGroup = (id: string) => {
    c.setValue('groupId', id);
    c.go('119:3037');
  };
  const profile = () => {
    if (publisher) showGroup(publisher.id);
    else if (post.author_id) {
      c.setValue('publicUserId', post.author_id);
      c.go('666:4125');
    }
  };
  const open = (id: string) => {
    c.setValue('postId', post.id);
    c.go(id);
  };
  function comments(mode: CommentMode) {
    if (!c.user) {
      if (!detail) open('105:2895');
      else c.run(async () => {}, true);
      return;
    }
    openThread({ id: post.id, mode });
  }
  async function toggleLike() {
    if (!c.user) return c.run(async () => {}, true);
    if (pendingLike !== null) return;
    setLikeError(false);
    setPendingLike(!item.liked);
    try {
      const path = '/api/community/' + (publisher ? 'notes' : 'posts') + '/' + post.id + '/like';
      result(item.liked ? await api.delete(path) : await api.put(path));
      applyDiscussion(post.id, { type: 'like', liked: !item.liked });
    } catch {
      setLikeError(true);
    } finally {
      setPendingLike(null);
    }
  }
  const content = (
    <>
      {!!title && !original && (
        <Text
          accessibilityRole={detail ? 'header' : undefined}
          style={[
            article ? k.strong : k.link,
            article && { fontSize: 20, lineHeight: 24 },
            { marginBottom: 3 },
          ]}
        >
          {title}
        </Text>
      )}
      <Text
        testID={detail ? 'post-detail-body' : undefined}
        style={[k.text, { fontSize: detail ? 19 : 18, lineHeight: detail ? 24 : 23 }]}
        numberOfLines={detail ? undefined : 3}
      >
        {body}
      </Text>
      {detail && !!post.mention && <Text style={k.meta}>{post.mention}</Text>}
      {!detail && (article || body.length > 100 || body.split('\n').length > 3) && (
        <Text style={[k.link, { marginTop: 4 }]}>{tr('Read full post ›')}</Text>
      )}
    </>
  );
  const summary = detail ? (
    content
  ) : (
    <Pressable
      testID={'open-post-' + post.id}
      accessibilityRole="button"
      onPress={() => open('105:2895')}
    >
      {content}
    </Pressable>
  );
  return (
    <View
      testID={'post-' + post.id}
      style={[
        { gap: 8, paddingTop: 10, paddingBottom: detail ? 16 : 8 },
        !detail && !stream && k.line,
      ]}
    >
      <View style={k.row}>
        <Pressable
          style={k.action}
          accessibilityRole="button"
          accessibilityLabel={tr('View profile of {name}', { name })}
          onPress={profile}
        >
          {publisherPhoto ? (
            <Image
              accessible={false}
              source={publisherPhoto.source}
              style={{ width: 40, height: 40, borderRadius: 20 }}
              contentFit="cover"
            />
          ) : (
            <Avatar name={name} portrait={item.profile?.demo_avatar_path} userId={post.author_id} size={40} />
          )}
        </Pressable>
        <View style={k.grow}>
          <MemberName profile={item.profile} onPress={profile} style={k.strong}>
            {name}
          </MemberName>
          {group ? (
            <Pressable
              hitSlop={{ bottom: 8, top: 2 }}
              accessibilityRole="button"
              onPress={() => showGroup(group.id)}
            >
              <Text style={k.meta}>
                <Text style={[k.link, { fontSize: 15 }]}>{group.name}</Text>
                {'  ·  ' + date}
              </Text>
            </Pressable>
          ) : (
            <Text style={k.meta}>{[post.location, date].filter(Boolean).join('  ·  ')}</Text>
          )}
        </View>
        {!!post.author_id && (
          <Pressable
            testID={'post-menu-' + post.id}
            accessibilityRole="button"
            accessibilityLabel={tr('Post options')}
            style={k.action}
            onPress={() => (c.user ? setOptions(true) : c.run(async () => {}, true))}
          >
            <Mark name="more" />
          </Pressable>
        )}
      </View>
      {summary}
      {!!group && !!post.location && (
        <View style={[k.row, { gap: 5 }]}>
          <Mark name="pin" size={16} color={colors.ink} />
          <Text style={[k.meta, k.grow]}>{post.location}</Text>
        </View>
      )}
      {original && original !== post.id && <OriginalLink id={post.id} source={original} />}
      {media.length > 0 && <Album uris={media} />}
      <View style={[k.row, { gap: 20, marginTop: -4 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr(liked ? 'Unlike post' : 'Like post')}
          testID={detail ? (liked ? 'unlike-post' : 'like-post') : undefined}
          accessibilityState={{ selected: liked }}
          aria-pressed={liked}
          disabled={pendingLike !== null}
          onPress={toggleLike}
          style={[k.row, k.action, { gap: 7 }]}
        >
          <Mark name="like" fill={liked} color={liked ? '#B42C3F' : colors.ink} />
          <Text style={k.meta}>
            {detail ? trCount(likes, '{count} like', '{count} likes') : likes}
          </Text>
        </Pressable>
        <Pressable
          testID={'discussion-' + post.id}
          accessibilityRole="button"
          style={[k.row, k.grow, { minHeight: 44, gap: 7 }]}
          onPress={() => comments({ type: 'write' })}
        >
          <Mark name="chat" />
          <Text style={[k.meta, k.grow]}>
            {trCount(item.comments.length, '{count} comment', '{count} comments')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr('Share post')}
          onPress={() => setSharing(true)}
          style={k.action}
        >
          <Mark name="share" />
        </Pressable>
      </View>

      {likeError && (
        <Text accessibilityRole="alert" style={k.error}>
          {tr('Could not update your like. Tap the heart to retry.')}
        </Text>
      )}
      {detail && item.profile?.demo_avatar_path && <DemoPhotoCredits />}
      {detail && article && (
        <View style={{ gap: 3 }}>
          <Pressable
            style={{ minHeight: 44, justifyContent: 'center' }}
            accessibilityRole="link"
            onPress={() => c.run(() => Linking.openURL(article.source_url))}
          >
            <Text style={k.link}>{article.source_name} ↗</Text>
          </Pressable>
          {picture?.original && (
            <Pressable
              style={{ minHeight: 44, justifyContent: 'center' }}
              accessibilityRole="link"
              onPress={() => c.run(() => Linking.openURL(picture.original!))}
            >
              <Text style={k.meta}>
                {tr('Photo · {credit} ↗', { credit: picture.credit ?? '' })}
              </Text>
            </Pressable>
          )}
        </View>
      )}
      {detail && <InlineComments item={item} open={comments} />}
      {sharing && <SharePostSheet item={item} close={() => setSharing(false)} />}
      {options && <PostOptions post={post} detail={detail} close={() => setOptions(false)} />}
    </View>
  );
}
