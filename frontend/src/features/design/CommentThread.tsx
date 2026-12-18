import { MemberName } from './MemberName';
import {
  createContext, memo, useCallback, useContext, useMemo, useRef, useState,
  type ComponentRef, type ReactNode,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  Keyboard,
} from 'react-native';
import { edition, tr, trCount, uiLocale } from '../../i18n/messages';
import { colors } from '../../theme/tokens';
import { api, type ApiError, type ApiResult } from '../../lib/api';
import { useLiveData } from './live';
import { useCommunity } from './CommunityContext';
import { Avatar, k, Mark, Option, Primary } from './CommunityKit';
import { SlidingSheet } from './SlidingSheet';
import type { Comment, CommunityItem } from './data';
import { discussionThreads } from './discussionChanges';
function commentResult<T>(response: ApiResult<T>): T {
  if (response.error) throw response.error;
  return response.data;
}

export type CommentMode =
  | { type: 'write'; browse?: boolean }
  | { type: 'reply' | 'options' | 'edit' | 'delete'; comment: Comment };

type Selection = { id: string; mode: CommentMode };
const OpenThread = createContext<((selection: Selection) => void) | null>(null);

// The modal belongs to the screen, not an individual virtualized cell. A
// recycled row or a keyboard resize must not tear down the native text input.
// Children keep their identity when this host opens or closes the sheet.
export function CommentHost({ children }: { children: ReactNode }) {
  const { items } = useCommunity();
  const [selection, open] = useState<Selection | null>(null);
  const item = selection && items.find((row) => row.post.id === selection.id);
  return (
    <OpenThread.Provider value={open}>
      {children}
      {item && selection && (
        <CommentThread
          key={selection.id}
          item={item}
          initial={selection.mode}
          close={() => open(null)}
        />
      )}
    </OpenThread.Provider>
  );
}

export function useOpenThread() {
  const open = useContext(OpenThread);
  if (!open) throw new Error('A post needs a comment host.');
  return open;
}

function useCommentName(item: CommunityItem) {
  const { profiles, controller: c, profile } = useCommunity();
  const people = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);
  const author = (m: Comment) => m.author_id === c.user?.id
    ? profile
    : m.author_id ? people.get(m.author_id) : undefined;
  const name = (m: Comment) =>
    (m.author_id ? author(m)?.display_name : item.publisher?.name) || tr('Community member');
  return { author, name };
}

