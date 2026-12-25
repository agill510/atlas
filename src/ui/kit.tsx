import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WEB_APP } from '../lib/env';
import { Animated, Press, SPRING, usePresence } from './motion';
import { C, F, S, SCRIM, themed } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = ({ name, size = 20, color = C.text }: { name: IconName; size?: number; color?: string }) => <Ionicons name={name} size={size} color={color} />;

type TProps = TextProps & { v?: 'h1' | 'h2' | 'h3' | 'num' | 'body' | 'label' | 'small' | 'tag'; color?: string };
export function T({ v = 'body', color, style, ...rest }: TProps) {
  return <Text {...rest} style={[t[v], color ? { color } : null, style]} />;
}

const t = themed(() => StyleSheet.create({
  h1: { fontFamily: F.displayMed, fontSize: 22, lineHeight: 30, color: C.text },
  h2: { fontFamily: F.displayMed, fontSize: 17, lineHeight: 24, color: C.text },
  h3: { fontFamily: F.bodyMed, fontSize: 14, lineHeight: 20, color: C.text },
  num: { fontFamily: F.display, fontSize: 34, lineHeight: 40, color: C.text },
  body: { fontFamily: F.body, fontSize: 13.5, lineHeight: 20, color: C.text },
  label: { fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted },
  small: { fontFamily: F.body, fontSize: 11, lineHeight: 16, color: C.muted },
  /** Thin technical label: "UTC-8", "EU · FR", "cty". */
  tag: { fontFamily: F.body, fontSize: 10.5, lineHeight: 14, color: C.muted },
}));

/** Huge numerals (the reference's segmented clock digits). */
export function Big({ children, size = 64, color = C.text, style }: { children: ReactNode; size?: number; color?: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={[{ fontFamily: F.display, fontSize: size, lineHeight: size * 1.15, color, letterSpacing: -size * 0.03, includeFontPadding: false }, style]} numberOfLines={1}>
      {children}
    </Text>
  );
}

/** A full-width panel row with a hairline under it. */
export function Row({ children, style, onPress, last }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; last?: boolean }) {
  const body = <View style={[k.row, last && { borderBottomWidth: 0 }, style]}>{children}</View>;
  if (!onPress) return body;
  return (
    <Press onPress={onPress} scale={0.985} style={({ pressed }) => pressed && { backgroundColor: C.surface2 }}>
      {body}
    </Press>
  );
}

/** A padded block (a section in a tab), hairline under it. */
export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  return <Row style={[{ flexDirection: 'column', alignItems: 'stretch', paddingVertical: S(5) }, style]} onPress={onPress}>{children}</Row>;
}

/** Section kicker: "01 — CONTINENTS". */
export function Kicker({ n, children, right }: { n?: string; children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <T v="tag">{n ? `${n}  /  ` : ''}{children.toUpperCase()}</T>
      {right}
    </View>
  );
}

type BtnProps = { label: string; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger' | 'quiet'; icon?: IconName; style?: StyleProp<ViewStyle>; disabled?: boolean; small?: boolean };
export function Btn({ label, onPress, kind = 'primary', icon, style, disabled, small }: BtnProps) {
  const fg = kind === 'primary' ? C.onInk : kind === 'danger' ? C.danger : kind === 'quiet' ? C.muted : C.text;
  return (
    <Press
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      scale={0.95}
      style={({ pressed }) => [
        k.btn,
        small && k.btnSmall,
        kind === 'primary' && { backgroundColor: C.ink },
        kind === 'ghost' && { backgroundColor: C.field, borderWidth: 1, borderColor: C.line },
        kind === 'danger' && { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.danger },
        kind === 'quiet' && { backgroundColor: 'transparent' },
        (pressed || disabled) && { opacity: disabled ? 0.35 : 0.8 },
        style,
      ]}>
      {icon ? <Icon name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Text style={[k.btnText, small && { fontSize: 11 }, { color: fg }]}>{label}</Text>
    </Press>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} style={[k.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]} accessibilityState={{ selected: !!on }}>
      <Text style={[k.chipText, on && { color: C.onInk }]}>{label}</Text>
    </Press>
  );
}

/** Boxed segmented control, like the reference's 12h | 24h. The solid block slides to the picked option. */
export function Segment<V extends string>({ value, options, onChange, style }: { value: V; options: { id: V; label: string }[]; onChange: (v: V) => void; style?: StyleProp<ViewStyle> }) {
  const [boxes, setBoxes] = useState<Record<string, { x: number; w: number }>>({});
  const x = useSharedValue(-1);
  const w = useSharedValue(0);
  const b = boxes[value];
  const placed = useRef(false);
  useEffect(() => {
    if (!b) return;
    if (!placed.current) {
      placed.current = true;
      x.value = b.x;
      w.value = b.w;
    } else {
      x.value = withSpring(b.x, SPRING);
      w.value = withSpring(b.w, SPRING);
    }
  }, [b, x, w]);
  const thumb = useAnimatedStyle(() => ({ opacity: x.value < 0 ? 0 : 1, transform: [{ translateX: Math.max(0, x.value) }], width: w.value }));
  return (
    <View style={[seg.wrap, style]}>
      <Animated.View style={[seg.thumb, thumb]} pointerEvents="none" />
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Press
            key={o.id}
            scale={0.92}
            onLayout={(e) => {
              const { x: ox, width } = e.nativeEvent.layout;
              setBoxes((m) => (m[o.id]?.x === ox && m[o.id]?.w === width ? m : { ...m, [o.id]: { x: ox, w: width } }));
            }}
            onPress={() => onChange(o.id)}
            style={[seg.item, on && !b && seg.on]}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}>
            <Text style={[seg.text, on && { color: C.onInk }]}>{o.label}</Text>
          </Press>
        );
      })}
    </View>
  );
}

