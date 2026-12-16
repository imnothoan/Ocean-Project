import { expect, it } from 'vitest';
import { mergeMessages, type ChatMessage } from '../src/features/design/chatTimeline';

function message(id: string, timestamp: string): ChatMessage {
  return { id, event_id: 'event', user_id: 'member', body: 'text ' + id, created_at: timestamp,
    deleted_at: null, edited_at: null };
}

const first = message('a', '2026-12-16T12:00:00.001010+00:00');
const second = message('b', '2026-12-16T12:00:00.001071+00:00');
const third = message('c', second.created_at);

it('retains a confirmed send across late polls, merges missed rows and deduplicates history', () => {
  let timeline = mergeMessages([first], [third]);
  expect(mergeMessages(timeline, [first])).toBe(timeline);
  timeline = mergeMessages(timeline, [third, second, first]);
  expect(timeline.map(m => m.id)).toEqual(['c', 'b', 'a']);
  expect(mergeMessages(timeline, [second, first])).toBe(timeline);
});

it('does not undo edits or resurrect removed messages on a slow poll', () => {
  const edited = { ...second, edited_at: '2026-12-16T12:05:00Z', body: 'updated' };
  const timeline = mergeMessages([{ ...second, name: 'Organizer' }, first], [edited]);
  expect(timeline[0].name).toBe('Organizer');
  expect(mergeMessages(timeline, [second])).toBe(timeline);
  const removed = { ...edited, deleted_at: '2026-12-16T12:06:00Z', body: '-' };
  const after = mergeMessages(timeline, [removed]);
  expect(mergeMessages(after, [edited, second])).toBe(after);
  expect(after[0].body).toBe('-');
});

it('keeps the same array when polling an unchanged window', () => {
  const rows = [third, second, first];
  expect(mergeMessages(rows, [{ ...third }, { ...second }])).toBe(rows);
  expect(mergeMessages(rows, [])).toBe(rows);
});
