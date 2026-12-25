import { useId } from 'react';
import Svg, { Defs, G, Line, LinearGradient, Polygon, Polyline, Rect, Stop } from 'react-native-svg';

import { C, mode } from './theme';

/**
 * Atlas mark: a white 16-cornered globe on a dark blue tile, with three meridians (left, middle, right)
 * and three latitude lines cut out. Same drawing as the app icon (brand/make_icons.py). No letters.
 * On the dark blue look the tile would sit blue on blue, so the globe stands on the screen itself, a little larger.
 */
const TILE = ['#2142A6', '#142D7A', '#0B1B4F'];
const ANG = Array.from({ length: 16 }, (_, k) => (k * 22.5 * Math.PI) / 180);
const R = 120;
const pts = (sx: number) => ANG.map((a) => `${(150 + R * sx * Math.cos(a)).toFixed(1)},${(150 + R * Math.sin(a)).toFixed(1)}`);
const GLOBE = pts(1).join(' ');
const MER = pts(50 / 118);
const MERIDIAN = [...MER, MER[0], MER[1]].join(' ');
const W = 11;

export function Logo({ size = 108 }: { size?: number; bare?: boolean }) {
  const id = `atlas${useId().replace(/:/g, '')}`;
  const onTile = mode() === 'white';
  const cut = onTile ? TILE[1] : C.bg;
  // Same scale as the icon: the 300 artboard drawn at 0.796 of the tile.
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" accessibilityLabel="Atlas logo">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={TILE[0]} />
          <Stop offset="0.5" stopColor={TILE[1]} />
          <Stop offset="1" stopColor={TILE[2]} />
        </LinearGradient>
      </Defs>
      {onTile ? <Rect width={300} height={300} fill={`url(#${id})`} /> : null}
      <G transform={`translate(150 150) scale(${onTile ? 0.796 : 1.1}) translate(-150 -150)`}>
        <Polygon points={GLOBE} fill="#FFFFFF" />
        <Polyline points={MERIDIAN} fill="none" stroke={cut} strokeWidth={W} strokeLinejoin="round" />
        <Line x1={150} y1={20} x2={150} y2={280} stroke={cut} strokeWidth={W} />
        {[91, 150, 209].map((y) => (
          <Line key={y} x1={20} y1={y} x2={280} y2={y} stroke={cut} strokeWidth={W} />
        ))}
      </G>
    </Svg>
  );
}
