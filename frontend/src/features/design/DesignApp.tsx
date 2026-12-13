import { tr } from '../../i18n/messages';
import { useAppLanguage } from '../../i18n/useLanguage';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { AfacadFlux_400Regular } from '@expo-google-fonts/afacad-flux/400Regular';
import { AfacadFlux_500Medium } from '@expo-google-fonts/afacad-flux/500Medium';
import { AfacadFlux_600SemiBold } from '@expo-google-fonts/afacad-flux/600SemiBold';
import { AfacadFlux_700Bold } from '@expo-google-fonts/afacad-flux/700Bold';
import type { Session } from '../../lib/api';
import { auth as accountAuth, qs } from '../../lib/api';
import { AuthScreen } from '../auth/AuthScreen';
import { frames } from './frames';
import { BodyFontsReady, ReportFonts } from './DesignFonts';
import { FinishOpening, openingFrames } from './OpeningLogo';
import { Frame, Interaction } from './components';
import { community } from './community';
import { CommunityProvider } from './CommunityContext';
import { reports } from './reports';
import { events } from './events';
import { donations, selectedPledge } from './donations';
import { useProjectData } from './useProjectData';
import { levelFor, lifetimeXp } from './activity';
import { action, type Controller, type Values } from './workflow';
import { impactBindings } from './Impact';
import { learning } from './Learning';
import { volunteer, lessons } from './volunteer';
import { additionalBindings } from './interactions';
import { FlowSection, SmallButton, LiveData } from './live';
import { account, guideNames } from './account';
import { EventCalendarScreen } from './screens/EventCalendarScreen';

type FrameId = keyof typeof frames;
function isFrame(id: string): id is FrameId {
  return Object.prototype.hasOwnProperty.call(frames, id);
}
import { PhoneTabScenes } from './PhoneTabScenes';
import { entryTab, pushFrame } from './navigation';
import { TabScrolls, type TabScrollRefs } from './TabScrolls';
import { useReducedMotion } from './useReducedMotion';
import { OceanTabBar, useTabLayout } from './OceanTabBar';
import { useKeyboardOpen } from './components';

import { phoneTabs } from './tabMotion';

const tabs = new Set(phoneTabs);
const guarded = new Set([
  '1335:4347',
  '1335:4104',
  '1335:4216',
  ...lessons,
  '666:4366',
  '564:290',
  '230:1379',
  '230:2075',
  '230:2052',
  '1249:216',
  '1253:343',
  '1253:427',
  '1253:517',
  '258:792',
  '258:906',
  '258:1135',
  '258:1078',
  '258:1226',
  '258:1279',
  '708:684',
  '700:264',
  '258:1389',
  '564:441',
  '1356:347',
  '1356:310',
  '1581:1920',
]);
const adminScreens = new Set([
  '292:4283',
  '292:4198',
  '292:4022',
  '605:523',
  '614:766',
  '689:327',
  '689:426',
  '692:477',
  '692:816',
  '722:6967',
]);
const receipts = new Set([
  '1581:1764',
  '1581:1986',
  '230:1402',
  '258:1177',
  '258:1450',
  '1253:517',
  '670:5193',
]);
const intro: readonly FrameId[] = openingFrames;
const interReports = new Set<FrameId>(['1253:343', '1253:427']);
const fonts = {
  AfacadFlux_400Regular,
  AfacadFlux_500Medium,
  AfacadFlux_600SemiBold,
  AfacadFlux_700Bold,
};

function sheetBase(id: FrameId): FrameId | undefined {
  if (id === '258:516') return '258:426';
  if (id === '689:327' || id === '689:426') return '692:816';
  if (id === '292:3312' || id === '292:3829') return '403:2759';
}

