/**
 * First launch: shows the region the phone suggests and asks you to confirm it, since your region
 * decides which birds wake you and who you share a bird with.
 */
import { StyleSheet, View } from 'react-native';

import { Dots, LabelTape, MaskingTape } from '@/components/journal/bits';
import { FONT } from '@/components/journal/paper';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { REGION_NAMES } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';

export function RegionCheck() {
  const { ready, settings, detectedRegion, update } = useStore();
  const paper = useDayPaper();
  if (!ready || settings.regionConfirmed) return null;

  const choose = (region: string) => update({ region, regionConfirmed: true });
  const others = Object.entries(REGION_NAMES).filter(([id]) => id !== detectedRegion);

  return (
    <View style={[StyleSheet.absoluteFill, styles.back]}>
      <View style={[styles.card, { backgroundColor: paper.card }]}>
        <Dots color={paper.dot} />
        <MaskingTape color={paper.tape} tilt="-3deg" style={styles.tape} />
        <Text style={[styles.welcome, { color: paper.accent }]}>welcome to aubade</Text>
        <Text style={[styles.say, { color: paper.ink2 }]}>say “oh-BAHD”: a song that greets the dawn</Text>
        <Text style={[styles.title, { color: paper.ink }]}>
          {detectedRegion ? `Are you in ${REGION_NAMES[detectedRegion]}?` : 'Where are you?'}
        </Text>
        <Text style={[styles.body, { color: paper.ink }]}>
          Your region decides which birds wake you. Everyone in the same region hears the same bird each morning.
        </Text>
        <View style={styles.buttons}>
          {detectedRegion && (
            <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.5deg" height={44} size={16} label="YES" onPress={() => choose('auto')} />
          )}
          {others.map(([id, name], i) => (
            <LabelTape
              key={id}
              color={paper.tapeB}
              ink={paper.tapeBInk}
              light
              tilt={i % 2 ? '-1deg' : '1.2deg'}
              height={40}
              size={14}
              label={(detectedRegion ? `No, ${name}` : name).toUpperCase()}
              onPress={() => choose(id)}
            />
          ))}
        </View>
        <Text style={[styles.later, { color: paper.ink2 }]}>you can change this later in settings</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 28 },
  card: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 22, transform: [{ rotate: '-0.8deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -40 },
  welcome: { fontFamily: FONT.hand, fontSize: 30, lineHeight: 33, textAlign: 'center' },
  say: { marginTop: 2, marginBottom: 18, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  title: { fontFamily: FONT.serif, fontSize: 28, lineHeight: 34, textAlign: 'center' },
  body: { marginTop: 12, fontFamily: FONT.sans, fontSize: 16, lineHeight: 24, textAlign: 'center' },
  buttons: { alignItems: 'center', gap: 16, marginTop: 24 },
  later: { marginTop: 20, fontFamily: FONT.hand, fontSize: 21, lineHeight: 23, textAlign: 'center' },
});
