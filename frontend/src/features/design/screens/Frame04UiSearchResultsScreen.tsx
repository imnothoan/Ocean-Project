import { tr } from '../../../i18n/messages';
import { CommunitySection, SearchDirectory, DirectoryFilters } from '../CommunityContent';
import { Frame } from '../components';
import { useLiveData } from '../live';
import { SearchHeader, SearchRow } from '../ScreenHeader';

// Figma 666:2965 · 04_UI_Search_Results
export function Frame04UiSearchResultsScreen() {
  const { c } = useLiveData();
  return (
    <Frame
      toolbar={{ title: 'Search Results', backId: '666:2968' }}
      id="666:2965"
      width={393}
      height={852}
      background="#fff"
      header={
        <SearchHeader>
          <SearchRow
            id="666:2990"
            label={tr('Search posts, groups or people')}
            placeholder={tr('Search community')}
            value={c.values.search}
            change={(v) => c.setValue('search', v)}
          />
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
