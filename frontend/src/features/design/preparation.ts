import { tr } from '../../i18n/messages';

const suggestions = ['Reusable gloves', 'Reusable water bottle', 'Hat / sunscreen'];

// Translate the app's presets only. A custom label can coincide with a UI string.
export function supplyLabel(value: string) {
  return suggestions.includes(value) ? tr(value) : value;
}

export const itemLimit = 50;
export const itemLength = 200;
export type PackingItem = { key: number; name: string };

// This is a local draft, separate from each participant's checked items.
export function draftItems(draft?: string, stored?: readonly string[]): PackingItem[] {
  if (draft) return JSON.parse(draft);
  return (stored ?? suggestions.map(supplyLabel)).map((name, key) => ({ name, key }));
}

export function itemProblem(items: PackingItem[]) {
  if (items.length > itemLimit) return tr('You can list up to 50 items.');
  const seen = new Set<string>();
  for (const { name } of items) {
    const clean = name.trim().normalize('NFC').replace(/\s+/g, ' ').toLowerCase();
    if (!clean) return tr('Name the empty item or remove it.');
    if (name.trim().length > itemLength) return tr('Use up to 200 characters per item.');
    if (seen.has(clean)) return tr('This item is already on the list.');
    seen.add(clean);
  }
  return '';
}
export function preparation(items: PackingItem[]) {
  const problem = itemProblem(items);
  if (problem) throw new Error(problem);
  return items.map((row) => row.name.trim());
}
