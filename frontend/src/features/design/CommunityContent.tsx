import { MemberName } from './MemberName';
import { edition, tr, trCount, uiLocale } from '../../i18n/messages';
import { Cover, reef, shore, v, Segments } from './CitizenKit';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '../../theme/tokens';
import { citedPost } from './postLinks';
import { useCommunity, type SharedProfile } from './CommunityContext';
import { levelFor } from './activity';
import { formatInterest } from './FormChoices';
import { BadgeMedal } from './BadgeCollection';
import { publicBadges } from './badges';
import { useLiveData } from './live';
import { communityPhoto } from './communityPhotos';
import { matchesQuery, postBody, postTags, postTitle } from './communityView';
import { Avatar, DemoPhotoCredits, k, Mark, Primary, postPreview as url } from './CommunityKit';
import { ComposeRow, FeedControls } from './FeedControls';
import { useCallback, useContext, useMemo, type ReactElement } from 'react';
import type { CommunityItem, Profile } from './data';
import { TabScrolls } from './TabScrolls';
import { useTabLayout } from './OceanTabBar';
import { PostCard } from './Discussion';
import { CommentHost } from './CommentThread';
export { Avatar } from './CommunityKit';
const blue = colors.primary;
const date = (timestamp: string) => new Date(timestamp).toLocaleDateString(uiLocale());
function Button({
  label,
  onPress,
  selected = false,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.pill, selected && s.active]}
    >
      <Text style={[s.pillText, selected && s.activeText]}>{label}</Text>
    </Pressable>
  );
}
function Row({
  title,
  detail,
  author,
  accessibilityLabel,
  source,
  member,
  onPress,
}: {
  member?: SharedProfile;
  title: string;
  detail?: string;
  author?: Profile | null;
  accessibilityLabel?: string;
  source?: number | string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={s.row}
    >
      {member && <Avatar name={title} userId={member.id} portrait={member.demo_avatar_path} />}
      {source && (
        <Image
          source={source}
          style={{ width: 62, height: 62, borderRadius: 14 }}
          contentFit="cover"
          accessible={false}
        />
      )}
      <View style={s.flex}>
        <MemberName profile={member} style={s.title} numberOfLines={2}>
          {title}
        </MemberName>
        {!!detail && <MemberName profile={author} style={s.meta}>{detail}</MemberName>}
      </View>
      <Mark name="arrow" size={17} />
    </Pressable>
  );
}
function DirectoryStatus() {
  const { loading, error, retry } = useCommunity();
  if (error)
    return (
      <Pressable accessibilityRole="button" onPress={retry}>
        <Text style={s.body}>{tr(error)}</Text>
      </Pressable>
    );
  return loading ? (
    <Text accessibilityLiveRegion="polite" style={s.meta}>
      {tr('Loading…')}
    </Text>
  ) : null;
}
export { FlowSection as CommunitySection } from './live';
function useRoutes() {
  const { controller: c } = useCommunity();
  function remember() {
    const query = c.values.search?.trim();
    if (c.id !== '666:2965' || !query) return;
    const recent: string[] = JSON.parse(c.values.recentQueries || '[]');
    c.setValue(
      'recentQueries',
      JSON.stringify([query, ...recent.filter((q) => q !== query)].slice(0, 3)),
    );
  }
  return {
    post: (id: string) => {
      remember();
      c.setValue('postId', id);
      c.go('105:2895');
    },
    profile: (id: string) => {
      remember();
      c.setValue('publicUserId', id);
      c.go('666:4125');
    },
    group: (id: string) => {
      remember();
      c.setValue('groupId', id);
      c.go('119:3037');
    },
  };
}
export function CommunityFeed() {
  const { controller: c, items, followed, members, loading, error } = useCommunity();
  const { loading: fetching } = useLiveData();
  const following = c.values.feedFilter === 'following';
  const posts = useMemo(() => {
    if (!following) return items;
    const joined = new Set(members.filter((m) => m.user_id === c.user?.id).map((m) => m.group_id));
    const people = new Set(followed);
    return items.filter(
      ({ post, publisher }) =>
        joined.has(publisher?.id || post.group_id || '') ||
        (post.author_id && people.has(post.author_id)),
    );
  }, [following, items, members, c.user?.id, followed]);
  function empty() {
    if (fetching)
      return (
        <Text accessibilityLiveRegion="polite" style={k.meta}>
          {tr('Loading…')}
        </Text>
      );
    if (following && (loading || error)) return <DirectoryStatus />;
    return (
      <View style={{ gap: 12, paddingVertical: 14 }}>
        <PostStatus
          empty={following ? 'No recent posts from people you follow' : 'No community posts yet'}
        />
        {following && <Button label={tr('Explore groups')} onPress={() => c.go('115:2686')} />}
      </View>
    );
  }
  return (
    <PostStream
      posts={posts}
      showGuide={!following}
      header={
        <View style={{ paddingHorizontal: 20, gap: 12, marginBottom: 6 }}>
          <FeedControls />
          <ComposeRow />
        </View>
      }
      empty={empty()}
    />
  );
}

