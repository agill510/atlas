import { geoArea, geoBounds, geoCentroid, geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { memo, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { PanResponder, View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import { COUNTRIES } from '../lib/geo';
import { shapes } from '../lib/shapes';
import { Icon } from './kit';
import { Press } from './motion';
import { C, F, S } from './theme';

const GRAT = geoGraticule10();

type Props = {
  width: number;
  height: number;
  /** Globe radius in px. */
  r: number;
  /** Globe centre, defaults to the middle of the box. */
  cx?: number;
  cy?: number;
  /** Countries filled in the text colour (white on dark blue). */
  on: Set<string>;
  /** The latest-place marker. */
  marker?: string | null;
  /** Country to face at the start: [lat, lon]. */
  face: [number, number];
  /** Drag to spin. */
  spin?: boolean;
  /** Draw this country's outline a little heavier (country page). */
  focus?: string | null;
  /** Pinch and the + / − buttons zoom in. */
  zoomable?: boolean;
  /** A tap on a country. */
  onPick?: (cc: string) => void;
  /** Write the names of the filled countries on the map. */
  labels?: boolean;
};

/**
 * A solid orthographic globe: blue sphere with soft shading, lighter blue land, visited countries in white,
 * one bright blue marker. Drag to turn it.
 */
// The gesture handlers read refs and the clock; the compiler can't tell PanResponder only calls them on touches.
/* eslint-disable react-hooks/refs, react-hooks/purity */
export const Globe = memo(function Globe({ width, height, r: r0, cx = width / 2, cy = height / 2, on, marker, face, spin = true, focus, zoomable, onPick, labels }: Props) {
  const [rot, setRot] = useState<[number, number]>([-face[1], -Math.max(-60, Math.min(60, face[0]))]);
  const [zoom, setZoom] = useState(1);
  const r = r0 * zoom;
  const start = useRef(rot);
  const rotRef = useRef(rot);
  rotRef.current = rot;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const t0 = useRef(0);
  const projRef = useRef<ReturnType<typeof geoOrthographic> | null>(null);
  const anim = useRef(0);
  useEffect(() => () => cancelAnimationFrame(anim.current), []);
  /** Glide the zoom to a new level (ease-out, about 0.45 s), starting from wherever it is now. */
  const zoomTo = (target: number) => {
    cancelAnimationFrame(anim.current);
    const from = zoomRef.current;
    const t0 = Date.now();
    const step = () => {
      const t = Math.min(1, (Date.now() - t0) / 450);
      const e = 1 - Math.pow(1 - t, 3);
      // Interpolate in log space so zooming in and out feel equally even.
      setZoom(Math.exp(Math.log(from) + (Math.log(target) - Math.log(from)) * e));
      if (t < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };

  const dist = (t: readonly { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => spin || !!onPick,
        onMoveShouldSetPanResponder: (_, g) => spin && Math.abs(g.dx) + Math.abs(g.dy) > 4,
        onPanResponderGrant: () => {
          cancelAnimationFrame(anim.current);
          start.current = rotRef.current;
          pinch.current = null;
          t0.current = Date.now();
        },
        onPanResponderMove: (e, g) => {
          const touches = e.nativeEvent.touches;
          if (zoomable && touches && touches.length >= 2) {
            const d = dist(touches);
            if (!pinch.current) pinch.current = { d, z: zoomRef.current };
            else setZoom(Math.max(1, Math.min(8, pinch.current.z * (d / pinch.current.d))));
            return;
          }
          if (!spin || pinch.current) return;
          const k = 90 / (r0 * zoomRef.current);
          setRot([start.current[0] + g.dx * k, Math.max(-80, Math.min(80, start.current[1] - g.dy * k))]);
        },
        onPanResponderRelease: (e, g) => {
          if (!onPick || pinch.current || Math.abs(g.dx) + Math.abs(g.dy) > 6 || Date.now() - t0.current > 400) return;
          const p = projRef.current?.invert?.([e.nativeEvent.locationX, e.nativeEvent.locationY]);
          if (!p || geoDistance(p, [-rotRef.current[0], -rotRef.current[1]]) > Math.PI / 2) return;
          const hit = shapes().find((f) => f.id && geoContains(f, p));
          if (hit) onPick(hit.id);
          else {
            // Tiny countries: the nearest centre within ~1.5°.
            const near = COUNTRIES.map((c) => ({ c, d: geoDistance([c.ll[1], c.ll[0]], p) })).sort((a, b) => a.d - b.d)[0];
            if (near && near.d < 0.026) onPick(near.c.cc);
          }
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [spin, r0, zoomable, onPick]
  );

  const proj = geoOrthographic().scale(r).translate([cx, cy]).rotate([rot[0], rot[1], 0]).clipAngle(90).precision(0.6);
  projRef.current = proj;
  const path = geoPath(proj);
  const centre: [number, number] = [-rot[0], -rot[1]];
  const all = shapes();
  const m = marker ? COUNTRIES.find((c) => c.cc === marker) : undefined;
  const mVisible = m && geoDistance([m.ll[1], m.ll[0]], centre) < Math.PI / 2 - 0.05;
  const mp = m && mVisible ? proj([m.ll[1], m.ll[0]]) : null;
  // Tiny visited countries get a dot so they still show.
  const tiny = COUNTRIES.filter((c) => on.has(c.cc) && c.a < 2000 && geoDistance([c.ll[1], c.ll[0]], centre) < Math.PI / 2 - 0.05);

  return (
    <View style={{ width, height, overflow: 'hidden' }} {...pan.panHandlers}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="sea" cx="38%" cy="32%" r="75%">
            <Stop offset="0" stopColor={C.sea0} />
            <Stop offset="0.7" stopColor={C.sea1} />
            <Stop offset="1" stopColor={C.sea2} />
          </RadialGradient>
          <RadialGradient id="shade" cx="38%" cy="32%" r="72%">
            <Stop offset="0.55" stopColor={C.shade} stopOpacity={0} />
            <Stop offset="1" stopColor={C.shade} stopOpacity={C.shadeOp} />
          </RadialGradient>
        </Defs>
        <Circle cx={cx} cy={cy} r={r} fill="url(#sea)" />
        <Path d={path(GRAT) ?? ''} stroke={C.text} strokeOpacity={0.07} strokeWidth={0.7} fill="none" />
        <G>
          {all.map((f, i) => {
            const d = path(f);
            if (!d) return null;
            const lit = f.id && on.has(f.id);
            return <Path key={i} d={d} fill={lit ? C.text : C.land} stroke={lit ? C.text : C.border} strokeWidth={f.id && f.id === focus ? 1.4 : 0.5} />;
          })}
        </G>
        {tiny.map((c) => {
          const p = proj([c.ll[1], c.ll[0]]);
          return p ? <Circle key={c.cc} cx={p[0]} cy={p[1]} r={2.6} fill={C.text} /> : null;
        })}
        <Circle cx={cx} cy={cy} r={r} fill="url(#shade)" />
        {labels ? <Labels proj={proj} path={path} on={on} centre={centre} cx={cx} cy={cy} r={r} width={width} height={height} /> : null}
        {mp ? (
          <G>
            <Circle cx={mp[0]} cy={mp[1]} r={Math.min(22, Math.max(14, r * 0.09))} fill={C.volt} opacity={0.22} />
            <Circle cx={mp[0]} cy={mp[1]} r={Math.min(7, Math.max(5, r * 0.032))} fill={C.volt} />
            <Circle cx={mp[0]} cy={mp[1]} r={Math.min(2.6, Math.max(2.2, r * 0.012))} fill={C.text} />
          </G>
        ) : null}
      </Svg>
      {zoomable ? (
        <View style={{ position: 'absolute', right: S(5), bottom: S(2), gap: 2 }}>
          <Press scale={0.86} onPress={() => zoomTo(Math.min(8, zoom * 1.7))} style={[zb, { backgroundColor: C.field }, zoom >= 7.99 && { opacity: 0.4 }]} disabled={zoom >= 7.99} accessibilityLabel="Zoom in"><Icon name="add" size={18} /></Press>
          <Press scale={0.86} onPress={() => zoomTo(Math.max(1, zoom / 1.7))} style={[zb, { backgroundColor: C.field }, zoom <= 1.001 && { opacity: 0.4 }]} disabled={zoom <= 1.001} accessibilityLabel="Zoom out"><Icon name="remove" size={18} /></Press>
        </View>
      ) : null}
    </View>
  );
});

/* eslint-enable react-hooks/refs, react-hooks/purity */

const zb = { width: 36, height: 36, alignItems: 'center' as const, justifyContent: 'center' as const };

/** How far to zoom in so a country fills the frame (1 = whole globe). */
export function zoomFor(cc: string) {
  const f = shapes().find((s) => s.id === cc);
  if (!f) return 6;
  // Frame the biggest piece (mainland France, not French Guiana; the Netherlands, not its Caribbean islands).
  let part: GeoPermissibleObjects = f;
  if (f.geometry.type === 'MultiPolygon') {
    const polys = f.geometry.coordinates.map((c) => ({ type: 'Polygon' as const, coordinates: c }));
    part = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
  }
  const [[x0, y0], [x1, y1]] = geoBounds(part);
  const span = Math.max(Math.abs(y1 - y0), Math.abs(((x1 - x0 + 360) % 360) * Math.cos((((y0 + y1) / 2) * Math.PI) / 180)));
  return Math.max(1.3, Math.min(9, 55 / Math.max(span, 1)));
}

/** The biggest piece of a country (so labels sit on mainland France, not French Guiana) and its centre. */
const MAIN = new Map<string, { part: GeoPermissibleObjects; c: [number, number] }>();
function mainPart(cc: string) {
  let m = MAIN.get(cc);
  if (m) return m;
  const f = shapes().find((x) => x.id === cc);
  if (!f) {
    const c = COUNTRIES.find((x) => x.cc === cc);
    if (!c) return null;
    m = { part: { type: 'Point', coordinates: [c.ll[1], c.ll[0]] }, c: [c.ll[1], c.ll[0]] };
  } else {
    let part: GeoPermissibleObjects = f;
    if (f.geometry.type === 'MultiPolygon') {
      const polys = f.geometry.coordinates.map((co) => ({ type: 'Polygon' as const, coordinates: co }));
      part = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
    }
    m = { part, c: geoCentroid(part) as [number, number] };
  }
  MAIN.set(cc, m);
  return m;
}

type Rect = [number, number, number, number];
const hits = (a: Rect, b: Rect) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/**
 * Names on the visited countries: inside the shape when the name fits, otherwise on a short leader line pointing
 * out from the globe's centre. Labels that would overlap one another are left off (zoom in to see them).
 */
function Labels({ proj, path, on, centre, cx, cy, r, width, height }: { proj: ReturnType<typeof geoOrthographic>; path: ReturnType<typeof geoPath>; on: Set<string>; centre: [number, number]; cx: number; cy: number; r: number; width: number; height: number }) {
  const fs = 8;
  const tw = (s: string) => s.length * fs * 0.86;
  const taken: Rect[] = [];
  const free = (b: Rect) => b[0] > 2 && b[1] > 2 && b[2] < width - 2 && b[3] < height - 2 && !taken.some((t) => hits(t, b));
  const items = [...on]
    .map((cc) => ({ cc, m: mainPart(cc), c: COUNTRIES.find((x) => x.cc === cc) }))
    .filter((x) => x.m && x.c && geoDistance(x.m.c, centre) < Math.PI / 2 - 0.12)
    .map((x) => {
      const b = path.bounds(x.m!.part);
      return { ...x, name: x.c!.n.length > 16 && x.c!.n.includes(' ') ? x.c!.n.split(' ').slice(0, 2).join(' ') : x.c!.n, b, area: (b[1][0] - b[0][0]) * (b[1][1] - b[0][1]) };
    })
    .sort((a, b) => b.area - a.area);
  const out: ReactElement[] = [];
  const leaders: typeof items = [];
  for (const it of items) {
    const p = proj(it.m!.c);
    if (!p) continue;
    const w = tw(it.name);
    const bw = it.b[1][0] - it.b[0][0], bh = it.b[1][1] - it.b[0][1];
    const box: Rect = [p[0] - w / 2 - 2, p[1] - fs / 2 - 2, p[0] + w / 2 + 2, p[1] + fs / 2 + 2];
    // Inside only if the whole name sits on the country's facing side: test its corners against the shape.
    const inside =
      w + 8 < bw &&
      fs + 6 < bh &&
      geoDistance(it.m!.c, centre) < Math.PI / 2 - 0.35 &&
      [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]], [p[0], box[1]], [p[0], box[3]]].every((q) => {
        const g = proj.invert?.(q as [number, number]);
        return !!g && geoContains(it.m!.part, g);
      });
    if (inside && free(box)) {
      taken.push(box);
      out.push(<SvgText key={it.cc} x={p[0]} y={p[1] + fs * 0.36} textAnchor="middle" fontFamily={F.body} fontSize={fs} fill={C.bg}>{it.name}</SvgText>);
    } else leaders.push(it);
  }
  // Keep labels off the leader dots.
  for (const it of leaders) {
    const p = proj(it.m!.c);
    if (p) taken.push([p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3]);
  }
  for (const it of leaders) {
    const p = proj(it.m!.c);
    if (!p) continue;
    let dx = p[0] - cx, dy = p[1] - cy;
    const d = Math.hypot(dx, dy);
    if (d < r * 0.08) {
      dx = 1;
      dy = -1;
    }
    const n = Math.hypot(dx, dy);
    dx /= n;
    dy /= n;
    const half = Math.hypot(it.b[1][0] - it.b[0][0], it.b[1][1] - it.b[0][1]) / 2;
    const w = tw(it.name);
    let placed = false;
    for (const len of [half + 14, half + 26, half + 40]) {
      const ex = p[0] + dx * len, ey = p[1] + dy * len;
      const right = dx >= 0;
      const tx = ex + (right ? 10 : -10);
      const box: Rect = right ? [tx - 1, ey - fs / 2 - 2, tx + w + 2, ey + fs / 2 + 2] : [tx - w - 2, ey - fs / 2 - 2, tx + 1, ey + fs / 2 + 2];
      if (!free(box)) continue;
      taken.push(box);
      out.push(
        <G key={it.cc}>
          <Line x1={p[0]} y1={p[1]} x2={ex} y2={ey} stroke={C.text} strokeWidth={0.8} />
          <Line x1={ex} y1={ey} x2={ex + (right ? 7 : -7)} y2={ey} stroke={C.text} strokeWidth={0.8} />
          <Circle cx={p[0]} cy={p[1]} r={2} fill={C.text} stroke={C.bg} strokeWidth={0.8} />
          <SvgText x={tx} y={ey + fs * 0.36} textAnchor={right ? 'start' : 'end'} fontFamily={F.body} fontSize={fs} fill={C.bg} stroke={C.bg} strokeWidth={3} strokeLinejoin="round">{it.name}</SvgText>
          <SvgText x={tx} y={ey + fs * 0.36} textAnchor={right ? 'start' : 'end'} fontFamily={F.body} fontSize={fs} fill={C.text}>{it.name}</SvgText>
        </G>
      );
      placed = true;
      break;
    }
    if (!placed) continue;
  }
  return <G pointerEvents="none">{out}</G>;
}
