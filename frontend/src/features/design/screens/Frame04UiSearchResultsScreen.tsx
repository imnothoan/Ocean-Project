import { CommunitySection, SearchDirectory, DirectoryFilters } from '../CommunityContent';
import { Frame } from '../components';
import { useCommunity } from '../CommunityContext';
import { CommunityQuery } from '../FeedControls';
import { SearchHeader } from '../ScreenHeader';

// Figma 666:2965 · 04_UI_Search_Results
export function Frame04UiSearchResultsScreen() {
  const { controller: c } = useCommunity();
  return (
    <Frame
      scrollResetKey={c.values.searchTab || 'All'}
      toolbar={{ title: 'Search Results', backId: '666:2968' }}
      id="666:2965"
      width={393}
      height={852}
      background="#fff"
      header={
        <SearchHeader>
          <CommunityQuery />
          <DirectoryFilters />
        </SearchHeader>
      }
    >
      <CommunitySection top={120} padding={20}>
        <SearchDirectory />
      </CommunitySection>
    </Frame>
  );
}