function PostStream({ posts, header, empty, showGuide = false }: {
  posts: CommunityItem[];
  header: ReactElement;
  empty: ReactElement;
  showGuide?: boolean;
}) {
  const { controller: c } = useCommunity();
  const scrolls = useContext(TabScrolls);
  const { clearance } = useTabLayout();
  const home = c.id === '101:2769';
  const bottom = home ? clearance : 0;
  const remember = useCallback((list: FlatList<CommunityItem> | null) => {
    scrolls['101:2769'] = list
      ? { scrollTo: ({ y, animated }) => list.scrollToOffset({ offset: y, animated }) }
      : null;
  }, [scrolls]);
  const list = (
    <FlatList
      ref={home ? remember : undefined}
      testID={home ? 'community-stream' : 'group-stream'}
      data={posts}
      keyExtractor={(item) => item.post.id}
      initialNumToRender={4}
      maxToRenderPerBatch={4}
      windowSize={7}
      keyboardShouldPersistTaps="handled"
      scrollIndicatorInsets={{ bottom }}
      contentContainerStyle={{ paddingTop: home ? 10 : 4, paddingBottom: bottom + 14 }}
      ListHeaderComponent={header}
      ListEmptyComponent={<View style={{ paddingHorizontal: 18 }}>{empty}</View>}
      ItemSeparatorComponent={StoryDivider}
      renderItem={({ item, index }) => (
        <View style={{ paddingHorizontal: 20 }}>
          <PostCard item={item} stream />
          {showGuide && index === Math.min(posts.length - 1, 1) && (
            <Pressable
              accessibilityRole="button"
              testID="community-feature"
              onPress={() => c.go('274:297')}
              style={[k.row, { paddingVertical: 14, borderTopWidth: 1, borderColor: colors.line }]}
            >
              <Image accessible={false} source={reef} style={{ width: 72, height: 56, borderRadius: 12 }} />
              <View style={k.grow}>
                <Text style={k.meta}>{tr('Our coast')}</Text>
                <Text style={k.strong}>{tr('Beneath the waves at Sơn Trà')}</Text>
              </View>
              <Mark name="arrow" size={18} />
            </Pressable>
          )}
        </View>
      )}
    />
  );
  return <CommentHost>{list}</CommentHost>;
}
function StoryDivider() {
  return <View style={{ height: 8, backgroundColor: colors.surface }} />;
}

function PostStatus({ empty }: { empty: string }) {
  const { c, feedStatus } = useLiveData();
  if (feedStatus === 'error') return <Button label={tr('Retry loading posts')} onPress={() => c.refresh()} />;
  return (
    <Text accessibilityLiveRegion="polite" style={s.body}>
      {tr(feedStatus === 'loading' ? 'Loading…' : empty)}
    </Text>
  );
}

export function PostDetail() {
  const { controller: c, items } = useCommunity();
  const item = items.find((i) => i.post.id === c.values.postId);
  return item ? (
    <PostCard key={item.post.id} item={item} detail />
  ) : (
    <PostStatus empty="This post is unavailable." />
  );
}

