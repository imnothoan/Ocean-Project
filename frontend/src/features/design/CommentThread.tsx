import { memo, useCallback, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, TextInput, View, Keyboard } from 'react-native';
import { edition, tr, trCount, uiLocale } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { api } from '../../lib/api';
import { useLiveData } from './live';
import { useCommunity } from './CommunityContext';
import { Avatar, k, Mark, Option, Primary } from './CommunityKit';
import { SlidingSheet } from './SlidingSheet';
import type { Comment, CommunityItem } from './data';
import { discussionThreads } from './discussionChanges';
import { result } from './workflow';

type Mode = { type: 'write' } | { type: 'reply' | 'options' | 'edit' | 'delete'; comment: Comment };

function useCommentName(item: CommunityItem) {
  const { profiles, controller: c, profile } = useCommunity();
  return (m: Comment) =>
    (m.author_id
      ? (m.author_id === c.user?.id ? profile : profiles.find((p) => p.id === m.author_id))
          ?.display_name
      : item.publisher?.name) || tr('Community member');
}

const Messages = memo(function Messages({
  item,
  choose,
  dismiss,
  preview = false,
}: {
  item: CommunityItem;
  choose: (mode: Mode) => void;
  dismiss?: (after?: () => void) => void;
  preview?: boolean;
}) {
  const { controller: c } = useCommunity();
  const name = useCommentName(item);
  const { byId, roots, replies } = useMemo(() => discussionThreads(item.comments), [item.comments]);
  const [visible, show] = useState(preview ? 3 : 12);
  const [limits, setLimits] = useState<Record<string, number>>({});
  if (!roots.length)
    return (
      <Text style={[k.text, { color: colors.ink, paddingVertical: 16 }]}>
        {tr('Be the first to comment.')}
      </Text>
    );
  function row(m: Comment, root: Comment) {
    const parent = m.parent_id && byId.get(m.parent_id);
    const mine = !!c.user && m.author_id === c.user.id;
    const options = () => choose({ type: 'options', comment: m });
    return (
      <View
        key={m.id}
        style={[
          k.row,
          { alignItems: 'flex-start', gap: 10, paddingTop: 8 },
          m !== root && {
            marginLeft: 34,
          },
        ]}
      >
        {m !== root && (
          <View style={{ position: 'absolute', left: -28, top: 12 }}>
            <Mark name="reply" size={18} color={colors.muted} />
          </View>
        )}
        <Pressable
          accessibilityRole="button"
          hitSlop={4}
          accessibilityLabel={tr('View profile of {name}', { name: name(m) })}
          onPress={() => (dismiss ? dismiss(() => visitAuthor(c, item, m)) : visitAuthor(c, item, m))}
        >
          <Avatar name={name(m)} userId={m.author_id} size={34} />
        </Pressable>
        <View style={k.grow}>
          <Pressable
            disabled={!mine}
            onLongPress={mine ? options : undefined}
            onPress={mine ? () => {} : undefined}
            style={{
              gap: 5,
              backgroundColor: '#F1F6F8',
              borderRadius: 17,
              paddingHorizontal: 13,
              paddingVertical: 11,
            }}
          >
            <Text style={[k.strong, { fontSize: 17, paddingRight: mine ? 42 : 0 }]}>{name(m)}</Text>
            {parent && parent !== root && (
              <Text style={k.meta}>{tr('Replying to {name}', { name: name(parent) })}</Text>
            )}
            <Text selectable={!mine} style={k.text}>
              {edition(m.body, m.author_id ? undefined : m.body_vi)}
            </Text>
          </Pressable>
          {mine && (
            <Pressable
              testID={'comment-menu-' + m.id}
              style={[k.action, { position: 'absolute', right: 2, top: 0 }]}
              accessibilityRole="button"
              accessibilityLabel={tr('Comment options')}
              onPress={options}
            >
              <Mark name="more" size={20} />
            </Pressable>
          )}
          <View style={[k.row, { flexWrap: 'wrap', gap: 12 }]}>
            <Text style={[k.meta, { fontSize: 14 }]}>
              {new Date(m.created_at).toLocaleString(uiLocale(), {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            <Pressable
              accessibilityRole="button"
              style={k.action}
              onPress={() => choose({ type: 'reply', comment: m })}
            >
              <Text style={k.link}>{tr('Reply')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }
  return (
    <>
      {roots.slice(0, visible).map((m) => {
        const children = replies.get(m.id) || [];
        const limit = limits[m.id] ?? (preview ? 1 : 2);
        return (
          <View key={m.id}>
            {row(m, m)}
            {children.slice(0, limit).map((r) => row(r, m))}
            {!preview && children.length > limit && (
              <Pressable
                accessibilityRole="button"
                style={[k.action, { alignSelf: 'flex-start', marginLeft: 44 }]}
                onPress={() => setLimits((prev) => ({ ...prev, [m.id]: limit + 8 }))}
              >
                <Text style={k.link}>{tr('Show more replies')}</Text>
              </Pressable>
            )}
          </View>
        );
      })}
      {!preview && visible < roots.length && (
        <Pressable accessibilityRole="button" style={k.action} onPress={() => show(visible + 12)}>
          <Text style={k.link}>{tr('Show more comments')}</Text>
        </Pressable>
      )}
    </>
  );
});

export function CommentThread({
  item,
  close,
  initial,
}: {
  item: CommunityItem;
  close: () => void;
  initial?: Mode;
}) {
  const { controller: c } = useCommunity();
  const { applyDiscussion } = useLiveData();
  const [mode, setMode] = useState<Mode>(initial || { type: 'write' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState('');
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const name = useCommentName(item);
  const base =
    '/api/community/' + (item.publisher ? 'notes' : 'posts') + '/' + item.post.id + '/comments';
  const count = trCount(item.comments.length, '{count} comment', '{count} comments');
  const actions = mode.type === 'options' || mode.type === 'delete';
  const text = mode.type === 'edit' ? editing : draft;
  const choose = useCallback(
    (next: Mode) => {
      if (saving) return;
      setError('');
      if (next.type === 'edit') setEditing(next.comment.body);
      setMode(next);
      if (next.type === 'reply' || next.type === 'edit')
        requestAnimationFrame(() => input.current?.focus());
      else Keyboard.dismiss();
    },
    [saving],
  );
  async function submit() {
    if (saving || mode.type === 'options' || (mode.type !== 'delete' && !text.trim())) return;
    setSaving(true);
    setError('');
    try {
      const body = text.trim();
      if (mode.type === 'delete') {
        result(await api.delete(base + '/' + mode.comment.id));
        applyDiscussion(item.post.id, { type: 'delete', id: mode.comment.id });
      } else if (mode.type === 'edit') {
        const row = result(
          await api.patch<Pick<Comment, 'id' | 'body'>>(base + '/' + mode.comment.id, { body }),
        );
        applyDiscussion(item.post.id, { type: 'edit', id: mode.comment.id, body: row?.body ?? body });
      } else {
        const comment = result(
          await api.post<Comment>(base, {
            body,
            parent_id: mode.type === 'reply' ? mode.comment.id : null,
          }),
        );
        if (comment) applyDiscussion(item.post.id, { type: 'comment', comment });
        setDraft('');
      }
      setMode({ type: 'write' });
      Keyboard.dismiss();
    } catch {
      setError(tr('Could not save the comment. Please try again.'));
    } finally {
      setSaving(false);
    }
  }
  return (
    <SlidingSheet
      id="comment-thread"
      title={actions ? tr(mode.type === 'delete' ? 'Delete comment?' : 'Your comment') : count}
      edge="bottom"
      onClose={close}
      dismissible={!saving}
      footer={
        actions
          ? undefined
          : () => (
              <View style={[k.grow, { gap: 6 }]}>
                {!!error && (
                  <Text accessibilityRole="alert" style={k.error}>
                    {error}
                  </Text>
                )}
                {mode.type !== 'write' && (
                  <View style={k.row}>
                    <Text numberOfLines={2} style={[k.link, k.grow]}>
                      {mode.type === 'edit'
                        ? tr('Edit comment')
                        : tr('Replying to {name}', { name: name(mode.comment) })}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={tr('Cancel')}
                      style={k.action}
                      onPress={() => choose({ type: 'write' })}
                    >
                      <Mark name="close" size={19} />
                    </Pressable>
                  </View>
                )}
                <View style={k.row}>
                  <TextInput
                    testID="comment-input"
                    ref={input}
                    accessibilityLabel={tr('Write a comment')}
                    placeholder={tr('Write a comment…')}
                    placeholderTextColor={colors.ink}
                    multiline
                    maxLength={2000}
                    editable={!saving}
                    value={text}
                    onChangeText={mode.type === 'edit' ? setEditing : setDraft}
                    style={[k.input, k.grow, { maxHeight: 112, backgroundColor: '#F7FAFB' }]}
                  />
                  <Pressable
                    testID="comment-submit"
                    accessibilityRole="button"
                    accessibilityLabel={tr(mode.type === 'edit' ? 'Save changes' : 'Send comment')}
                    onPress={submit}
                    disabled={saving || !text.trim()}
                    style={k.action}
                  >
                    <Mark
                      name={mode.type === 'edit' ? 'check' : 'send'}
                      size={25}
                      color={saving || !text.trim() ? colors.muted : colors.primary}
                    />
                  </Pressable>
                </View>
              </View>
            )
      }
    >
      {(dismiss) =>
        actions ? (
          <>
            <Text numberOfLines={3} style={k.meta}>
              {mode.comment.body}
            </Text>
            {!!error && (
              <Text accessibilityRole="alert" style={k.error}>
                {error}
              </Text>
            )}
            {mode.type === 'options' ? (
              <View>
                <Option
                  icon="edit"
                  label={tr('Edit comment')}
                  press={() => choose({ type: 'edit', comment: mode.comment })}
                />
                <Option
                  icon="trash"
                  label={tr('Delete comment')}
                  danger
                  press={() => choose({ type: 'delete', comment: mode.comment })}
                />
              </View>
            ) : (
              <>
                <Text style={k.text}>{tr('Replies will stay in the discussion.')}</Text>
                <Primary
                  id="confirm-comment-delete"
                  label={tr('Delete comment')}
                  danger
                  disabled={saving}
                  press={submit}
                />
              </>
            )}
            <Pressable
              style={k.action}
              accessibilityRole="button"
              onPress={() => choose({ type: 'write' })}
            >
              <Text style={k.link}>{tr('Cancel')}</Text>
            </Pressable>
          </>
        ) : (
          <View style={{ minHeight: 160, paddingTop: 5 }}>
            <Messages item={item} choose={choose} dismiss={dismiss} />
          </View>
        )
      }
    </SlidingSheet>
  );
}

function visitAuthor(
  c: ReturnType<typeof useCommunity>['controller'],
  item: CommunityItem,
  m: Comment,
) {
  if (m.author_id) {
    c.setValue('publicUserId', m.author_id);
    c.go('666:4125');
  } else if (item.publisher) {
    c.setValue('groupId', item.publisher.id);
    c.go('119:3037');
  }
}

export function InlineComments({ item, open }: { item: CommunityItem; open: (mode: Mode) => void }) {
  return (
    <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line }}>
      <View style={[k.row, { justifyContent: 'space-between' }]}>
        <Text accessibilityRole="header" style={[k.strong, k.grow, { fontSize: 21 }]}>
          {tr(item.comments.length === 1 ? '{count} comment' : '{count} comments', {
            count: item.comments.length,
          })}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={k.action}
          onPress={() => open({ type: 'write' })}
        >
          <Text style={k.link}>{tr('View all')}</Text>
        </Pressable>
      </View>
      <Messages item={item} choose={open} preview />
    </View>
  );
}
