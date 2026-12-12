/** Birds: a stamp album. Each bird is a silhouette until its alarm has woken you. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openRecap, starFor, type Star } from '@shared/quiz';

import { Signature } from '@/components/journal/aubade';
import { Hand, LabelTape, RubberStamp, TICKET_CREAM } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, hashStr, type Paper } from '@/components/journal/paper';
import { Silhouette } from '@/components/journal/silhouette';
import { STAMP_PAPER } from '@/components/journal/star';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press, tapFeedback } from '@/components/ui';
import { REGION_NAMES, focusOf, photoFor, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';
import { useScreen } from '@/components/journal/screen';

const SIDE = 20;
const GAP = 14;
/** A stamp's paper: cream, or bronze, silver or gold once the bird's song has been named. */
const stampPaper = (paper: Paper, star: Star | undefined) =>
  star ? STAMP_PAPER[star][paper.dark ? 'dark' : 'light'] : paper.dark ? '#E2DDD3' : TICKET_CREAM;

/** What each color of stamp means, shown under the intro. */
const KEY: { star?: Star; label: string }[] = [
  { label: 'not named yet' },
  { star: 'bronze', label: 'named by song' },
  { star: 'silver', label: 'named 3 times' },
  { star: 'gold', label: 'first try at dawn' },
];

/** A tiny stamp in one of the colors, with what it means beside it. */
function Key({ paper }: { paper: Paper }) {
  return (
    <View style={styles.key} accessible accessibilityLabel="Stamp colors. Cream: not named yet. Bronze: named by song. Silver: named three times. Gold: named first try at dawn.">
      {KEY.map((k) => (
        <View key={k.label} style={styles.keyItem}>
          <View style={[styles.swatch, { borderColor: paper.paper, backgroundColor: stampPaper(paper, k.star), boxShadow: `0 1px 2px ${paper.shadow}` }]} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.keyText, { color: paper.ink2 }]}>{k.label}</Text>
        </View>
      ))}
    </View>
  );
}

/** How long you hold a bird to make it inactive, or active again. */
const HOLD_MS = 3000;

const SORTS = [
  { id: 'name', label: 'a to z' },
  { id: 'met', label: 'met' },
  { id: 'family', label: 'family' },
] as const;

const byName = (a: LibraryBird, b: LibraryBird) => a.commonName.localeCompare(b.commonName);

interface Section {
  title?: string;
  birds: LibraryBird[];
}

/** The library in the order you picked, split under headings where that order has them. */
function sections(library: LibraryBird[], sort: 'name' | 'met' | 'family', met: Set<string>): Section[] {
  const all = [...library].sort(byName);
  if (sort === 'met') {
    const yes = all.filter((b) => met.has(b.id));
    const no = all.filter((b) => !met.has(b.id));
    return [
      { title: `met · ${yes.length}`, birds: yes },
      { title: `not met yet · ${no.length}`, birds: no },
    ];
  }
  if (sort === 'family') {
    const families = new Map<string, LibraryBird[]>();
    for (const b of all) {
      const family = b.family ?? 'Others';
      if (!families.has(family)) families.set(family, []);
      families.get(family)!.push(b);
    }
    return [...families].sort(([a], [b]) => a.localeCompare(b)).map(([f, birds]) => ({ title: `${f.toLowerCase()} · ${birds.length}`, birds }));
  }
  return [{ birds: all }];
}

/** How many stamps to put up straight away: a couple of screens' worth. */
const FIRST = 24;

/** The sections cut off after `limit` birds. */
function upTo(list: Section[], limit: number): Section[] {
  const out: Section[] = [];
  let left = limit;
  for (const section of list) {
    if (left <= 0) break;
    out.push({ title: section.title, birds: section.birds.slice(0, left) });
    left -= section.birds.length;
  }
  return out;
}

/**
 * One bird's stamp. It takes plain values instead of reading the store, and is memoised, so
 * changing one bird redraws one stamp rather than all of them.
 */
