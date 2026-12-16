import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { type EventMessage } from '../../lib/services';
import { api, qs } from '../../lib/api';
import { result } from './workflow';
import { mergeMessages, type ChatMessage as Message } from './chatTimeline';

const pageSize = 35;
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
export function useEventConversation(eventId: string, viewer: string) {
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

    const resolving = new Set<string>();
    async function authors(rows: EventMessage[]) {
      const unknown = [...new Set(rows.map(row => row.user_id))].filter(
        id => id !== viewer && !names.has(id) && !resolving.has(id),
      );
      if (!unknown.length || signal.aborted) return;
      for (const id of unknown) resolving.add(id);
      try {
        const profiles = result(
          await api.get<{ id: string; display_name: string }[]>(`/api/profiles${qs({ ids: unknown })}`, signal),
        );
        if (signal.aborted) return;
        for (const id of unknown) names.set(id, '');
        for (const profile of profiles ?? []) names.set(profile.id, profile.display_name);
        setMessages(previous => previous.map(row => {
          const name = names.get(row.user_id);
          return name && row.name !== name ? { ...row, name } : row;
        }));
      } catch {
        // Keep the readable conversation; the next poll can retry the names.
      } finally {
        for (const id of unknown) resolving.delete(id);
      }
    }

    function display(rows: EventMessage[]) {
      if (!rows.length) return;
      const batch = rows.map(row => ({ ...row, name: names.get(row.user_id) }));
      setMessages(previous => mergeMessages(previous, batch));
      void authors(rows);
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
          // Usually a single read covers new messages, edits and removals.
          // Page forward only if an entire window arrived between polls.
          const head = await readPage(eventId, 'newest', undefined, signal);
          if (signal.aborted) return;
          if (newest && head.length === pageSize && !head.some(row => row.id === newest?.id)) {
            const later = await readPage(eventId, 'later', newest, signal);
            if (signal.aborted) return;
            if (later.length) newest = later[later.length - 1];
            display(later.reverse());
            if (later.length === pageSize) refreshAgain = true;
          } else {
            if (!newest) {
              oldest = head[head.length - 1];
              setHasEarlier(head.length === pageSize);
            }
            if (head.length) newest = head[0];
            display(head);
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
        const rows = await readPage(eventId, 'earlier', oldest, signal);
        if (signal.aborted) return;
        if (rows.length) oldest = rows[rows.length - 1];
        display(rows);
        setHasEarlier(rows.length === pageSize);
      } catch {
        if (!signal.aborted) setHistoryError(true);
      } finally {
        readingHistory = false;
        if (!signal.aborted) setLoadingEarlier(false);
      }
    }

    refresh.current = update;
    loadEarlier.current = previousPage;
    void update();
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void update();
    }, 5000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void update();
    });
    return () => {
      controller.abort();
      clearInterval(timer);
      subscription.remove();
    };
  }, [eventId, viewer]);

  return {
    messages,
    loading,
    error,
    historyError,
    hasEarlier,
    loadingEarlier,
    refresh: () => refresh.current(),
    accept: (message: Message) => setMessages(previous => mergeMessages(previous, [message])),
    loadEarlier: () => loadEarlier.current(),
  };
}
