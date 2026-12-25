import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { roughKey } from '../lib/dates';
import { BY_CC, searchCountries } from '../lib/geo';
import { useStore } from '../lib/store';
import { AgeLine } from '../screens/CountrySheet';
import { flag } from './CountryCard';
import { Btn, Icon, k, Sheet, T } from './kit';
import { Press, Rise, Slide } from './motion';
import { MonthYearPicker } from './MonthYearPicker';
import { C, S, themed } from './theme';

/** + Add trip: two questions only, which country and when. Then the country page opens to tick off cities. */
export function AddTrip({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (cc: string) => void }) {
  // A fresh flow each time it opens; the old one stays on screen while the sheet slides away.
  const [run, setRun] = useState(0);
  const [was, setWas] = useState(open);
  if (open !== was) {
    setWas(open);
    if (open) setRun(run + 1);
  }
  return (
    <Sheet open={open} onClose={onClose} full>
      <Flow key={run} onClose={onClose} onAdded={onAdded} />
    </Sheet>
  );
}

function Flow({ onClose, onAdded }: { onClose: () => void; onAdded: (cc: string) => void }) {
  const { addVisit, state } = useStore();
  const born = state.born;
  const [step, setStep] = useState(0);
  const [cc, setCc] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [month, setMonth] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(new Date().getFullYear());
  const hits = q.trim() ? searchCountries(q).slice(0, 8) : [];
  const save = (date: string | null) => {
    if (!cc) return;
    addVisit({ cc, date });
    onAdded(cc);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={st.bar}>
        <Press onPress={step ? () => setStep(0) : onClose} style={st.icon} accessibilityLabel={step ? 'Back' : 'Close'} hitSlop={8}>
          <Icon name={step ? 'arrow-back' : 'close'} size={20} />
        </Press>
        <T v="tag">{`0${step + 1} / 02`}</T>
        <View style={{ width: 36 }} />
      </View>
      <View style={st.bars}>
        {[0, 1].map((i) => <View key={i} style={[st.seg, { backgroundColor: i <= step ? C.text : C.surface2 }]} />)}
      </View>

      <Slide k={step} dir={step ? 1 : -1}>
        <ScrollView contentContainerStyle={st.body} keyboardShouldPersistTaps="handled">
          {step === 0 ? (
            <>
              <T v="h1">Where did you go?</T>
              <TextInput value={q} onChangeText={setQ} placeholder="Search a country" placeholderTextColor={C.faint} style={k.input} autoCorrect={false} autoFocus />
              <View style={{ gap: 2 }}>
                {hits.map((c, i) => (
                  <Rise key={c.cc} i={i} fade>
                    <Press scale={0.98} onPress={() => { setCc(c.cc); setStep(1); }} style={({ pressed }) => [st.hit, pressed && { backgroundColor: C.surface2 }]}>
                      <T style={{ fontSize: 18 }}>{flag(c.cc)}</T>
                      <T v="body" style={{ flex: 1 }}>{c.n}</T>
                      <Icon name="arrow-forward" size={16} color={C.muted} />
                    </Press>
                  </Rise>
                ))}
              </View>
            </>
          ) : cc ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: S(2) }}>
                <T style={{ fontSize: 22 }}>{flag(cc)}</T>
                <T v="tag">{BY_CC[cc].n.toUpperCase()}</T>
              </View>
              <T v="h1">When did you go?</T>
              <MonthYearPicker month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
              <AgeLine born={born} when={roughKey(month, year)} />
              <Btn label="Add trip" icon="checkmark" onPress={() => save(roughKey(month, year))} />
              <Btn label="I don’t remember" kind="quiet" small onPress={() => save(null)} />
            </>
          ) : null}
        </ScrollView>
      </Slide>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S(5), paddingTop: S(4), paddingBottom: S(3) },
  icon: { width: 36, height: 36, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' },
  bars: { flexDirection: 'row', gap: 3, paddingHorizontal: S(5) },
  seg: { flex: 1, height: 3 },
  body: { padding: S(5), gap: S(4), paddingBottom: S(10) },
  hit: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 50, paddingHorizontal: S(3), backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line },
}));
