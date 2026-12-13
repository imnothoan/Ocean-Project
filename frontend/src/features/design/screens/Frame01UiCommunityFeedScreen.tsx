import { CommunityReview } from '../CommunityReview';
import { CommunitySearch } from '../FeedControls';
import { BrandHeader } from '../ScreenHeader';
import { CommunityFeed } from '../CommunityContent';
import { useCommunity } from '../CommunityContext';
import { PhoneTabPage } from '../components';

// High Fidelity 2.0 · 7839:2, 7839:72
export function Frame01UiCommunityFeedScreen() {
  const { controller: c } = useCommunity();
  return (
    <PhoneTabPage
      key={c.values.publishedPostId || 'feed'}
      id="101:2769"
      scroll="list"
      header={
        <BrandHeader action={<CommunityReview />}>
          <CommunitySearch />
        </BrandHeader>
      }
    >
      <CommunityFeed />
    </PhoneTabPage>
  );
}
