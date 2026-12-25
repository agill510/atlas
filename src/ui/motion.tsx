import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, type GestureResponderEvent, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import type React from 'react';

/**
 * Atlas motion kit (shared with Lineup and Stub). One feel everywhere: quick springs that settle without wobble,
 * soft fades, and things that grow from where you touched them.
 */
export const SPRING = { damping: 22, stiffness: 260, mass: 0.9 };
export const SOFT = { damping: 26, stiffness: 180, mass: 1 };
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** Shared enter/exit presets. */
export const enterUp = (i = 0) => FadeInDown.duration(380).delay(Math.min(i, 12) * 35).easing(EASE).withInitialValues({ transform: [{ translateY: 14 }] });
export const enterFade = (d = 220) => FadeIn.duration(d).easing(EASE);
export const exitFade = (d = 160) => FadeOut.duration(d);
export const layout = LinearTransition.springify().damping(24).stiffness(220);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressStyle = StyleProp<ViewStyle> | ((s: { pressed: boolean }) => StyleProp<ViewStyle>);
type PressProps = Omit<PressableProps, 'style'> & { style?: PressStyle; /** How far it shrinks while held. 1 turns it off. */ scale?: number; children?: ReactNode };

/** A Pressable that sinks a little under your finger and springs back. Drop-in for Pressable. */
export function Press({ style, scale = 0.96, onPressIn, onPressOut, children, ...rest }: PressProps) {
  const [pressed, setPressed] = useState(false);
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const resolved = typeof style === 'function' ? style({ pressed }) : style;
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        setPressed(true);
        if (scale !== 1) s.set(withSpring(scale, SPRING));
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setPressed(false);
        if (scale !== 1) s.set(withSpring(1, SPRING));
        onPressOut?.(e);
      }}
      style={scale === 1 ? resolved : [resolved, anim]}>
      {children}
    </AnimatedPressable>
  );
}

/**
 * Keeps something mounted while it animates out.
 * Returns whether to render it, and a 0→1 progress value that springs open and eases shut.
 */
export function usePresence(open: boolean, outMs = 240): [boolean, SharedValue<number>] {
  const p = useSharedValue(0);
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) {
      p.value = withSpring(1, SOFT);
      return;
    }
    p.value = withTiming(0, { duration: outMs, easing: Easing.in(Easing.cubic) });
    const t = setTimeout(() => setMounted(false), outMs + 20);
    return () => clearTimeout(t);
  }, [open, outMs, p]);
  return [mounted || open, p];
}

/** Rotates a chevron between closed (0°) and open (180°). */
export function Turn({ open, children }: { open: boolean; children: ReactNode }) {
  const r = useSharedValue(open ? 1 : 0);
  useEffect(() => {
    r.value = withSpring(open ? 1 : 0, SPRING);
  }, [open, r]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 180}deg` }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Gives a quick pop (scale up and settle) whenever `on` changes to something truthy, e.g. a tab being picked. */
export function Pop({ on, children, style }: { on: unknown; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!on) return;
    s.value = 0.7;
    s.value = withSpring(1, { damping: 9, stiffness: 320 });
  }, [on, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={[style, st]}>{children}</Animated.View>;
}

/** A bar that grows to its size from zero when it appears and glides when the value changes. */
export function Grow({ value, axis = 'height', style, delay = 0 }: { value: number; axis?: 'height' | 'width'; style?: StyleProp<ViewStyle>; delay?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    const t = setTimeout(() => {
      v.value = withTiming(value, { duration: 650, easing: EASE });
    }, delay);
    return () => clearTimeout(t);
  }, [value, delay, v]);
  const st = useAnimatedStyle(() => (axis === 'height' ? { height: v.value } : { width: `${v.value}%` }));
  return <Animated.View style={[style, st]} />;
}

export { Animated };

type RiseProps = React.ComponentProps<typeof Animated.View> & { /** Stagger position. */ i?: number; /** Fade only, no upward drift. */ fade?: boolean; /** Already in place: no animation (for items below the fold). */ still?: boolean };

/**
 * Fades (and drifts up) into place when it mounts. Unlike Reanimated's `entering` presets, the first frame is
 * already invisible, so nothing flashes at full size before the animation starts on web.
 */
export function Rise({ i = 0, fade, still, style, ...rest }: RiseProps) {
  const v = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    v.value = withDelay(Math.min(i, 12) * 35, withTiming(1, { duration: fade ? 240 : 380, easing: EASE }));
  }, [i, fade, still, v]);
  const st = useAnimatedStyle(() => ({ opacity: v.value, transform: fade ? [] : [{ translateY: (1 - v.value) * 14 }] }));
  return <Animated.View {...rest} style={[style, st]} />;
}

/** Expands to its content's height when open and collapses to nothing when shut, fading as it goes. */
export function Reveal({ open, children, style }: { open: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [h, setH] = useState(0);
  const [mounted, p] = usePresence(open, 260);
  const st = useAnimatedStyle(() => ({ height: h ? h * p.value : undefined, opacity: p.value, overflow: 'hidden' as const }));
  if (!mounted) return null;
  return (
    <Animated.View style={[style, st]}>
      <Animated.View style={{ position: h ? 'absolute' : 'relative', left: 0, right: 0, top: 0 }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/** Slides its content in from the side it came from whenever `k` changes (tabs, wizard steps). */
export function Slide({ k, dir, children, style }: { k: string | number; dir: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    v.value = 0;
    v.value = withTiming(1, { duration: 340, easing: EASE });
  }, [k, v]);
  const st = useAnimatedStyle(() => ({ opacity: 0.2 + 0.8 * v.value, transform: [{ translateX: (1 - v.value) * 28 * dir }] }));
  return <Animated.View style={[{ flex: 1 }, style, st]}>{children}</Animated.View>;
}

/** Holds on to the last non-null value so a closing sheet keeps its content while it animates out. */
export function useLast<V>(v: V | null): V | null {
  const [last, setLast] = useState<V | null>(v);
  if (v != null && v !== last) setLast(v);
  return v ?? last;
}
