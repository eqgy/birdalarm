/**
 * Guess mode, on the morning an alarm has rung: the bird sings and you say who it was before the
 * page about it opens. Right first time, for a bird that's woken you before, earns a gold star.
 */
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { goldEarned, starFor } from '@shared/quiz';
import type { ScheduledAlarm } from '@shared/types';

import { birdById, focusOf, photoFor } from '@/data/birds';
import { useStore } from '@/state/store';

import { Signature } from './app-name';
import { Hand, LabelTape } from './bits';
import { GuessBox, Singer } from './guess';
import { Page } from './page';
import { FONT } from './paper';
import { StarMark } from './star';
import { Text } from './text';
import { useDayPaper } from './use-day-paper';

export function MorningGuess({ alarm }: { alarm: ScheduledAlarm }) {
  const { library, settings, update } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const bird = birdById(alarm.birdId)!;
  const photo = photoFor(bird.id);
  const [right, setRight] = useState<boolean>();
  const star = starFor(settings.scores[bird.id]);

  const answer = (correct: boolean, firstTry: boolean) => {
    setRight(correct);
    if (!correct) return;
    const score = settings.scores[bird.id] ?? { right: 0 };
    const gold = score.gold || (firstTry && goldEarned(settings.mornings, bird.id, alarm.localDate));
    update({ scores: { ...settings.scores, [bird.id]: { right: score.right + 1, gold } } });
  };

  return (
    <Page paper={paper} title="Who was it?" current="today">
      <View style={[styles.page, { paddingBottom: insets.bottom + 20 }]}>
        <Singer birdId={bird.id} asking={right === undefined} paper={paper} />
        {right === undefined ? (
          <GuessBox bird={bird} library={library} paper={paper} giveUp="SHOW ME" onAnswer={answer} />
        ) : (
          <View style={styles.reveal} accessibilityLiveRegion="polite">
            <Hand paper={paper}>{right ? 'you got it!' : 'it was the'}</Hand>
            <View style={[styles.face, { borderColor: paper.card }]}>
              {photo && <Image source={photo.source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
            </View>
            <Text style={[styles.name, { color: paper.ink }]}>{bird.commonName}</Text>
            {right && star && (
              <View style={styles.earned}>
                <StarMark star={star} size={26} />
                <Text style={[styles.body, { color: paper.ink }]}>{star} star</Text>
              </View>
            )}
            <View style={{ marginTop: 12 }}>
              <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={36} size={13} label="MEET THIS BIRD" onPress={() => update({ revealed: alarm.id })} />
            </View>
          </View>
        )}
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 28 },
  reveal: { alignItems: 'center', gap: 10 },
  face: { width: 168, height: 168, borderRadius: 84, overflow: 'hidden', borderWidth: 3, backgroundColor: '#D9D1C0' },
  name: { fontFamily: FONT.serif, fontSize: 26, lineHeight: 32, textAlign: 'center' },
  earned: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  body: { fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 },
});