function Navigation() {
  useAppLanguage();
  const [bodyFontsReady] = useFonts(fonts);
  const scrolls = useRef<TabScrollRefs>({});
  const reducedMotion = useReducedMotion();
  const { clearance } = useTabLayout();
  const [stack, setStack] = useState<FrameId[]>([intro[0]]);
  const route = stack[stack.length - 1];
  const base = sheetBase(route);
  const id = base ?? route;
  const Overlay = base ? frames[route] : null;
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const [session, setSession] = useState<Session | null>(null);
  const [restored, setRestored] = useState(false);
  const [linkedFrame, setLinkedFrame] = useState<FrameId | null>(null);
  const [auth, setAuth] = useState(false);
  const [accountNotice, setAccountNotice] = useState('');
  const [saved, setSaved] = useState(false);
  const pendingLink = useRef(false);
  const pending = useRef<FrameId | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [values, setValues] = useState<Values>({});
  const drafts = useRef<Values>({});
  const currentUser = useRef<string | null>(null);
  const uid = session?.user.id ?? null;
  const feedQuery =
    id === '105:2895' || id === '666:3173'
      ? qs({ post: values.postId })
      : id === '119:3037' && values.groupId
        ? qs({ group: values.groupId })
        : '';
  const { data, error, refresh, loading, feedStatus, applyReportStatus, applyPostLike, showPublishedPost } = useProjectData(
    session,
    restored,
    !intro.includes(id) &&
      !['403:2759', '292:3681', '403:2866', '562:828', '403:3026', '311:1093'].includes(id),
    feedQuery,
  );
  const lastLevel = useRef<{ uid: string; number: number } | null>(null);
  useEffect(() => {
    if (!uid || !data.earnings) {
      lastLevel.current = null;
      return;
    }
    const number = levelFor(lifetimeXp(data.earnings)).number;
    if (lastLevel.current?.uid === uid && number > lastLevel.current.number) {
      setValue('unlockedLevel', String(number));
    }
    lastLevel.current = { uid, number };
  }, [uid, data.earnings]);
  useEffect(() => {
    if (
      [
        '666:3592',
        '670:5000',
        '240:442',
        '670:5193',
        '238:299',
        '258:906',
        '564:290',
        '1356:347',
        '230:1379',
        '292:4022',
        '605:523',
        '1358:343',
        '1335:4216',
        '230:2075',
      ].includes(id)
    )
      refresh();
  }, [id, refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => sub.remove();
  }, [refresh]);
  function setValue(key: string, value: string) {
    if (currentUser.current !== uid) return;
    drafts.current = { ...drafts.current, [key]: value };
    setValues(drafts.current);
  }
  const open = useCallback((to: FrameId, linked = false) => {
    setNotice('');
    if (to === '666:4366') {
      drafts.current = Object.fromEntries(
        Object.entries(drafts.current).filter(([key]) => !key.startsWith('profile:')),
      );
      setValues(drafts.current);
    }
    setStack((old) => {
      const entry = (linked || intro.includes(old[old.length - 1])) && !intro.includes(to)
        ? entryTab(to) : undefined;
      return pushFrame(old, to, sheetBase(to), entry && isFrame(entry) ? entry : undefined);
    });
  }, []);
  const back = useCallback(() => {
    if (busy) return true;
    setNotice('');
    if (saved) {
      setSaved(false);
      return true;
    }
    if (auth) {
      setAuth(false);
      pendingLink.current = false;
      pending.current = null;
      return true;
    }
    if (stack.length > 1) {
      setStack((v) => v.slice(0, -1));
      return true;
    }
    if (id !== '403:2759') {
      open('403:2759');
      return true;
    }
    return false;
  }, [auth, busy, saved, stack.length, id, open]);

  useEffect(() => {
    if (auth) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', back);
    return () => sub.remove();
  }, [auth, back]);
  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = accountAuth.onAuthStateChange((event, next) => {
      if (!active) return;
      const nextId = next?.user.id ?? null;
      if (currentUser.current && currentUser.current !== nextId) {
        drafts.current = {};
        setValues({});
        setStack(['403:2759']);
        setNotice('');
        setSaved(false);
        pending.current = null;
      }
      if (nextId && nextId !== currentUser.current && next?.user.app_metadata?.role === 'admin' && !pendingLink.current) {
        pending.current = null;
        setStack(['722:6967']);
      }
      // Preserve the action that led to sign-up. Offer help only on the first map visit.
      if (event === 'SIGNED_UP' && nextId && next?.user.app_metadata?.role !== 'admin') {
        drafts.current = { ...drafts.current, showMapGuide: 'yes' };
        setValues(drafts.current);
      }
      currentUser.current = nextId;
      setSession(next);
      setRestored(true);
      if (next) setAuth(false);
    });
    accountAuth
      .getSession()
      .then(({ error }) => {
        if (active && error) {
          setNotice(error.message);
          setRestored(true);
        }
      })
      .catch((e) => {
        if (active) {
          setNotice(String(e));
          setRestored(true);
        }
      });
    const foreground = (state: string) => {
      if (Platform.OS !== 'web') {
        if (state === 'active') accountAuth.startAutoRefresh();
        else accountAuth.stopAutoRefresh();
      }
    };
    foreground(AppState.currentState || 'active');
    const sub = AppState.addEventListener('change', foreground);
    return () => {
      active = false;
      subscription.unsubscribe();
      sub.remove();
      if (Platform.OS !== 'web') accountAuth.stopAutoRefresh();
    };
  }, []);
  const introIndex = intro.indexOf(id);
  const finishOpening = useCallback(() => {
    setStack((old) => intro.includes(old[old.length - 1]) ? ['403:2759'] : old);
  }, []);

  function go(to: string, source?: string) {
    if (currentUser.current !== uid) return;
    if (to === 'back') {
      back();
      return;
    }
    if (!isFrame(to)) return;
    if ((guarded.has(to) || adminScreens.has(to)) && !session) {
      pendingLink.current = source === 'deep-link';
      pending.current = to;
      setAuth(true);
      return;
    }
    if (adminScreens.has(to) && session?.user.app_metadata?.role !== 'admin') {
      setNotice('Trang quản trị dành cho tài khoản được cấp quyền.');
      return;
    }
    if (to === '682:5716') {
      setValue('quizOrigin', ['670:5000', '269:124', '670:5193'].includes(id) ? id : '263:2582');
      setValue('quizAnswer', '');
    }
    const v = drafts.current;
    if (to === '1253:517' && !data.reports.some((r) => r.id === v.reportId && r.status === 'resolved')) {
      setNotice('Báo cáo đang chờ người phụ trách xác nhận xử lý.');
      return;
    }
    if (
      to === '1581:1986' &&
      !['pledged', 'pending', 'confirmed'].includes(selectedPledge(v, data.pledges)?.status ?? '')
    ) {
      setNotice('Chọn một cam kết đã lưu trong lịch sử.');
      return;
    }
    if (
      (to === '258:1450' || to === '258:1177') &&
      (!v.eventId ||
        !(v.checkedEvent === v.eventId || data.checkins.some((row) => row.event_id === v.eventId)))
    ) {
      setNotice('Cần điểm danh sự kiện trước khi mở chứng nhận.');
      return;
    }
    pending.current = null;
    setAuth(false);
    setSaved(false);
    open(to, source === 'deep-link');
  }
  const navigateRef = useRef(go);
  navigateRef.current = go;
  useEffect(() => {
    if (session && pending.current) {
      const dest = pending.current;
      pending.current = null;
      navigateRef.current(dest, pendingLink.current ? 'deep-link' : undefined);
      pendingLink.current = false;
    }
  }, [uid, session]);
  // Opening a pending screen clears old errors. Show signup feedback after that navigation.
  useEffect(() => {
    if (accountNotice && session) {
      setNotice(accountNotice);
      setAccountNotice('');
    }
  }, [accountNotice, session]);
  useEffect(() => {
    let active = true;
    let receivedLiveLink = false;
    function handle(url: string | null | undefined) {
      const m = url?.match(/(?:frame\/|[?&]frame=)(\d+)[-:](\d+)/);
      if (!m) return false;
      const to = m[1] + ':' + m[2];
      if (!isFrame(to) || receipts.has(to)) return false;
      setLinkedFrame(to);
      return true;
    }
    // Expo can deliver a second URL while GoTrue is still restoring the session.
    const sub = Linking.addEventListener('url', ({ url }) => {
      if (handle(url)) receivedLiveLink = true;
    });
    void Linking.getInitialURL().then(url => {
      if (active && !receivedLiveLink) handle(url);
    }, () => undefined);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (restored && linkedFrame) {
      setLinkedFrame(null);
      navigateRef.current(linkedFrame, 'deep-link');
    }
  }, [restored, linkedFrame]);
  function run(task: () => Promise<void>, needsUser = false) {
    if (lock.current || currentUser.current !== uid) return;
    if (needsUser && !session) {
      setAuth(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice('');
    Promise.resolve()
      .then(task)
      .catch((e) => {
        if (currentUser.current === uid) setNotice(e?.message || 'Không thể thực hiện. Thử lại sau.');
      })
      .finally(() => {
        lock.current = false;
        setBusy(false);
      });
  }
  const c: Controller = {
    id,
    user: session?.user,
    values,
    setValue,
    go,
    back,
    run,
    refresh,
    binding: {
      navigate: go,
      labels: {},
      fields: {},
      actions: {},
      images: {},
      replacements: {},
      tint: {},
      hidden: new Set(),
    },
  };
  community(c, data.profile, showPublishedPost);
  reports(c, data.reports);
  events(c, data.events, data.registrations, data.checkins);
  donations(c, data.profile.display_name);
  additionalBindings(c, data, setAuth);
  volunteer(c, data);
  learning(c, data);
  impactBindings(c, data);
  account(c, data, () => setAuth(true));
  if (id === '666:3592') {
    const label = tr(session ? 'My saved guides' : 'Browse guides');
    c.binding.labels['721:360'] = label;
    c.binding.labels['721:362'] = label;
    action(c, ['721:360'], () => (session ? setSaved(true) : go('244:550')));
  }
  if (!restored && (auth || (introIndex < 0 && id !== '403:2759')))
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#3DAEBC" />
      </View>
    );
  if (auth)
    return (
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <AuthScreen
          keyboardOpen={keyboardOpen}
          onAuthenticated={(warning) => {
            setAuth(false);
            if (warning) setAccountNotice(warning);
          }}
          onBack={() => {
            pendingLink.current = false;
            pending.current = null;
            setAuth(false);
          }}
        />
      </View>
    );
  const Screen = frames[id];
  const campaignMissing =
    ['1581:1458', '1581:1601', '1581:1655', '1581:1711'].includes(id) &&
    !data.campaigns.some((row) => row.id === values.campaignId);
  const withData = (child: ReactNode) => (
    <Interaction.Provider value={c.binding}>
      <LiveData.Provider value={{ c, data, loading, feedStatus, applyReportStatus, applyPostLike }}>
        <CommunityProvider controller={c} items={data.items} profile={data.profile}>
          <BodyFontsReady.Provider value={bodyFontsReady}>
            {interReports.has(id) ? <ReportFonts>{child}</ReportFonts> : child}
          </BodyFontsReady.Provider>
        </CommunityProvider>
      </LiveData.Provider>
    </Interaction.Provider>
  );
  const screen = campaignMissing ? (
    <Frame toolbar={{ title: 'Campaign details' }} id={id} width={393} height={852} background="#fff">
      <FlowSection top={80}>
        <Text style={styles.title}>
          {loading ? tr('Loading campaign…') : tr('Choose a published campaign')}
        </Text>
        <SmallButton label={tr('Browse campaigns')} onPress={() => go('1581:1359')} />
      </FlowSection>
    </Frame>
  ) : id === '258:614' ? (
    <EventCalendarScreen
      events={data.events}
      onSelectEvent={(eventId) => {
        setValue('eventId', eventId);
        go('258:735');
      }}
    />
  ) : introIndex >= 0 ? (
    <FinishOpening.Provider value={finishOpening}><Screen /></FinishOpening.Provider>
  ) : <Screen />;
  const isTab = tabs.has(id);
  const root = isTab ? id : stack.find(frame => tabs.has(frame)) ?? entryTab(id);
  const showTabs = introIndex < 0 && !keyboardOpen && id !== '666:4366' && !adminScreens.has(id) && !['115:422', '666:3173', '105:2895', '670:4692', '682:5716'].includes(id);
  function selectTab(target: string) {
    if (busy || base) return;
    if (target === root) {
      scrolls.current[root]?.scrollTo({ y: 0, animated: isTab && reducedMotion === false });
    }
    go(target);
  }
  return (
    <View style={styles.app}>
      {!!(notice || error) && (
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          style={[styles.notice, { marginTop: insets.top + 4 }]}
          onPress={() => (notice ? setNotice('') : refresh())}
        >
          <Text style={styles.feedback}>
            {tr(notice || error || '')}
            {notice ? tr('  ×') : tr(' · Thử lại')}
          </Text>
        </Pressable>
      )}
      <TabScrolls.Provider value={scrolls.current}>
        <PhoneTabScenes key={uid ?? 'guest'} tab={isTab ? id : undefined} content={withData(screen)}
          detailInset={showTabs && id !== '564:290' ? clearance : 0}
          profileInHistory={stack.includes('666:4125')} profileVisible={id === '666:4125'}
          memberId={values.publicUserId} />
      </TabScrolls.Provider>
      {showTabs && <OceanTabBar screen={id === '564:290' ? id : root} navigate={selectTab} />}
      {Overlay && withData(<Overlay key={route} />)}
      {loading && !busy && introIndex < 0 && (
        <View pointerEvents="none" style={[styles.loading, { top: insets.top + 2 }]}>
          <ActivityIndicator size="small" accessibilityLabel={tr('Đang tải dữ liệu')} />
        </View>
      )}
      {busy && (
        <View style={styles.busy} accessibilityLabel={tr('Đang lưu')}>
          <ActivityIndicator color="#3DAEBC" />
        </View>
      )}
      <Modal visible={saved} transparent animationType="fade" onRequestClose={() => setSaved(false)}>
        <View style={styles.scrim}>
          <View style={styles.dialog}>
            <Text style={styles.title}>{tr('My saved guides')}</Text>
            {data.saved.length === 0 && <Text>{tr('Save a guide while reading to find it here.')}</Text>}
            {data.saved.map((frame) => (
              <Pressable
                key={frame}
                accessibilityRole="button"
                onPress={() => {
                  setSaved(false);
                  go(frame);
                }}
              >
                <Text style={styles.option}>{tr(guideNames[frame])}</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSaved(false);
                go('244:550');
              }}
            >
              <Text style={styles.option}>{tr('Browse guides')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setSaved(false)}>
              <Text style={styles.option}>{tr('Close')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  busy: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255,255,255,0.45)',
    justifyContent: 'center',
  },
  loading: { position: 'absolute', right: 6 },
  notice: {
    marginHorizontal: 14,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#091727',
  },
  feedback: { color: '#fff', fontSize: 14 },
  scrim: { flex: 1, backgroundColor: '#0005', justifyContent: 'center', padding: 24 },
  dialog: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 18,
    gap: 12,
  },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 22, color: '#091727' },
  option: { fontFamily: 'AfacadFlux_600SemiBold', fontSize: 18, color: '#0186a8', paddingVertical: 9 },
});
export default function DesignApp() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Navigation />
    </SafeAreaProvider>
  );
}
