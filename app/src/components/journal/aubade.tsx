/**
 * The app's name, where you come across it: signed at the bottom of the pages, and with how to
 * say it, since an aubade (a song to greet the dawn) isn't a word most people have heard aloud.
 */
import { StyleSheet, View } from 'react-native';

import { Dots, MaskingTape } from './bits';
import { NameCollage } from './collage';
import { FONT, type Paper } from './paper';
import { Text } from './text';

/** The name in small cut-out letters, at the bottom of a page. */
export function Signature({ paper }: { paper: Paper }) {
  return (
    <View style={styles.signature} accessible accessibilityLabel="Aubade">
      <NameCollage name="Aubade" seed="aubade" accent={paper.dayAccent} soft={paper.daySoft} width={128} dark={paper.dark} />
    </View>
  );
}

/** A dictionary entry torn out and taped in. */
export function Pronunciation({ paper }: { paper: Paper }) {
  return (
    <View
      style={[styles.entry, { backgroundColor: paper.card, boxShadow: `0 4px 12px ${paper.shadow}` }]}
      accessible
      accessibilityLabel="Aubade, pronounced oh-bahd. A noun: a song or poem that greets the dawn.">
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} width={72} tilt="-4deg" style={styles.tape} />
      <View style={styles.headword}>
        <Text style={[styles.word, { color: paper.ink }]}>au·bade</Text>
        <Text style={[styles.say, { color: paper.accent }]}>say “oh-BAHD”</Text>
      </View>
      <Text style={[styles.kind, { color: paper.ink2 }]}>noun, from French</Text>
      <Text style={[styles.meaning, { color: paper.ink }]}>A song or poem that greets the dawn.</Text>
      <Text style={[styles.tip, { color: paper.ink2 }]}>The “au” is a plain “oh”, and “bade” rhymes with “nod”.</Text>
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
  tip: { marginTop: 8, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19 },
});
