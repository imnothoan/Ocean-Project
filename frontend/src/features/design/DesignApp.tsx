import { tr } from "../../i18n/messages";
import { useAppLanguage } from "../../i18n/useLanguage";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Linking,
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
import { BodyFontsReady } from './DesignFonts';
import { FinishOpening, openingFrames } from './OpeningLogo';
import { Frame, Interaction } from './components';
import { community } from './community';
import { CommunityProvider, DirectorySource } from './CommunityContext';
import { reports } from './reports';
import { events } from './events';
import { donations, selectedPledge } from './donations';
import { linkedGroup, linkedPost } from './postLinks';
import { useProjectData } from './useProjectData';
import { focusKey, scopeFor, usesEventActions, usesVolunteerActions } from './projectReads';
import { levelFor, lifetimeXp } from './activity';
import type { Controller, Values } from './workflow';
import { impactBindings } from './Impact';
import { learning } from './Learning';
import { volunteer, lessons } from './volunteer';
import { additionalBindings } from './interactions';
import { FlowSection, SmallButton, LiveData } from './live';
import { account } from './account';

type FrameId = keyof typeof frames;
function isFrame(id: string): id is FrameId {
  return Object.prototype.hasOwnProperty.call(frames, id);
}
import { PhoneTabScenes } from "./PhoneTabScenes";
import { entryTab, pushFrame } from "./navigation";
import { ImageQueue } from "../../lib/imageQueue";
import { TabScrolls, type TabScrollRefs } from "./TabScrolls";
import { useReducedMotion } from "./useReducedMotion";
import { OceanTabBar, useTabLayout } from "./OceanTabBar";
import { badgeDock, hasModalComposer, useKeyboardOpen } from "./components";

import { phoneTabs } from "./tabMotion";
import { isOrganizer, organizerScreens } from "./roles";

const tabs = new Set(phoneTabs);
const guarded = new Set([
  "1335:4347",
  "1335:4104",
  "1335:4216",
  ...lessons,
  "666:4366",
  "564:290",
  "564:500",
  "230:1379",
  "230:2075",
  "230:2052",
  "1249:216",
  "1253:343",
  "1253:427",
  "1253:517",
  "258:792",
  "258:906",
  "258:1135",
  "258:1078",
  "258:1226",
  "258:1279",
  "708:684",
  "700:264",
  "258:1389",
  "564:441",
  "1356:347",
  "1356:310",
  "1581:1920",
  "event-donate",
  "event-donations",
  "my-event-donations",
]);
const adminScreens = new Set([
  "292:4283",
  "292:4198",
  "292:4022",
  "605:523",
  "614:766",
  "689:327",
  "689:426",
  "692:477",
  "692:816",
  "722:6967",
  "admin-announcement",
  "admin-users",
  "admin-user",
]);
const receipts = new Set([
  "1581:1764",
  "1581:1986",
  "230:1402",
  "258:1177",
  "258:1450",
  "1253:517",
  "670:5193",
]);
// Full-screen event tools: manage, group chat and participants keep their own pinned actions instead of the tab bar.
const noTabs = new Set(['258:1389', '258:1078', '258:978', '258:735', '258:792', '258:906', '258:842', '258:1135', '258:1177', '258:1450', '258:1500', '1356:3049', '564:441', '1356:347', '1356:310', '258:1226', '258:1279', '708:684', '700:264', 'event-donate', 'event-donations', 'donation-campaigns', 'my-event-donations', 'admin-announcement', 'admin-users', 'admin-user']);
const intro: readonly FrameId[] = openingFrames;
const fonts = {
  AfacadFlux_400Regular,
  AfacadFlux_500Medium,
  AfacadFlux_600SemiBold,
  AfacadFlux_700Bold,
};

function sheetBase(id: FrameId): FrameId | undefined {
  if (id === "258:516") return "258:426";
  if (id === "564:500") return "564:290";
  if (id === "689:327" || id === "689:426") return "692:816";
  if (id === "292:3312" || id === "292:3829") return "403:2759";
}

