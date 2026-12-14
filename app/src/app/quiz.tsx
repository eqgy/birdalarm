/**
 * Practice and the weekly recap: a bird sings, you type its name. Practice picks ten birds you've
 * met; the recap asks about the ones that woke you this week. Right answers earn stars.
 * Everything happens on the phone.
 */
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openRecap, practiceRound, recapRound, starFor } from '@shared/quiz';

import { Signature } from '@/components/journal/app-name';
import { Hand, LabelTape } from '@/components/journal/bits';
import { GuessBox, Singer } from '@/components/journal/guess';
import { Page } from '@/components/journal/page';
import { FONT, type Paper } from '@/components/journal/paper';
import { StarMark } from '@/components/journal/star';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { birdById, focusOf, localDateKey, photoFor, recordingFor, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';

type Mode = 'practice' | 'recap';

function Face({ bird, size, paper }: { bird: LibraryBird; size: number; paper: Paper }) {
  const photo = photoFor(bird.id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 3, borderColor: paper.card, backgroundColor: '#D9D1C0' }}>
      {photo && <Image source={photo.source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
    </View>
  );
}

function Round({ mode, again }: { mode: Mode; again: () => void }) {
  const { library, settings, update } = useStore();
  const paper = useDayPaper();
  // The birds are chosen once, when the round starts.
  const [round] = useState(() =>
    (mode === 'recap' ? recapRound(settings.mornings, settings.met, localDateKey(), Math.random) : practiceRound(settings.met, Math.random))
      .filter((id) => birdById(id) && recordingFor(id)),
  );
  const [at, setAt] = useState(0);
  /** Set once the current bird is answered. */
  const [answer, setAnswer] = useState<boolean>();
  const [results, setResults] = useState<{ id: string; right: boolean }[]>([]);

  const bird = birdById(round[at]);

  if (!round.length) {
    return (
      <View style={styles.centre}>
        <Hand paper={paper}>nothing to practice yet</Hand>
        <Text style={[styles.body, { color: paper.ink }]}>A bird joins the quiz once its alarm has woken you.</Text>
      </View>
    );
  }

  if (!bird) {
    const right = results.filter((r) => r.right).length;
    return (
      <View style={styles.centre}>
        <Text style={[styles.score, { color: paper.ink }]}>
          {right} of {results.length}
        </Text>
        <Hand paper={paper}>{right === results.length ? 'every single one!' : right ? 'nicely done' : 'they’ll sink in'}</Hand>
        <View style={styles.list}>
          {results.map((r) => {
            const b = birdById(r.id)!;
            const star = starFor(settings.scores[r.id]);
            return (
              <Press key={r.id} onPress={() => router.push({ pathname: '/', params: { bird: r.id } })} accessibilityRole="link" accessibilityLabel={`${b.commonName}, ${r.right ? 'right' : 'missed'}`} style={styles.row}>
                <Face bird={b} size={46} paper={paper} />
                <Text style={[styles.rowName, { color: paper.ink }]}>{b.commonName}</Text>
                {star && <StarMark star={star} />}
                <Text style={[styles.mark, { color: r.right ? paper.accent : paper.ink2 }]}>{r.right ? '✓' : '✕'}</Text>
              </Press>
            );
          })}
        </View>
        <View style={styles.buttons}>
          {mode === 'practice' && <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={36} size={13} label="ANOTHER ROUND" onPress={again} />}
          <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light height={36} size={13} label="BACK TO BIRDS" onPress={() => router.navigate('/library')} />
        </View>
      </View>
    );
  }

  const settle = (right: boolean) => {
    setAnswer(right);
    setResults([...results, { id: bird.id, right }]);
    if (right) {
      const score = settings.scores[bird.id] ?? { right: 0 };
      update({ scores: { ...settings.scores, [bird.id]: { ...score, right: score.right + 1 } } });
    }
  };

  const next = () => {
    if (at === round.length - 1 && mode === 'recap') {
      const sunday = openRecap(new Date());
      if (sunday) update({ recapDone: sunday });
    }
    setAt(at + 1);
    setAnswer(undefined);
  };

  const star = starFor(settings.scores[bird.id]);

  return (
    <View style={styles.centre}>
      <Text style={[styles.count, { color: paper.ink2 }]}>
        BIRD {at + 1} OF {round.length}
      </Text>
      {/* Keyed by the bird, so each one gets a fresh player and a fresh guess box. */}
      <Singer key={`song-${bird.id}`} birdId={bird.id} asking={answer === undefined} paper={paper} />

      {answer === undefined ? (
        <GuessBox key={`guess-${bird.id}`} bird={bird} library={library} paper={paper} giveUp="NO IDEA" onAnswer={settle} />
      ) : (
        <View style={styles.reveal} accessibilityLiveRegion="polite">
          <Hand paper={paper}>{answer ? 'that’s it!' : 'it was the'}</Hand>
          <Face bird={bird} size={168} paper={paper} />
          <Text style={[styles.name, { color: paper.ink }]}>{bird.commonName}</Text>
          {answer && star && (
            <View style={styles.earned}>
              <StarMark star={star} size={26} />
              <Text style={[styles.body, { color: paper.ink }]}>{star} star</Text>
            </View>
          )}
          {bird.listen && <Text style={[styles.body, { color: paper.ink2 }]}>{bird.listen}</Text>}
          <View style={styles.buttons}>
            <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={36} size={13} label={at === round.length - 1 ? 'SEE HOW YOU DID' : 'NEXT BIRD'} onPress={next} />
          </View>
        </View>
      )}
    </View>
  );
}

export default function QuizScreen() {
  const { ready } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode: Mode = params.mode === 'recap' ? 'recap' : 'practice';
  const [session, setSession] = useState(0);

  return (
    <Page paper={paper} title={mode === 'recap' ? 'Recap' : 'Practice'} current="birds">
      <View style={[styles.page, { paddingBottom: insets.bottom + 20 }]}>
        {ready && <Round key={`${mode}${session}`} mode={mode} again={() => setSession(session + 1)} />}
        <Text style={[styles.footnote, { color: paper.ink2 }]}>One right answer earns a bird a bronze star. Three make it silver.</Text>
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 28 },
  centre: { alignItems: 'center' },
  count: { fontFamily: FONT.mono, fontSize: 11, letterSpacing: 1.6 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 20 },
  reveal: { alignItems: 'center', gap: 10, alignSelf: 'stretch' },
  name: { fontFamily: FONT.serif, fontSize: 26, lineHeight: 32, textAlign: 'center' },
  earned: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  body: { fontFamily: FONT.sans, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  score: { fontFamily: FONT.serif, fontSize: 52, lineHeight: 62 },
  list: { alignSelf: 'stretch', marginTop: 18, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowName: { flex: 1, fontFamily: FONT.serif, fontSize: 17 },
  mark: { fontFamily: FONT.sans, fontSize: 20, width: 22, textAlign: 'center' },
  footnote: { marginTop: 28, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
