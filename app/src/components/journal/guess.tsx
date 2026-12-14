/** The two parts of naming a bird by ear: the button that plays it, and the box you type into. */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { judge, suggest, type QuizBird } from '@shared/quiz';

import { Press } from '@/components/ui';
import { recordingFor, type LibraryBird } from '@/data/birds';

import { Hand, LabelTape } from './bits';
import { FONT, ICONS, type Paper } from './paper';
import { Text } from './text';

export const asQuizBird = (b: LibraryBird): QuizBird => ({ id: b.id, name: b.commonName, family: b.family });

/** The big button that plays the mystery bird. Give it a key per bird, so each gets a fresh player. */
export function Singer({ birdId, asking, paper }: { birdId: string; asking: boolean; paper: Paper }) {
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

/**
 * A box for typing the bird's name, with suggestions. Naming another bird in the same family
 * earns a hint and one more try. `onAnswer` says whether it was right, and on the first go.
 */
export function GuessBox({ bird, library, paper, giveUp, onAnswer }: {
  bird: LibraryBird;
  library: LibraryBird[];
  paper: Paper;
  /** The words on the button for not guessing. */
  giveUp: string;
  onAnswer: (right: boolean, firstTry: boolean) => void;
}) {
  const [typed, setTyped] = useState('');
  const [hinted, setHinted] = useState(false);
  // Suggestions come from your whole library, plus the answer if it's from somewhere else.
  const choices = (library.some((b) => b.id === bird.id) ? library : [...library, bird]).map(asQuizBird);

  const submit = (guess: string) => {
    if (!guess.trim()) return;
    const verdict = judge(guess, asQuizBird(bird), choices);
    if (verdict === 'family' && !hinted) {
      setHinted(true);
      setTyped('');
      return;
    }
    onAnswer(verdict === 'right', !hinted);
  };

  return (
    <View style={styles.box}>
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
        <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light height={36} size={13} label={giveUp} onPress={() => onAnswer(false, false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  singer: { alignItems: 'center', marginTop: 16, marginBottom: 12 },
  play: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  box: { alignSelf: 'stretch' },
  hint: { marginBottom: 10, fontFamily: FONT.serif, fontSize: 17, lineHeight: 24, textAlign: 'center' },
  input: { alignSelf: 'stretch', borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontFamily: FONT.sans, fontSize: 18 },
  suggestion: { borderBottomWidth: 1, paddingVertical: 12, paddingHorizontal: 6 },
  suggestionText: { fontFamily: FONT.sans, fontSize: 16 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 20 },
});
