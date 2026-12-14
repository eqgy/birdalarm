/**
 * A bird as a postage stamp: a photo (or a silhouette, until the bird has woken you) in a cream
 * mat with perforated edges. The paper changes color with the level the bird has earned.
 */
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import type { Star } from '@shared/quiz';

import { MaskingTape, TICKET_CREAM } from './bits';
import { FONT, hashStr, type Paper } from './paper';
import { Silhouette } from './silhouette';
import { STAMP_PAPER } from './star';
import { Text } from './text';
import { Press } from '@/components/ui';
import { type Focus, focusOf } from '@/data/birds';

/** A stamp's paper: cream, or bronze, silver or gold once the bird's song has been named. */
export const stampPaper = (paper: Paper, star: Star | undefined) =>
  star ? STAMP_PAPER[star][paper.dark ? 'dark' : 'light'] : paper.dark ? '#E2DDD3' : TICKET_CREAM;

/** One stamp with the bird's name under it. A stamp with no `onPress` just sits there. */
export function MiniStamp({ name, photo, focus, silhouette, star, size, paper, mine, onPress }: {
  name: string;
  photo?: number;
  focus?: Focus;
  /** Show the silhouette instead of the photo, for a bird that hasn't woken you yet. */
  silhouette?: boolean;
  star?: Star;
  /** Width of the stamp. */
  size: number;
  paper: Paper;
  /** The bird whose page you came from: it's taped down. */
  mine?: boolean;
  onPress?: () => void;
}) {
  const seed = hashStr(name);
  // Each one was stuck down a little differently.
  const tilt = ((seed % 9) - 4) * 0.8;
  const body = (
    <>
      <View
        style={[
          styles.stamp,
          { width: size, height: size, borderColor: paper.paper, backgroundColor: stampPaper(paper, star), boxShadow: `0 2px 5px ${paper.shadow}`, transform: [{ rotate: `${tilt}deg` }] },
        ]}>
        <View style={styles.photo}>
          {silhouette || !photo ? <Silhouette flip={seed % 2 === 0} /> : <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(focus)} />}
        </View>
        {mine && <MaskingTape color={paper.tape} width={44} tilt="-5deg" style={{ top: -12, left: size / 2 - 22 }} />}
      </View>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.name, { width: size + 8, color: mine ? paper.accent : paper.ink, fontFamily: mine ? FONT.hand : FONT.handLight }]}>
        {name}
      </Text>
    </>
  );
  return onPress ? (
    <Press onPress={onPress} accessibilityRole="link" accessibilityLabel={`${name}${silhouette ? ', not met yet' : ''}${star ? `, ${star} stamp` : ''}`} style={styles.item}>
      {body}
    </Press>
  ) : (
    <View style={styles.item} accessible accessibilityLabel={name}>{body}</View>
  );
}

const styles = StyleSheet.create({
  item: { alignItems: 'center' },
  stamp: { padding: 4, borderWidth: 3, borderStyle: 'dotted' },
  photo: { flex: 1, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  name: { marginTop: 5, fontSize: 17, lineHeight: 17, textAlign: 'center' },
});
