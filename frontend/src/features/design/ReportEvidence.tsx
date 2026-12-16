import { tr } from '../../i18n/messages';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { Image } from 'expo-image';
import { evidencePreview, storage } from '../../lib/storage';
import { useLiveData } from './live';

export function ReportEvidence({ path, thumbnail = false }: { path: string; thumbnail?: boolean }) {
  const { imageQueue } = useLiveData();
  const [attempt, setAttempt] = useState(0);
  const key = (thumbnail ? 'tile/' : 'full/') + path + '/' + attempt;
  const [image, setImage] = useState<{ key: string; url?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function read() {
      if (thumbnail) return imageQueue.thumbnail('report/' + path, signal, shared => evidencePreview(path, shared));
      const { data } = await storage.from('report-evidence').createSignedUrl(path, 600);
      return data?.signedUrl;
    }
    void read().then(url => {
      if (!signal.aborted) setImage({ key, url });
    }).catch(() => {
      if (!signal.aborted) setImage({ key });
    });
    return () => controller.abort();
  }, [path, thumbnail, key, imageQueue]);
  if (image?.key !== key) return <ActivityIndicator />;
  if (!image.url)
    return (
      <Pressable accessibilityRole="button" onPress={() => setAttempt((v) => v + 1)}>
        <Text>{tr('Retry photo')}</Text>
      </Pressable>
    );
  return (
    <Image
      accessibilityLabel={tr('Report evidence')}
      source={{ uri: image.url }}
      contentFit="cover"
      cachePolicy="memory"
      style={StyleSheet.absoluteFill}
      onError={() => setImage(current => current?.key === key ? { key } : current)}
    />
  );
}
