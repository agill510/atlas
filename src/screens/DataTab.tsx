import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { BY_CC, CONTINENTS } from '../lib/geo';
import { useNav } from '../lib/nav';
import { pad2, worldStats } from '../lib/stats';
import { useStore } from '../lib/store';
import { Header } from '../ui/Header';
import { Screen, T } from '../ui/kit';
import { Rise } from '../ui/motion';
import { C, F, S, themed } from '../ui/theme';

export default function DataTab() {
  const { state } = useStore();
  const nav = useNav();
  const { width } = useWindowDimensions();
  const s = useMemo(() => worldStats(state), [state]);

  return (
    <Screen head={<Header />}>
      <View style={st.block}>
        {CONTINENTS.map((c, ci) => {
          const n = s.perCont[c.k];
          const tot = s.contTotal[c.k];
          const cells = 24;
          const lit = n ? Math.max(1, Math.round((n / tot) * cells)) : 0;
          return (
            <View key={c.k} style={{ gap: 8 }}>
              <View style={st.between}>
                <T v="body">{c.name}</T>
                <T v="tag" color={n ? C.text : C.muted}>{pad2(n)} / {tot}</T>
              </View>
              <View style={{ flexDirection: 'row', gap: 2 }}>
                {Array.from({ length: cells }, (_, j) => (
                  <View key={j} style={{ flex: 1, height: 8, backgroundColor: C.surface2 }}>
                    {j < lit ? <Rise i={j + ci * 2} fade style={{ flex: 1, backgroundColor: C.text }} /> : null}
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </View>

      {s.recent.length ? <Dial codes={s.recent.slice(0, 5)} width={width} onOpen={nav.openCountry} /> : null}
    </Screen>
  );
}

/** The reference's world-clock dial: recent countries around an arc, the latest one at the top. */
function Dial({ codes, width, onOpen }: { codes: string[]; width: number; onOpen: (cc: string) => void }) {
  const h = 190;
  const cx = width / 2;
  const r = width * 0.62;
  const cy = h + r - 130;
  const ang = (i: number) => -90 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 16;
  const pt = (a: number, rr: number) => ({ x: cx + rr * Math.cos((a * Math.PI) / 180), y: cy + rr * Math.sin((a * Math.PI) / 180) });
  const a0 = pt(-160, r), a1 = pt(-20, r);
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: C.line, overflow: 'hidden' }}>
      <Svg width={width} height={h}>
        <Path d={`M${a0.x},${a0.y} A${r},${r} 0 0 1 ${a1.x},${a1.y}`} stroke={C.text} strokeWidth={1.2} strokeDasharray="1.5 6" fill="none" strokeLinecap="round" />
        <Line x1={cx} y1={cy - r + 10} x2={cx} y2={h} stroke={C.text} strokeWidth={1.2} />
        {codes.map((cc, i) => {
          const a = ang(i);
          if (i === 0)
            return (
              <G key={cc} onPress={() => onOpen(cc)}>
                <SvgText x={cx} y={cy - r - 14} textAnchor="middle" fontFamily={F.body} fontSize={24} fill={C.text}>{cc}</SvgText>
                <Circle cx={cx + 30} cy={cy - r - 34} r={4.5} fill={C.volt} />
              </G>
            );
          const lp = pt(a, r + 20), t0 = pt(a, r - 6), t1 = pt(a, r + 6), d = pt(a + 4, r + 4);
          return (
            <G key={cc} onPress={() => onOpen(cc)}>
              <Line x1={t0.x} y1={t0.y} x2={t1.x} y2={t1.y} stroke={C.text} strokeWidth={1.2} />
              <Circle cx={d.x} cy={d.y} r={3.5} fill={C.faint} />
              <SvgText x={lp.x} y={lp.y} textAnchor="middle" fontFamily={F.body} fontSize={12} fill={C.text} rotation={a + 90} origin={`${lp.x}, ${lp.y}`}>{BY_CC[cc]?.n.toUpperCase().slice(0, 9)}</SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  block: { paddingHorizontal: S(5), paddingBottom: S(6), gap: S(5) },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
}));