export function DirectoryFilters() {
  const { controller: c } = useCommunity();
  const tab = c.values.searchTab || 'All';
  const filters = ['All', 'Posts', 'Groups', 'People'];
  return (
    <Segments
      shortcuts
      choices={filters.map((name, i) => ({
        label: tr(name),
        weight: i === 3 ? 1.27 : i === 0 ? 0.89 : 1,
      }))}
      active={Math.max(filters.indexOf(tab), 0)}
      select={(i) => c.setValue('searchTab', filters[i])}
    />
  );
}

export function SearchDirectory() {
  const { controller: c, groups, profiles, items, loading, error } = useCommunity();
  const { loading: fetching } = useLiveData();
  const routes = useRoutes();
  const query = c.values.search || '';
  const tab = c.values.searchTab || 'All';
  const recent: string[] = JSON.parse(c.values.recentQueries || '[]');
  const suggested = tab === 'All' && !query.trim();
  const include = (name: string) => !suggested && (tab === 'All' || tab === name);
  const score = (post: CommunityItem) => post.likes + post.comments.length;
  const popular = suggested
    ? items.reduce<CommunityItem | undefined>(
        (best, item) => (!best || score(item) > score(best) ? item : best),
        undefined,
      )
    : undefined;
  // Show a cross-section before a long list of posts pushes groups and people
  // out of reach. Only build React rows for results the reader can see.
  const limit = tab === 'All' ? 3 : Infinity;
  const posts = (include('Posts') ? items : []).filter((i) =>
    matchesQuery(
      query,
      postBody(i),
      i.article?.body_vi,
      i.post.topic,
      postTitle(i),
      i.article?.title_vi,
      i.post.location,
      i.publisher?.name || i.profile?.display_name,
    ),
  );
  const matchingGroups = (include('Groups') ? groups : []).filter((g) =>
    matchesQuery(query, g.name, g.category, tr(g.category), g.description, g.description_vi),
  );
  const people = (include('People') ? profiles : []).filter((p) =>
    matchesQuery(query, p.display_name, p.handle),
  );
  const tags = include('Hashtags')
    ? [...new Set(items.flatMap(postTags))].filter((tag) => matchesQuery(query, tag))
    : [];
  const sections = [
    {
      name: 'Posts',
      more: posts.length > limit,
      rows: posts
        .slice(0, limit)
        .map((i) => (
          <Row
            key={i.post.id}
            title={(i.article && postTitle(i)) || postBody(i)}
            source={
              communityPhoto(i.article?.image_key)?.source ||
              (i.post.photo_paths?.[0] ? url(i.post.photo_paths[0]) : undefined)
            }
            detail={i.publisher?.name || i.profile?.display_name}
            author={i.profile}
            onPress={() => routes.post(i.post.id)}
          />
        )),
    },
    {
      name: 'Groups',
      more: matchingGroups.length > limit,
      rows: matchingGroups
        .slice(0, limit)
        .map((g) => (
          <Row
            key={g.id}
            source={groupImage(g.image_key)}
            title={g.name}
            detail={tr(g.category)}
            onPress={() => routes.group(g.id)}
          />
        )),
    },
    {
      name: 'People',
      more: people.length > limit,
      rows: people.slice(0, limit).map((p) => (
        <Row
          key={p.id}
          member={p}
          title={p.display_name || tr('Community member')}
          detail={p.handle ?? undefined}
          accessibilityLabel={tr('View profile of {name}', {
            name: p.display_name || p.handle || tr('Community member'),
          })}
          onPress={() => routes.profile(p.id)}
        />
      )),
    },
    {
      name: 'Hashtags',
      rows: tags.map((tag) => (
        <Button
          key={tag}
          label={tag}
          onPress={() => {
            c.setValue('search', tag);
            c.setValue('searchTab', 'Posts');
          }}
        />
      )),
    },
  ].filter((group) => tab === 'All' || group.name === tab);
  return (
    <>
      <DirectoryStatus />
      {suggested ? (
        <View>
          {!!recent.length && (
            <>
              <View style={[k.row, { justifyContent: 'space-between' }]}>
                <Text style={s.heading}>{tr('Recent searches')}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => c.setValue('recentQueries', '[]')}
                  style={k.action}
                >
                  <Text style={k.link}>{tr('Clear')}</Text>
                </Pressable>
              </View>
              {recent.map((q) => (
                <Row key={q} title={q} onPress={() => c.setValue('search', q)} />
              ))}
            </>
          )}
          <Text style={s.heading}>{tr('Popular now')}</Text>
          {popular && (
            <Row
              title={postTitle(popular) || postBody(popular)}
              detail={popular.publisher?.name || popular.profile?.display_name}
              author={popular.profile}
              source={
                communityPhoto(popular.article?.image_key)?.source ||
                (popular.post.photo_paths?.[0] ? url(popular.post.photo_paths[0]) : undefined)
              }
              onPress={() => routes.post(popular.post.id)}
            />
          )}
          {groups.slice(0, 2).map((g) => (
            <Row
              key={g.id}
              source={groupImage(g.image_key)}
              title={g.name}
              detail={tr(g.category)}
              onPress={() => routes.group(g.id)}
            />
          ))}
          <Row
            source={require('../../../assets/figma/mobile/688fb.jpg')}
            title={tr('Waste sorting')}
            detail={tr('Knowledge')}
            onPress={() => c.go('263:2582')}
          />
        </View>
      ) : (
        sections
          .filter((g) => g.rows.length)
          .map((g) => (
            <View key={g.name}>
              <View style={[k.row, { justifyContent: 'space-between', minHeight: 44 }]}>
                <Text accessibilityRole="header" style={s.heading}>
                  {tr(g.name)}
                </Text>
                {g.more && (
                  <Pressable
                    testID={'all-results-' + g.name}
                    accessibilityRole="button"
                    accessibilityLabel={tr('View all') + ' · ' + tr(g.name)}
                    style={k.action}
                    onPress={() => c.setValue('searchTab', g.name)}
                  >
                    <Text style={k.link}>{tr('View all')}</Text>
                  </Pressable>
                )}
              </View>
              {g.rows}
            </View>
          ))
      )}
      {!suggested && !loading && !fetching && !error && sections.every((g) => !g.rows.length) && (
        <Text style={s.meta}>{tr('No matches.')}</Text>
      )}
    </>
  );
}

