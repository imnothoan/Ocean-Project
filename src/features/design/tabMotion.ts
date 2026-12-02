// Prototype reactions on BottomAppBar 403:2835 and its four selected variants.
export const phoneTabs = ['403:2759', '258:426', '230:1093', '101:2769', '666:3592'];

export function tabMotion(from: string, to: string) {
  const start = phoneTabs.indexOf(from);
  const end = phoneTabs.indexOf(to);
  if (start < 0 || end < 0 || start === end) return undefined;
  return {
    dissolve: to === '230:1093',
    direction: end > start ? 1 : -1,
    easeInOut: from === '258:426' || (from === '403:2759' && to === '258:426'),
    duration: 300,
  };
}
