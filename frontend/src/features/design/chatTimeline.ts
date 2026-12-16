import type { EventMessage } from '../../lib/services';

export type ChatMessage = EventMessage & { name?: string };

// Reconcile server reads with acknowledged sends. A poll can return after an
// edit or removal, or include a send already shown from its POST response.
export function mergeMessages(current: ChatMessage[], received: ChatMessage[]): ChatMessage[] {
  if (!received.length) return current;
  if (!current.length) return received;
  const rows = new Map(current.map(row => [row.id, row]));
  let changed = false;
  for (const incoming of received) {
    const old = rows.get(incoming.id);
    if (old) {
      if (old.deleted_at && !incoming.deleted_at) continue;
      if (!incoming.deleted_at && old.edited_at && (!incoming.edited_at || old.edited_at > incoming.edited_at)) continue;
      if (old.body === incoming.body && old.edited_at === incoming.edited_at &&
          old.deleted_at === incoming.deleted_at && (!incoming.name || incoming.name === old.name)) continue;
    }
    rows.set(incoming.id, { ...incoming, name: incoming.name ?? old?.name });
    changed = true;
  }
  if (!changed) return current;
  // Both APIs order by the UTC timestamp and then the ID; PostgREST also
  // retains the microseconds that would be lost in a JS Date conversion.
  return [...rows.values()].sort((a, b) =>
    b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}