const Stamp = memo(function Stamp({ bird, tile, paper, on, fav, met, star, onToggle }: {
  bird: LibraryBird;
  tile: number;
  paper: Paper;
  on: boolean;
  fav: boolean;
  met: boolean;
  star: Star | undefined;
  onToggle: (bird: LibraryBird, wasOn: boolean) => void;
}) {
  // Fills the stamp from the bottom while you hold it.
  const [hold] = useState(() => new Animated.Value(0));
  const fill = (to: number) => {
    hold.stopAnimation();
    Animated.timing(hold, { toValue: to, duration: to ? HOLD_MS - 150 : 150, delay: to ? 150 : 0, useNativeDriver: false }).start();
  };
  const photo = photoFor(bird.id);
  // Each stamp was stuck down a little differently.
  const tilt = ((hashStr(bird.id) % 9) - 4) * 0.7;
  return (
    <Press
      onPress={() => router.push({ pathname: '/', params: { bird: bird.id } })}
      onPressIn={() => fill(1)}
      onPressOut={() => fill(0)}
      onLongPress={() => {
        tapFeedback();
        fill(0);
        onToggle(bird, on);
      }}
      delayLongPress={HOLD_MS}
      accessibilityRole="link"
      accessibilityLabel={`${bird.commonName}${met ? '' : ', not met yet'}${star ? `, ${star} stamp` : ''}${on ? '' : ', inactive'}`}
      accessibilityHint={on ? 'Hold for three seconds to make it inactive' : 'Hold for three seconds to make it active'}
      accessibilityActions={[{ name: 'longpress', label: on ? 'Make inactive' : 'Make active' }]}
      onAccessibilityAction={() => onToggle(bird, on)}
      depth={0.95}
      style={{ width: tile }}>
      <View
        style={[
          styles.stamp,
          {
            height: tile,
            // Dots of page colour along the edge make the perforations.
            borderColor: paper.paper,
            backgroundColor: stampPaper(paper, star),
            boxShadow: `0 2px 5px ${paper.shadow}`,
            transform: [{ rotate: `${tilt}deg` }],
          },
        ]}>
        <View style={styles.photo}>
          {!met && (
            <View style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0.3 }]}>
              <Silhouette flip={hashStr(bird.id) % 2 === 0} />
            </View>
          )}
          {met && photo && (
            <Image
              source={photo.source}
              style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0.3 }]}
              contentFit="cover"
              contentPosition={focusOf(photo.credit)}
              transition={300}
            />
          )}
        </View>
        <Animated.View
          pointerEvents="none"
          style={[styles.fill, { backgroundColor: paper.dayAccent, height: hold.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
        />
        {!on && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
            <RubberStamp lines={['INACTIVE']} color={paper.dayAccent} style={{ backgroundColor: 'rgba(251,246,234,0.85)', transform: [{ rotate: '-14deg' }] }} />
          </View>
        )}
      </View>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.name, { color: on ? paper.ink : paper.ink2 }]}>
        {fav && <Text style={{ color: paper.accent }}>{'♥︎ '}</Text>}
        {bird.commonName}
      </Text>
    </Press>
  );
});

