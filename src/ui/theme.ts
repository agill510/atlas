/**
 * Atlas visual system: "Swiss instrument" in dark blue and white.
 * White type, lines and boxed controls on a dark blue ground, blue tints for everything in between, and one brighter
 * blue for the latest place. White flips it: dark blue on white. No orange, grey or black.
 * Michroma everywhere (a wide techno face no other studio app uses; one weight, so size does the work).
 */
const NAVY = {
  bg: '#02050F',
  surface: '#070D20',
  surface2: '#0E1836',
  line: '#18244A',
  text: '#FFFFFF',
  muted: '#A6B3D9',
  faint: '#6F81B8',
  /** The latest place, the live marker, one highlight per screen; and the mark drawn on it. */
  volt: '#5B8CFF',
  voltInk: '#02050F',
  /** Boxed controls (selected segment, primary button) and the text on them. */
  ink: '#FFFFFF',
  onInk: '#02050F',
  /** Unselected segment / input fill. */
  field: '#0A122B',
  danger: '#FF9A8F',
  /** Globe: sea gradient (light edge to dark edge), land, borders, rim shade. */
  sea0: '#101F52',
  sea1: '#0A153B',
  sea2: '#060D26',
  land: '#2A3E7E',
  border: '#0B163D',
  shade: '#01020A',
  shadeOp: 0.5,
};
export type Palette = typeof NAVY;
const WHITE: Palette = {
  bg: '#FFFFFF',
  surface: '#F3F6FD',
  surface2: '#E1E8F8',
  line: '#CBD5EE',
  text: '#0B1B4F',
  muted: '#56659A',
  faint: '#8391C0',
  volt: '#2F66F0',
  voltInk: '#FFFFFF',
  ink: '#0B1B4F',
  onInk: '#FFFFFF',
  field: '#EBF0FB',
  danger: '#C2321F',
  sea0: '#F6F9FF',
  sea1: '#E8EEFB',
  sea2: '#D3DDF4',
  land: '#B4C2E6',
  border: '#EEF3FD',
  shade: '#0B1B4F',
  shadeOp: 0.18,
};

/** Fixed colours for text and gradients over photos, the same in both looks. */
export const PHOTO = { shade: '#01020A', text: '#FFFFFF', soft: 'rgba(255,255,255,0.75)', ink: '#0B1B4F' };
/** Behind sheets and dialogs. */
export const SCRIM = 'rgba(1,3,14,0.65)';

/** Accounts saved before the recolour may still hold 'light' or 'dark'; those open in the dark blue look. */
export type Mode = 'navy' | 'white';
export const toMode = (saved?: string): Mode => (saved === 'white' ? 'white' : 'navy');
let MODE: Mode = 'navy';
/** The live palette. Mutated in place by setMode; the app remounts its screens when the mode changes, so every read is fresh. */
export const C: Palette = { ...NAVY };
export const mode = () => MODE;
export function setMode(m: Mode) {
  if (m === MODE) return;
  MODE = m;
  Object.assign(C, m === 'white' ? WHITE : NAVY);
}

/** A stylesheet that is rebuilt per mode: `const st = themed(() => StyleSheet.create({ ... C.x ... }))`. */
export function themed<T extends object>(make: () => T): T {
  const cache: Partial<Record<Mode, T>> = {};
  return new Proxy({} as T, { get: (_, key) => (cache[MODE] ??= make())[key as keyof T] });
}

export const F = {
  display: 'Michroma_400Regular',
  displayItalic: 'Michroma_400Regular',
  displayMed: 'Michroma_400Regular',
  body: 'Michroma_400Regular',
  bodyMed: 'Michroma_400Regular',
  bodyBold: 'Michroma_400Regular',
};

/** Square, technical corners. */
export const R = { sm: 0, md: 0, lg: 0, pill: 0 };
export const S = (n: number) => n * 4;
