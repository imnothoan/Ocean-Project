// The device's remembered Q-36 place filter. Kept apart from adminRegions.ts so that file has no native imports.
import { useEffect, useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { allVietnam, cityPreference } from './adminRegions';

export const adminCity = cityPreference(AsyncStorage);

/** Query string for GET /api/impact/admin-overview. */
export function adminCityQuery(city: string) {
  return city === allVietnam ? '' : '?city=' + encodeURIComponent(city);
}

export function useAdminCity() {
  useEffect(() => {
    void adminCity.hydrate();
  }, []);
  return useSyncExternalStore(adminCity.subscribe, adminCity.read, adminCity.read);
}

/** The latest overview read: which place it asked for and whether it is running or failed. */
export type OverviewStatus = { city: string; state: 'loading' | 'ready' | 'error' } | null;
const overviewTimeoutMs = 20_000;
export const overviewFailed = 'Could not load figures for this place.';
let status: OverviewStatus = null;
let latest = 0;
const statusListeners = new Set<() => void>();
function setStatus(next: OverviewStatus) {
  status = next;
  for (const notify of statusListeners) notify();
}

/**
 * Reads the overview for the current place and records its progress. Only the newest read
 * updates the status, so an older request finishing late cannot clear a newer spinner.
 * Errors are rethrown so the shared error handling still sees them.
 */
export async function readOverview<T>(request: (query: string, signal: AbortSignal) => Promise<T>): Promise<T> {
  const city = await adminCity.hydrate();
  const id = ++latest;
  setStatus({ city, state: 'loading' });
  // The API client has no timeout of its own: give up after 20 s so the spinner always ends.
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), overviewTimeoutMs);
  try {
    const value = await request(adminCityQuery(city), abort.signal);
    if (id === latest) setStatus({ city, state: 'ready' });
    return value;
  } catch (e) {
    if (id === latest) setStatus({ city, state: 'error' });
    // Shown through tr() by the app's notice, so throw the English key.
    throw abort.signal.aborted ? new Error(overviewFailed) : e;
  } finally {
    clearTimeout(timer);
  }
}

export function useOverviewStatus() {
  return useSyncExternalStore(
    (notify) => {
      statusListeners.add(notify);
      return () => {
        statusListeners.delete(notify);
      };
    },
    () => status,
    () => status,
  );
}
