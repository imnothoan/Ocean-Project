import { tr } from '../../i18n/messages';
import { shareLinkOptions, shareText } from './share';
import { groupLink } from './postLinks';
import { usePublicMemberActivity } from './usePublicMemberActivity';
import { scopeFor } from './projectReads';
import { SceneActive } from './PhoneTabScenes';
import { createContext, memo, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../../lib/api';
import { Interaction } from './components';
import { result, type Controller } from './workflow';
import type { CommunityItem, Profile } from './data';

type Group = {
  id: string;
  name: string;
  category: string;
  description: string;
  description_vi: string | null;
  image_key: string | null;
};
type Member = { group_id: string; user_id: string; joined_at: string };
export type SharedProfile = Profile & { id: string };
type Directory = { groups: Group[]; members: Member[]; followed: string[]; profiles: SharedProfile[] };
const blank: Directory = { groups: [], members: [], followed: [], profiles: [] };

// A tab and its pushed detail have separate providers. Share this response
// only within the current sign-in, including an in-flight directory request.
export class DirectorySource {
  private snapshot?: { value: Directory; until: number };
  private pending?: Promise<Directory>;

  clear() {
    this.snapshot = this.pending = undefined;
  }

  peek() {
    return this.snapshot && this.snapshot.until > Date.now() ? this.snapshot.value : undefined;
  }

  read() {
    if (this.pending) return this.pending;
    const request = api.get<Directory>('/api/community/directory')
      .then(response => {
        const value = result(response) ?? blank;
        if (this.pending === request) this.snapshot = { value, until: Date.now() + 20_000 };
        return value;
      })
      .finally(() => {
        if (this.pending === request) this.pending = undefined;
      });
    this.pending = request;
    return request;
  }
}
const directoryFrames = new Set([
  ...Object.entries(scopeFor).filter(([, scope]) => scope === 'community').map(([id]) => id),
  '682:5379', // The guides link to real cleanup and observation groups.
  '274:297',
]);

type Props = { controller: Controller; items: CommunityItem[]; profile: Profile };
type Social = Props &
  Directory & {
    memberActivity: ReturnType<typeof usePublicMemberActivity>;
    loading: boolean;
    error: string;
    retry: () => void;
    follow: (id: string) => void;
    join: (id: string) => void;
    invite: () => void;
    inviteCopied: boolean;
  };
const Context = createContext<Social | null>(null);

export function CommunityProvider({
  source,
  controller,
  items,
  profile,
  children,
}: Props & { source: DirectorySource; children: ReactNode }) {
  const focused = useContext(SceneActive);
  const active = focused && directoryFrames.has(controller.id);
  // Search also checks for people who just joined. Keep existing results
  // available while this runs, and never repeat the read for each keystroke.
  const searching = active && controller.id === '666:2965';
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{
    directory: Directory;
    source?: DirectorySource;
    loading: boolean;
    error: string;
  }>(() => ({ source, directory: source.peek() ?? blank, loading: !source.peek(), error: '' }));
  const retry = useCallback(() => {
    source.clear();
    setVersion((value) => value + 1);
  }, [source]);
  useEffect(() => {
    if (!active) return;
    let current = true;
    const cached = source.peek();
    setState(previous => {
      const directory = cached ?? (previous.source === source ? previous.directory : blank);
      const loading = !cached;
      return previous.source === source && previous.directory === directory && previous.loading === loading && !previous.error
        ? previous
        : { source, directory, loading, error: '' };
    });
    if (cached && !searching) return;
    async function load() {
      const directory = await source.read();
      if (current)
        setState({
          directory,
          source,
          loading: false,
          error: '',
        });
    }
    load().catch(() => {
      if (current)
        setState((previous) => ({
          ...previous,
          loading: false,
          error: 'Could not load the community directory. Tap to retry.',
        }));
    });
    return () => {
      current = false;
    };
  }, [active, searching, source, version]);

  return (
    <CommunityBindings
      controller={controller} items={items} profile={profile}
      directory={state.source === source ? state.directory : blank}
      loading={state.loading} error={state.error} retry={retry}
      memberVisible={focused && controller.id === '666:4125'}
    >
      {children}
    </CommunityBindings>
  );
}

// Focus starts and stops reads above. Keep both context values stable when
// the directory is still current, so every feed row needn't render again.
const CommunityBindings = memo(function CommunityBindings({
  controller, items, profile, directory, loading, error, retry, memberVisible, children,
}: Props & Pick<Social, 'loading' | 'error' | 'retry'> & {
  directory: Directory; memberVisible: boolean; children: ReactNode;
}) {
  const userId = controller.user?.id;
  const memberActivity = usePublicMemberActivity(controller.values.publicUserId, userId, memberVisible);
  const follow = (id: string) =>
    controller.run(async () => {
      if (!id || id === userId) throw new Error('Select another community member.');
      if (directory.followed.includes(id)) result(await api.delete(`/api/community/follows/${id}`));
      else result(await api.put(`/api/community/follows/${id}`));
      retry();
    }, true);
  const join = (id: string) =>
    controller.run(async () => {
      if (directory.members.some((m) => m.group_id === id && m.user_id === userId)) {
        result(await api.delete(`/api/community/groups/${id}/membership`));
      } else {
        result(await api.put(`/api/community/groups/${id}/membership`));
      }
      retry();
    }, true);
  const group = directory.groups.find((g) => g.id === controller.values.groupId);
  const groupSize = directory.members.filter((m) => m.group_id === group?.id).length;
  const bindings = controller.binding;
  const labels = {
    ...bindings.labels,
    '666:3380': group?.name || tr('Community'),
    '666:3381': tr(
      groupSize === 1 ? '{count} member · Public group' : '{count} members · Public group',
      { count: groupSize },
    ),
  };
  const [copiedGroup, setCopiedGroup] = useState('');
  useEffect(() => {
    if (!copiedGroup) return;
    const timer = setTimeout(() => setCopiedGroup(''), 2400);
    return () => clearTimeout(timer);
  }, [copiedGroup]);
  const invite = () =>
    controller.run(async () => {
      if (!group) return;
      const url = groupLink(group.id, shareLinkOptions());
      const message = tr('Join {name} on BlueCitizen', { name: group.name });
      if ((await shareText(message + '\n' + url)) === 'copied') setCopiedGroup(group.id);
    });
  const actions = { ...bindings.actions, '666:3382': invite, '666:3383': invite };
  return (
    <Context.Provider
      value={{
        controller,
        items,
        profile,
        ...directory,
        memberActivity,
        loading,
        error,
        retry,
        follow,
        join,
        invite,
        inviteCopied: copiedGroup === group?.id,
      }}
    >
      <Interaction.Provider value={{ ...bindings, labels, actions }}>{children}</Interaction.Provider>
    </Context.Provider>
  );
});

export function useCommunity() {
  const context = useContext(Context);
  if (!context) throw new Error('Missing CommunityProvider');
  return context;
}
