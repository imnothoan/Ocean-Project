import type { OceanEvent } from '../../lib/services';

export const DEFAULT_EVENT_MINUTES = 180;
export type EventPhase = 'upcoming' | 'ongoing' | 'ended';

// Ended means the organizer ended it, or its scheduled length has passed.
export function eventPhase(e: Pick<OceanEvent, 'event_date' | 'duration_minutes' | 'ended_at'>, now = Date.now()): EventPhase {
  const start = Date.parse(e.event_date);
  const end = start + (e.duration_minutes || DEFAULT_EVENT_MINUTES) * 60000;
  if (e.ended_at || now > end) return 'ended';
  return now < start ? 'upcoming' : 'ongoing';
}
