import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';

import { niceDay, roughKey } from '../lib/dates';
import { byNewest, CONT_NAME, coords, country, km, localTime, type Country } from '../lib/geo';
import { citiesOf, popLabel, type City } from '../lib/cities';
import { cityPhoto, countryPhoto } from '../lib/photos';
import { ageLabel, pad2 } from '../lib/stats';
import { useStore } from '../lib/store';
import type { Visit } from '../lib/types';
import { Globe, zoomFor } from '../ui/Globe';
import { Big, Btn, Confirm, Icon, k, Kicker, Segment, Sheet, T } from '../ui/kit';
import { Pop, Press, Reveal, Rise, Turn, useLast } from '../ui/motion';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { C, S, themed } from '../ui/theme';

export default function CountrySheet({ cc, askCities, onClose }: { cc: string | null; askCities?: boolean; onClose: () => void }) {
  const last = useLast(cc);
  return (
    <Sheet open={!!cc} onClose={onClose} full>
      {last ? <Body key={last} cc={last} askCities={!!askCities} onClose={onClose} /> : null}
    </Sheet>
  );
}

function Body({ cc, askCities, onClose }: { cc: string; askCities: boolean; onClose: () => void }) {
  const { state, addVisit, updateVisit, removeVisit, toggleWant, toggleCity } = useStore();
  const { width } = useWindowDimensions();
  const c = country(cc)!;
  const [h12, setH12] = useState<'12h' | '24h'>('12h');
  const [now, setNow] = useState(() => new Date());
  const [photo, setPhoto] = useState<string | null>(null);
  const [editing, setEditing] = useState<Visit | 'new' | null>(null);
  const [del, setDel] = useState<Visit | null>(null);
  const trips = useMemo(() => state.visits.filter((v) => v.cc === cc).sort(byNewest), [state.visits, cc]);
  const wanted = state.want.includes(cc);
  const home = country(state.home);
  const picked = useMemo(() => new Set(trips.flatMap((v) => (v.cities ?? '').split(',').map((x) => x.trim()).filter(Boolean))), [trips]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 15000);
    countryPhoto(c).then(setPhoto);
    return () => clearInterval(t);
  }, [c]);

  const lt = localTime(c.tz, now);
  const panelW = Math.min(width, 520);
  const onSet = useMemo(() => new Set(trips.length ? [cc] : []), [trips.length, cc]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: S(8) }} keyboardShouldPersistTaps="handled">
      <View style={st.bar}>
        <Press onPress={onClose} style={st.close} accessibilityLabel="Close" hitSlop={8} scale={0.88}>
          <Icon name="close" size={20} />
        </Press>
        <T v="tag">{c.cc}</T>
        <Segment value={h12} onChange={setH12} options={[{ id: '12h', label: '12h' }, { id: '24h', label: '24h' }]} />
      </View>

      <View style={st.title}>
        <T v="h1">{c.n},</T>
        <T v="h1">{CONT_NAME[c.k]}</T>
        <T v="tag" style={{ marginTop: S(2) }}>{coords(c.ll)}{home && home.cc !== cc ? `  ·  ${Math.round(km(home.ll, c.ll) * 0.621371).toLocaleString('en-US')} mi from home` : ''}</T>
      </View>

      {askCities && trips.length ? <Cities c={c} picked={picked} onToggle={(n) => toggleCity(cc, n)} ask /> : null}

      {lt ? (
        <View style={k.row}>
          <View style={{ flex: 1, gap: 4 }}>
            <T v="tag">{lt.offset}</T>
            <T v="h3">{c.cap || c.n}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <View style={st.corner}>
              <T v="tag">{h12 === '12h' ? lt.ampm : ''}</T>
              <View style={[st.dot, { backgroundColor: trips.length ? C.text : C.line }]} />
            </View>
            <Big size={52}>{h12 === '12h' ? lt.h12 : lt.h24}</Big>
          </View>
        </View>
      ) : null}

      <View style={{ borderBottomWidth: 1, borderBottomColor: C.line }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', aspectRatio: 1.25 }} contentFit="cover" transition={200} accessibilityLabel={c.n} />
        ) : (
          <Globe width={width} height={panelW * 0.8} r={(panelW * 0.38) * zoomFor(cc)} on={onSet} marker={cc} face={c.ll} focus={cc} />
        )}
        <Press onPress={() => setEditing('new')} style={st.plus} accessibilityLabel="Log a trip" scale={0.88}>
          <Icon name="add" size={24} />
        </Press>
      </View>

      <Reveal open={!!editing}>
      {editing ? (
        <TripEditor
          key={editing === 'new' ? 'new' : editing.id}
          visit={editing === 'new' ? null : editing}
          born={state.born}
          onCancel={() => setEditing(null)}
          onSave={(v) => {
            if (editing === 'new') addVisit({ cc, ...v });
            else updateVisit(editing.id, v);
            setEditing(null);
          }}
        />
      ) : null}
      </Reveal>

      {!askCities && trips.length ? <Cities c={c} picked={picked} onToggle={(n) => toggleCity(cc, n)} /> : null}

      <View style={{ paddingHorizontal: S(5), paddingTop: S(4), paddingBottom: S(2) }}>
        <Kicker n={pad2(trips.length)}>{trips.length === 1 ? 'Trip' : 'Trips'}</Kicker>
      </View>
      <View style={k.divider} />
      {trips.length === 0 ? (
        <View style={{ padding: S(5) }}>
          <T v="label">Not on your map yet. Log a trip to light it up, even if you don’t remember when.</T>
        </View>
      ) : (
        trips.map((v, i) => (
          <Press key={v.id} scale={0.985} onPress={() => setEditing(v)} style={({ pressed }) => [k.row, pressed && { backgroundColor: C.surface2 }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <T v="tag">TRIP {pad2(trips.length - i)}{ageLabel(state.born, v.date) ? `  ·  AGE ${ageLabel(state.born, v.date)}` : ''}</T>
              <T v="h3">{niceDay(v.date)}</T>
              {v.cities ? <T v="label">{v.cities}</T> : null}
              {v.note ? <T v="small">{v.note}</T> : null}
            </View>
            <Pressable onPress={() => setDel(v)} hitSlop={10} accessibilityLabel="Delete trip" style={{ padding: S(1) }}>
              <Icon name="trash-outline" size={18} color={C.muted} />
            </Pressable>
          </Press>
        ))
      )}
      <Press scale={0.985} onPress={() => toggleWant(cc)} style={[k.row, { borderBottomWidth: 0, paddingVertical: S(5) }]} accessibilityRole="button">
        <T v="tag" style={{ flex: 1 }}>{wanted ? 'On your want-to-go list' : 'Want to go here?'}</T>
        <Pop on={wanted}>
          <View style={[st.dot, { backgroundColor: wanted ? C.volt : C.line, width: 10, height: 10, borderRadius: 5 }]} />
        </Pop>
      </Press>
      <Confirm open={!!del} title="Delete this trip?" body={del ? `${c.n}, ${niceDay(del.date)}` : ''} yes="Delete" danger onYes={() => del && removeVisit(del.id)} onClose={() => setDel(null)} />
    </ScrollView>
  );
}

