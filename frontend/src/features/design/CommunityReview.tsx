import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { tr, uiLocale } from '../../i18n/messages';
import { useLiveData } from './live';
import { result } from './workflow';
import { SlidingSheet } from './SlidingSheet';
import { Album, k, Mark, Primary, postUrl } from './CommunityKit';
import { citedPost } from './postLinks';
import { reasons } from './communityView';

type Flag = {
  id: string;
  post_id: string;
  reason: keyof typeof reasons;
  created_at: string;
  author: string | null;
  body: string;
  photo_paths: string[] | null;
};
export function CommunityReview() {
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
    if (!opened || !admin) return;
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
  }, [admin, opened, version]);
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
      c.refresh('community');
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
    <>
      <Pressable
        testID="review-community"
        accessibilityLabel={tr('Reported posts')}
        accessibilityRole="button"
        onPress={() => show(true)}
        style={k.action}
      >
        <Mark name="flag" />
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
                    {citedPost(confirm.body).text}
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
                      <Text style={k.text}>{citedPost(f.body).text}</Text>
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
    </>
  );
}
