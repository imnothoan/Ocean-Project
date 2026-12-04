import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { tr } from '../../i18n/messages';
import { supabase } from '../../lib/supabase';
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

export function matchesGuide(query: string, entry: Entry) {
  return matchesQuery(
    query,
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
    const query = supabase
      .from('field_guides')
      .select(
        'kind,slug,title,categories,summary,detail,frame_id,source_name,source_url,title_vi,summary_vi,detail_vi',
      );
    (kind ? query.eq('kind', kind) : query)
      .order('sort_order')
      .order('slug')
      .then(({ data, error: failure }) => {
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