/** Ticks for the country's biggest cities, each with a small photo. */
function Cities({ c, picked, onToggle, ask }: { c: Country; picked: Set<string>; onToggle: (name: string) => void; ask?: boolean }) {
  const list = citiesOf(c.cc);
  const [more, setMore] = useState(false);
  if (!list.length) return null;
  const shown = more ? list : list.slice(0, 6);
  return (
    <View style={[st.cities, ask && { backgroundColor: C.surface }]}>
      <Kicker n={pad2([...picked].filter((p) => list.some((x) => x.name === p)).length)} right={ask ? <T v="tag" color={C.text}>New trip</T> : undefined}>Cities</Kicker>
      <T v={ask ? 'h2' : 'label'}>{ask ? 'Which cities did you go to?' : 'Tick the cities you’ve been to.'}</T>
      <View style={st.cityGrid}>
        {shown.map((city, i) => (
          <Rise key={city.name} i={i} style={{ width: '48.6%' }}>
            <CityTick c={c} city={city} on={picked.has(city.name)} onPress={() => onToggle(city.name)} />
          </Rise>
        ))}
      </View>
      {list.length > 6 ? (
        <Press onPress={() => setMore(!more)} style={st.more} scale={0.97}>
          <T v="tag" color={C.text}>{more ? 'Fewer' : `${list.length - 6} more`}</T>
          <Turn open={more}><Icon name="chevron-down" size={14} /></Turn>
        </Press>
      ) : null}
    </View>
  );
}

