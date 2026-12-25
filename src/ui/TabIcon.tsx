import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';

export type TabIconName = 'map' | 'list' | 'data' | 'you';

/** Geometric tab icons on a 24 grid: square ends, one stroke weight, filled when selected. */
export function TabIcon({ name, color, cut, on, size = 22 }: { name: TabIconName; color: string; cut: string; on: boolean; size?: number }) {
  const s = { stroke: color, strokeWidth: 1.6, fill: 'none' as const };
  const fill = on ? color : 'none';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'map' ? (
        <>
          <Circle cx={12} cy={12} r={9} {...s} fill={fill} />
          <Ellipse cx={12} cy={12} rx={3.8} ry={on ? 8.2 : 9} {...s} stroke={on ? cut : color} />
          <Line x1={on ? 3.8 : 3} y1={12} x2={on ? 20.2 : 21} y2={12} {...s} stroke={on ? cut : color} />
        </>
      ) : name === 'list' ? (
        <>
          {[4, 13.5].map((x) => [3, 13].map((y) => <Rect key={`${x}-${y}`} x={x} y={y} width={6.5} height={8} {...s} fill={fill} />))}
        </>
      ) : name === 'data' ? (
        <>
          <Rect x={4} y={12} width={3.4} height={8} {...s} fill={fill} />
          <Rect x={10.3} y={6} width={3.4} height={14} {...s} fill={fill} />
          <Rect x={16.6} y={9} width={3.4} height={11} {...s} fill={fill} />
        </>
      ) : (
        <>
          <Circle cx={12} cy={8} r={4} {...s} fill={fill} />
          <Path d="M4 21 C4 16.5 7.6 14 12 14 C16.4 14 20 16.5 20 21 Z" {...s} fill={fill} />
        </>
      )}
    </Svg>
  );
}
