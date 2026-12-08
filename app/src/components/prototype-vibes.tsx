/**
 * PROTOTYPE, throwaway. Three "vibes" for the bird page, to pick a direction from:
 *   A  Poster            flat bold colour, giant shapes and type (weather / health app inspo)
 *   B  Field instrument  dark screen, one glowing colour, mono panels (HUD / LCD / old Mac inspo)
 *   C  Field journal     cream paper, ink, tabs, stamp, taped photo (coffee journal / line-art inspo)
 *   D  Morning journal   C toned down: plain, big, readable on waking
 *   E  Soft sunrise      warm peach sky, rounded cards, friendly sans
 * Shown on the Today route when ?vibe=A|B|C is set; the floating bar cycles through them.
 * Only in development builds (__DEV__). Delete once a direction is picked.
 */
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR_HEIGHT } from '@/components/ui';
import { focusOf, photoFor, recordingFor, type LibraryBird } from '@/data/birds';

export const VIBES = [
  { key: '', name: 'Current' },
  { key: 'C', name: 'Field journal' },
  { key: 'D', name: 'Morning journal' },
  { key: 'E', name: 'Soft sunrise' },
] as const;

const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const quoteOf = (listen = '') => listen.match(/"([^"]{3,70})"/)?.[1]?.replace(/[.,]$/, '');
const today = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

function useSong(bird: LibraryBird) {
  const rec = recordingFor(bird.id);
  const player = useAudioPlayer(rec?.source ?? null);
  const status = useAudioPlayerStatus(player);
  useEffect(() => () => player.pause(), [player]);
  const toggle = () => {
    if (status.playing) return player.pause();
    if (status.duration > 0 && status.currentTime >= status.duration - 0.2) player.seekTo(0);
    player.play();
  };
  const progress = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;
  return { playing: status.playing, toggle, progress, rec };
}

function useBottom() {
  return TAB_BAR_HEIGHT + useSafeAreaInsets().bottom + 90;
}

/* ───────────────────────── A · Poster ───────────────────────── */

const P = { bg: '#FFC9C2', disc: '#FF6B35', ink: '#1C1C1C', green: '#0F7A55', blue: '#1460F0' };

