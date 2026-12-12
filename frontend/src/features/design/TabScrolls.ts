import { createContext, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native';

export type TabScrollRefs = Record<string, ComponentRef<typeof ScrollView> | null>;
export const TabScrolls = createContext<TabScrollRefs>({});
