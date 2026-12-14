/**
 * The app's name, where you come across it: signed at the bottom of the pages, and as a
 * dictionary entry for "warble" in Settings.
 */
import { StyleSheet, View } from 'react-native';

import { Dots, MaskingTape } from './bits';
import { NameCollage } from './collage';
import { FONT, type Paper } from './paper';
import { Text } from './text';

/** The name in small cut-out letters, at the bottom of a page. */
export function Signature({ paper }: { paper: Paper }) {
  return (
    <View style={styles.signature} accessible accessibilityLabel="Warble Awake">
      <NameCollage name="Warble Awake" seed="warble-awake" accent={paper.dayAccent} soft={paper.daySoft} width={190} dark={paper.dark} />
    </View>
  );
}

/** A dictionary entry torn out and taped in. */
export function NameEntry({ paper }: { paper: Paper }) {
  return (
    <View
      style={[styles.entry, { backgroundColor: paper.card, boxShadow: `0 4px 12px ${paper.shadow}` }]}
      accessible
      accessibilityLabel="Warble, a verb: to sing softly with trills and runs, the way a songbird does.">
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} width={72} tilt="-4deg" style={styles.tape} />
      <View style={styles.headword}>
        <Text style={[styles.word, { color: paper.ink }]}>war·ble</Text>
        <Text style={[styles.say, { color: paper.accent }]}>as in “warble awake”</Text>
      </View>
      <Text style={[styles.kind, { color: paper.ink2 }]}>verb</Text>
      <Text style={[styles.meaning, { color: paper.ink }]}>To sing softly with trills and runs, the way a songbird does.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  signature: { alignItems: 'center', marginTop: 28 },
  entry: { marginTop: 30, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 16, transform: [{ rotate: '-1deg' }] },
  tape: { top: -11, left: '50%', marginLeft: -36 },
  headword: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 },
  word: { fontFamily: FONT.serif, fontSize: 30, lineHeight: 38 },
  say: { fontFamily: FONT.hand, fontSize: 24, lineHeight: 28 },
  kind: { fontFamily: FONT.serifItalic, fontSize: 14, lineHeight: 20 },
  meaning: { marginTop: 8, fontFamily: FONT.serif, fontSize: 18, lineHeight: 25 },
});