function Poster({ bird }: { bird: LibraryBird }) {
  const top = useSafeAreaInsets().top;
  const photo = photoFor(bird.id);
  const song = useSong(bird);
  const quote = quoteOf(bird.listen);
  const blobs = [P.green, P.blue, P.disc];
  return (
    <ScrollView style={{ backgroundColor: P.bg }} contentContainerStyle={{ paddingTop: top + 20, paddingBottom: useBottom() }}>
      <View style={{ paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between' }}>
        <View>
          <Text style={a.small}>{today()}</Text>
          <Text style={a.small}>Today&apos;s bird</Text>
        </View>
      </View>
      {/* Vertical family label down the right edge, like "Sunny". */}
      <Text style={a.side} numberOfLines={1}>{(bird.family ?? 'Birds').split(' ').pop()!.toUpperCase()}</Text>

      <View style={{ height: 330, marginTop: 10 }}>
        <View style={[a.disc, { backgroundColor: P.green, left: 34, top: 14 }]} />
        <View style={[a.disc, { backgroundColor: P.disc, overflow: 'hidden' }]}>
          {photo && <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
        </View>
        <View style={a.line} />
      </View>

      <Text style={a.name}>{bird.commonName}</Text>
      <View style={a.rule} />
      <View style={{ paddingHorizontal: 24, gap: 2 }}>
        <Text style={a.stat}>Size  {bird.size?.replace('About the size of', '≈').replace('Between', '').trim()}</Text>
        <Text style={a.stat}>Around  {bird.months?.includes('0') ? 'part of the year' : 'all year'}</Text>
        <Text style={a.stat}>Family  {bird.family}</Text>
      </View>

      <Pressable onPress={song.toggle} style={a.play}>
        <Text style={a.playText}>{song.playing ? '❚❚  Pause' : '▶  Play the song'}</Text>
        <View style={[a.playBar, { width: `${song.progress * 100}%` }]} />
      </Pressable>
      {quote && <Text style={a.quote}>“{quote}”</Text>}

      <View style={{ paddingHorizontal: 24, marginTop: 28, gap: 12 }}>
        {bird.marks?.map((m, i) => (
          <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={[a.blob, { backgroundColor: blobs[i % 3] }]} />
            <Text style={a.mark}>{m}</Text>
          </View>
        ))}
      </View>
      <Text style={[a.small, { paddingHorizontal: 24, marginTop: 28, fontSize: 15, lineHeight: 22 }]}>{bird.fact}</Text>
    </ScrollView>
  );
}

const a = StyleSheet.create({
  small: { color: '#fff', fontWeight: '800', fontSize: 13 },
  side: { position: 'absolute', right: -86, top: 226, width: 200, textAlign: 'center', transform: [{ rotate: '90deg' }], color: '#fff', fontWeight: '900', fontSize: 22, letterSpacing: 1 },
  disc: { position: 'absolute', left: 20, top: 0, width: 300, height: 300, borderRadius: 150 },
  line: { position: 'absolute', left: 170, right: 0, top: 150, height: 2, backgroundColor: '#fff' },
  name: { color: '#fff', fontWeight: '900', fontSize: 58, lineHeight: 58, paddingHorizontal: 22, letterSpacing: -1.5 },
  rule: { height: 1, backgroundColor: '#fff', marginVertical: 18 },
  stat: { color: '#fff', fontSize: 19 },
  play: { marginHorizontal: 24, marginTop: 26, backgroundColor: P.ink, borderRadius: 40, paddingVertical: 18, alignItems: 'center', overflow: 'hidden' },
  playText: { color: '#fff', fontWeight: '800', fontSize: 16, zIndex: 1 },
  playBar: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: P.disc },
  quote: { color: P.ink, fontWeight: '800', fontSize: 26, paddingHorizontal: 24, marginTop: 18 },
  blob: { width: 34, height: 34, borderRadius: 17, borderTopRightRadius: 4 },
  mark: { color: P.ink, fontSize: 17, flex: 1, fontWeight: '600' },
});

/* ───────────────────── B · Field instrument ───────────────────── */

const T = { bg: '#0A0A07', amber: '#F2C230', dim: 'rgba(242,194,48,0.35)', mono: 'IBMPlexMono_400Regular' };

function Panel({ title, right, children }: { title: string; right?: string; children: ReactNode }) {
  return (
    <View style={b.panel}>
      <View style={b.titleBar}>
        <Text style={b.titleText}>{title}</Text>
        {right && <Text style={b.titleText}>{right}</Text>}
      </View>
      <View style={{ padding: 12 }}>{children}</View>
    </View>
  );
}

function Readout({ k, v }: { k: string; v?: string }) {
  return (
    <View style={b.row}>
      <Text style={b.key}>{k}</Text>
      <Text style={b.val} numberOfLines={2}>{v ?? '—'}</Text>
    </View>
  );
}

function Instrument({ bird }: { bird: LibraryBird }) {
  const top = useSafeAreaInsets().top;
  const photo = photoFor(bird.id);
  const song = useSong(bird);
  // A made-up but stable waveform per bird.
  const base = [...bird.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const bars = Array.from({ length: 48 }, (_, i) => 0.15 + ((Math.imul(base ^ (i * 2654435761), 1103515245) >>> 16) % 100) / 118);
  const now = new Date().getMonth();
  return (
    <ScrollView style={{ backgroundColor: T.bg }} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 14, paddingBottom: useBottom(), gap: 12 }}>
      <View style={b.header}>
        <Text style={[b.titleText, { fontSize: 13 }]}>◆ DAWN CHORUS FIELD UNIT</Text>
        <Text style={[b.titleText, { fontSize: 13 }]}>{bird.months?.[now] === '0' ? 'ABSENT' : 'IN RANGE'}</Text>
      </View>

      <Panel title={`SPECIMEN // ${bird.id.toUpperCase()}`} right="LIVE">
        <View style={b.viewfinder}>
          {photo && <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
          {/* Amber wash and scanlines to make the photo look like it's on the instrument's screen. */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(30,22,0,0.45)' }]} />
          <View style={StyleSheet.absoluteFill}>
            {Array.from({ length: 70 }, (_, i) => <View key={i} style={{ height: 1, marginBottom: 3, backgroundColor: 'rgba(0,0,0,0.35)' }} />)}
          </View>
          {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
            <View key={c} style={[b.corner, c[0] === 't' ? { top: 10 } : { bottom: 10 }, c[1] === 'l' ? { left: 10 } : { right: 10 },
              { borderTopWidth: c[0] === 't' ? 2 : 0, borderBottomWidth: c[0] === 'b' ? 2 : 0, borderLeftWidth: c[1] === 'l' ? 2 : 0, borderRightWidth: c[1] === 'r' ? 2 : 0 }]} />
          ))}
          <Text style={[b.tag, { left: 12, bottom: 12 }]}>{bird.scientificName.toUpperCase()}</Text>
        </View>
        <Text style={b.big}>{bird.commonName.toUpperCase()}</Text>
      </Panel>

      <Panel title="AUDIO SIGNAL" right={song.playing ? '● REC PLAY' : 'STANDBY'}>
        <View style={b.wave}>
          {bars.map((h, i) => (
            <View key={i} style={{ flex: 1, height: `${h * 100}%`, backgroundColor: i / bars.length <= song.progress && song.progress > 0 ? T.amber : T.dim }} />
          ))}
        </View>
        <Pressable onPress={song.toggle} style={b.button}>
          <Text style={[b.titleText, { fontSize: 14 }]}>{song.playing ? '[ ■ STOP ]' : '[ ▶ PLAY SONG ]'}</Text>
        </Pressable>
        <Text style={[b.text, { marginTop: 10 }]}>&gt; {bird.listen}</Text>
      </Panel>

      <Panel title="ID DATA">
        <Readout k="FAMILY" v={bird.family} />
        <Readout k="SIZE" v={bird.size} />
        <Readout k="HABITAT" v={bird.habitat} />
      </Panel>

      <Panel title="FIELD MARKS" right={`${bird.marks?.length ?? 0} FOUND`}>
        {bird.marks?.map((m) => <Text key={m} style={b.text}>[x] {m}</Text>)}
      </Panel>

      <Panel title="PRESENCE // 12 MO">
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {MONTHS.map((m, i) => {
            const lvl = bird.months?.[i] ?? '0';
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <View style={[b.cell, { backgroundColor: lvl === '2' ? T.amber : lvl === '1' ? T.dim : 'transparent' }, i === now && { borderColor: '#fff' }]} />
                <Text style={[b.key, { fontSize: 10, color: i === now ? '#fff' : T.amber }]}>{m}</Text>
              </View>
            );
          })}
        </View>
      </Panel>

      {bird.lookalikes?.[0] && (
        <Panel title="WARNING: CONFUSABLE">
          <Text style={[b.text, { fontSize: 15 }]}>⚠ {bird.lookalikes[0].name.toUpperCase()}</Text>
          <Text style={[b.text, { marginTop: 4, opacity: 0.8 }]}>{bird.lookalikes[0].tell}</Text>
        </Panel>
      )}
    </ScrollView>
  );
}

