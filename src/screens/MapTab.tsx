import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { byNewest, country } from '../lib/geo';
import { useNav } from '../lib/nav';
import { pad3, pctLabel, worldStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { CountryPop } from '../ui/CountryPop';
import { Globe } from '../ui/Globe';
import { Header } from '../ui/Header';
import { AddTrip } from '../ui/AddTrip';
import { Big, Btn, Screen, Segment, T } from '../ui/kit';
import { S, themed } from '../ui/theme';

export default function MapTab() {
  const { state } = useStore();
  const nav = useNav();
  const { width, height } = useWindowDimensions();
  const [mode, setMode] = useState<'been' | 'want'>('been');
  const [pick, setPick] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const s = useMemo(() => worldStats(state), [state]);
  const been = useMemo(() => new Set(state.visits.map((v) => v.cc)), [state.visits]);
  const want = useMemo(() => new Set(state.want), [state.want]);
  const lastVisit = useMemo(() => [...state.visits].sort(byNewest)[0], [state.visits]);
  const marker = mode === 'been' ? lastVisit?.cc ?? null : state.want[0] ?? null;
  const face = country(marker) ?? country(state.home);
  const count = mode === 'been' ? s.count : state.want.length;

  // Centred, whole globe in view.
  const gh = Math.max(300, Math.min(height - 330, width * 1.05));
  const r = Math.min(width * 0.45, gh * 0.47);

  return (
    <Screen head={<Header />}>
      <View style={st.top}>
        <View>
          <T v="h3">Countries,</T>
          <T v="h3">{mode === 'been' ? 'visited' : 'to visit'}</T>
        </View>
        <Big size={54} style={st.count}>{pad3(useCountUp(count))}</Big>
      </View>

      <Globe key={`${mode}-${face?.cc}`} width={width} height={gh} r={r} on={mode === 'been' ? been : want} marker={marker} labels face={face ? [Math.max(-25, Math.min(25, face.ll[0])), face.ll[1]] : [20, 0]} zoomable onPick={setPick} />

      <View style={{ paddingHorizontal: S(5), paddingTop: S(4) }}>
        <Btn label="Add trip" icon="add" onPress={() => setAdding(true)} />
      </View>
      <View style={[st.ends, { paddingTop: S(3) }]}>
        <T v="tag">{pctLabel(s.pct)}% of the world</T>
        <Segment value={mode} onChange={setMode} options={[{ id: 'been', label: 'Been' }, { id: 'want', label: 'Want' }]} />
      </View>
      <AddTrip open={adding} onClose={() => setAdding(false)} onAdded={(cc) => { setAdding(false); nav.openCountry(cc, { askCities: true }); }} />
      <CountryPop cc={pick} onClose={() => setPick(null)} onOpen={nav.openCountry} />
    </Screen>
  );
}

/** Counts from 0 up to n (ease-out, about a second) each time the Map tab opens, and again when n changes. */
function useCountUp(n: number) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = Date.now();
    const dur = Math.min(1400, 500 + n * 30);
    const step = () => {
      const t = Math.min(1, (Date.now() - t0) / dur);
      setV(Math.round(n * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return v;
}

const st = themed(() => StyleSheet.create({
  // Michroma's digits sit low in their line box: centre the row, then lift the number to the label's optical middle.
  count: { lineHeight: 54, marginTop: -6 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S(5), paddingBottom: S(2) },
  ends: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: S(5), paddingTop: S(4) },
}));