export default function LibraryScreen() {
  const { library, settings, region, mystery, update, toggleBlocked } = useStore();
  // The bird just changed, so it can be changed back.
  const [changed, setChanged] = useState<{ id: string; name: string; inactive: boolean }>();
  useEffect(() => {
    if (!changed) return;
    const timer = setTimeout(() => setChanged(undefined), 6000);
    return () => clearTimeout(timer);
  }, [changed]);
  const toggle = useCallback(
    (bird: LibraryBird, wasOn: boolean) => {
      setChanged({ id: bird.id, name: bird.commonName, inactive: wasOn });
      toggleBlocked(bird.id);
    },
    [toggleBlocked],
  );
  // The first screenful goes up at once; the rest follow a moment later.
  const [limit, setLimit] = useState(FIRST);
  useEffect(() => {
    const timer = setTimeout(() => setLimit(Number.MAX_SAFE_INTEGER), 60);
    return () => clearTimeout(timer);
  }, []);
  const met = new Set(settings.met);
  const blocked = new Set(settings.blocked);
  const favourites = new Set(settings.favourites);
  const paper = useDayPaper();
  const { width } = useScreen();
  const insets = useSafeAreaInsets();
  // Three across, so about a dozen birds fit on one screen.
  const tile = Math.floor((Math.min(width, 560) - 2 * SIDE - 2 * GAP) / 3);
  const where = settings.worldwide || !region ? 'from around the world' : `from ${REGION_NAMES[region]}`;
  const gold = Object.values(settings.scores).filter((s) => starFor(s) === 'gold').length;
  const [now] = useState(() => new Date());
  // The weekly recap shows up on Sunday evening, until you've done it.
  const sunday = openRecap(now);
  const recap = sunday !== undefined && sunday !== settings.recapDone && settings.met.length > 0;
  // Out of every bird that can still wake you, plus any you've met that no longer can.
  const possible = new Set([...library.map((b) => b.id).filter((id) => !blocked.has(id)), ...settings.met]);

  return (
    <View style={{ flex: 1 }}>
    <Page paper={paper} title="Birds" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={[styles.hand, { color: paper.accent }]}>
          met {settings.met.length} of {possible.size} birds {where}{gold ? ` · ${gold} gold` : ''}
        </Text>
        <Text style={[styles.note, { color: paper.ink2 }]}>
          A bird fills in once it has woken you. Tap one to read about it, or hold it for three seconds to make it inactive.
        </Text>
        <Key paper={paper} />
        {/* Just the one button. It turns into the recap on Sunday evening. */}
        <View style={styles.quiz}>
          <LabelTape
            color={paper.dayAccent}
            ink="#FFFFFF"
            tilt="-1deg"
            height={40}
            size={13}
            label={recap ? 'THIS WEEK’S RECAP' : 'PRACTICE THEIR SONGS'}
            onPress={() => router.navigate({ pathname: '/quiz', params: { mode: recap ? 'recap' : 'practice' } })}
          />
        </View>
        {/* Sorting is a quiet line of words, so it doesn't compete with the button. */}
        <View style={styles.sorts} accessibilityRole="radiogroup" accessibilityLabel="Sort the birds">
          {SORTS.map((o) => {
            const picked = settings.birdSort === o.id;
            return (
              <Press key={o.id} onPress={() => update({ birdSort: o.id })} hitSlop={10} accessibilityRole="radio" accessibilityState={{ checked: picked }}>
                <View style={[styles.sort, { borderBottomColor: picked ? paper.accent : 'transparent' }]}>
                  <Text style={[styles.sortText, { color: picked ? paper.accent : paper.ink2 }]}>{o.label}</Text>
                </View>
              </Press>
            );
          })}
        </View>
        {settings.birdSort === 'family' && (
          <Press onPress={() => router.navigate('/tree')} accessibilityRole="link" style={styles.treeLink}>
            <Hand paper={paper}>see the family tree →</Hand>
          </Press>
        )}
        {upTo(sections(library, settings.birdSort, met), limit).map((section) => (
          <View key={section.title ?? 'all'}>
            {section.title && <Hand paper={paper} style={styles.section}>{section.title}</Hand>}
            {section.birds.length ? (
              <View style={styles.grid}>
                {section.birds.map((bird) => (
                  <Stamp
                    key={bird.id}
                    bird={bird}
                    tile={tile}
                    paper={paper}
                    on={!blocked.has(bird.id)}
                    fav={favourites.has(bird.id)}
                    // This morning's bird doesn't fill in until you've guessed it, which would give it away.
                    met={met.has(bird.id) && mystery?.birdId !== bird.id}
                    star={starFor(settings.scores[bird.id])}
                    onToggle={toggle}
                  />
                ))}
              </View>
            ) : (
              <Text style={[styles.note, { color: paper.ink2 }]}>None yet. A bird lands here after it wakes you.</Text>
            )}
          </View>
        ))}
        <Signature paper={paper} />
      </View>
    </Page>
    {changed && (
      <View accessibilityLiveRegion="polite" style={[styles.toast, { bottom: insets.bottom + 16, backgroundColor: paper.ink }]}>
        <Text style={[styles.toastText, { color: paper.paper }]}>
          {changed.inactive ? `${changed.name} is inactive. It won’t wake you.` : `${changed.name} is active again.`}
        </Text>
        <Press
          onPress={() => {
            toggleBlocked(changed.id);
            setChanged(undefined);
          }}
          hitSlop={12}
          accessibilityRole="button">
          <Text style={[styles.undo, { color: paper.paper }]}>UNDO</Text>
        </Press>
      </View>
    )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SIDE },
  hand: { fontFamily: FONT.hand, fontSize: 26, lineHeight: 28, textAlign: 'center' },
  note: { marginTop: 4, marginHorizontal: 12, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  quiz: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  key: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', width: 310, maxWidth: '100%', rowGap: 6, marginTop: 14 },
  keyItem: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 17, height: 17, borderWidth: 3, borderStyle: 'dotted' },
  keyText: { fontFamily: FONT.hand, fontSize: 17, lineHeight: 18 },
  fill: { position: 'absolute', left: 0, right: 0, bottom: 0, opacity: 0.55 },
  toast: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14 },
  toastText: { flex: 1, fontFamily: FONT.sans, fontSize: 14, lineHeight: 19 },
  undo: { fontFamily: FONT.monoBold, fontSize: 13, letterSpacing: 1.4 },
  sorts: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 30, marginTop: 20 },
  sort: { borderBottomWidth: 2, paddingHorizontal: 2 },
  sortText: { fontFamily: FONT.hand, fontSize: 22, lineHeight: 26 },
  treeLink: { alignItems: 'center', marginTop: 16 },
  section: { marginTop: 30, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 18, marginTop: 20 },
  stamp: { padding: 5, borderWidth: 4, borderStyle: 'dotted' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  center: { alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 6, fontFamily: FONT.hand, fontSize: 19, lineHeight: 19, textAlign: 'center' },
});
