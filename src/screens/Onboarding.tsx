import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { uid } from '../lib/dates';
import { BY_CC, searchCountries } from '../lib/geo';
import { useStore } from '../lib/store';
import { CountryPicker } from '../ui/CountryPicker';
import { flag } from '../ui/CountryCard';
import { Btn, Icon, k, T } from '../ui/kit';
import { Press, Rise, Slide } from '../ui/motion';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { PhotoCircle } from '../ui/PhotoPicker';
import { C, F, S, themed } from '../ui/theme';

const STEPS = 4;

/** Sign-up questions after the account: name + photo, birthday, home country, and where you've already been. */
export default function Onboarding() {
  const { set } = useStore();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [bm, setBm] = useState<number | null>(null);
  const [by, setBy] = useState<number | null>(null);
  const [home, setHome] = useState<string | null>(null);
  const [been, setBeen] = useState<string[]>([]);
  const [q, setQ] = useState('');

  const finish = () =>
    set((s) => ({
      ...s,
      onboarded: true,
      name: name.trim(),
      photo,
      born: by ? (bm != null ? `${by}-${String(bm + 1).padStart(2, '0')}` : String(by)) : null,
      home,
      visits: [...s.visits, ...been.filter((cc) => !s.visits.some((v) => v.cc === cc)).map((cc, i) => ({ id: uid(), cc, date: null, at: Date.now() - i }))],
    }));
  const [dir, setDir] = useState(1);
  const go = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };
  const next = () => (step < STEPS - 1 ? go(step + 1) : finish());
  const hits = q.trim() ? searchCountries(q).filter((c) => !been.includes(c.cc)).slice(0, 6) : [];

  const titles = ['What should we call you?', 'When were you born?', 'Where’s home?', 'Where have you been?'];
  const notes = [
    'Your name and photo show on your profile.',
    'So each trip can show how old you were. Month is optional.',
    'Distances are measured from here. It only counts as visited if you log a trip there.',
    'Add every country you’ve been to. You can add dates and cities later.',
  ];

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[st.wrap, { paddingTop: insets.top + S(8), paddingBottom: insets.bottom + S(6) }]} keyboardShouldPersistTaps="handled">
        <View style={{ gap: S(3) }}>
          <View style={st.bars}>
            {Array.from({ length: STEPS }, (_, i) => <View key={i} style={[st.bar, { backgroundColor: i <= step ? C.text : C.surface2 }]} />)}
          </View>
          <View style={st.between}>
            <T v="tag">{`0${step + 1} / 0${STEPS}`}</T>
            {step > 0 ? (
              <Pressable onPress={() => go(step - 1)} hitSlop={10}>
                <T v="tag" color={C.text}>Back</T>
              </Pressable>
            ) : null}
          </View>
          <T v="h1" style={{ marginTop: S(4) }}>{titles[step]}</T>
          <T v="label">{notes[step]}</T>
        </View>

        <Slide k={step} dir={dir} style={{ gap: S(3), flex: 1 }}>
          {step === 0 ? (
            <>
              <View style={{ alignItems: 'center', paddingVertical: S(4) }}>
                <PhotoCircle photo={photo} onChange={setPhoto} size={140} />
              </View>
              <TextInput value={name} onChangeText={setName} placeholder="Your first name" placeholderTextColor={C.faint} style={k.input} autoCapitalize="words" returnKeyType="next" onSubmitEditing={next} />
            </>
          ) : null}
          {step === 1 ? <MonthYearPicker month={bm} year={by} onChange={(m, y) => { setBm(m); setBy(y); }} /> : null}
          {step === 2 ? <CountryPicker value={home} onChange={setHome} /> : null}
          {step === 3 ? (
            <>
              <TextInput value={q} onChangeText={setQ} placeholder="Search a country" placeholderTextColor={C.faint} style={k.input} autoCorrect={false} />
              {hits.map((c, i) => (
                <Rise key={c.cc} i={i} fade>
                  <Press scale={0.98} onPress={() => { setBeen([c.cc, ...been]); setQ(''); }} style={({ pressed }) => [st.hit, pressed && { backgroundColor: C.surface2 }]}>
                    <T style={{ fontSize: 16 }}>{flag(c.cc)}</T>
                    <T v="body" style={{ flex: 1 }}>{c.n}</T>
                    <Icon name="add" size={18} />
                  </Press>
                </Rise>
              ))}
              {been.length ? <T v="tag" style={{ marginTop: S(2) }}>{`${String(been.length).padStart(3, '0')} ADDED`}</T> : null}
              <View style={st.chips}>
                {been.map((cc) => (
                  <Press key={cc} onPress={() => setBeen(been.filter((x) => x !== cc))} style={st.chip} accessibilityLabel={`Remove ${BY_CC[cc].n}`}>
                    <T style={{ fontSize: 13 }}>{flag(cc)}</T>
                    <T style={st.chipText}>{BY_CC[cc].n}</T>
                    <Icon name="close" size={12} color={C.muted} />
                  </Press>
                ))}
              </View>
            </>
          ) : null}
        </Slide>

        <View style={{ gap: S(2) }}>
          <Btn label={step < STEPS - 1 ? 'Next' : 'Open my map'} onPress={next} disabled={step === 0 && !name.trim()} />
          {step > 0 && step < STEPS - 1 ? <Btn label="Skip" kind="quiet" small onPress={next} /> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = themed(() => StyleSheet.create({
  wrap: { flexGrow: 1, paddingHorizontal: S(6), gap: S(6) },
  bars: { flexDirection: 'row', gap: 3 },
  bar: { flex: 1, height: 3 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hit: { flexDirection: 'row', alignItems: 'center', gap: S(3), height: 46, paddingHorizontal: S(3), backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: S(2) },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: S(2), backgroundColor: C.field },
  chipText: { fontFamily: F.body, fontSize: 11, color: C.text },
}));
