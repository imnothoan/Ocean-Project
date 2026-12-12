import { BadgeCollection } from '../BadgeCollection';
import { Frame } from '../components';

// Figma 218:2549 · 12_UI_Achievements_Badges
export function Frame12UiAchievementsBadgesScreen() {
  return (
    <Frame
      toolbar={{ title: 'Achievements', backId: '218:2552' }}
      id="218:2549"
      width={393}
      height={852}
      background="#ffffff"
    >
      <BadgeCollection />
    </Frame>
  );
}
