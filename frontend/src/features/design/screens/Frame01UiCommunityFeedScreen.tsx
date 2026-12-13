import { CommunityReview } from '../CommunityReview';
import { BrandHeader } from '../ScreenHeader';
import { CommunityFeed } from '../CommunityContent';
import { useCommunity } from '../CommunityContext';
import { PhoneTabPage } from '../components';
import { ComposeRow, FeedControls } from '../FeedControls';

// High Fidelity 2.0 · 7839:2, 7839:72
export function Frame01UiCommunityFeedScreen() {
  const { controller: c } = useCommunity();
  return (
    <PhoneTabPage key={c.values.publishedPostId || 'feed'} id="101:2769" header={<BrandHeader action={<CommunityReview />} />}>
      <FeedControls />
      {c.values.feedFilter !== 'following' && <ComposeRow />}
      <CommunityFeed />
    </PhoneTabPage>
  );
}
