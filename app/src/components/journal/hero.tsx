/**
 * The top of the Today page: the newspaper clipping with its date stamp, a handwritten note
 * and the play button.
 */
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Press } from '@/components/ui';
import { type Focus } from '@/data/birds';

import { DateStamp, TICKET_CREAM } from './bits';
import { Clipping, clippingBox } from './clipping';
import { PlayGlyph, type Song } from './folders';
import { FONT, type Paper } from './paper';
import { Text } from './text';

// Above the clipping, and below it.
const ABOVE = 12;
const BELOW = 18 - 20;

/**
 * Space the clipping area takes on the page. Give the photo's shape and the room there is, and
 * a tall photo gets a taller clipping if it fits.
 */
export const areaH = (width: number, shape?: number, room?: number) =>
  ABOVE + clippingBox(width, shape, room === undefined ? undefined : room - ABOVE - BELOW).h + BELOW;

/**
 * The clipping, with the date stamp on its corner, the play button on its bottom right corner,
 * and "hear its song" written in the gap beside it with an arrow down to the button.
 */
export function ClippingArea({
  width, room, paper, date, birdId, name, photo, shape, focus, caption, credit, alt, ring, stampDay, stampMonth, dateLong, song, still, onZoom,
}: {
  width: number;
  /** Height the area may take, so a tall photo can use empty space on the page. */
  room?: number;
  paper: Paper;
  date: string;
  birdId: string;
  name: string;
  photo?: number;
  /** The photo's height / width. */
  shape?: number;
  focus?: Focus;
  caption: string;
  credit?: string;
  alt: string;
  ring: string;
  stampDay: string;
  stampMonth: string;
  dateLong: string;
  song: Song;
  still: boolean;
  /** Opens the photo full screen. */
  onZoom: () => void;
}) {
  const { w: clipW, h: sheetH } = clippingBox(width, shape, room === undefined ? undefined : room - ABOVE - BELOW);
  const right = clipW;
  const bx = right - 4;
  const by = ABOVE + sheetH - 20 - 16;
  const noteW = width - right - 10;
  const nx = right + 10 + noteW / 2;
  const from = [nx + 2, 154];
  const c1 = [nx + 16, 194];
  const c2 = [bx + 36, by - 58];
  const to = [bx + 20, by - 30];
  const dx = to[0]! - c2[0]!;
  const dy = to[1]! - c2[1]!;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const head = (a: number) => [to[0]! - 10 * (ux * Math.cos(a) - uy * Math.sin(a)), to[1]! - 10 * (ux * Math.sin(a) + uy * Math.cos(a))];
  const [h1, h2] = [head(0.55), head(-0.55)];
  const r = (v: number) => v.toFixed(1);
  const line = `M${r(from[0]!)} ${r(from[1]!)} C ${r(c1[0]!)} ${r(c1[1]!)}, ${r(c2[0]!)} ${r(c2[1]!)}, ${r(to[0]!)} ${r(to[1]!)}`;
  const arrowHead = `M${r(h1[0]!)} ${r(h1[1]!)} L ${r(to[0]!)} ${r(to[1]!)} L ${r(h2[0]!)} ${r(h2[1]!)}`;

  return (
    <View style={{ height: areaH(width, shape, room), alignSelf: 'stretch' }}>
      <View style={{ position: 'absolute', left: 0, top: ABOVE, width: clipW, height: sheetH }}>
        <Clipping date={date} birdId={birdId} width={clipW} height={sheetH} photo={photo} focus={focus} caption={caption} credit={credit} paper={paper} still={still} alt={alt} onPress={onZoom} />
      </View>
      <DateStamp
        ring={ring}
        day={stampDay}
        month={stampMonth}
        // A solid sticker, so it can be read over the photo: cream with ink in the bird's colour,
        // or the other way round in the dark.
        color={paper.dark ? paper.onAccent : paper.accent}
        fill={paper.dark ? paper.accent : TICKET_CREAM}
        outline={!paper.dark}
        speck={paper.dark ? paper.accent : TICKET_CREAM}
        accessibilityLabel={dateLong}
        style={{ position: 'absolute', left: right - 34, top: -10, transform: [{ rotate: '8deg' }] }}
      />
      {song.available && (
        <>
          {/* Sits on the top of the arrow, whether it takes one line or two. */}
          <View style={{ position: 'absolute', left: right + 10, top: 60, height: 92, width: noteW, justifyContent: 'flex-end' }}>
            <Text maxFontSizeMultiplier={1.15}
              importantForAccessibility="no"
              accessibilityElementsHidden
              style={{ textAlign: 'center', color: paper.accent, fontFamily: FONT.hand, fontSize: 21, lineHeight: 21, transform: [{ rotate: '5deg' }] }}>
              hear its song
            </Text>
          </View>
          <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
            <Path d={line} fill="none" stroke={paper.accent} strokeWidth={2.2} strokeLinecap="round" />
            <Path d={arrowHead} fill="none" stroke={paper.accent} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </>
      )}
      <Press
        disabled={!song.available}
        onPress={song.toggle}
        accessibilityLabel={song.available ? (song.playing ? 'Pause the song' : `Play the ${name}'s song`) : 'No recording yet'}
        depth={0.9}
        style={[
          styles.play,
          {
            left: bx - 30,
            top: by - 30,
            borderColor: paper.paper,
            backgroundColor: paper.accent,
            boxShadow: `0 6px 16px ${paper.shadow}`,
            opacity: song.available ? 1 : 0.45,
          },
        ]}>
        <PlayGlyph playing={song.playing} color={paper.onAccent} size={18} />
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  play: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
});
