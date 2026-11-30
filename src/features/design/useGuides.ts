import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export type Entry = {
  kind: Kind;
  slug: string;
  title: string;
  categories: string[];
  summary: string;
  detail: string;
  frame_id: string | null;
  source_name: string;
  source_url: string;
};
export type Kind = 'waste' | 'species' | 'tips';

export function useGuides(kind?: Kind) {
  const [rows, setRows] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRows([]);
    const query = supabase
      .from('field_guides')
      .select('kind,slug,title,categories,summary,detail,frame_id,source_name,source_url');
    (kind ? query.eq('kind', kind) : query)
      .order('sort_order')
      .order('slug')
      .then(({ data, error: failure }) => {
        if (active) {
          setRows(data ?? []);
          setError(failure?.message ?? '');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [kind, attempt]);
  return { rows, error, loading, retry: () => setAttempt((n) => n + 1) };
}
