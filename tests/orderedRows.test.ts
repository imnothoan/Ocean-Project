import { createClient } from '@supabase/supabase-js';
import { expect, it } from 'vitest';
import { readAllById } from '../src/lib/orderedRows';

function eventQuery(failSecondPage = false) {
  const events = Array.from({ length: 293 }, (_, i) => ({ id: String(i).padStart(4, '0') }));
  const client = createClient('https://test.invalid', 'public-test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (url) => {
        const params = new URL(String(url)).searchParams;
        expect(params.get('order')).toBe('id.asc');
        const after = params.get('id')?.slice('gt.'.length);
        if (after && failSecondPage) {
          return Response.json({ message: 'Page unavailable' }, { status: 403 });
        }
        const matching = after ? events.filter((event) => event.id > after) : events;
        return Response.json(matching.slice(0, Number(params.get('limit'))));
      },
    },
  });
  return { events, select: () => client.from('events').select('id') };
}

it('retains all events beyond a PostgREST page, in stable order', async () => {
  const { events, select } = eventQuery();
  expect(await readAllById(select)).toEqual(events);
});

it('reports a failed later page so incomplete regional figures cannot appear as totals', async () => {
  await expect(readAllById(eventQuery(true).select)).rejects.toThrow('Page unavailable');
});
