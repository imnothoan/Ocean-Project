import { BadgeDetailBody } from '../BadgeCollection';
import { badges } from '../badges';
import { useLiveData } from '../live';
import { Frame } from '../components';

// Figma 670:4529 · 13_UI_Badge_Details
export function Frame13UiBadgeDetailsScreen() {
  const { c } = useLiveData();
  const badge = badges.find((item) => item.title === c.values.badgeTitle) ?? badges[2];
  return (
    <Frame
      scrollResetKey={badge.title}
      toolbar={{ title: 'Badge details', backId: '670:4532' }}
      id="670:4529"
      width={393.0}
      height={852}
      background={'#ffffff'}
    >
      <BadgeDetailBody badge={badge} />
    </Frame>
  );
}
