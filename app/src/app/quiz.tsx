/**
 * Practice and the weekly recap: a bird sings, you type its name. Practice picks ten birds you've
 * met; the recap asks about the ones that woke you this week. Right answers earn stars.
 * Everything happens on the phone.
 */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { judge, openRecap, practiceRound, recapRound, starFor, suggest, type QuizBird } from '@shared/quiz';

import { Signature } from '@/components/journal/aubade';
import { Hand, LabelTape } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, ICONS, type Paper } from '@/components/journal/paper';
import { StarMark } from '@/components/journal/star';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { birdById, focusOf, localDateKey, photoFor, recordingFor, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';

type Mode = 'practice' | 'recap';

const asQuizBird = (b: LibraryBird): QuizBird => ({ id: b.id, name: b.commonName, family: b.family });

function Face({ bird, size, paper }: { bird: LibraryBird; size: number; paper: Paper }) {
  const photo = photoFor(bird.id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 3, borderColor: paper.card, backgroundColor: '#D9D1C0' }}>
      {photo && <Image source={photo.source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
    </View>
  );
}

/** The big button that plays the mystery bird. */
function Singer({ birdId, asking, paper }: { birdId: string; asking: boolean; paper: Paper }) {
  const player = useAudioPlayer(recordingFor(birdId)?.source ?? null);
  const status = useAudioPlayerStatus(player);
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => () => player.pause(), [player]));
  const toggle = () => {
    if (status.playing) return player.pause();
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.2)) player.seekTo(0);
    player.play();
  };
  return (
    <View style={styles.singer}>
      <Press onPress={toggle} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pause the song' : 'Play the song'} style={[styles.play, { backgroundColor: paper.dayAccent }]}>
        <Svg width={40} height={40} viewBox="0 0 24 24">
          <Path d={status.playing ? 'M7 5 h4 v14 h-4 Z M13 5 h4 v14 h-4 Z' : ICONS.play} fill="#FFFFFF" />
        </Svg>
      </Press>
      {asking && <Hand paper={paper} style={{ marginTop: 10 }}>who is this?</Hand>}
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
  const [typed, setTyped] = useState('');
  const [hinted, setHinted] = useState(false);
  /** Set once the current bird is answered. */
  const [answer, setAnswer] = useState<boolean>();
  const [results, setResults] = useState<{ id: string; right: boolean }[]>([]);

  const bird = birdById(round[at]);

  // Suggestions come from your whole library, plus the answer if it's from somewhere else.
  const choices = (bird && !library.some((b) => b.id === bird.id) ? [...library, bird] : library).map(asQuizBird);

  if (!round.length) {
    return (
      <View style={styles.centre}>
        <Hand paper={paper}>nothing to practise yet</Hand>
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

  const submit = (guess: string) => {
    if (!guess.trim()) return;
    const verdict = judge(guess, asQuizBird(bird), choices);
    if (verdict === 'family' && !hinted) {
      setHinted(true);
      setTyped('');
      return;
    }
    settle(verdict === 'right');
  };

  const next = () => {
    if (at === round.length - 1 && mode === 'recap') {
      const sunday = openRecap(new Date());
      if (sunday) update({ recapDone: sunday });
    }
    setAt(at + 1);
    setTyped('');
    setHinted(false);
    setAnswer(undefined);
  };

  const star = starFor(settings.scores[bird.id]);

  return (
    <View style={styles.centre}>
      <Text style={[styles.count, { color: paper.ink2 }]}>
        BIRD {at + 1} OF {round.length}
      </Text>
      {/* Keyed by the bird, so each one gets a fresh player. */}
      <Singer key={bird.id} birdId={bird.id} asking={answer === undefined} paper={paper} />

      {answer === undefined ? (
        <>
          {hinted && (
            <Text accessibilityLiveRegion="polite" style={[styles.hint, { color: paper.accent }]}>
              Right family! It’s one of the {bird.family?.toLowerCase()}. One more try.
            </Text>
          )}
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => submit(typed)}
            placeholder="Type the bird’s name"
            placeholderTextColor={paper.ink2}
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="done"
            accessibilityLabel="Bird’s name"
            style={[styles.input, { color: paper.ink, backgroundColor: paper.card, borderColor: paper.dash }]}
          />
          {suggest(typed, choices).map((s) => (
            <Press key={s.id} onPress={() => submit(s.name)} accessibilityRole="button" style={[styles.suggestion, { borderColor: paper.dash }]}>
              <Text style={[styles.suggestionText, { color: paper.ink }]}>{s.name}</Text>
            </Press>
          ))}
          <View style={styles.buttons}>
            <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={36} size={13} label="THAT’S MY GUESS" onPress={() => submit(typed)} />
            <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light height={36} size={13} label="NO IDEA" onPress={() => settle(false)} />
          </View>
        </>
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
  singer: { alignItems: 'center', marginTop: 16, marginBottom: 12 },
  play: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  hint: { marginBottom: 10, fontFamily: FONT.serif, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  input: { alignSelf: 'stretch', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontFamily: FONT.sans, fontSize: 18 },
  suggestion: { alignSelf: 'stretch', borderBottomWidth: 1, paddingVertical: 12, paddingHorizontal: 6 },
  suggestionText: { fontFamily: FONT.sans, fontSize: 16 },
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
