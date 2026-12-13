import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { tr } from '../../i18n/messages';
import { api, qs } from '../../lib/api';
import { matchesQuery } from './communityView';

export type Kind = 'waste' | 'species' | 'tips';
type GuideRecord = {
  kind: Kind;
  slug: string;
  title: string;
  categories: string[];
  summary: string;
  detail: string;
  frame_id: string | null;
  source_name: string;
  source_url: string;
  title_vi: string | null;
  summary_vi: string | null;
  detail_vi: string | null;
};
export type Entry = GuideRecord & { canonicalTitle: string };

export function guidePreview(entry: Entry) {
  if (entry.slug === 'green-turtle')
    return { title: tr('Meeting a green turtle'), summary: tr('Watch without disturbing the turtle.') };
  if (entry.slug === 'water-bottle')
    return {
      title: tr('Less waste at the beach'),
      summary: tr('Pack a refillable bottle, a lunch box and a bag.'),
    };
  return entry;
}

export function matchesGuide(query: string, entry: Entry) {
  return matchesQuery(
    query,
    guidePreview(entry).title,
    entry.title,
    entry.canonicalTitle,
    entry.title_vi,
    entry.summary,
    entry.detail,
    ...entry.categories,
    ...entry.categories.map((category) => tr(category)),
  );
}

export function useGuides(kind?: Kind) {
  const { language } = useLanguage();
  const [records, setRecords] = useState<GuideRecord[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRecords([]);
    api.get<GuideRecord[]>(`/api/learning/guides${qs({ kind })}`).then(({ data, error: failure }) => {
      if (active) {
        setRecords(data ?? []);
        setError(failure?.message ?? '');
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [kind, attempt]);
  const rows = useMemo(
    () =>
      records.map((entry) => ({
        ...entry,
        canonicalTitle: entry.title,
        title: language === 'vi' ? (entry.title_vi ?? entry.title) : entry.title,
        summary: language === 'vi' ? (entry.summary_vi ?? entry.summary) : entry.summary,
        detail: language === 'vi' ? (entry.detail_vi ?? entry.detail) : entry.detail,
      })),
    [records, language],
  );
  return { rows, error, loading, retry: () => setAttempt((n) => n + 1) };
}
