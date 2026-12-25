import { useState } from 'react';
import { View } from 'react-native';

import { pickTextFile, saveFile, stamp } from '../lib/backup';
import { importCsv, tripsCsv } from '../lib/exportCsv';
import { useStore } from '../lib/store';
import { Btn, Card, Kicker, T } from './kit';
import { C, S } from './theme';

/** Export every trip as a CSV (Numbers, Excel, Google Sheets), or add trips from one. */
export function ExportCard() {
  const { state, set } = useStore();
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const count = state.visits.length + state.want.length;

  const exp = async () => {
    setMsg(null);
    try {
      if (await saveFile(`atlas-trips-${stamp()}.csv`, tripsCsv(state), 'text/csv', 'public.comma-separated-values-text', 'Your Atlas trips')) setMsg({ text: 'Exported. It opens in Numbers, Excel or Google Sheets.' });
    } catch {
      setMsg({ text: 'Couldn’t export. Try again.', bad: true });
    }
  };

  const imp = async () => {
    setMsg(null);
    try {
      const text = await pickTextFile(['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text']);
      if (text == null) return;
      const r = importCsv(state, text);
      if (!r.added) {
        setMsg({ text: r.skipped ? 'No countries found. Use a CSV with a Country or Code column.' : 'Those trips are already here.', bad: !!r.skipped });
        return;
      }
      set((cur) => importCsv(cur, text).state);
      setMsg({ text: `Added ${r.added} ${r.added === 1 ? 'entry' : 'entries'}.` });
    } catch {
      setMsg({ text: 'Couldn’t read that file.', bad: true });
    }
  };

  return (
    <Card style={{ gap: S(3) }}>
      <Kicker>Spreadsheet</Kicker>
      <T v="label">Export a .csv of every trip and your want-to-go list, or import one to add trips.</T>
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Export" icon="download-outline" small onPress={exp} disabled={count === 0} style={{ flex: 1 }} />
        <Btn label="Import" icon="push-outline" kind="ghost" small onPress={imp} style={{ flex: 1 }} />
      </View>
      {msg ? <T v="small" color={msg.bad ? C.danger : C.text}>{msg.text}</T> : null}
    </Card>
  );
}