export function groupImage(key?: string | null) {
  return key === 'ocean-waves' || key === 'green-turtle'
    ? reef
    : (communityPhoto(key)?.source ?? shore);
}

export function GroupDirectory() {
  const { controller: c, groups, members, loading, error } = useCommunity();
  const routes = useRoutes();
  const joined = new Set(members.filter((m) => m.user_id === c.user?.id).map((m) => m.group_id));
  const visible = groups.filter((g) =>
    matchesQuery(c.values.groupSearch || '', g.name, g.description, g.description_vi),
  );
  return (
    <>
      <DirectoryStatus />
      {!c.values.groupSearch && (
        <Cover
          source={shore}
          title={tr('Better together')}
          subtitle={tr('Find a coastal cleanup team near you')}
        />
      )}
      {[true, false].map((mine) => {
        const list = visible.filter((g) => joined.has(g.id) === mine);
        if (!list.length) return null;
        return (
          <View key={String(mine)} style={{ gap: 4, paddingTop: 10 }}>
            <Text accessibilityRole="header" style={s.heading}>
              {tr(mine ? 'Your groups' : 'Discover groups')}
            </Text>
            {list.map((g) => (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                onPress={() => routes.group(g.id)}
                style={({ pressed }) => [
                  k.row,
                  { gap: 14, marginBottom: 8 },
                  mine ? [k.line, { paddingVertical: 10 }] : [v.outline, { padding: 12 }],
                  pressed && k.press,
                ]}
              >
                <Image
                  source={groupImage(g.image_key)}
                  contentFit="cover"
                  accessible={false}
                  style={{ width: mine ? 66 : 84, height: mine ? 66 : 92, borderRadius: 14 }}
                />
                <View style={[k.grow, { gap: 5 }]}>
                  <Text style={k.strong}>{g.name}</Text>
                  <Text style={k.meta} numberOfLines={2}>
                    {edition(g.description, g.description_vi)}
                  </Text>
                  {!mine && (
                    <View
                      style={{
                        backgroundColor: colors.aqua,
                        borderRadius: 20,
                        paddingVertical: 6,
                        paddingHorizontal: 18,
                        alignSelf: 'flex-start',
                        marginTop: 5,
                      }}
                    >
                      <Text style={[k.link, { color: colors.navy }]}>{tr('View group')}</Text>
                    </View>
                  )}
                </View>
                {mine && <Mark name="arrow" size={19} />}
              </Pressable>
            ))}
          </View>
        );
      })}
      {!visible.length && !loading && !error && <Text style={k.meta}>{tr('No matching groups.')}</Text>}
    </>
  );
}
export function GroupDetail() {
  const { controller: c, groups, members, items, join, invite, inviteCopied, loading, error } =
    useCommunity();
  const g = groups.find((g) => g.id === c.values.groupId);
  if (!g)
    return loading || error ? (
      <DirectoryStatus />
    ) : (
      <Text style={k.meta}>{tr('Select a group from the directory.')}</Text>
    );
  const people = members.filter((m) => m.group_id === g.id);
  const joined = people.some((m) => m.user_id === c.user?.id);
  const wildlife = g.category === 'Wildlife';
  const sorting = g.category === 'Education';
  const posts = items.filter((i) => i.publisher?.id === g.id || i.post.group_id === g.id);
  const header = (
    <View style={{ paddingHorizontal: 20, gap: 8, marginBottom: 8 }}>
      <Cover
        edge
        height={207}
        source={groupImage(g.image_key)}
        tag={tr('Public group')}
        title={g.name}
        subtitle={tr(g.category)}
      />
      <View style={[k.row, k.line, { paddingBottom: 12, marginBottom: 4 }]}>
        <View style={k.grow}>
          {joined ? (
            <Pressable accessibilityRole="button" style={k.action} onPress={() => join(g.id)}>
              <Text style={k.link}>{tr('Leave group')}</Text>
            </Pressable>
          ) : (
            <Primary disabled={loading} label={tr('Join group')} press={() => join(g.id)} />
          )}
        </View>
        <Pressable
          style={[k.action, k.grow, v.outline, { borderColor: colors.aquaPressed }]}
          accessibilityRole="button"
          onPress={() => c.go(wildlife ? '272:204' : sorting ? '263:2582' : '682:5379')}
        >
          <Text style={k.link}>
            {tr(wildlife ? 'Species library' : sorting ? 'Waste sorting' : 'Green living')}
          </Text>
        </Pressable>
      </View>
      <Pressable
        style={[k.row, { minHeight: 44 }]}
        accessibilityRole="button"
        onPress={() => c.go('666:3366')}
      >
        <Mark name="people" />
        <Text style={[k.grow, k.link]}>
          {trCount(people.length, '{count} member · Public group', '{count} members · Public group')}
        </Text>
        <Mark name="arrow" size={18} />
      </Pressable>
      <Text style={v.sub}>{tr('About the group')}</Text>
      <Text style={[k.text, { color: colors.ink }]}>{edition(g.description, g.description_vi)}</Text>
      {wildlife && (
        <>
          <Text style={[v.sub, { marginTop: 12 }]}>{tr('Field notes')}</Text>
          <Row
            title={tr('Meeting a green turtle')}
            detail={tr('Watch without disturbing the turtle.')}
            source={require('../../../assets/figma/mobile/88448.jpg')}
            onPress={() => c.go('274:297')}
          />
        </>
      )}
      <View style={[k.row, { justifyContent: 'space-between', marginTop: 10 }]}>
        <Text style={v.sub}>{tr('Posts')}</Text>
        <Pressable
          accessibilityRole="button"
          style={k.action}
          onPress={invite}
        >
          <Text style={k.link}>{tr(inviteCopied ? 'Invitation copied' : 'Invite friends')}</Text>
        </Pressable>
      </View>
      {error && <DirectoryStatus />}
      {joined && <ComposeRow groupId={g.id} />}
    </View>
  );
  return (
    <PostStream
      key={g.id}
      posts={posts}
      header={header}
      empty={<PostStatus empty="No group posts yet." />}
    />
  );
}
export function GroupMembers() {
  const { controller: c, profiles, members, followed, follow } = useCommunity();
  const routes = useRoutes();
  const groupMembers = members
    .filter((m) => m.group_id === c.values.groupId)
    .map((m) => ({ member: m, profile: profiles.find((p) => p.id === m.user_id) }))
    .filter(({ profile }) =>
      matchesQuery(
        c.values.memberSearch || '',
        profile?.display_name || tr('Community member'),
        profile?.handle,
      ),
    );
  return (
    <>
      <Text style={s.heading}>{tr('Members · {length}', { length: groupMembers.length })}</Text>
      <DirectoryStatus />
      {groupMembers.map(({ member: m, profile: p }) => (
        <View key={m.user_id} style={s.member}>
          <Pressable
            accessibilityRole="button"
            style={[s.author, s.flex]}
            onPress={() => routes.profile(m.user_id)}
          >
            <Avatar userId={m.user_id} portrait={p?.demo_avatar_path} name={p?.display_name || tr('Community member')} />
            <MemberName profile={p} style={s.title}>{p?.display_name || tr('Community member')}</MemberName>
          </Pressable>
          {m.user_id !== c.user?.id && (
            <Button
              label={followed.includes(m.user_id) ? tr('Following') : tr('Follow')}
              selected={followed.includes(m.user_id)}
              onPress={() => follow(m.user_id)}
            />
          )}
        </View>
      ))}
      {!groupMembers.length && <Text style={s.meta}>{tr('No matching members.')}</Text>}
    </>
  );
}

