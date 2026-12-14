
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { InboxFilters, ReportInbox, InboxActions } from '../ReportLists';
import { Frame } from '../components';
import { useLiveData } from '../live';

export function Frame14NotificationInboxScreen() {
  const { c } = useLiveData();
  const insets = useSafeAreaInsets();

  return (
    <Frame
      id="230:2075"
      width={393}
      height={852}
      background="#fff"
      toolbar={{ title: 'Notification', backId: '891:472' }}
      header={<InboxFilters />}
      scrollResetKey={c.values.inboxFilter}
      bottomControls={
        <View style={{ marginBottom: -insets.bottom }}>
          <InboxActions />
        </View>
      }
    >
      <ReportInbox />
    </Frame>
  );
}
