import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, auth } from '../../../lib/api';
import { tr, uiLocale } from '../../../i18n/messages';
import { BrandHeader } from '../ScreenHeader';
import { PhoneTabPage } from '../components';
import { useLiveData } from '../live';
import { result } from '../workflow';
import { SlidingSheet } from '../SlidingSheet';
import { Album, k, Mark, Primary, postUrl } from '../CommunityKit';
import { reasons } from '../communityView';

type Flag = {
  id: string;
  post_id: string;
  reason: keyof typeof reasons;
  created_at: string;
  author: string | null;
  body: string;
  photo_paths: string[] | null;
};
const sections = [
  [
    'Moderation',
    [
      ['727:434', 'Report moderation', '292:4022'],
      ['727:465', 'Community profiles', '666:2965'],
    ],
  ],
  [
    'Volunteers',
    [
      ['727:455', 'Pending applications', '605:523'],
      ['727:460', 'Approved volunteers', '605:523'],
      ['727:475', 'Application history', '605:523'],
    ],
  ],
  [
    'Impact',
    [
      ['727:416', 'Overview', '692:477'],
      ['727:420', 'Analytics and reports', '292:4198'],
      ['727:425', 'Fund and transparency', '292:4283'],
    ],
  ],
] as const;

export function Q37Screen() {
  const { c } = useLiveData();
  const admin = c.user?.app_metadata?.role === 'admin';
  const [flags, setFlags] = useState<Flag[]>();
  const [version, reload] = useState(0);
  const [error, fail] = useState('');
  const [opened, show] = useState(false);
  const [confirm, ask] = useState<Flag | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, notify] = useState('');
  const refresh = () => reload((v) => v + 1);
  useEffect(() => {
    if (!admin) return;
    let active = true;
    fail('');
    api
      .get<Flag[]>('/api/community/moderation')
      .then((response) => {
        if (active) setFlags(result(response) ?? []);
      })
      .catch(() => {
        if (active) fail('Could not load the review queue.');
      });
    return () => {
      active = false;
    };
  }, [admin, version]);
  if (!admin) return null;
  function close() {
    show(false);
    ask(null);
    notify('');
  }
  async function resolve(f: Flag, remove: boolean) {
    if (busy) return;
    setBusy(true);
    fail('');
    notify('');
    try {
      if (remove) {
        const response = result(
          await api.delete<{ mediaPending: boolean }>('/api/community/posts/' + f.post_id),
        );
        notify(
          response?.mediaPending ? 'Post removed. Some photos still need cleanup.' : 'Post removed.',
        );
      } else {
        result(await api.delete('/api/community/moderation/' + f.id));
        notify('Report dismissed. The post is still visible.');
      }
      setFlags((rows) => rows?.filter((row) => (remove ? row.post_id !== f.post_id : row.id !== f.id)));
      ask(null);
      refresh();
      c.refresh();
    } catch {
      fail('Could not save. Please try again.');
    } finally {
      setBusy(false);
    }
  }
  const retry = error ? (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        ask(null);
        refresh();
      }}
      style={k.option}
    >
      <Text style={k.error}>
        {tr(error)} {tr('Retry')}
      </Text>
    </Pressable>
  ) : null;
  return (
    <PhoneTabPage id="722:6967" header={<BrandHeader />}>
      <Text accessibilityRole="header" style={[k.strong, { fontSize: 29, lineHeight: 34 }]}>
        {tr('Admin dashboard')}
      </Text>
      {sections.map(([heading, links]) => (
        <View key={heading}>
          <Text style={[k.link, { marginVertical: 4 }]}>{tr(heading)}</Text>
          {heading === 'Moderation' && (
            <>
              <Pressable
                testID="review-community"
                accessibilityRole="button"
                onPress={() => {
                  refresh();
                  show(true);
                }}
                style={[k.row, k.line, k.option]}
              >
                <Mark name="flag" />
                <Text style={[k.grow, k.strong]}>{tr('Reported posts')}</Text>
                <Text style={k.meta}>
                  {error ? '—' : flags ? (flags.length === 100 ? '100+' : flags.length) : '…'}
                </Text>
                <Mark name="arrow" size={18} />
              </Pressable>
              {!opened && retry}
            </>
          )}
          {links.map(([id, label, to]) => (
            <Pressable
              key={id}
              testID={id}
              accessibilityRole="button"
              onPress={c.binding.actions[id] || (() => c.go(to))}
              style={[k.row, k.line, k.option]}
            >
              <Text style={[k.text, k.grow]}>{tr(label)}</Text>
              <Mark name="arrow" size={18} />
            </Pressable>
          ))}
        </View>
      ))}
      <Pressable style={k.action} accessibilityRole="button" onPress={() => c.go('403:2759')}>
        <Text style={k.link}>{tr('Open citizen view')}</Text>
      </Pressable>
      <Pressable
        style={k.action}
        accessibilityRole="button"
        onPress={() =>
          c.run(async () => {
            await auth.signOut();
          })
        }
      >
        <Text style={k.meta}>{tr('Sign out')}</Text>
      </Pressable>
      {opened && (
        <SlidingSheet
          id="review-queue"
          edge="bottom"
          title={tr(confirm ? 'Delete post?' : 'Reported posts')}
          onClose={close}
          dismissible={!busy}
        >
          {() => (
            <>
              {!!message && (
                <Text accessibilityLiveRegion="polite" style={k.link}>
                  {tr(message)}
                </Text>
              )}
              {retry}
              {confirm ? (
                <View style={{ gap: 16 }}>
                  <Text numberOfLines={3} style={k.meta}>
                    {confirm.body}
                  </Text>
                  <Text style={k.text}>
                    {tr('The post, photos and discussion will be removed. This cannot be undone.')}
                  </Text>
                  <Primary
                    id="admin-confirm-delete"
                    label={tr('Delete post')}
                    danger
                    press={() => resolve(confirm, true)}
                    disabled={busy}
                  />
                  <Pressable
                    disabled={busy}
                    style={k.action}
                    accessibilityRole="button"
                    onPress={() => ask(null)}
                  >
                    <Text style={k.link}>{tr('Cancel')}</Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  {!error && !flags?.length && (
                    <Text style={[k.text, { marginVertical: 28 }]}>
                      {tr(flags ? 'No posts to review.' : 'Loading…')}
                    </Text>
                  )}
                  {flags?.map((f) => (
                    <View
                      key={f.id}
                      testID={'flagged-post-' + f.post_id}
                      style={[k.line, { gap: 10, paddingVertical: 12 }]}
                    >
                      <Text style={k.link}>
                        {tr(reasons[f.reason])} ·{' '}
                        {new Date(f.created_at).toLocaleDateString(uiLocale())}
                      </Text>
                      <Text style={k.strong}>{f.author || tr('Community member')}</Text>
                      <Text style={k.text}>{f.body}</Text>
                      <Album uris={(f.photo_paths || []).map(postUrl)} />
                      <View style={k.row}>
                        <Pressable
                          disabled={busy}
                          accessibilityRole="button"
                          style={[k.action, k.grow]}
                          onPress={() => resolve(f, false)}
                        >
                          <Text style={k.link}>{tr('Dismiss report')}</Text>
                        </Pressable>
                        <Pressable
                          disabled={busy}
                          accessibilityRole="button"
                          style={[k.action, k.grow]}
                          onPress={() => {
                            notify('');
                            ask(f);
                          }}
                        >
                          <Text style={[k.link, { color: '#B42C3F' }]}>{tr('Delete post')}</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </>
              )}
            </>
          )}
        </SlidingSheet>
      )}
    </PhoneTabPage>
  );
}
