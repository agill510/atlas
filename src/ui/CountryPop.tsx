import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { niceDay } from '../lib/dates';
import { byNewest, CONT_NAME, country, km, localTime } from '../lib/geo';
import { countryPhoto } from '../lib/photos';
import { ageLabel, pad2 } from '../lib/stats';
import { useStore } from '../lib/store';
import { flag } from './CountryCard';
import { Globe, zoomFor } from './Globe';
import { Btn, Dialog, Icon, T } from './kit';
import { Press, Rise, useLast } from './motion';
import { C, F, PHOTO, S, SCRIM, themed } from './theme';

/** The pop-up card for a country tapped on the globe: photo banner, flag and name, and your numbers for it. */
export function CountryPop({ cc, onClose, onOpen }: { cc: string | null; onClose: () => void; onOpen: (cc: string) => void }) {
  const last = useLast(cc);
  return (
    <Dialog open={!!cc} onClose={onClose}>
      {last ? <Card key={last} cc={last} onClose={onClose} onOpen={onOpen} /> : null}
    </Dialog>
  );
}

function Card({ cc, onClose, onOpen }: { cc: string; onClose: () => void; onOpen: (cc: string) => void }) {
  const { state, toggleWant } = useStore();
  const { width } = useWindowDimensions();
  const c = country(cc)!;
  const w = Math.min(width - S(8), 380);
  const bh = Math.round(w * 0.56);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    countryPhoto(c).then((u) => live && setPhoto(u));
    return () => {
      live = false;
    };
  }, [c]);

  const trips = useMemo(() => state.visits.filter((v) => v.cc === cc).sort(byNewest), [state.visits, cc]);
  const dated = trips.filter((v) => v.date && /^\d{4}/.test(v.date));
  const first = dated[dated.length - 1];
  const last = dated[0];
  const ages = [...new Set(dated.map((v) => ageLabel(state.born, v.date)).filter((a): a is string => a != null))].sort((a, b) => parseInt(a.replace('~', ''), 10) - parseInt(b.replace('~', ''), 10));
  const home = country(state.home);
  const lt = localTime(c.tz);
  const cities = [...new Set(trips.flatMap((v) => (v.cities ?? '').split(',').map((x) => x.trim()).filter(Boolean)))];
  const wanted = state.want.includes(cc);

  const cells: [string, string][] = trips.length
    ? [
        ['Visits', pad2(trips.length)],
        ['First', first ? niceDay(first.date).replace('Sometime in ', '') : '—'],
        ['Latest', last && last !== first ? niceDay(last.date).replace('Sometime in ', '') : first ? 'Same trip' : '—'],
        ['Your age', ages.length ? ages.join(', ') : state.born ? '—' : 'Add birthday'],
        ['From home', home && home.cc !== cc ? `${Math.round(km(home.ll, c.ll) * 0.621371).toLocaleString('en-US')} mi` : '—'],
        ['Local time', lt ? `${lt.h12} ${lt.ampm}` : '—'],
      ]
    : [
        ['Continent', CONT_NAME[c.k]],
        ['Capital', c.cap || '—'],
        ['From home', home && home.cc !== cc ? `${Math.round(km(home.ll, c.ll) * 0.621371).toLocaleString('en-US')} mi` : '—'],
        ['Local time', lt ? `${lt.h12} ${lt.ampm}` : '—'],
      ];

  return (
    <View>
      <View style={[st.card, { width: w }]}>
        <View style={{ width: w, height: bh, backgroundColor: C.surface2, overflow: 'hidden' }}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          ) : (
            <Globe width={w} height={bh} r={w * 0.3 * zoomFor(cc)} on={new Set(trips.length ? [cc] : [])} face={c.ll} spin={false} focus={cc} />
          )}
          <Svg width={w} height={bh} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <LinearGradient id="popg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={PHOTO.shade} stopOpacity={0.2} />
                <Stop offset="0.45" stopColor={PHOTO.shade} stopOpacity={0} />
                <Stop offset="1" stopColor={PHOTO.shade} stopOpacity={0.8} />
              </LinearGradient>
            </Defs>
            <Rect width={w} height={bh} fill="url(#popg)" />
          </Svg>
          <Press onPress={onClose} style={st.close} hitSlop={8} accessibilityLabel="Close" scale={0.88}>
            <Icon name="close" size={18} color={PHOTO.ink} />
          </Press>
          <View style={st.bannerText}>
            <Text style={{ fontSize: 22 }}>{flag(cc)}</Text>
            <Text style={st.name} numberOfLines={1}>{c.n}</Text>
            <Text style={st.sub}>{trips.length ? `${CONT_NAME[c.k]}  ·  ${cc}` : 'Not on your map yet'}</Text>
          </View>
        </View>

        <View style={st.grid}>
          {cells.map(([label, value], i) => (
            <Rise key={label} i={i + 2} style={[st.cell, i % 2 === 0 && st.cellLeft, i < cells.length - 2 && st.cellTop]}>
              <T v="tag">{label}</T>
              <T v="h3" numberOfLines={1}>{value}</T>
            </Rise>
          ))}
        </View>
        {cities.length ? <T v="small" style={{ paddingHorizontal: S(4), paddingTop: S(3) }} numberOfLines={2}>{cities.slice(0, 6).join(', ')}</T> : null}

        <View style={{ flexDirection: 'row', gap: S(2), padding: S(4) }}>
          {trips.length ? null : <Btn label={wanted ? 'On your list' : 'Want to go'} kind="ghost" small onPress={() => toggleWant(cc)} style={{ flex: 1 }} />}
          <Btn label={trips.length ? 'Open' : 'Log a trip'} small icon={trips.length ? 'arrow-forward' : 'add'} onPress={() => { onClose(); onOpen(cc); }} style={{ flex: 1 }} />
        </View>
      </View>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: SCRIM },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: S(4) },
  card: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
  close: { position: 'absolute', top: S(3), right: S(3), width: 32, height: 32, backgroundColor: PHOTO.text, alignItems: 'center', justifyContent: 'center' },
  bannerText: { position: 'absolute', left: S(4), right: S(4), bottom: S(3), gap: 2 },
  name: { fontFamily: F.body, fontSize: 20, lineHeight: 28, color: PHOTO.text },
  sub: { fontFamily: F.body, fontSize: 10.5, color: PHOTO.soft },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '50%', paddingHorizontal: S(4), paddingVertical: S(3), gap: 4, borderBottomWidth: 1, borderBottomColor: C.line },
  cellLeft: { borderRightWidth: 1, borderRightColor: C.line },
  cellTop: {},
}));