function CityTick({ c, city, on, onPress }: { c: Country; city: City; on: boolean; onPress: () => void }) {
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    cityPhoto(c, city).then((u) => live && setPhoto(u));
    return () => {
      live = false;
    };
  }, [c, city]);
  return (
    <Press onPress={onPress} scale={0.96} style={[st.city, on && { backgroundColor: C.ink }]} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={city.name}>
      <View style={st.thumb}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <Icon name="business-outline" size={16} color={C.faint} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="body" numberOfLines={1} style={{ fontSize: 11.5 }} color={on ? C.onInk : C.text}>{city.name}</T>
        <T v="tag" color={on ? C.onInk : C.muted} style={{ fontSize: 9.5, opacity: on ? 0.7 : 1 }}>{popLabel(city.pop)}</T>
      </View>
      <Pop on={on}>
        <View style={[st.box, on && { backgroundColor: C.volt, borderColor: C.volt }]}>{on ? <Icon name="checkmark" size={12} color={C.voltInk} /> : null}</View>
      </Pop>
    </Press>
  );
}

function TripEditor({ visit, born, onSave, onCancel }: { visit: Visit | null; born?: string | null; onSave: (v: { date: string | null; cities?: string; note?: string }) => void; onCancel: () => void }) {
  const d = visit?.date ?? null;
  const [year, setYear] = useState<number | null>(d && /^\d{4}/.test(d) ? Number(d.slice(0, 4)) : visit ? null : new Date().getFullYear());
  const [month, setMonth] = useState<number | null>(d && d.length === 7 ? Number(d.slice(5, 7)) - 1 : d?.startsWith('--') ? Number(d.slice(2)) - 1 : null);
  const [cities, setCities] = useState(visit?.cities ?? '');
  const [note, setNote] = useState(visit?.note ?? '');
  return (
    <View style={st.editor}>
      <Kicker>{visit ? 'Edit trip' : 'New trip'}</Kicker>
      <MonthYearPicker month={month} year={year} onChange={(m, y) => { setMonth(m); setYear(y); }} />
      <AgeLine born={born} when={roughKey(month, year)} />
      <TextInput value={cities} onChangeText={setCities} placeholder="Cities (Paris, Nice)" placeholderTextColor={C.faint} style={k.input} />
      <TextInput value={note} onChangeText={setNote} placeholder="Note" placeholderTextColor={C.faint} style={k.input} />
      <View style={{ flexDirection: 'row', gap: S(2) }}>
        <Btn label="Cancel" kind="ghost" small onPress={onCancel} style={{ flex: 1 }} />
        <Btn label="Save trip" small onPress={() => onSave({ date: roughKey(month, year), cities: cities.trim() || undefined, note: note.trim() || undefined })} style={{ flex: 2 }} />
      </View>
    </View>
  );
}

const st = themed(() => StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S(5), paddingTop: S(4), paddingBottom: S(4) },
  close: { width: 36, height: 36, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' },
  title: { paddingHorizontal: S(5), paddingBottom: S(6), borderBottomWidth: 1, borderBottomColor: C.line },
  corner: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 14, marginBottom: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  plus: { position: 'absolute', top: S(4), right: S(4), width: 44, height: 44, backgroundColor: C.field, alignItems: 'center', justifyContent: 'center' },
  cities: { paddingHorizontal: S(5), paddingVertical: S(5), gap: S(3), borderBottomWidth: 1, borderBottomColor: C.line },
  cityGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: S(2) },
  city: { flexDirection: 'row', alignItems: 'center', gap: S(2), padding: 4, paddingRight: S(2), backgroundColor: C.field },
  thumb: { width: 44, height: 44, backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  box: { width: 18, height: 18, borderWidth: 1, borderColor: C.faint, alignItems: 'center', justifyContent: 'center' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: S(1) },
  editor: { marginHorizontal: S(5), marginBottom: S(4), padding: S(4), gap: S(3), backgroundColor: C.surface },
}));

/** "Sometime in 2024  ·  You were ~20", worked out from the birthday as the date is picked. */
export function AgeLine({ born, when }: { born?: string | null; when: string | null }) {
  const a = ageLabel(born, when);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T v="small">{niceDay(when)}</T>
      {a ? <Pop on={a}><T v="tag" color={C.text}>{`AGE ${a}`}</T></Pop> : born ? null : <T v="tag">Add your birthday in You to see your age</T>}
    </View>
  );
}
