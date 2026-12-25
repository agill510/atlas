import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HAS_CLOUD, useGuest } from './lib/cloud';
import { DEMO, HEADLINE, SUBHEAD } from './lib/env';
import { NavCtx, type Nav, type Tab } from './lib/nav';
import { initial, useStore } from './lib/store';
import CountrySheet from './screens/CountrySheet';
import DataTab from './screens/DataTab';
import ListTab from './screens/ListTab';
import MapTab from './screens/MapTab';
import Onboarding from './screens/Onboarding';
import You from './screens/You';
import { AuthScreen } from './ui/AuthScreen';
import { T } from './ui/kit';
import { Logo } from './ui/Logo';
import { Pop, Press, Slide } from './ui/motion';
import { TabIcon } from './ui/TabIcon';
import { C, S, setMode, themed, toMode } from './ui/theme';

const TABS: { id: Tab; label: string }[] = [
  { id: 'map', label: 'Map' },
  { id: 'list', label: 'List' },
  { id: 'data', label: 'Data' },
  { id: 'you', label: 'You' },
];

const SCREENS = { map: MapTab, list: ListTab, data: DataTab, you: You };

export default function App() {
  const { state, ready, cloud, set } = useStore();
  // Phone apps only: "Skip for now" on the first screen keeps the app usable without an account.
  const [guest, setGuest] = useGuest();
  useEffect(() => {
    if (cloud.session && guest) setGuest(false);
  }, [cloud.session, guest, setGuest]);
  // Switch the palette before anything renders; the keyed view below remounts every screen on a change.
  const theme = toMode(state.theme);
  setMode(theme);
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('map');
  const [open, setOpen] = useState<{ cc: string; askCities?: boolean } | null>(null);
  const [dir, setDir] = useState(1);
  const goTab = useCallback(
    (t: Tab) => {
      setDir(TABS.findIndex((x) => x.id === t) >= TABS.findIndex((x) => x.id === tab) ? 1 : -1);
      setTab(t);
    },
    [tab]
  );

  // After erasing everything, land back on the map.
  const [wasOnboarded, setWasOnboarded] = useState(state.onboarded);
  if (wasOnboarded !== state.onboarded) {
    setWasOnboarded(state.onboarded);
    if (!state.onboarded) setTab('map');
  }

  // Preview only: the page around the phone can replay sign-up from the very first screen.
  const [demoGate, setDemoGate] = useState(false);
  useEffect(() => {
    if (!DEMO || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data !== 'atlas:signup') return;
      set(() => ({ ...initial }));
      setTab('map');
      setDemoGate(true);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [set]);

  // Swipe left / right anywhere on a tab to move to its neighbour. Horizontal drags only; the globe claims its own
  // touches first, so spinning it never changes tab.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
        onPanResponderRelease: (_, g) => {
          const i = TABS.findIndex((x) => x.id === tab);
          if ((g.dx < -60 || g.vx < -0.5) && i < TABS.length - 1) goTab(TABS[i + 1].id);
          else if ((g.dx > 60 || g.vx > 0.5) && i > 0) goTab(TABS[i - 1].id);
        },
      }),
    [tab, goTab]
  );

  const nav: Nav = useMemo(() => ({ tab, go: goTab, openCountry: (cc, opts) => setOpen({ cc, askCities: opts?.askCities }) }), [tab, goTab]);

  const blank = <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!ready) return blank;
  const authTop = (
    <>
      <Logo size={72} bare />
      <T v="h1" style={{ fontSize: 34, lineHeight: 42 }}>{HEADLINE}</T>
      <T v="label" style={{ fontSize: 14, lineHeight: 21 }}>{SUBHEAD}</T>
    </>
  );
  if (demoGate) return <AuthScreen top={authTop} onDone={() => setDemoGate(false)} />;
  if (HAS_CLOUD) {
    if (!cloud.checked || guest === null) return blank;
    if (!cloud.session && !guest)
      return (
        <AuthScreen top={authTop} onSkip={() => setGuest(true)} />
      );
    if (!state.onboarded && cloud.session && !cloud.pulled) return blank;
  }
  if (!state.onboarded) return <Onboarding />;

  const Body = SCREENS[tab];

  return (
    <NavCtx.Provider value={nav}>
      <StatusBar style={theme === 'navy' ? 'light' : 'dark'} />
      <View style={st.root} key={theme}>
        <View style={{ flex: 1 }} {...swipe.panHandlers}>
          <Slide k={tab} dir={dir}>
            <Body />
          </Slide>
        </View>
        <TabBar key={theme} tab={tab} onTab={goTab} bottom={insets.bottom} />
        <CountrySheet cc={open?.cc ?? null} askCities={!!open?.askCities} onClose={() => setOpen(null)} />
      </View>
    </NavCtx.Provider>
  );
}

/** Its own component so it remounts (and re-reads the palette) when the look changes. */
function TabBar({ tab, onTab, bottom }: { tab: Tab; onTab: (t: Tab) => void; bottom: number }) {
  return (
    <View style={[st.tabbar, { paddingBottom: Math.max(bottom - S(3), S(2)) }]}>
      {TABS.map((tb) => {
        const on = tb.id === tab;
        return (
          <Press key={tb.id} scale={0.84} style={st.tab} accessibilityLabel={tb.label} onPress={() => onTab(tb.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Pop on={on}>
              <TabIcon name={tb.id} color={on ? C.text : C.faint} cut={C.bg} on={on} />
            </Pop>
          </Press>
        );
      })}
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  tabbar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: S(13), paddingTop: S(3), backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.line },
  // Icons sit in a narrower band than the page margins; the selected one is filled.
  tab: { height: 40, justifyContent: 'center' },
}));
