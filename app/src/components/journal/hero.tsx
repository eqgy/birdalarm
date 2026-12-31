/**
 * The top of the Today page: the newspaper clipping with its date stamp, a handwritten note
 * and the play button.
 */
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Press } from '@/components/ui';

import { previewVariant } from './preview-variant';
import { type Focus } from '@/data/birds';

import { DateStamp, TICKET_CREAM } from './bits';
import { Clipping, clippingBox } from './clipping';
import { PlayGlyph, type Song } from './folders';
import { FONT, type Paper } from './paper';
import { Text, useTextScale } from './text';

// Above the clipping, and below it.
const ABOVE = 12;
const BELOW = 18 - 20;

/**
 * Space the clipping area takes on the page. Give the photo's shape and the room there is, and
 * a tall photo gets a taller clipping if it fits.
 */
export const areaH = (width: number, shape?: number, room?: number) =>
  ABOVE + clippingBox(width, shape, room === undefined ? undefined : room - ABOVE - BELOW).h + BELOW + (ACTS === 3 ? UNDER : 0);

/**
 * Favourite and Share sit beside the play button (?acts=): 1 round buttons along the clipping's
 * bottom edge, 2 stacked in the gap beside the clipping, 3 plain icons in a row under it.
 */
const ACTS = previewVariant('acts', 1);
/** Room the row of look 3 adds under the clipping. */
const UNDER = 44;
/** How big the date stamp is (?stamp=): 1 as it was, 2 smaller, 3 smallest. */
const STAMP = [98, 80, 66][previewVariant('stamp', 2) - 1] ?? 80;

const HEART = 'M12 20.3s-7.6-4.5-9.4-9.3C1.4 7.8 3.5 4.6 6.9 4.6c2.1 0 3.7 1.2 5.1 3.1 1.4-1.9 3-3.1 5.1-3.1 3.4 0 5.5 3.2 4.3 6.4-1.8 4.8-9.4 9.3-9.4 9.3z';
const SHARE = 'M12 3.5v11.5M7.8 7.6 12 3.5l4.2 4.1M7 10.5H5.8a1.3 1.3 0 0 0-1.3 1.3v7.4a1.3 1.3 0 0 0 1.3 1.3h12.4a1.3 1.3 0 0 0 1.3-1.3v-7.4a1.3 1.3 0 0 0-1.3-1.3H17';

/** A heart or share icon, as a round paper button or bare ink. */
function Icon({ d, filled, label, onPress, paper, bare, at }: {
  d: string; filled?: boolean; label: string; onPress: () => void; paper: Paper; bare?: boolean; at: { left: number; top: number };
}) {
  const size = bare ? 40 : 42;
  return (
    <Press
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      depth={0.9}
      style={[
        { position: 'absolute', left: at.left, top: at.top, width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
        !bare && { backgroundColor: paper.dark ? '#E2DDD3' : TICKET_CREAM, borderWidth: 3, borderColor: paper.paper, boxShadow: `0 4px 10px ${paper.shadow}` },
      ]}>
      <Svg width={bare ? 24 : 20} height={bare ? 24 : 20} viewBox="0 0 24 24">
        <Path d={d} fill={filled ? (bare ? paper.accent : paper.dayAccent) : 'none'} stroke={bare ? paper.accent : paper.dayAccent} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Press>
  );
}

/**
 * The clipping, with the date stamp on its corner, the play button on its bottom right corner,
 * and "hear its song" written in the gap beside it with an arrow down to the button.
 */
export function ClippingArea({
  width, room, paper, date, birdId, name, photo, shape, focus, caption, credit, alt, ring, stampDay, stampMonth, dateLong, song, still, onZoom, fav, onFav, onShare,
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
  fav: boolean;
  onFav: () => void;
  /** Left out for a bird looked up from the library. */
  onShare?: () => void;
}) {
  // With large text there's no room for the note and its arrow; the button says what it does.
  const big = useTextScale() >= 1.3;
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
        <Clipping date={date} birdId={birdId} width={clipW} height={sheetH} photo={photo} focus={focus} caption={caption} credit={credit} paper={paper} still={still} alt={alt} onPress={onZoom} captionRoom={ACTS === 1 ? (onShare ? 140 : 88) : 30} />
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
        size={STAMP}
        style={{ position: 'absolute', left: right - STAMP * 0.35, top: -STAMP * 0.1, transform: [{ rotate: '8deg' }] }}
      />
      {song.available && !big && ACTS !== 2 && (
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
      {ACTS === 1 && (
        <>
          <Icon d={HEART} filled={fav} label={fav ? 'Favorite. Tap to remove' : 'Add to favorites'} onPress={onFav} paper={paper} at={{ left: bx - 30 - (onShare ? 104 : 52), top: by - 21 }} />
          {onShare && <Icon d={SHARE} label="Share" onPress={onShare} paper={paper} at={{ left: bx - 82, top: by - 21 }} />}
        </>
      )}
      {ACTS === 2 && (
        <>
          <Icon d={HEART} filled={fav} label={fav ? 'Favorite. Tap to remove' : 'Add to favorites'} onPress={onFav} paper={paper} at={{ left: right + 10 + noteW / 2 - 21, top: by - (onShare ? 126 : 70) }} />
          {onShare && <Icon d={SHARE} label="Share" onPress={onShare} paper={paper} at={{ left: right + 10 + noteW / 2 - 21, top: by - 74 }} />}
        </>
      )}
      {ACTS === 3 && (
        <>
          <Icon bare d={HEART} filled={fav} label={fav ? 'Favorite. Tap to remove' : 'Add to favorites'} onPress={onFav} paper={paper} at={{ left: bx - 30 - (onShare ? 100 : 50), top: ABOVE + sheetH + 2 }} />
          {onShare && <Icon bare d={SHARE} label="Share" onPress={onShare} paper={paper} at={{ left: bx - 80, top: ABOVE + sheetH + 2 }} />}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  play: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
});