const seg = themed(() => StyleSheet.create({
  wrap: { flexDirection: 'row', backgroundColor: C.field, padding: 3 },
  item: { minWidth: 46, height: 30, paddingHorizontal: S(2), alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: C.ink },
  thumb: { position: 'absolute', top: 3, bottom: 3, left: 0, backgroundColor: C.ink },
  text: { fontFamily: F.body, fontSize: 12, color: C.text },
}));

/** The four-dot mark from the header. */
export function Dots({ color = C.text, size = 22 }: { color?: string; size?: number }) {
  const d = size * 0.36;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignContent: 'space-between' }}>
      {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: color }} />)}
    </View>
  );
}

/** A tab's page: the header bar (logo, four dots, a boxed control), then full-width panels. */
export function Screen({ children, head, scroll = true, footer }: { children: ReactNode; head?: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const top = insets.top + S(WEB_APP ? 4 : 2);
  if (!scroll)
    return (
      <View style={{ flex: 1, paddingTop: top }}>
        {head}
        {children}
      </View>
    );
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: top, paddingBottom: S(10) }} keyboardShouldPersistTaps="handled">
        {head}
        {children}
      </ScrollView>
      {footer}
    </View>
  );
}

/** Bottom sheet built on Modal so it works the same on iOS, Android and web. Springs up, eases down, scrim fades. */
export function Sheet({ open, onClose, children, full }: { open: boolean; onClose: () => void; children: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, p] = usePresence(open, 260);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * height }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.scrim, scrim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <Animated.View style={[k.sheet, full && { top: insets.top + S(3), maxHeight: '100%' }, { paddingBottom: insets.bottom + S(4) }, body]}>{children}</Animated.View>
    </Modal>
  );
}

/** A centred card that fades in and grows from 92% (pop-ups, confirms). */
export function Dialog({ open, onClose, children, style }: { open: boolean; onClose: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [mounted, p] = usePresence(open, 200);
  const scrim = useAnimatedStyle(() => ({ opacity: p.value }));
  const card = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.6), transform: [{ scale: 0.92 + 0.08 * p.value }, { translateY: (1 - p.value) * 16 }] }));
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[k.scrim, { backgroundColor: SCRIM }, scrim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <View style={k.centerBare} pointerEvents="box-none">
        <Animated.View style={[style, card]}>{children}</Animated.View>
      </View>
    </Modal>
  );
}

/** In-app confirm, since alert() is unavailable in some hosts. */
export function Confirm({ open, title, body, yes, no = 'Cancel', onYes, onClose, danger, stack }: { open: boolean; title: string; body?: string; yes: string; no?: string; onYes: () => void; onClose: () => void; danger?: boolean; stack?: boolean }) {
  return (
    <Dialog open={open} onClose={onClose} style={k.dialog}>
      <View>
        <View>
          <T v="h3">{title}</T>
          {body ? <T v="label" style={{ marginTop: S(2) }}>{body}</T> : null}
          <View style={{ flexDirection: stack ? 'column-reverse' : 'row', gap: S(2), marginTop: S(5) }}>
            <Btn label={no} kind="ghost" onPress={onClose} style={stack ? undefined : { flex: 1 }} small />
            <Btn label={yes} kind={danger ? 'danger' : 'primary'} onPress={() => { onClose(); onYes(); }} style={stack ? undefined : { flex: 1 }} small />
          </View>
        </View>
      </View>
    </Dialog>
  );
}

export function Stat({ value, label, accent }: { value: string; label: string; accent?: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Big size={34} color={accent}>{value}</Big>
      <T v="tag">{label}</T>
    </View>
  );
}

export const k = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: S(5), paddingVertical: S(4), borderBottomWidth: StyleSheet.hairlineWidth * 2, borderBottomColor: C.line },
  btn: { minHeight: 50, paddingHorizontal: S(5), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S(2) },
  btnSmall: { minHeight: 42, paddingHorizontal: S(3) },
  btnText: { fontFamily: F.bodyMed, fontSize: 11.5, letterSpacing: 0.5 },
  chip: { paddingHorizontal: S(3), height: 32, borderWidth: 1, borderColor: C.line, justifyContent: 'center', backgroundColor: C.field },
  chipText: { fontFamily: F.body, fontSize: 11, color: C.text },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: SCRIM },
  sheet: { borderTopWidth: 1, borderTopColor: C.line, position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '94%', backgroundColor: C.bg },
  centerBare: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', padding: S(6) },
  center: { flex: 1, backgroundColor: SCRIM, alignItems: 'center', justifyContent: 'center', padding: S(6) },
  dialog: { borderWidth: 1, borderColor: C.line, width: '100%', maxWidth: 380, backgroundColor: C.bg, padding: S(5) },
  divider: { height: StyleSheet.hairlineWidth * 2, backgroundColor: C.line },
  input: { height: 48, backgroundColor: C.field, paddingHorizontal: S(3), color: C.text, fontFamily: F.body, fontSize: 16 },
}));

/** Centered empty state with one action. */
export function Empty({ icon, title, body, action, onAction }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S(14), paddingHorizontal: S(6), gap: S(2) }}>
      <Icon name={icon} size={30} color={C.faint} />
      <T v="h2" style={{ textAlign: 'center', marginTop: S(2) }}>{title}</T>
      <T v="label" style={{ textAlign: 'center' }}>{body}</T>
      {action && onAction ? <Btn label={action} onPress={onAction} small style={{ marginTop: S(4) }} /> : null}
    </View>
  );
}
