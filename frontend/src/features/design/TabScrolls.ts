import { createContext } from 'react';

type TabScroll = { scrollTo: (options: { y: number; animated: boolean }) => void };
export type TabScrollRefs = Record<string, TabScroll | null>;
export const TabScrolls = createContext<TabScrollRefs>({});
