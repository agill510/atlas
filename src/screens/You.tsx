import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { APP_NAME } from '../lib/env';
import { useStore } from '../lib/store';
import { AccountCard } from '../ui/Account';
import { CountryPicker } from '../ui/CountryPicker';
import { ExportCard } from '../ui/ExportCard';
import { Header } from '../ui/Header';
import { Btn, Card, Confirm, k, Kicker, Screen, Segment, T } from '../ui/kit';
import { Logo } from '../ui/Logo';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { PhotoPicker } from '../ui/PhotoPicker';
import { C, S, toMode } from '../ui/theme';
import { Legal } from '../ui/Legal';

export default function You() {
  const { state, set, reset, cloud } = useStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <Screen head={<Header />}>
      <View style={{ paddingHorizontal: S(5), paddingBottom: S(5), borderBottomWidth: 1, borderBottomColor: C.line, gap: S(4) }}>
        <T v="h1">{state.name.trim() || 'You'}</T>
        <PhotoPicker photo={state.photo} onChange={(photo) => set((x) => ({ ...x, photo }))} />
      </View>

      <Card style={{ gap: S(3) }}>
        <Kicker>Name</Kicker>
        <TextInput value={state.name} onChangeText={(name) => set((x) => ({ ...x, name }))} placeholder="Add your name" placeholderTextColor={C.faint} style={k.input} />
        <Kicker>Birthday</Kicker>
        <MonthYearPicker
          month={state.born && state.born.length >= 7 ? Number(state.born.slice(5, 7)) - 1 : null}
          year={state.born ? Number(state.born.slice(0, 4)) : null}
          onChange={(m, y) => set((x) => ({ ...x, born: y ? (m != null ? `${y}-${String(m + 1).padStart(2, '0')}` : String(y)) : null }))}
        />
        <Kicker>Home country</Kicker>
        <CountryPicker value={state.home} onChange={(home) => set((x) => ({ ...x, home }))} />
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Kicker>Appearance</Kicker>
        <Segment value={toMode(state.theme)} onChange={(theme) => set((x) => ({ ...x, theme }))} options={[{ id: 'navy', label: 'Blue' }, { id: 'white', label: 'White' }]} />
      </Card>

      <AccountCard cloud={cloud} appName={APP_NAME} />
      <Legal />
      <ExportCard />

      <View style={{ padding: S(5) }}>
        <Btn label="Erase everything" kind="danger" icon="trash-outline" small onPress={() => setConfirm(true)} />
      </View>

      <View style={{ alignItems: 'center', gap: S(2), marginTop: S(4), opacity: 0.7 }}>
        <Logo size={32} bare />
        <T v="tag">{APP_NAME} 1.0  ·  Map data Natural Earth</T>
      </View>

      <Confirm open={confirm} title="Erase everything?" body="Your trips, map and want-to-go list will be deleted." yes="Erase" danger onYes={reset} onClose={() => setConfirm(false)} />
    </Screen>
  );
}
