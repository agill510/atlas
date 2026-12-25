import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { country, searchCountries } from '../lib/geo';
import { Icon, k, T } from './kit';
import { Press } from './motion';
import { C, S, themed } from './theme';

/** Search-as-you-type country field; shows the picked one as a boxed row. */
export function CountryPicker({ value, onChange, placeholder = 'Search your home country' }: { value: string | null; onChange: (cc: string | null) => void; placeholder?: string }) {
  const [q, setQ] = useState('');
  const picked = country(value);
  if (picked)
    return (
      <Press scale={0.94} onPress={() => onChange(null)} style={st.picked} accessibilityLabel="Change country">
        <T v="tag" style={{ width: 28 }}>{picked.cc}</T>
        <T v="h3" style={{ flex: 1 }}>{picked.n}</T>
        <Icon name="close" size={16} color={C.muted} />
      </Press>
    );
  const hits = q.trim() ? searchCountries(q).slice(0, 5) : [];
  return (
    <View style={{ gap: 2 }}>
      <TextInput value={q} onChangeText={setQ} placeholder={placeholder} placeholderTextColor={C.faint} style={k.input} autoCorrect={false} />
      <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 220 }}>
        {hits.map((c) => (
          <Press scale={0.94} key={c.cc} onPress={() => { onChange(c.cc); setQ(''); }} style={({ pressed }) => [st.hit, pressed && { backgroundColor: C.surface2 }]}>
            <T v="tag" style={{ width: 28 }}>{c.cc}</T>
            <T v="body">{c.n}</T>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  picked: { flexDirection: 'row', alignItems: 'center', gap: S(2), height: 48, backgroundColor: C.field, paddingHorizontal: S(3) },
  hit: { flexDirection: 'row', alignItems: 'center', gap: S(2), height: 44, paddingHorizontal: S(3), backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.line },
}));
