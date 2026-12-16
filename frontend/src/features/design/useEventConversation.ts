import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { type EventMessage } from '../../lib/services';
import { api, qs } from '../../lib/api';
import { result } from './workflow';

const pageSize = 35;
type Message = EventMessage & { name?: string };
type Direction = 'newest' | 'earlier' | 'later';

async function readPage(
  eventId: string,
  direction: Direction,
  cursor: EventMessage | undefined,
  signal: AbortSignal,
) {
  return (
    result(
      await api.get<EventMessage[]>(
        `/api/events/${eventId}/messages${qs({
          direction,
          cursor_created_at: cursor?.created_at,
          cursor_id: cursor?.id,
          limit: pageSize,
        })}`,
        signal,
      ),
    ) ?? []
  );
}

// The screen keys this hook by both event and signed-in member.
export function useEventConversation(eventId: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [error, setError] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const refresh = useRef(() => {});
  const loadEarlier = useRef(() => {});

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const names = new Map<string, string>();
    let newest: EventMessage | undefined;
    let oldest: EventMessage | undefined;
    let readingHead = false;
    let readingHistory = false;
    let refreshAgain = false;

    async function getMessages(direction: Direction, cursor?: EventMessage): Promise<Message[]> {
      const rows = await readPage(eventId, direction, cursor, signal);
      const unknown = [...new Set(rows.map((row) => row.user_id))].filter((id) => !names.has(id));
      if (unknown.length) {
        const profiles = result(
          await api.get<{ id: string; display_name: string }[]>(`/api/profiles${qs({ ids: unknown })}`, signal),
        );
        for (const id of unknown) names.set(id, '');
        for (const profile of profiles ?? []) names.set(profile.id, profile.display_name);
      }
      return rows.map((row) => ({ ...row, name: names.get(row.user_id) }));
    }

    async function update() {
      if (signal.aborted) return;
      if (readingHead) {
        refreshAgain = true;
        return;
      }
      readingHead = true;
      try {
        do {
          refreshAgain = false;
          const initial = !newest;
          const rows = await getMessages(initial ? 'newest' : 'later', newest);
          if (signal.aborted) return;
          if (initial) {
            newest = rows[0];
            oldest = rows[rows.length - 1];
            setHasEarlier(rows.length === pageSize);
            setMessages(rows);
          } else if (rows.length) {
            newest = rows[rows.length - 1];
            rows.reverse();
            setMessages((previous) => [...rows, ...previous]);
            if (rows.length === pageSize) refreshAgain = true;
          }
        } while (refreshAgain && !signal.aborted);
        setError(false);
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        readingHead = false;
        if (!signal.aborted) setLoading(false);
      }
    }

    async function previousPage() {
      if (signal.aborted || !oldest || readingHistory) return;
      readingHistory = true;
      setLoadingEarlier(true);
      setHistoryError(false);
      try {
        const rows = await getMessages('earlier', oldest);
        if (signal.aborted) return;
        if (rows.length) oldest = rows[rows.length - 1];
        setMessages((previous) => [...previous, ...rows]);
        setHasEarlier(rows.length === pageSize);
      } catch {
        if (!signal.aborted) setHistoryError(true);
      } finally {
        readingHistory = false;
        if (!signal.aborted) setLoadingEarlier(false);
      }
    }

    // Pick up edits and removals of messages that are already on screen.
    async function syncRecent() {
      if (signal.aborted || readingHead || !newest) return;
      try {
        const rows = await getMessages('newest');
        if (signal.aborted || !rows.length) return;
        const fresh = new Map(rows.map((row) => [row.id, row]));
        setMessages((previous) => {
          let changed = false;
          const next = previous.map((row) => {
            const row2 = fresh.get(row.id);
            if (row2 && (row2.body !== row.body || row2.edited_at !== row.edited_at || row2.deleted_at !== row.deleted_at)) {
              changed = true;
              return row2;
            }
            return row;
          });
          return changed ? next : previous;
        });
      } catch {
        /* the next poll retries */
      }
    }

    refresh.current = () => {
      void update().then(syncRecent);
    };
    loadEarlier.current = previousPage;
    void update();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void update().then(syncRecent);
    }, 5000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void update();
    });
    return () => {
      controller.abort();
      clearInterval(timer);
      subscription.remove();
    };
  }, [eventId]);

  return {
    messages,
    loading,
    error,
    historyError,
    hasEarlier,
    loadingEarlier,
    refresh: () => refresh.current(),
    replace: (message: Message) =>
      setMessages((previous) => previous.map((row) => (row.id === message.id ? { ...row, ...message } : row))),
    loadEarlier: () => loadEarlier.current(),
  };
}
