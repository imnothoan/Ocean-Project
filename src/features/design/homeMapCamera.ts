import { createContext, type RefObject } from 'react';
import type { Region } from 'react-native-maps';

export type SavedMapCamera = { region: Region; places: string };
export const HomeMapCamera = createContext<RefObject<SavedMapCamera | null> | null>(null);
