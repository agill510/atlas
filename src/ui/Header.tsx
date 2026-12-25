import { StyleSheet, View } from 'react-native';

import { Logo } from './Logo';
import { S, themed } from './theme';

/** Top bar: just the globe mark, centred. */
export function Header() {
  return (
    <View style={st.bar}>
      <Logo size={30} bare />
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  bar: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: S(5), paddingBottom: S(5), minHeight: 52 },
}));