function PublicStat({ label, value }: { label: string; value: number }) {
  return (
    <View
      testID={'public-stat-' + label.toLowerCase().replace(/ /g, '-')}
      accessible
      accessibilityLabel={tr(label) + ', ' + value.toLocaleString(uiLocale())}
      style={s.memberStat}
    >
      <Text style={s.statValue}>{value.toLocaleString(uiLocale())}</Text>
      <Text style={s.statLabel}>{tr(label)}</Text>
    </View>
  );
}

export function PublicProfile() {
  const {
    controller: c,
    profiles,
    items,
    groups,
    members,
    followed,
    follow,
    loading,
    error,
    memberActivity,
  } = useCommunity();
  const routes = useRoutes();
  const id = c.values.publicUserId;
  const activity = memberActivity.data;
  const posts = activity?.posts ?? [];
  const highlights = publicBadges(activity?.total, activity?.standing?.points);
  const person =
    profiles.find((profile) => profile.id === id) ??
    items.find((item) => item.post.author_id === id)?.profile;
  const level = activity?.standing ? levelFor(activity.standing.points) : undefined;
  const name = person?.display_name || tr('Community member');
  const memberGroups = new Set(members.filter((m) => m.user_id === id).map((m) => m.group_id));
  const publicGroups = groups.filter((group) => memberGroups.has(group.id));
  function findPeople() {
    c.setValue('search', '');
    c.setValue('searchTab', 'People');
    c.go('666:2965');
  }
  const postStatus =
    !activity || activity.status === 'loading' ? (
      <Text accessibilityLiveRegion="polite" style={s.body}>
        {tr('Loading…')}
      </Text>
    ) : activity.status === 'error' ? (
      <Button label={tr('Retry loading posts')} onPress={memberActivity.retry} />
    ) : null;
  if (!id || (!person && !posts.length)) {
    return (
      <View style={s.memberPrompt}>
        <Text accessibilityRole="header" style={s.title}>
          {tr('Community members')}
        </Text>
        {!id ? (
          <Text style={s.body}>{tr('Select a community member.')}</Text>
        ) : error || loading ? (
          <DirectoryStatus />
        ) : (
          postStatus || <Text style={s.body}>{tr('This member has no shared profile yet.')}</Text>
        )}
        <Pressable accessibilityRole="button" onPress={findPeople} style={s.profileAction}>
          <Text style={s.profileActionText}>{tr('Find people')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <>
      <Image
        source={reef}
        accessible={false}
        style={{ width: '100%', height: 136, borderRadius: 20 }}
      />
      <View style={s.profile}>
        <View style={{ backgroundColor: 'white', padding: 5, borderRadius: 52, marginTop: -60 }}>
          <Avatar name={name} portrait={person?.demo_avatar_path} userId={id} size={86} />
        </View>
        <MemberName profile={person} centered accessibilityRole="header" testID="public-member-name" style={s.profileName}>
          {name}
        </MemberName>
        {person?.verified_volunteer && (
          <Text style={s.meta}>{tr('Approved BlueCitizen volunteer')}</Text>
        )}
        {level && activity?.standing && (
          <Pressable
            accessibilityRole="button"
            testID="public-member-ranking"
            accessibilityLabel={tr('All-time rank {rank}', { rank: activity.standing.place })}
            onPress={() => {
              c.setValue('rankingPeriod', 'all');
              c.go('238:299');
            }}
            style={s.memberRank}
          >
            <Text style={s.memberRankText}>
              {tr(level.name)} · {tr('Level {number}', { number: level.number })} ·{' '}
              {tr('Rank {rank}', { rank: activity.standing.place })} ›
            </Text>
          </Pressable>
        )}
        {!!person?.handle && <Text style={s.meta}>@{person.handle}</Text>}
        {!!person?.location && <Text style={s.body}>{person.location}</Text>}
        {!!person?.bio && <Text style={s.body}>{person.bio}</Text>}
        {person?.demo_avatar_path && <DemoPhotoCredits />}
        {id !== c.user?.id && (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: followed.includes(id) }}
            onPress={() => follow(id)}
            style={[s.profileAction, followed.includes(id) && s.following]}
          >
            <Text style={[s.profileActionText, followed.includes(id) && s.followingText]}>
              {tr(followed.includes(id) ? 'Unfollow' : 'Follow')}
            </Text>
          </Pressable>
        )}
      </View>
      {(activity?.total != null || publicGroups.length > 0) && (
        <View style={s.memberStats}>
          {activity?.standing && <PublicStat label="Eco points" value={activity.standing.points} />}
          {activity?.total != null && <PublicStat label="Posts" value={activity.total} />}
          {!error && (!loading || publicGroups.length > 0) && (
            <PublicStat label="Groups" value={publicGroups.length} />
          )}
        </View>
      )}
      {!!person?.interests?.length && (
        <View style={s.profileSection}>
          <Text accessibilityRole="header" style={s.title}>
            {tr('Interests')}
          </Text>
          <View style={s.tabs} testID="public-interests">
            {person.interests.map((interest) => (
              <Text key={interest} style={s.interest}>
                {formatInterest(interest)}
              </Text>
            ))}
          </View>
        </View>
      )}
      {!!highlights.length && (
        <View testID="public-badges" style={s.profileSection}>
          <Text accessibilityRole="header" style={s.title}>
            {tr('Public badges')}
          </Text>
          <View style={s.badgeGrid}>
            {highlights.map((badge) => (
              <View
                key={badge.title}
                style={s.earnedBadge}
                accessible
                accessibilityLabel={tr(badge.title)}
              >
                <View style={s.badgeMedal}>
                  <BadgeMedal badge={badge} />
                </View>
                <Text style={s.badgeName}>{tr(badge.title)}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
      {!!publicGroups.length && (
        <View style={s.profileSection}>
          <Text accessibilityRole="header" style={s.title}>
            {tr('Groups')}
          </Text>
          {publicGroups.map((group) => (
            <Row
              key={group.id}
              title={group.name}
              detail={tr(group.category)}
              onPress={() => routes.group(group.id)}
            />
          ))}
        </View>
      )}
      <Text accessibilityRole="header" style={s.heading}>
        {tr('Recent posts')}
      </Text>
      {posts.map((post) => (
        <Pressable
          key={post.id}
          testID={`open-post-${post.id}`}
          accessibilityRole="button"
          onPress={() => routes.post(post.id)}
          style={s.memberPost}
        >
          {post.photo_paths?.[0] && (
            <Image
              source={{ uri: url(post.photo_paths[0]) }}
              accessible={false}
              contentFit="cover"
              style={s.memberThumb}
            />
          )}
          <View style={s.flex}>
            <Text numberOfLines={3} style={s.title}>
              {citedPost(post.body).text}
            </Text>
            <Text style={s.meta}>
              {[date(post.created_at), post.location].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <Text accessible={false} style={s.meta}>
            ›
          </Text>
        </Pressable>
      ))}
      {postStatus}
      {activity?.status === 'ready' && !posts.length && (
        <Text style={s.body}>{tr('No recent posts.')}</Text>
      )}
      {activity?.status === 'ready' && activity.hasMore && (
        <Button label={tr('Show earlier posts')} onPress={memberActivity.more} />
      )}
    </>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  profile: { alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingBottom: 14 },
  badgeGrid: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  earnedBadge: {
    flexGrow: 1,
    flexBasis: 128,
    gap: 7,
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#edf9fc',
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeMedal: { width: 40, height: 40 },
  badgeName: {
    flex: 1,
    color: '#104557',
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 16,
    lineHeight: 19,
  },
  profileSection: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  interest: {
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 14,
    color: '#245263',
    backgroundColor: '#e6f4f8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  profileName: {
    color: colors.navy,
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 22,
    textAlign: 'center',
  },
  profileAction: {
    minHeight: 44,
    minWidth: 100,
    borderRadius: 22,
    backgroundColor: colors.aqua,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  profileActionText: { color: colors.navy, fontFamily: 'AfacadFlux_700Bold', fontSize: 16 },
  following: { backgroundColor: '#dff0f6' },
  followingText: { color: '#245263' },
  memberRank: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  memberRankText: {
    color: '#17677f',
    fontFamily: 'AfacadFlux_600SemiBold',
    fontSize: 15,
    textAlign: 'center',
  },
  memberStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    borderColor: '#d3e5e9',
    borderRadius: 16,
    justifyContent: 'space-around',
    paddingVertical: 10,
    gap: 6,
  },
  memberStat: {
    minWidth: 66,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  statValue: { color: '#17677f', fontFamily: 'AfacadFlux_700Bold', fontSize: 20, textAlign: 'center' },
  statLabel: {
    color: colors.ink,
    fontFamily: 'AfacadFlux_500Medium',
    fontSize: 14,
    textAlign: 'center',
  },
  memberPost: {
    minHeight: 58,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  memberThumb: { width: 48, height: 48, borderRadius: 9 },
  memberPrompt: {
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 16,
    padding: 18,
    backgroundColor: '#edf8fa',
  },
  pill: {
    borderRadius: 18,
    backgroundColor: '#edfbff',
    paddingHorizontal: 13,
    paddingVertical: 7,
    alignItems: 'center',
  },
  active: { backgroundColor: blue },
  pillText: { color: blue, fontFamily: 'AfacadFlux_700Bold', fontSize: 14 },
  activeText: { color: '#fff', fontFamily: 'AfacadFlux_700Bold' },
  row: {
    paddingVertical: 12,
    minHeight: 56,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: { color: colors.navy, fontFamily: 'AfacadFlux_700Bold', fontSize: 16, lineHeight: 22 },
  heading: {
    color: colors.navy,
    fontFamily: 'AfacadFlux_700Bold',
    fontSize: 20,
    marginTop: 16,
    marginBottom: 8,
  },
  body: { color: colors.ink, fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 20 },
  meta: { color: colors.ink, fontFamily: 'AfacadFlux_400Regular', fontSize: 15, lineHeight: 19 },
  author: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  tabs: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  member: {
    borderBottomWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
});
