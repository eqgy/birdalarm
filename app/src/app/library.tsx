/** Birds: a stamp album. Each bird is a silhouette until its alarm has woken you. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { openRecap, starFor } from '@shared/quiz';

import { Signature } from '@/components/journal/aubade';
import { Choice, Hand, LabelTape, RubberStamp, TICKET_CREAM } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, hashStr, type Paper } from '@/components/journal/paper';
import { StarMark } from '@/components/journal/star';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { REGION_NAMES, focusOf, photoFor, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';

const SIDE = 20;
const GAP = 14;

const SORTS = [
  { id: 'name', label: 'A TO Z' },
  { id: 'met', label: 'MET' },
  { id: 'family', label: 'FAMILY' },
] as const;

const byName = (a: LibraryBird, b: LibraryBird) => a.commonName.localeCompare(b.commonName);

/** The library in the order you picked, split under headings where that order has them. */
function sections(library: LibraryBird[], sort: 'name' | 'met' | 'family', met: string[]): { title?: string; birds: LibraryBird[] }[] {
  const all = [...library].sort(byName);
  if (sort === 'met') {
    const yes = all.filter((b) => met.includes(b.id));
    const no = all.filter((b) => !met.includes(b.id));
    return [
      { title: `met · ${yes.length}`, birds: yes },
      { title: `not met yet · ${no.length}`, birds: no },
    ];
  }
  if (sort === 'family') {
    const families = [...new Set(all.map((b) => b.family ?? 'Others'))].sort();
    return families.map((f) => {
      const birds = all.filter((b) => (b.family ?? 'Others') === f);
      return { title: `${f.toLowerCase()} · ${birds.length}`, birds };
    });
  }
  return [{ birds: all }];
}

/** A perched songbird in solid ink, for birds you haven't met. */
function Silhouette({ flip }: { flip: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]}>
      <Svg width="82%" height="82%" viewBox="0 0 100 100" style={{ transform: [{ scaleX: flip ? -1 : 1 }] }}>
        <Path
          d="M10 84 L33 60 C32 47 40 36 52 32 C54 22 62 16 71 18 C77 19 81 23 82 28 L94 32 L82 37 C83 52 74 65 60 69 C52 71 45 70 41 68 L20 88 Z"
          fill="#5B5144"
        />
        <Path d="M52 68 L51 82 M62 67 L65 82 M30 83 L88 83" stroke="#5B5144" strokeWidth={3.5} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

function Stamp({ bird, tile, paper }: { bird: LibraryBird; tile: number; paper: Paper }) {
  const { settings, toggleBlocked } = useStore();
  const on = !settings.blocked.includes(bird.id);
  const fav = settings.favourites.includes(bird.id);
  const met = settings.met.includes(bird.id);
  const star = starFor(settings.scores[bird.id]);
  const photo = photoFor(bird.id);
  // Each stamp was stuck down a little differently.
  const tilt = ((hashStr(bird.id) % 9) - 4) * 0.7;
  return (
    <Press
      onPress={() => router.push({ pathname: '/', params: { bird: bird.id } })}
      onLongPress={() => toggleBlocked(bird.id)}
      delayLongPress={600}
      accessibilityRole="link"
      accessibilityLabel={`${bird.commonName}${met ? '' : ', not met yet'}${star ? `, ${star} star` : ''}${on ? '' : ', off'}`}
      accessibilityHint={on ? 'Hold to turn off' : 'Hold to turn back on'}
      accessibilityActions={[{ name: 'longpress', label: on ? 'Turn off' : 'Turn on' }]}
      onAccessibilityAction={() => toggleBlocked(bird.id)}
      depth={0.95}
      style={{ width: tile }}>
      <View
        style={[
          styles.stamp,
          {
            height: tile,
            // Dots of page colour along the edge make the perforations.
            borderColor: paper.paper,
            backgroundColor: paper.dark ? '#E2DDD3' : TICKET_CREAM,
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
        {star && (
          <View pointerEvents="none" style={styles.star}>
            <StarMark star={star} size={22} />
          </View>
        )}
        {!on && (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center]}>
            <RubberStamp lines={['OFF']} color={paper.dayAccent} style={{ backgroundColor: 'rgba(251,246,234,0.85)', transform: [{ rotate: '-14deg' }] }} />
          </View>
        )}
      </View>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.name, { color: on ? paper.ink : paper.ink2 }]}>
        {fav && <Text style={{ color: paper.accent }}>{'♥︎ '}</Text>}
        {bird.commonName}
      </Text>
    </Press>
  );
}

export default function LibraryScreen() {
  const { library, settings, region, update } = useStore();
  const paper = useDayPaper();
  const { width } = useWindowDimensions();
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
  const possible = new Set([...library.map((b) => b.id).filter((id) => !settings.blocked.includes(id)), ...settings.met]);

  return (
    <Page paper={paper} title="Birds" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={[styles.hand, { color: paper.accent }]}>
          met {settings.met.length} of {possible.size} birds {where}{gold ? ` · ${gold} gold` : ''}
        </Text>
        <Text style={[styles.note, { color: paper.ink2 }]}>
          A bird fills in once it has woken you. Tap one to read about it, or press and hold to turn it off.
        </Text>
        <View style={styles.quiz}>
          {recap && (
            <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.2deg" height={40} size={13} label="THIS WEEK’S RECAP" onPress={() => router.navigate({ pathname: '/quiz', params: { mode: 'recap' } })} />
          )}
          <LabelTape color={recap ? paper.tapeB : paper.dayAccent} ink={recap ? paper.tapeBInk : '#FFFFFF'} light={recap} tilt="1deg" height={40} size={13} label="PRACTISE THEIR SONGS" onPress={() => router.navigate({ pathname: '/quiz', params: { mode: 'practice' } })} />
        </View>
        <View style={styles.sorts}>
          {SORTS.map((o, i) => (
            <Choice key={o.id} paper={paper} tilt={i % 2 ? '1.5deg' : '-1.5deg'} label={o.label} selected={settings.birdSort === o.id} onPress={() => update({ birdSort: o.id })} />
          ))}
        </View>
        <View style={styles.treeLink}>
          <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="0.8deg" height={34} size={12} label="SEE THE FAMILY TREE →" accessibilityLabel="See the family tree" onPress={() => router.navigate('/tree')} />
        </View>
        {sections(library, settings.birdSort, settings.met).map((section) => (
          <View key={section.title ?? 'all'}>
            {section.title && <Hand paper={paper} style={styles.section}>{section.title}</Hand>}
            {section.birds.length ? (
              <View style={styles.grid}>
                {section.birds.map((bird) => (
                  <Stamp key={bird.id} bird={bird} tile={tile} paper={paper} />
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
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SIDE },
  hand: { fontFamily: FONT.hand, fontSize: 26, lineHeight: 28, textAlign: 'center' },
  note: { marginTop: 4, marginHorizontal: 12, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  quiz: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  star: { position: 'absolute', right: 1, top: 1 },
  sorts: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  treeLink: { alignItems: 'center', marginTop: 14 },
  section: { marginTop: 30, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 18, marginTop: 20 },
  stamp: { padding: 5, borderWidth: 4, borderStyle: 'dotted' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  center: { alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 6, fontFamily: FONT.hand, fontSize: 19, lineHeight: 19, textAlign: 'center' },
});