function Navigation() {
  const language = useAppLanguage();
  const [bodyFontsReady] = useFonts(fonts);
  const scrolls = useRef<TabScrollRefs>({});
  const reducedMotion = useReducedMotion();
  const { clearance } = useTabLayout();
  const [stack, setStack] = useState<FrameId[]>([intro[0]]);
  const route = stack[stack.length - 1];
  const base = sheetBase(route);
  const id = base ?? route;
  const Overlay = base ? frames[route]() : null;
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<Session | null>(null);
  const [restored, setRestored] = useState(false);
  const [link, setLink] = useState<{ frame: FrameId; post?: string; group?: string } | null>(null);
  const [auth, setAuth] = useState(false);
  const keyboardOpen = useKeyboardOpen(auth || !hasModalComposer(id));
  const [accountNotice, setAccountNotice] = useState('');
  const pendingLink = useRef(false);
  const pending = useRef<FrameId | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [values, setValues] = useState<Values>({});
  const drafts = useRef<Values>({});
  const postTrail = useRef<string[]>([]);
  const currentUser = useRef<string | null>(null);
  const uid = session?.user.id ?? null;
  const directory = useMemo(() => new DirectorySource(), [uid, session?.user.app_metadata?.role]);
  const imageQueue = useMemo(() => new ImageQueue(3), [uid, session?.user.app_metadata?.role]);
  // Retain drafts through the team picker without re-rendering navigation
  // or every visible message for each key typed in the composer.
  const chatDrafts = useMemo(() => new Map<string, string>(), [uid, session?.user.app_metadata?.role]);
  const postDraft = useMemo<Controller['postDraft']>(() => new Map(), [uid, session?.user.app_metadata?.role]);
  const feedQuery =
    id === '105:2895'
      ? qs({ post: values.postId })
      : id === '119:3037' && values.groupId
        ? qs({ group: values.groupId })
        : '';
  const scope = scopeFor[id];
  const {
    data, homeItems, error, refresh, loading, feedStatus, applyReportUpdate, applyDiscussion, showPublishedPost, applyProfile, saveTraining,
  } = useProjectData(session, restored && !link && !auth, scope, focusKey(id), feedQuery);
  // Each keyed root already owns its screen ID. The other inputs to its
  // controller, bindings and providers can stay identical across a tab switch.
  // Detail stacks and sheets always get fresh navigation closures.
  const tabRevision = useMemo(() => ({}), [
    session, language, bodyFontsReady, busy, values, chatDrafts, postDraft, directory, imageQueue,
    data, homeItems, loading, feedStatus, refresh, applyReportUpdate, applyDiscussion,
    showPublishedPost, applyProfile, saveTraining,
  ]);
  const lastLevel = useRef<{ uid: string; number: number } | null>(null);
  useEffect(() => {
    if (!uid || !data.earnings) {
      lastLevel.current = null;
      return;
    }
    const number = levelFor(lifetimeXp(data.earnings)).number;
    if (lastLevel.current?.uid === uid && number > lastLevel.current.number) {
      setValue("unlockedLevel", String(number));
    }
    lastLevel.current = { uid, number };
  }, [uid, data.earnings]);
  useEffect(() => {
    let leftAt = 0;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        if (!leftAt) leftAt = Date.now();
        return;
      }
      // Returning from Photos or the system share dialog should not stall scrolling.
      if (leftAt && Date.now() - leftAt > 30000) {
        directory.clear();
        refresh();
      }
      leftAt = 0;
    });
    return () => sub.remove();
  }, [refresh, directory]);
  function setValue(key: string, value: string) {
    if (currentUser.current !== uid) return;
    drafts.current = { ...drafts.current, [key]: value };
    setValues(drafts.current);
  }
  const open = useCallback((to: FrameId, linked = false) => {
    setNotice("");
    if (to === "666:4366") {
      drafts.current = Object.fromEntries(
        Object.entries(drafts.current).filter(
          ([key]) => !key.startsWith("profile:"),
        ),
      );
      setValues(drafts.current);
    }
    setStack((old) => {
      const entry =
        (linked || intro.includes(old[old.length - 1])) && !intro.includes(to)
          ? entryTab(to)
          : undefined;
      return pushFrame(
        old,
        to,
        sheetBase(to),
        entry && isFrame(entry) ? entry : undefined,
      );
    });
  }, []);
  const back = useCallback(() => {
    if (busy) return true;
    setNotice('');
    if (auth) {
      setAuth(false);
      pendingLink.current = false;
      pending.current = null;
      return true;
    }
    if (id === '1335:4216' && drafts.current.showTrainingQuiz) {
      setValue('showTrainingQuiz', '');
      return true;
    }
    if (id === '105:2895' && postTrail.current.length) {
      setValue('postId', postTrail.current.pop()!);
      return true;
    }
    if (stack.length > 1) {
      setStack((v) => v.slice(0, -1));
      return true;
    }
    if (id !== "403:2759") {
      open("403:2759");
      return true;
    }
    return false;
  }, [auth, busy, stack.length, id, open, uid]);

  useEffect(() => {
    if (auth) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", back);
    return () => sub.remove();
  }, [auth, back]);
  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = accountAuth.onAuthStateChange((_event, next) => {
      if (!active) return;
      const nextId = next?.user.id ?? null;
      if (currentUser.current && currentUser.current !== nextId) {
        postTrail.current = [];
        drafts.current = {};
        setValues({});
        setStack(['403:2759']);
        setNotice('');
        pending.current = null;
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
      if (Platform.OS !== "web") {
        if (state === "active") accountAuth.startAutoRefresh();
        else accountAuth.stopAutoRefresh();
      }
    };
    foreground(AppState.currentState || "active");
    const sub = AppState.addEventListener("change", foreground);
    return () => {
      active = false;
      subscription.unsubscribe();
      sub.remove();
      if (Platform.OS !== "web") accountAuth.stopAutoRefresh();
    };
  }, []);
  const introIndex = intro.indexOf(id);
  const finishOpening = useCallback(() => {
    setStack((old) =>
      intro.includes(old[old.length - 1]) ? ["403:2759"] : old,
    );
  }, []);

  function go(to: string, source?: string) {
    if (currentUser.current !== uid) return;
    if (to === "back") {
      back();
      return;
    }
    if (!isFrame(to)) return;
    if ((guarded.has(to) || adminScreens.has(to)) && !session) {
      pendingLink.current = source === "deep-link";
      pending.current = to;
      setAuth(true);
      return;
    }
    if (adminScreens.has(to) && session?.user.app_metadata?.role !== "admin") {
      setNotice("Trang quản trị dành cho tài khoản được cấp quyền.");
      return;
    }
    if (organizerScreens.has(to) && !isOrganizer(session?.user)) {
      setNotice("Chức năng này dành cho cộng tác viên.");
      return;
    }
    if (id === '692:477' && to === '292:4022') {
      // Overview shortcuts start a fresh queue. Returning from a decision keeps the current filters.
      setValue('modSearch', '');
      setValue('modSeverity', source === '737:957' || source === '737:1121' ? 'Urgent' : 'All');
    }
    if (id === '1335:4216' && to !== id && drafts.current.showTrainingQuiz) {
      setValue('showTrainingQuiz', '');
    }
    if (to === '682:5716') {
      setValue('quizOrigin', ['670:5000', '269:124', '670:5193'].includes(id) ? id : '263:2582');
      setValue('quizAnswer', '');
    }
    if (to === '105:2895') {
      // A citation can lead from one post detail to another without changing frame ID.
      if (id === to && source !== 'deep-link' && values.postId && values.postId !== drafts.current.postId) {
        postTrail.current.push(values.postId);
      } else {
        postTrail.current = [];
      }
    }
    const v = drafts.current;
    if (to === "1253:517" && !data.reports.some((r) => r.id === v.reportId)) {
      setNotice("Không tìm thấy báo cáo.");
      return;
    }
    if (
      to === "1581:1986" &&
      !["pledged", "pending", "confirmed"].includes(
        selectedPledge(v, data.pledges)?.status ?? "",
      )
    ) {
      setNotice("Chọn một cam kết đã lưu trong lịch sử.");
      return;
    }
    if (
      (to === "258:1450" || to === "258:1177") &&
      (!v.eventId ||
        !(
          v.checkedEvent === v.eventId ||
          data.checkins.some((row) => row.event_id === v.eventId)
        ))
    ) {
      setNotice("Cần điểm danh sự kiện trước khi mở chứng nhận.");
      return;
    }
    pending.current = null;
    setAuth(false);
    open(to, source === 'deep-link');
  }
  const navigateRef = useRef(go);
  navigateRef.current = go;
  useEffect(() => {
    if (session && pending.current) {
      const dest = pending.current;
      pending.current = null;
      navigateRef.current(dest, pendingLink.current ? "deep-link" : undefined);
      pendingLink.current = false;
    }
  }, [uid, session]);
  // Opening a pending screen clears old errors. Show signup feedback after that navigation.
  useEffect(() => {
    if (accountNotice && session) {
      setNotice(accountNotice);
      setAccountNotice("");
    }
  }, [accountNotice, session]);
  useEffect(() => {
    let active = true;
    let receivedLiveLink = false;
    function handle(url: string | null | undefined) {
      const post = linkedPost(url);
      if (post) {
        setLink({ frame: '105:2895', post });
        return true;
      }
      const group = linkedGroup(url);
      if (group) {
        setLink({ frame: '119:3037', group });
        return true;
      }
      const m = url?.match(/(?:frame\/|[?&]frame=)(\d+)[-:](\d+)/);
      if (!m) return false;
      const to = m[1] + ":" + m[2];
      if (!isFrame(to) || receipts.has(to)) return false;
      setLink({ frame: to });
      return true;
    }
    // Expo can deliver a second URL while GoTrue is still restoring the session.
    const sub = Linking.addEventListener("url", ({ url }) => {
      if (handle(url)) receivedLiveLink = true;
    });
    void Linking.getInitialURL().then(
      (url) => {
        if (active && !receivedLiveLink) handle(url);
      },
      () => undefined,
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (!restored || !link) return;
    setLink(null);
    if (link.post) setValue('postId', link.post);
    if (link.group) setValue('groupId', link.group);
    navigateRef.current(link.frame, 'deep-link');
  }, [restored, link]);
  function run(task: () => Promise<void>, needsUser = false) {
    if (lock.current || currentUser.current !== uid) return;
    if (needsUser && !session) {
      setAuth(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice("");
    Promise.resolve()
      .then(task)
      .catch((e) => {
        if (currentUser.current === uid)
          setNotice(e?.message || "Không thể thực hiện. Thử lại sau.");
      })
      .finally(() => {
        lock.current = false;
        setBusy(false);
      });
  }
  const c: Controller = {
    id,
    user: session?.user,
    chatDrafts,
    postDraft,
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
  // Draft edits re-render Navigation on each keystroke. Only bind handlers for
  // the visible flow, especially those that inspect photos or scan history.
  if (scope === 'community') community(c, data.profile, showPublishedPost);
  if (scope === 'reportForm' || scope === 'reports' || scope === 'inbox') reports(c, data.reports);
  if (usesEventActions(scope))
    events(c, data.events, data.registrations, data.checkins, data.recaps);
  if (scope === 'pledges') donations(c, data.profile.display_name);
  additionalBindings(c, data, setAuth);
  if (usesVolunteerActions(scope)) volunteer(c, data);
  if (scope === 'guides' || scope === 'profile') learning(c, data);
  if (scope === 'impact' || scope === 'admin' || scope === 'adminMenu') impactBindings(c, data);
  if (scope === 'profile' || scope === 'editProfile') account(c, data, () => setAuth(true), (profile, avatar) => {
    directory.clear();
    applyProfile(profile, avatar);
  });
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
  const Screen = frames[id]();
  const campaignMissing =
    ["1581:1458", "1581:1601", "1581:1655", "1581:1711"].includes(id) &&
    !data.campaigns.some((row) => row.id === values.campaignId);
  const withData = (child: ReactNode) => (
    <Interaction.Provider value={c.binding}>
      <LiveData.Provider value={{ c, data, homeItems, loading, feedStatus, applyReportUpdate, applyDiscussion, saveTraining, imageQueue }}>
        <CommunityProvider controller={c} items={data.items} profile={data.profile} source={directory}>
          <BodyFontsReady.Provider value={bodyFontsReady}>{child}</BodyFontsReady.Provider>
        </CommunityProvider>
      </LiveData.Provider>
    </Interaction.Provider>
  );
  const screen = campaignMissing ? (
    <Frame
      toolbar={{ title: "Campaign details" }}
      id={id}
      width={393}
      height={852}
      background="#fff"
    >
      <FlowSection top={80}>
        <Text style={styles.title}>
          {loading
            ? tr("Loading campaign…")
            : tr("Choose a published campaign")}
        </Text>
        <SmallButton
          label={tr("Browse campaigns")}
          onPress={() => go("1581:1359")}
        />
      </FlowSection>
    </Frame>
  ) : id === "258:614" ? (
    <Screen
      events={data.events}
      onSelectEvent={(eventId) => {
        setValue("eventId", eventId);
        go("258:735");
      }}
    />
  ) : introIndex >= 0 ? (
    <FinishOpening.Provider value={finishOpening}>
      <Screen />
    </FinishOpening.Provider>
  ) : (
    <Screen />
  );
  const isTab = tabs.has(id);
  const root = isTab ? id : stack.find(frame => tabs.has(frame)) ?? entryTab(id);
  const showTabs = introIndex < 0 && !keyboardOpen && id !== '666:4366' && !noTabs.has(id) && !['115:422', '666:3173', '105:2895', '670:4692', '682:5716'].includes(id);
  function selectTab(target: string) {
    if (busy || base) return;
    if (target === root) {
      scrolls.current[root]?.scrollTo({
        y: 0,
        animated: isTab && reducedMotion === false,
      });
    }
    // Organizers get their own Events home and a "+" that opens event creation.
    if (isOrganizer(session?.user)) {
      if (target === "258:426") return go("564:290");
      if (target === "230:1093") return go("258:1226");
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
          onPress={() => (notice ? setNotice("") : refresh())}
        >
          <Text style={styles.feedback}>
            {tr(notice || error || "")}
            {notice ? tr("  ×") : tr(" · Thử lại")}
          </Text>
        </Pressable>
      )}
      <TabScrolls.Provider value={scrolls.current}>
        <PhoneTabScenes
          key={(uid ?? "guest") + ":" + (session?.user.app_metadata?.role ?? "")}
          tab={isTab ? id : undefined}
          revision={isTab && !base && stack.length === 1 ? tabRevision : undefined}
          content={withData(screen)}
          detailInset={showTabs && id !== "564:290" && !badgeDock(id) ? clearance : 0}
          profileInHistory={stack.includes("666:4125")}
          profileVisible={id === "666:4125"}
          memberId={values.publicUserId}
        />
      </TabScrolls.Provider>
      {showTabs && (
        <OceanTabBar
          screen={id === "564:290" ? id : root}
          navigate={selectTab}
        />
      )}
      {Overlay && withData(<Overlay key={route} />)}
      {loading && !busy && introIndex < 0 && (
        <View
          pointerEvents="none"
          style={[styles.loading, { top: insets.top + 2 }]}
        >
          <ActivityIndicator
            size="small"
            accessibilityLabel={tr("Đang tải dữ liệu")}
          />
        </View>
      )}
      {busy && (
        <View style={styles.busy} accessibilityLabel={tr("Đang lưu")}>
          <ActivityIndicator color="#3DAEBC" />
        </View>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  busy: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.45)",
    justifyContent: "center",
  },
  loading: { position: "absolute", right: 6 },
  notice: {
    marginHorizontal: 14,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#091727",
  },
  feedback: { color: '#fff', fontSize: 14 },
  title: { fontFamily: 'AfacadFlux_700Bold', fontSize: 22, color: '#091727' },
});
export default function DesignApp() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Navigation />
    </SafeAreaProvider>
  );
}