const b = StyleSheet.create({
  header: { backgroundColor: T.amber, paddingVertical: 8, paddingHorizontal: 10, flexDirection: 'row', justifyContent: 'space-between' },
  panel: { borderWidth: 2, borderColor: T.amber },
  titleBar: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: T.amber, paddingHorizontal: 8, paddingVertical: 3 },
  titleText: { fontFamily: T.mono, color: T.bg, fontSize: 12, letterSpacing: 1 },
  viewfinder: { height: 260, borderWidth: 1, borderColor: T.dim, overflow: 'hidden' },
  corner: { position: 'absolute', width: 18, height: 18, borderColor: T.amber },
  tag: { position: 'absolute', fontFamily: T.mono, fontSize: 11, color: T.bg, backgroundColor: T.amber, paddingHorizontal: 4 },
  big: { fontFamily: T.mono, color: T.amber, fontSize: 26, marginTop: 12, letterSpacing: 1 },
  wave: { height: 70, flexDirection: 'row', alignItems: 'center', gap: 2 },
  button: { marginTop: 12, backgroundColor: T.amber, alignItems: 'center', paddingVertical: 10 },
  text: { fontFamily: T.mono, color: T.amber, fontSize: 13, lineHeight: 20 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: T.dim },
  key: { fontFamily: T.mono, color: T.amber, fontSize: 12 },
  val: { fontFamily: T.mono, color: T.bg, backgroundColor: T.amber, fontSize: 12, paddingHorizontal: 5, flexShrink: 1, textAlign: 'right' },
  cell: { width: '100%', height: 22, borderWidth: 1, borderColor: T.amber },
});

