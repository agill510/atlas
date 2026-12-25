import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { uid } from './dates';
import { demoState } from './demo';
import { byNewest } from './geo';
import { DEMO } from './env';
import { useCloudSync, type Cloud } from './sync';
import type { State, Visit } from './types';

const KEY = 'atlas:v1';

export const initial: State = { onboarded: false, name: '', home: null, visits: [], want: [] };

type Ctx = {
  state: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  /** Log a trip. Takes the country off Want to go. */
  addVisit: (v: Omit<Visit, 'id' | 'at'>) => void;
  updateVisit: (id: string, patch: Partial<Omit<Visit, 'id' | 'cc'>>) => void;
  removeVisit: (id: string) => void;
  /** Take every trip to a country off the map. */
  unvisit: (cc: string) => void;
  toggleWant: (cc: string) => void;
  /** Tick or untick a city for a country: added to its latest trip, removed from every trip. */
  toggleCity: (cc: string, city: string) => void;
  reset: () => void;
  cloud: Cloud<State>;
};

const StoreCtx = createContext<Ctx | null>(null);

/** Nothing worth keeping yet: an account's data can replace it without asking. */
const isEmpty = (s: State) => s.visits.length === 0 && s.want.length === 0;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      let loaded: State | null = null;
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) loaded = { ...initial, ...JSON.parse(raw) };
      } catch {}
      if (!loaded && DEMO) loaded = { ...initial, ...demoState() };
      if (loaded) setState(loaded);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready]);

  const set = useCallback((fn: (s: State) => State) => setState(fn), []);

  const addVisit = useCallback((v: Omit<Visit, 'id' | 'at'>) => {
    setState((s) => ({ ...s, visits: [...s.visits, { ...v, id: uid(), at: Date.now() }], want: s.want.filter((x) => x !== v.cc) }));
  }, []);
  const updateVisit = useCallback((id: string, patch: Partial<Omit<Visit, 'id' | 'cc'>>) => {
    setState((s) => ({ ...s, visits: s.visits.map((v) => (v.id === id ? { ...v, ...patch } : v)) }));
  }, []);
  const removeVisit = useCallback((id: string) => setState((s) => ({ ...s, visits: s.visits.filter((v) => v.id !== id) })), []);
  const unvisit = useCallback((cc: string) => setState((s) => ({ ...s, visits: s.visits.filter((v) => v.cc !== cc) })), []);
  const toggleCity = useCallback((cc: string, city: string) => {
    setState((s) => {
      const split = (x?: string) => (x ?? '').split(',').map((y) => y.trim()).filter(Boolean);
      const mine = s.visits.filter((v) => v.cc === cc);
      if (!mine.length) return s;
      const has = mine.some((v) => split(v.cities).includes(city));
      const latest = [...mine].sort(byNewest)[0];
      return {
        ...s,
        visits: s.visits.map((v) => {
          if (v.cc !== cc) return v;
          const list = split(v.cities);
          if (has) return list.includes(city) ? { ...v, cities: list.filter((y) => y !== city).join(', ') || undefined } : v;
          return v.id === latest.id ? { ...v, cities: [...list, city].join(', ') } : v;
        }),
      };
    });
  }, []);
  const toggleWant = useCallback((cc: string) => {
    setState((s) => ({ ...s, want: s.want.includes(cc) ? s.want.filter((x) => x !== cc) : [cc, ...s.want] }));
  }, []);

  const reset = useCallback(() => setState(DEMO ? { ...initial, ...demoState() } : initial), []);

  useEffect(() => {
    // Web preview: the page around the phone can ask the app to start over.
    if (!DEMO || typeof window === 'undefined') return;
    const onMsg = (e: MessageEvent) => {
      if (e.data === 'atlas:reset') reset();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [reset]);

  const replace = useCallback((s: State) => setState({ ...initial, ...s }), []);
  const cloud = useCloudSync({ app: 'atlas', state, ready, replace, isEmpty, onSignOut: reset });

  return <StoreCtx.Provider value={{ state, ready, set, addVisit, updateVisit, removeVisit, unvisit, toggleWant, toggleCity, reset, cloud }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside StoreProvider');
  return c;
};