const Messages = memo(function Messages({
  item,
  choose,
  dismiss,
  preview = false,
}: {
  item: CommunityItem;
  choose: (mode: CommentMode) => void;
  dismiss?: (after?: () => void) => void;
  preview?: boolean;
}) {
  const { controller: c } = useCommunity();
  const { name, author } = useCommentName(item);
  const { byId, roots, replies } = useMemo(() => discussionThreads(item.comments), [item.comments]);
  const locale = uiLocale();
  const date = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    [locale],
  );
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
          { alignItems: 'flex-start', gap: 11, paddingTop: 12 },
          m !== root && {
            marginLeft: 34,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          hitSlop={4}
          accessibilityLabel={tr('View profile of {name}', { name: name(m) })}
          onPress={() =>
            dismiss ? dismiss(() => visitAuthor(c, item, m)) : visitAuthor(c, item, m)
          }
        >
          <Avatar name={name(m)} portrait={author(m)?.demo_avatar_path}
            userId={m.author_id} size={m === root ? 38 : 30} />
        </Pressable>
        <View style={k.grow}>
          <Pressable
            disabled={!mine}
            onLongPress={mine ? options : undefined}
            onPress={mine ? () => {} : undefined}
            style={{
              gap: 2,
              paddingRight: mine ? 40 : 0,
            }}
          >
            <MemberName profile={author(m)} style={k.strong}>{name(m)}</MemberName>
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
            <Text style={[k.meta, { fontSize: 14 }]}>{date.format(new Date(m.created_at))}</Text>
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

type Field = ComponentRef<typeof TextInput>;

// Keep the native input in charge of typing and IME composition. A change of
// sendability is the only keystroke that needs to repaint even this small row.
function Composer({
  input,
  draft,
  edit,
  focus,
  saving,
  submit,
}: {
  input: React.RefObject<Field | null>;
  draft: React.RefObject<string>;
  edit: boolean;
  focus: boolean;
  saving: boolean;
  submit: () => Promise<boolean>;
}) {
  const { profile, controller: c } = useCommunity();
  const [ready, setReady] = useState(() => !!draft.current.trim());
  const canSend = useRef(ready);
  const [focused, setFocused] = useState(false);
  const enabled = ready && !saving;
  async function send() {
    const sent = draft.current;
    if ((await submit()) && !edit && sent === draft.current) {
      draft.current = '';
      input.current?.clear();
      canSend.current = false;
      setReady(false);
    }
  }
  return (
    <View style={[k.row, { gap: 10, alignItems: 'flex-end' }]}>
      <View style={{ paddingBottom: 4 }}>
        <Avatar
          name={profile.display_name || tr('Community member')}
          userId={c.user?.id}
          size={38}
        />
      </View>
      <View
        style={[
          k.row,
          k.grow,
          {
            borderWidth: 1,
            borderColor: focused ? colors.primary : '#C9DEE5',
            borderRadius: 24,
            paddingRight: 2,
            gap: 0,
          },
        ]}
      >
        <TextInput
          testID="comment-input"
          ref={input}
          autoFocus={focus && Platform.OS === 'web'}
          accessibilityLabel={tr('Write a comment')}
          placeholder={tr('Write a comment…')}
          placeholderTextColor={colors.ink}
          multiline
          maxLength={2000}
          editable={!edit || !saving}
          defaultValue={draft.current}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChangeText={(text) => {
            draft.current = text;
            const next = !!text.trim();
            if (next !== canSend.current) {
              canSend.current = next;
              setReady(next);
            }
          }}
          style={[
            k.input,
            k.grow,
            Platform.OS === 'web' && { outlineWidth: 0, outlineStyle: 'solid' },
            { minHeight: 44, maxHeight: 108, paddingLeft: 16, paddingRight: 4, borderWidth: 0 },
          ]}
        />
        <Pressable
          testID="comment-submit"
          accessibilityRole="button"
          accessibilityLabel={tr(edit ? 'Save changes' : 'Send comment')}
          onPress={send}
          disabled={!enabled}
          style={k.action}
        >
          <View
            style={[
              k.center,
              {
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: enabled ? colors.primary : '#E6F5F9',
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Mark
                name={edit ? 'check' : 'send'}
                size={20}
                color={enabled ? colors.white : '#497886'}
              />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  );
}

function CommentThread({
  item,
  close,
  initial,
}: {
  item: CommunityItem;
  close: () => void;
  initial?: CommentMode;
}) {
  const { controller: c } = useCommunity();
  const { applyDiscussion } = useLiveData();
  const [mode, setMode] = useState<CommentMode>(initial || { type: 'write' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const draft = useRef('');
  const editing = useRef('');
  const busy = useRef(false);
  const input = useRef<Field>(null);
  const focus = initial?.type !== 'write' || !initial.browse;
  const { name } = useCommentName(item);
  const base =
    '/api/community/' + (item.publisher ? 'notes' : 'posts') + '/' + item.post.id + '/comments';
  const count = trCount(item.comments.length, '{count} comment', '{count} comments');
  const actions = mode.type === 'options' || mode.type === 'delete';
  const choose = useCallback((next: CommentMode) => {
    if (busy.current) return;
    setError('');
    if (next.type === 'edit') editing.current = next.comment.body;
    setMode(next);
    if (next.type === 'reply' || next.type === 'edit')
      requestAnimationFrame(() => input.current?.focus());
    else if (next.type !== 'write') Keyboard.dismiss();
  }, []);
  async function submit() {
    const text = mode.type === 'edit' ? editing.current : draft.current;
    if (busy.current || mode.type === 'options' || (mode.type !== 'delete' && !text.trim()))
      return false;
    busy.current = true;
    setSaving(true);
    setError('');
    try {
      const body = text.trim();
      if (mode.type === 'delete') {
        commentResult(await api.delete(base + '/' + mode.comment.id));
        applyDiscussion(item.post.id, { type: 'delete', id: mode.comment.id });
      } else if (mode.type === 'edit') {
        const row = commentResult(
          await api.patch<Pick<Comment, 'id' | 'body'>>(base + '/' + mode.comment.id, { body }),
        );
        applyDiscussion(item.post.id, {
          type: 'edit',
          id: mode.comment.id,
          body: row?.body ?? body,
        });
      } else {
        const comment = commentResult(
          await api.post<Comment>(base, {
            body,
            parent_id: mode.type === 'reply' ? mode.comment.id : null,
          }),
        );
        if (!comment) throw new Error('Missing comment');
        applyDiscussion(item.post.id, { type: 'comment', comment });
      }
      setMode({ type: 'write' });
      return true;
    } catch (cause) {
      const error = cause as ApiError;

      if (error?.code === 'toxic_comment') {
        setError(tr('Your comment may contain inappropriate language. Please edit it and try again.'));
      } else if (error?.code === 'moderation_unavailable') {
        setError(tr('Comment moderation is temporarily unavailable. Please try again.'));
      } else {
        setError(tr('Could not save the comment. Please try again.'));
      }

      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }
  return (
    <SlidingSheet
      id="comment-thread"
      discussion
      onShow={() => {
        if (focus && Platform.OS !== 'web') input.current?.focus();
      }}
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
                <Composer
                  key={mode.type === 'edit' ? mode.comment.id : 'new'}
                  input={input}
                  draft={mode.type === 'edit' ? editing : draft}
                  focus={focus}
                  edit={mode.type === 'edit'}
                  saving={saving}
                  submit={submit}
                />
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

export function InlineComments({
  item,
  open,
}: {
  item: CommunityItem;
  open: (mode: CommentMode) => void;
}) {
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
          onPress={() => open({ type: 'write', browse: true })}
        >
          <Text style={k.link}>{tr('View all')}</Text>
        </Pressable>
      </View>
      <Messages item={item} choose={open} preview />
    </View>
  );
}
