import { describe, expect, it } from 'vitest';
import { publicBadges } from '../src/features/design/badges';
import { initials } from '../src/features/design/communityView';
import { entryTab, pushFrame } from '../src/features/design/navigation';
import { draftItems, itemProblem, preparation } from '../src/features/design/preparation';
import { phoneTabs } from '../src/features/design/tabMotion';

describe('phone navigation', () => {
  it('reselects the root, never reviving detail pages or duplicating them', () => {
    for (const tab of phoneTabs) {
      const branch = [tab, 'detail', 'editor'];
      expect(pushFrame(branch, tab)).toEqual([tab]);
      expect(pushFrame(branch, 'detail')).toEqual([tab, 'detail']);
      expect(pushFrame(branch, 'editor')).toBe(branch);
      expect(pushFrame(branch, '403:2759')).toEqual(['403:2759']);
    }
  });

  it('returns to the selected group without reopening the published draft', () => {
    expect(pushFrame(['101:2769', '105:2895', '666:3173', '115:422'], '119:3037')).toEqual([
      '101:2769', '105:2895', '119:3037',
    ]);
    expect(pushFrame(['101:2769', '119:3037', '115:422'], '119:3037')).toEqual([
      '101:2769', '119:3037',
    ]);
  });

  it('drops completed steps and keeps their original entry point', () => {
    expect(
      pushFrame(['258:426', '564:290', '258:1226', '258:1279', '708:684', '700:264'], '258:1389'),
    ).toEqual(['258:426', '564:290', '258:1389']);
    expect(pushFrame(['258:426', '258:1389', '564:441'], '258:1389')).toEqual(['258:426', '258:1389']);
    expect(pushFrame(['230:1093', '230:1356', '230:2029', '230:2121', '230:2098'], '230:1402')).toEqual([
      '230:1093',
      '230:1402',
    ]);
    expect(
      pushFrame(['258:426', '1581:1458', '1581:1601', '1581:1655', '1581:1711'], '1581:1764'),
    ).toEqual(['258:426', '1581:1458', '1581:1764']);
  });

  it('resolves direct links to one root, including the underlying screen for a sheet', () => {
    expect(entryTab('666:4366')).toBe('666:3592');
    expect(entryTab('666:2965')).toBe('101:2769');
    expect(entryTab('1249:216')).toBe('230:1093');
    expect(entryTab('564:441')).toBe('258:426');
    expect(pushFrame(['403:2759'], '258:516', '258:426', entryTab('258:516'))).toEqual([
      '258:426',
      '258:516',
    ]);
    expect(pushFrame(['666:3592', '292:4022', '692:816', '689:327'], '689:426', '692:816')).toEqual([
      '666:3592',
      '292:4022',
      '692:816',
      '689:426',
    ]);
  });
});

describe('organizer packing list', () => {
  it('preserves user text, trims edges and distinguishes empty edits from create defaults', () => {
    expect(preparation(draftItems(undefined, ['  Nón  ', 'Bag | 20 L']))).toEqual(['Nón', 'Bag | 20 L']);
    expect(preparation(draftItems('[]', ['Sunscreen']))).toEqual([]);
    expect(draftItems(undefined, [])).toEqual([]);
    expect(draftItems()).toHaveLength(3);
  });

  it('rejects blank, duplicate and oversized items before saving', () => {
    for (const values of [
      [' '],
      ['Găng  tay', 'găng tay'.normalize('NFD')],
      ['a'.repeat(201)],
      Array.from({ length: 51 }, (_, i) => String(i)),
    ]) {
      const items = draftItems(undefined, values);
      expect(itemProblem(items)).toBeTruthy();
      expect(() => preparation(items)).toThrow();
    }
  });
});

describe('public profile', () => {
  it('shows only medals supported by the post total or a shared score', () => {
    const titles = (posts?: number, points?: number) =>
      publicBadges(posts, points).map((badge) => badge.title).sort();
    expect(titles()).toEqual([]);
    expect(titles(0, 0)).toEqual([]);
    expect(titles(1)).toEqual(['First Voice']);
    expect(titles(3)).toEqual(['Community Builder', 'First Voice']);
    expect(titles(10, 1000)).toEqual([
      'Community Builder', 'Community Reporter', 'First Step', 'First Voice',
    ]);
    expect(titles(10)).not.toContain('First Step');
  });

  it('keeps the first and last initials readable without a shared photo', () => {
    expect(initials('   Đặng  Hải Âu ')).toBe('ĐÂ');
    expect(initials('🌊 An')).toBe('🌊A');
    expect(initials('')).toBe('?');
  });
});
