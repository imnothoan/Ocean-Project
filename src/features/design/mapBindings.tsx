import { action, field, type Controller } from './workflow';

export function mapBindings(c: Controller) {
  const { id, values: v, binding: b } = c;
  if (id === '292:3681') {
    const recent: string[] = JSON.parse(v.recentSearch || '[]');
    const search = (query: string) => {
      const term = query.trim();
      c.setValue('mapSearch', term);
      if (term)
        c.setValue(
          'recentSearch',
          JSON.stringify([term, ...recent.filter((s) => s !== term)].slice(0, 3)),
        );
      c.setValue('listStatus', '');
      c.go('403:2866');
    };
    field(c, '292:3688', 'mapQuery', 'Search locations, pollution, wildlife…', {
      onSubmit: () => search(v.mapQuery || ''),
    });
    action(c, ['292:3687'], () => search(v.mapQuery || ''));
    ['292:3694', '292:3695', '292:3696'].forEach((n, i) => {
      b.labels[n] = recent[i] || '';
      if (recent[i]) action(c, [n], () => search(recent[i]));
    });
    action(c, ['292:3697'], () => {
      c.setValue('recentSearch', '[]');
      c.setValue('mapQuery', '');
      c.setValue('mapSearch', '');
    });
    for (const [node, term] of Object.entries({
      '292:3712': 'Plastic',
      '292:3724': 'Cleanup',
      '292:3736': 'wildlife',
      '292:3718': 'Coral',
      '292:3730': 'Oil',
      '292:3703': 'Oil',
      '292:3704': 'Cleanup',
    }))
      action(c, [node], () => search(term));
  }
}