/* ───────────────────── C · Field journal ───────────────────── */

const J = { paper: '#F4ECDF', ink: '#232020', pink: '#E8508F', green: '#4E8A63', tan: '#E3D3B8', serif: 'Fraunces_400Regular', hand: 'Caveat_600SemiBold', mono: 'IBMPlexMono_400Regular' };

function Journal({ bird }: { bird: LibraryBird }) {
  const top = useSafeAreaInsets().top;
  const photo = photoFor(bird.id);
  const song = useSong(bird);
  const quote = quoteOf(bird.listen);
  const [tab, setTab] = useState<'Hear' | 'Look' | 'Find'>('Hear');
  const d = new Date();
  return (
    <ScrollView style={{ backgroundColor: J.paper }} contentContainerStyle={{ paddingTop: top + 16, paddingBottom: useBottom() }}>
      <View style={{ paddingHorizontal: 22 }}>
        <View style={c.stamp}>
          <Text style={c.stampSmall}>DAWN CHORUS</Text>
          <Text style={[c.stampSmall, { fontSize: 18, color: J.ink }]}>{d.getDate()}</Text>
          <Text style={c.stampSmall}>{d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()} · FIELD</Text>
        </View>
        <Text style={c.name}>{bird.commonName}</Text>
        <Text style={c.label}>{bird.scientificName.toUpperCase()}  ·  {bird.family?.toUpperCase()}</Text>
        <Text style={c.note}>woke me up this morning!</Text>
        <View style={c.underline} />
      </View>

      <View style={c.polaroid}>
        <View style={c.tape} />
        <View style={{ height: 240, backgroundColor: J.tan }}>
          {photo && <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
        </View>
        <Text style={[c.note, { fontSize: 20, marginTop: 8, marginLeft: 4 }]}>{bird.marks?.[0]?.toLowerCase()}</Text>
      </View>

      {/* File-folder tabs. */}
      <View style={c.tabs}>
        {(['Hear', 'Look', 'Find'] as const).map((t, i) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[c.tab, { backgroundColor: t === tab ? '#FFFBF3' : i === 1 ? '#F6D3DE' : J.tan, zIndex: t === tab ? 2 : 1 }]}>
            <Text style={c.tabText}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>
      <View style={c.card}>
        {tab === 'Hear' && (
          <>
            {quote && <Text style={c.quote}>“{quote}”</Text>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 }}>
              <Pressable onPress={song.toggle} style={c.playDot}>
                <Text style={{ color: '#fff', fontSize: 20 }}>{song.playing ? '❚❚' : '▶'}</Text>
              </Pressable>
              <View style={{ flex: 1 }}>
                <View style={c.track}><View style={[c.trackFill, { width: `${song.progress * 100}%` }]} /></View>
                <Text style={[c.label, { marginTop: 6 }]}>REC. {song.rec?.recordist?.toUpperCase()}</Text>
              </View>
            </View>
            <Text style={c.body}>{bird.listen}</Text>
          </>
        )}
        {tab === 'Look' && (
          <>
            {bird.marks?.map((m) => <Text key={m} style={c.line}>{m}</Text>)}
            {bird.lookalikes?.[0] && (
              <>
                <Text style={[c.label, { marginTop: 18 }]}>DON&apos;T CONFUSE WITH</Text>
                <Text style={[c.body, { fontFamily: J.serif, fontSize: 20, marginTop: 4 }]}>{bird.lookalikes[0].name}</Text>
                <Text style={c.body}>{bird.lookalikes[0].tell}</Text>
              </>
            )}
          </>
        )}
        {tab === 'Find' && (
          <>
            <Text style={c.label}>WHERE</Text>
            <Text style={c.body}>{bird.habitat}</Text>
            <Text style={[c.label, { marginTop: 16 }]}>WHEN</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              {MONTHS.map((m, i) => {
                const lvl = bird.months?.[i] ?? '0';
                return (
                  <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                    <View style={[c.month, { backgroundColor: lvl === '2' ? J.pink : lvl === '1' ? '#F6C1D6' : 'transparent' }]} />
                    <Text style={[c.label, { fontSize: 10 }]}>{m}</Text>
                  </View>
                );
              })}
            </View>
            <Text style={[c.note, { fontSize: 20, marginTop: 10 }]}>{bird.seasonNote}</Text>
          </>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20 }}>
          {bird.groups?.map((g) => <Text key={g} style={c.pill}>{g}</Text>)}
        </View>
      </View>
    </ScrollView>
  );
}

const c = StyleSheet.create({
  stamp: { position: 'absolute', right: 20, top: 0, width: 92, height: 92, borderRadius: 46, borderWidth: 1.5, borderColor: J.ink, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '12deg' }] },
  stampSmall: { fontFamily: J.mono, fontSize: 8, color: J.ink, letterSpacing: 1 },
  name: { fontFamily: J.serif, fontSize: 46, lineHeight: 50, color: J.pink, marginTop: 6, marginRight: 90, textShadowColor: J.green, textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 0 },
  label: { fontFamily: J.mono, fontSize: 11, color: '#6d655a', letterSpacing: 1.2, marginTop: 6 },
  note: { fontFamily: J.hand, fontSize: 24, color: J.ink, marginTop: 12, transform: [{ rotate: '-2deg' }] },
  underline: { width: 130, height: 3, backgroundColor: J.pink, borderRadius: 2, transform: [{ rotate: '-3deg' }], marginTop: 2 },
  polaroid: { backgroundColor: '#fff', marginHorizontal: 36, marginTop: 22, padding: 10, paddingBottom: 6, transform: [{ rotate: '-2.5deg' }], shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  tape: { position: 'absolute', top: -12, alignSelf: 'center', width: 90, height: 24, backgroundColor: 'rgba(232,80,143,0.35)', zIndex: 2, transform: [{ rotate: '4deg' }] },
  tabs: { flexDirection: 'row', marginTop: 30, paddingHorizontal: 16 },
  tab: { paddingHorizontal: 20, paddingVertical: 10, borderTopLeftRadius: 12, borderTopRightRadius: 12, marginRight: -6, borderWidth: 1, borderBottomWidth: 0, borderColor: '#d8c8ad' },
  tabText: { fontFamily: J.mono, fontSize: 13, color: J.ink, letterSpacing: 1.5 },
  card: { backgroundColor: '#FFFBF3', marginHorizontal: 16, padding: 20, borderWidth: 1, borderColor: '#d8c8ad', borderRadius: 14, borderTopLeftRadius: 0, marginTop: -1 },
  quote: { fontFamily: J.hand, fontSize: 32, color: J.ink, lineHeight: 36 },
  playDot: { width: 54, height: 54, borderRadius: 27, backgroundColor: J.pink, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: J.tan, overflow: 'hidden' },
  trackFill: { height: '100%', backgroundColor: J.green },
  body: { fontFamily: 'IBMPlexSans_400Regular', fontSize: 15, lineHeight: 22, color: J.ink, marginTop: 12 },
  line: { fontFamily: 'IBMPlexSans_400Regular', fontSize: 16, color: J.ink, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#e6dccb' },
  month: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: J.pink },
  pill: { fontFamily: J.mono, fontSize: 12, color: J.ink, borderWidth: 1, borderColor: J.ink, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 },
});

