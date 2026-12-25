import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { byNewest, COUNTRIES, searchCountries, type Country } from '../lib/geo';
import { useNav } from '../lib/nav';
import { useStore } from '../lib/store';
import { CountryCard } from '../ui/CountryCard';
import { Header } from '../ui/Header';
import { Icon, Screen, Segment, T } from '../ui/kit';
import { Rise } from '../ui/motion';
import { C, F, S, themed } from '../ui/theme';

type Mode = 'been' | 'want';
const GAP = S(2);

export default function ListTab() {
  const { state } = useStore();
  const nav = useNav();
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState<Mode>('been');
  const [q, setQ] = useState('');
  const cardW = Math.floor((Math.min(width, 640) - S(10) - GAP * 2) / 3);

  const info = useMemo(() => {
    const m: Record<string, { n: number; year: string | null }> = {};
    for (const v of [...state.visits].sort(byNewest)) {
      const e = (m[v.cc] ??= { n: 0, year: null });
      e.n++;
      if (!e.year && v.date && /^\d{4}/.test(v.date)) e.year = v.date.slice(0, 4);
    }
    return m;
  }, [state.visits]);
  const order = useMemo(() => [...state.visits].sort(byNewest).map((v) => v.cc).filter((cc, i, a) => a.indexOf(cc) === i), [state.visits]);

  const rows = useMemo(() => {
    // Typing searches all 197 countries, so any of them can be opened and logged.
    if (q.trim()) return searchCountries(q).slice(0, 30);
    return (mode === 'been' ? order : state.want).map((cc) => COUNTRIES.find((c) => c.cc === cc)).filter((c): c is Country => !!c);
  }, [mode, order, state.want, q]);

  return (
    <Screen scroll={false} head={<Header />}>
      <View style={st.searchRow}>
        <View style={st.search}>
          <Icon name="search" size={15} color={C.muted} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search all countries" placeholderTextColor={C.faint} style={st.input} autoCorrect={false} returnKeyType="search" />
          {q ? <Pressable onPress={() => setQ('')} hitSlop={10}><Icon name="close" size={15} color={C.muted} /></Pressable> : null}
        </View>
      </View>
      <FlatList
        key={`${cardW}-${mode}-${q ? 's' : ''}`}
        data={rows}
        numColumns={3}
        keyExtractor={(c) => c.cc}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={9}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ paddingHorizontal: S(5), gap: GAP, paddingBottom: S(24) }}
        ListEmptyComponent={
          <View style={{ padding: S(8), alignItems: 'center', gap: S(2) }}>
            <T v="h2">{q ? 'No match' : mode === 'want' ? 'Nowhere yet' : 'No trips yet'}</T>
            <T v="label" style={{ textAlign: 'center' }}>{q ? 'Try a country, a code like JP, or a capital.' : 'Search for a country and tap it to log a trip.'}</T>
          </View>
        }
        renderItem={({ item: c, index }) => {
          const e = info[c.cc];
          return <Rise i={index} still={index > 14}><CountryCard c={c} w={cardW} year={e ? e.year : undefined} count={e?.n} latest={c.cc === order[0]} wanted={state.want.includes(c.cc)} onPress={() => nav.openCountry(c.cc)} /></Rise>;
        }}
      />
      {q ? null : (
        <View style={st.float} pointerEvents="box-none">
          <Segment value={mode} onChange={setMode} options={[{ id: 'been', label: 'Been' }, { id: 'want', label: 'Want' }]} style={st.floatSeg} />
        </View>
      )}
    </Screen>
  );
}

const st = themed(() => StyleSheet.create({
  searchRow: { paddingHorizontal: S(5), paddingBottom: S(4) },
  search: { flexDirection: 'row', alignItems: 'center', gap: S(2), backgroundColor: C.field, paddingHorizontal: S(3), height: 44 },
  input: { flex: 1, height: 44, color: C.text, fontFamily: F.body, fontSize: 16 },
  float: { position: 'absolute', left: 0, right: 0, bottom: S(4), alignItems: 'center' },
  floatSeg: { shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
}));
