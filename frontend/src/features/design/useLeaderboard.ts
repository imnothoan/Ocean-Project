import { useContext, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useLiveData } from './live';
import { SceneActive } from './PhoneTabScenes';

export type Standing = { member_id: string; display_name: string; verified_volunteer?: boolean; points: number; place: number };

// The profile and ranking page use the same opt-in list and server-assigned ties.
export function useLeaderboard(period: string, enabled = true) {
  const { c, data } = useLiveData();
  const active = useContext(SceneActive);
  const uid = c.user?.id;
  const [revision, setRevision] = useState(0);
  const key = [uid, period, data.profile.public_ranking, revision].join('/');
  const [standings, setStandings] = useState<{ key: string; rows: Standing[]; failed: boolean }>();
  useEffect(() => {
    if (!active || !uid || !enabled) return;
    let current = true;
    api
      .get<Standing[]>('/api/gamification/leaderboard?period=' + encodeURIComponent(period))
      .then(({ data: rows, error }) => {
        if (current) setStandings({ key, rows: rows ?? [], failed: !!error });
      });
    return () => {
      current = false;
    };
  }, [active, enabled, uid, key, period, data.earnings]);
  const current = enabled && uid && standings?.key === key ? standings : undefined;
  const rows = current?.rows ?? [];
  return {
    rows,
    current,
    own: rows.find((row) => row.member_id === uid),
    retry: () => setRevision((n) => n + 1),
  };
}
