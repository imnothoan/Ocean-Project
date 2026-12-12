import { CommunitySection, PostDetail } from '../CommunityContent';
import { Frame } from '../components';

// Figma 105:2895 · 02_UI_Post_Details
export function Frame02UiPostDetailsScreen() {
  return (
    <Frame toolbar={{ title: 'Post details', backId: '105:2898' }} id="105:2895" width={393.0} height={852} background={"#ffffff"}>
      <CommunitySection top={116} padding={20}><PostDetail /></CommunitySection>
    </Frame>
  );
}