/* ───────────────────── D · Morning journal ───────────────────── */
// The journal's paper and ink, done with restraint so it reads well at 6 am.
// One accent (rose), two typefaces (Fraunces for display, Plex Sans for reading), one handwritten
// touch, an 8-point spacing scale, and real iOS icons.

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};

const M = {
  paper: '#F5EFE6', card: '#FFFDF9', ink: '#1F1B16', ink2: '#655D52', line: '#E6DDD0',
  rose: '#C23B6E', roseSoft: '#F4D9E3', sage: '#3E7553',
  serif: 'Fraunces_400Regular', serifI: 'Fraunces_400Regular_Italic', sans: 'IBMPlexSans_400Regular',
  mono: 'IBMPlexMono_400Regular', hand: 'Caveat_600SemiBold',
};

function Icon({ name, size = 18, color, alt }: { name: string; size?: number; color: string; alt: string }) {
  return (
    <SymbolView
      name={name as never}
      size={size}
      tintColor={color}
      fallback={<Text style={{ color, fontSize: size * 0.8 }}>{alt}</Text>}
    />
  );
}

function MorningJournal({ bird }: { bird: LibraryBird }) {
  const top = useSafeAreaInsets().top;
  const photo = photoFor(bird.id);
  const song = useSong(bird);
  const quote = quoteOf(bird.listen);
  const [tab, setTab] = useState<'Hear' | 'Look' | 'Find'>('Hear');
  const around = !bird.months?.includes('0') ? 'All year' : bird.months?.[new Date().getMonth()] === '0' ? 'Away now' : 'Here now';
  return (
    <ScrollView style={{ backgroundColor: M.paper }} contentContainerStyle={{ paddingTop: top + 16, paddingHorizontal: 20, paddingBottom: useBottom() }}>
      <View style={dd.header}>
        <Text style={dd.label}>{today().toUpperCase()}</Text>
        <Text style={dd.label}>TODAY&apos;S BIRD</Text>
      </View>
      <Text style={dd.hello}>{greeting()}</Text>
      <Text style={dd.name} accessibilityRole="header">{bird.commonName}</Text>
      <Text style={dd.latin}>{bird.scientificName}</Text>

      <View style={dd.photo}>
        {photo && <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(photo.credit)} transition={250} />}
      </View>

      {/* Overlaps the photo's bottom edge. */}
      <Pressable
        onPress={song.toggle}
        accessibilityRole="button"
        accessibilityLabel={song.playing ? 'Pause the song' : `Play the ${bird.commonName}'s song`}
        style={({ pressed }) => [dd.player, pressed && { transform: [{ scale: 0.98 }] }]}>
        <View style={dd.playDot}>
          <Icon name={song.playing ? 'pause.fill' : 'play.fill'} size={20} color="#fff" alt={song.playing ? '❚❚' : '▶'} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={dd.playTitle}>{song.playing ? 'Playing its song' : 'Hear its song'}</Text>
          <View style={dd.track}><View style={[dd.trackFill, { width: `${Math.max(song.progress, 0.02) * 100}%` }]} /></View>
          {song.rec && <Text style={dd.credit}>Recorded by {song.rec.recordist}</Text>}
        </View>
      </Pressable>

      <View style={dd.glance}>
        <View style={dd.glanceItem}>
          <Text style={dd.label}>SIZE</Text>
          <Text style={dd.glanceVal}>{bird.size?.replace('About the size of a', 'Like a').replace('Between a', 'Between').replace('Smaller than a', 'Under a')}</Text>
        </View>
        <View style={dd.divider} />
        <View style={dd.glanceItem}>
          <Text style={dd.label}>AROUND</Text>
          <Text style={dd.glanceVal}>{around}</Text>
        </View>
      </View>

      <View style={dd.fact}>
        <Text style={dd.hand}>one thing to know</Text>
        <Text style={dd.factText}>{bird.fact}</Text>
      </View>

      <View style={dd.segment} accessibilityRole="tablist">
        {(['Hear', 'Look', 'Find'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: t === tab }} style={[dd.seg, t === tab && dd.segOn]}>
            <Text style={[dd.segText, t === tab && { color: M.ink }]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={dd.card}>
        {tab === 'Hear' && (
          <>
            {quote && <Text style={dd.quote}>“{quote}”</Text>}
            <Text style={dd.body}>{bird.listen}</Text>
          </>
        )}
        {tab === 'Look' && (
          <>
            {bird.marks?.map((m, i) => (
              <View key={m} style={[dd.markRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: M.line }]}>
                <View style={dd.bullet} />
                <Text style={[dd.body, { marginTop: 0, flex: 1 }]}>{m}</Text>
              </View>
            ))}
            {bird.lookalikes?.[0] && (
              <View style={dd.callout}>
                <Text style={dd.label}>DON&apos;T MIX IT UP WITH</Text>
                <Text style={dd.calloutName}>{bird.lookalikes[0].name}</Text>
                <Text style={[dd.body, { marginTop: 4 }]}>{bird.lookalikes[0].tell}</Text>
              </View>
            )}
          </>
        )}
        {tab === 'Find' && (
          <>
            <Text style={[dd.body, { marginTop: 0 }]}>{bird.habitat}</Text>
            <View style={dd.months}>
              {MONTHS.map((m, i) => {
                const lvl = bird.months?.[i] ?? '0';
                const now = i === new Date().getMonth();
                return (
                  <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                    <View style={[dd.monthBar, { backgroundColor: lvl === '2' ? M.rose : lvl === '1' ? M.roseSoft : M.line }]} />
                    <Text style={[dd.monthText, now && { color: M.ink, fontFamily: M.mono }]}>{m}</Text>
                  </View>
                );
              })}
            </View>
            <Text style={dd.body}>{bird.seasonNote}</Text>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const dd = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontFamily: M.mono, fontSize: 12, letterSpacing: 1.2, color: M.ink2 },
  hello: { fontFamily: M.hand, fontSize: 30, color: M.rose, marginTop: 20 },
  name: { fontFamily: M.serif, fontSize: 38, lineHeight: 42, color: M.ink, marginTop: 4, letterSpacing: -0.5 },
  latin: { fontFamily: M.serifI, fontSize: 16, color: M.ink2, marginTop: 6 },
  photo: { aspectRatio: 4 / 5, borderRadius: 24, overflow: 'hidden', backgroundColor: M.line, marginTop: 24 },
  player: {
    flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: M.card, borderRadius: 20, padding: 12, paddingRight: 20,
    marginTop: -40, marginHorizontal: 12,
    shadowColor: '#3b2a1a', shadowOpacity: 0.14, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  playDot: { width: 56, height: 56, borderRadius: 28, backgroundColor: M.rose, alignItems: 'center', justifyContent: 'center' },
  playTitle: { fontFamily: M.serif, fontSize: 18, color: M.ink },
  track: { height: 4, borderRadius: 2, backgroundColor: M.line, marginTop: 10, overflow: 'hidden' },
  trackFill: { height: '100%', borderRadius: 2, backgroundColor: M.rose },
  credit: { fontFamily: M.sans, fontSize: 12, color: M.ink2, marginTop: 6 },
  glance: { flexDirection: 'row', marginTop: 32, paddingVertical: 16, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: M.line },
  glanceItem: { flex: 1, gap: 6 },
  glanceVal: { fontFamily: M.serif, fontSize: 18, color: M.ink },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: M.line, marginHorizontal: 16 },
  fact: { marginTop: 32 },
  hand: { fontFamily: M.hand, fontSize: 22, color: M.sage },
  factText: { fontFamily: M.serif, fontSize: 22, lineHeight: 31, color: M.ink, marginTop: 4 },
  segment: { flexDirection: 'row', backgroundColor: '#ECE3D6', borderRadius: 14, padding: 4, marginTop: 40 },
  seg: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  segOn: { backgroundColor: M.card, shadowColor: '#3b2a1a', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segText: { fontFamily: M.sans, fontSize: 15, color: M.ink2 },
  card: { backgroundColor: M.card, borderRadius: 20, padding: 20, marginTop: 12 },
  quote: { fontFamily: M.serifI, fontSize: 24, lineHeight: 30, color: M.ink },
  body: { fontFamily: M.sans, fontSize: 16, lineHeight: 24, color: M.ink, marginTop: 12 },
  markRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  bullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: M.rose },
  callout: { marginTop: 16, padding: 16, borderRadius: 16, backgroundColor: '#FBF1F5' },
  calloutName: { fontFamily: M.serif, fontSize: 20, color: M.ink, marginTop: 6 },
  months: { flexDirection: 'row', gap: 4, marginTop: 20 },
  monthBar: { width: '100%', height: 28, borderRadius: 6 },
  monthText: { fontFamily: M.sans, fontSize: 11, color: M.ink2 },
});

/* ───────────────────── E · Soft sunrise ───────────────────── */
// Warm and friendly: a peach sky fading to cream, rounded cards, big plain words.

const E = { top: '#FFB996', mid: '#FFE1C8', cream: '#FFF6EC', ink: '#3B2A22', soft: '#8A6B5C', coral: '#F2734E', sans: 'Nunito_400Regular' };

function SoftSunrise({ bird }: { bird: LibraryBird }) {
  const top = useSafeAreaInsets().top;
  const photo = photoFor(bird.id);
  const song = useSong(bird);
  const quote = quoteOf(bird.listen);
  const cards = [
    { k: 'Sounds like', v: quote ? `“${quote}”` : bird.listen },
    { k: 'Look for', v: bird.marks?.slice(0, 2).join(' · ') },
    { k: 'Where', v: bird.habitat },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: E.cream }}>
      <LinearGradient colors={[E.top, E.mid, E.cream]} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 560 }} />
      <ScrollView contentContainerStyle={{ paddingTop: top + 20, paddingHorizontal: 20, paddingBottom: useBottom() }}>
        <Text style={e.hello}>{greeting()} ☀︎</Text>
        <Text style={e.sub}>Today&apos;s bird is</Text>
        <View style={e.sun}>
          {photo && <Image source={photo.source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(photo.credit)} transition={300} />}
        </View>
        <Text style={e.name}>{bird.commonName}</Text>
        <Text style={e.family}>{bird.family}</Text>

        <Pressable onPress={song.toggle} style={e.play}>
          <View style={[e.playFill, { width: `${song.progress * 100}%` }]} />
          <Text style={e.playText}>{song.playing ? '❚❚  Playing' : '▶  Play its song'}</Text>
        </Pressable>

        <View style={{ gap: 12, marginTop: 22 }}>
          {cards.map((x) => x.v && (
            <View key={x.k} style={e.card}>
              <Text style={e.k}>{x.k}</Text>
              <Text style={e.v}>{x.v}</Text>
            </View>
          ))}
          <View style={[e.card, { backgroundColor: '#FFE9DD' }]}>
            <Text style={e.k}>Did you know?</Text>
            <Text style={e.v}>{bird.fact}</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const e = StyleSheet.create({
  hello: { fontFamily: E.sans, fontSize: 30, color: E.ink, fontWeight: '700' },
  sub: { fontFamily: E.sans, fontSize: 17, color: E.soft, marginTop: 4 },
  sun: { width: 250, height: 250, borderRadius: 125, overflow: 'hidden', alignSelf: 'center', marginTop: 22, borderWidth: 6, borderColor: 'rgba(255,255,255,0.7)' },
  name: { fontFamily: E.sans, fontSize: 32, color: E.ink, textAlign: 'center', marginTop: 18, fontWeight: '800' },
  family: { fontFamily: E.sans, fontSize: 15, color: E.soft, textAlign: 'center', marginTop: 2 },
  play: { backgroundColor: E.coral, borderRadius: 30, paddingVertical: 16, alignItems: 'center', marginTop: 22, overflow: 'hidden' },
  playFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.25)' },
  playText: { fontFamily: E.sans, color: '#fff', fontSize: 17, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 18, shadowColor: '#C9805F', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  k: { fontFamily: E.sans, fontSize: 13, color: E.coral, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  v: { fontFamily: E.sans, fontSize: 17, lineHeight: 24, color: E.ink, marginTop: 6 },
});

/* ───────────────────────── switcher ───────────────────────── */

export function VibePage({ vibe, bird }: { vibe: string; bird: LibraryBird }) {
  if (vibe === 'A') return <Poster bird={bird} />;
  if (vibe === 'B') return <Instrument bird={bird} />;
  if (vibe === 'C') return <Journal bird={bird} />;
  if (vibe === 'D') return <MorningJournal bird={bird} />;
  if (vibe === 'E') return <SoftSunrise bird={bird} />;
  return null;
}

/** Floating bar above the tabs: ‹ B · Field instrument ›. Dev builds only. */
export function VibeSwitcher({ vibe }: { vibe: string }) {
  const bottom = TAB_BAR_HEIGHT + useSafeAreaInsets().bottom + 12;
  const i = Math.max(0, VIBES.findIndex((v) => v.key === vibe));
  const go = (d: number) => {
    const next = VIBES[(i + d + VIBES.length) % VIBES.length]!;
    router.setParams({ vibe: next.key || undefined });
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (!__DEV__) return null;
  const v = VIBES[i]!;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: bottom }]}>
      <View style={s.bar}>
        <Pressable onPress={() => go(-1)} hitSlop={10}><Text style={s.arrow}>‹</Text></Pressable>
        <Text style={s.label}>{v.key || '–'} · {v.name}</Text>
        <Pressable onPress={() => go(1)} hitSlop={10}><Text style={s.arrow}>›</Text></Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#fff', borderRadius: 30, paddingHorizontal: 18, paddingVertical: 8, borderWidth: 2, borderColor: '#000', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 10, elevation: 8 },
  arrow: { fontSize: 26, color: '#000', paddingHorizontal: 4 },
  label: { fontSize: 14, fontWeight: '700', color: '#000', minWidth: 150, textAlign: 'center' },
});
