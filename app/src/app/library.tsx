/** Birds: every bird in your library as a postage stamp stuck in the journal. */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Signature } from '@/components/journal/aubade';
import { RubberStamp, TICKET_CREAM } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, hashStr } from '@/components/journal/paper';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { REGION_NAMES, focusOf, photoFor } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';

const SIDE = 20;
const GAP = 14;

export default function LibraryScreen() {
  const { library, settings, region, toggleBlocked } = useStore();
  const paper = useDayPaper();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Three across, so about a dozen birds fit on one screen.
  const tile = Math.floor((Math.min(width, 560) - 2 * SIDE - 2 * GAP) / 3);
  const where = settings.worldwide || !region ? 'from around the world' : `from ${REGION_NAMES[region]}`;

  return (
    <Page paper={paper} title="Birds" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={[styles.hand, { color: paper.accent }]}>
          {library.length} birds {where}
        </Text>
        <Text style={[styles.note, { color: paper.ink2 }]}>
          Tap a bird to read about it. Press and hold one to turn it off, so it won&apos;t wake you.
        </Text>
        <View style={styles.grid}>
          {library.map((bird) => {
            const on = !settings.blocked.includes(bird.id);
            const fav = settings.favourites.includes(bird.id);
            const photo = photoFor(bird.id);
            // Each stamp was stuck down a little differently.
            const tilt = ((hashStr(bird.id) % 9) - 4) * 0.7;
            return (
              <Press
                key={bird.id}
                onPress={() => router.push({ pathname: '/', params: { bird: bird.id } })}
                onLongPress={() => toggleBlocked(bird.id)}
                delayLongPress={600}
                accessibilityRole="link"
                accessibilityLabel={`${bird.commonName}${on ? '' : ', off'}`}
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
                    {photo && (
                      <Image
                        source={photo.source}
                        style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0.3 }]}
                        contentFit="cover"
                        contentPosition={focusOf(photo.credit)}
                        transition={300}
                      />
                    )}
                  </View>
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
          })}
        </View>
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: SIDE },
  hand: { fontFamily: FONT.hand, fontSize: 26, lineHeight: 28, textAlign: 'center' },
  note: { marginTop: 4, marginHorizontal: 12, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GAP, rowGap: 18, marginTop: 24 },
  stamp: { padding: 5, borderWidth: 4, borderStyle: 'dotted' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  center: { alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 6, fontFamily: FONT.hand, fontSize: 19, lineHeight: 19, textAlign: 'center' },
});
