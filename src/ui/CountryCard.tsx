import { Image } from 'expo-image';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Country } from '../lib/geo';
import { countryPhoto } from '../lib/photos';
import { Globe, zoomFor } from './Globe';
import { Press } from './motion';
import { C, F, PHOTO, S, themed } from './theme';

export const flag = (cc: string) => String.fromCodePoint(...[...cc.toUpperCase()].map((ch) => 127397 + ch.charCodeAt(0)));

/**
 * A 2:3 card: a photo of its best-known landmark (Wikipedia) or, until one loads, a close-up globe of it,
 * a smooth dark gradient, the flag in the top corner, and the name and year at the bottom.
 */
export const CountryCard = memo(function CountryCard({ c, w, year, count, latest, wanted, onPress }: { c: Country; w: number; year?: string | null; count?: number; latest?: boolean; wanted?: boolean; onPress: () => void }) {
  const h = Math.round(w * 1.5);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    countryPhoto(c).then((u) => live && setPhoto(u));
    return () => {
      live = false;
    };
  }, [c]);
  const lit = new Set(year !== undefined ? [c.cc] : []);
  return (
    <Press onPress={onPress} scale={0.95} style={({ pressed }) => [{ width: w, height: h, backgroundColor: C.surface2, overflow: 'hidden' }, pressed && { opacity: 0.85 }]} accessibilityLabel={c.n}>
      {photo ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      ) : (
        <Globe width={w} height={h} r={w * 0.62 * zoomFor(c.cc) * 0.55} cy={h * 0.42} on={lit} face={c.ll} spin={false} focus={c.cc} />
      )}
      <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`g${c.cc}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={PHOTO.shade} stopOpacity={0.25} />
            <Stop offset="0.35" stopColor={PHOTO.shade} stopOpacity={0} />
            <Stop offset="0.55" stopColor={PHOTO.shade} stopOpacity={0.15} />
            <Stop offset="1" stopColor={PHOTO.shade} stopOpacity={0.85} />
          </LinearGradient>
        </Defs>
        <Rect width={w} height={h} fill={`url(#g${c.cc})`} />
      </Svg>
      <View style={st.top}>
        <Text style={st.flag}>{flag(c.cc)}</Text>
        {latest ? <View style={[st.dot, { backgroundColor: C.volt }]} /> : wanted ? <View style={[st.dot, { backgroundColor: PHOTO.text }]} /> : null}
      </View>
      <View style={st.bottom}>
        <Text style={st.name} numberOfLines={2}>{c.n}</Text>
        {year !== undefined ? <Text style={st.year}>{year ?? '— —'}{count && count > 1 ? `  ×${count}` : ''}</Text> : null}
      </View>
    </Press>
  );
});

const st = themed(() => StyleSheet.create({
  top: { position: 'absolute', top: S(2), left: S(2), right: S(2), flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  flag: { fontSize: 18, lineHeight: 22 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 4 },
  bottom: { position: 'absolute', left: S(2), right: S(2), bottom: S(2), gap: 3 },
  name: { fontFamily: F.body, fontSize: 10.5, lineHeight: 14, color: PHOTO.text },
  year: { fontFamily: F.body, fontSize: 9.5, color: PHOTO.soft },
}));
