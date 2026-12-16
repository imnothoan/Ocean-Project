import { phoneTabs } from './tabMotion';

// A deep link has no presenting tab. Normal pushes keep the tab the person came from.
export function entryTab(frame: string) {
  if (phoneTabs.includes(frame)) return frame;
  const section = frame.split(':')[0];
  if (['258', '1356', '700', '708', '564', '1581'].includes(section)) return '258:426';
  if (['230', '1249', '1253'].includes(section)) return '230:1093';
  if (
    ['101', '105', '115', '119'].includes(section) ||
    ['666:2965', '666:3173', '666:3366', '666:4125'].includes(frame)
  )
    return '101:2769';
  if (
    ['292:3681', '292:3312', '292:3829', '403:2866', '562:828', '403:3026', '311:1093'].includes(frame)
  )
    return '403:2759';
  return '666:3592';
}

// Back from a saved result should never reopen a form which can submit twice.
const finishedForms: Record<string, string[]> = {
  '1335:4104': ['1335:4347'],
  '119:3037': ['115:422', '666:3173'],
  '258:1389': ['258:1226', '258:1279', '708:684', '700:264', '564:441'],
  '230:1402': [
    '230:1213',
    '230:1237',
    '230:1261',
    '230:1285',
    '230:1333',
    '230:1425',
    '230:1356',
    '230:2029',
    '230:2121',
    '230:2098',
  ],
  '1581:1764': ['1581:1601', '1581:1655', '1581:1711'],
};

export function pushFrame<T extends string>(stack: T[], to: T, base?: T, entry?: T): T[] {
  if (phoneTabs.includes(to)) return stack.length === 1 && stack[0] === to ? stack : [to];
  if (entry) {
    if (!base) return [entry, to];
    return base === entry ? [base, to] : [entry, base, to];
  }
  const current = stack[stack.length - 1];
  if (current === to) return stack;
  const completed = finishedForms[to];
  if (completed?.includes(current)) {
    let end = stack.length;
    while (end > 1 && completed.includes(stack[end - 1])) end--;
    stack = stack.slice(0, end);
  }
  const previous = stack.lastIndexOf(base ?? to);
  if (base) return previous >= 0 ? [...stack.slice(0, previous + 1), to] : [base, to];
  return previous >= 0 ? stack.slice(0, previous + 1) : [...stack, to];
}
