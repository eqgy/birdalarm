/**
 * The top of the Today page: a label-maker bar (next alarm, Birds, Settings), and the
 * newspaper clipping with its date stamp, a handwritten note and the play button.
 */
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Press } from '@/components/ui';
import { type Focus } from '@/data/birds';

import { DateStamp, LabelTape } from './bits';
import { Clipping, SHEET_H } from './clipping';
import { PlayGlyph, type Song } from './folders';
import { FONT, ICONS, type Paper } from './paper';

/** Height of the bar's tape row, below the status bar. */
export const BAR_ROW = 52;

export function TopBar({ paper, top, margin, alarm, onAlarm, onBirds, onSettings }: {
  paper: Paper;
  /** Safe area at the top of the screen. */
  top: number;
  margin: number;
  /** Next alarm, e.g. "6:30 AM"; undefined when none is set. */
  alarm?: string;
  onAlarm: () => void;
  onBirds: () => void;
  onSettings: () => void;
}) {
  return (
    <View style={[styles.bar, { height: top + BAR_ROW, backgroundColor: paper.paper }]}>
      <View style={[styles.row, { left: margin, right: margin, top: top + 8 }]}>
        <LabelTape
          color={paper.dayAccent}
          ink="#FFFFFF"
          tilt="-1.5deg"
          height={36}
          icon={ICONS.alarm}
          label={alarm ? alarm.toUpperCase() : 'SET ALARM'}
          onPress={onAlarm}
          accessibilityLabel={alarm ? `Next alarm ${alarm}. Change it` : 'No alarm set. Set one'}
        />
        <View style={{ flex: 1 }} />
        <LabelTape color={paper.tapeB} ink={paper.tapeBInk} tilt="1.2deg" height={32} size={14} label="BIRDS" light onPress={onBirds} />
        <LabelTape color={paper.tapeB} ink={paper.tapeBInk} tilt="-2deg" height={32} icon={ICONS.sliders} light onPress={onSettings} accessibilityLabel="Settings" />
      </View>
    </View>
  );
}

/** Space the clipping area takes on the page. */
const AREA_H = 12 + 280 + 18;

/**
 * The clipping, with the date stamp on its corner, the play button on its bottom right corner,
 * and "hear its song" written in the gap beside it with an arrow down to the button.
 */
export function ClippingArea({
  width, paper, date, birdId, name, photo, focus, caption, credit, alt, ring, stampDay, stampMonth, dateLong, song, still,
}: {
  width: number;
  paper: Paper;
  date: string;
  birdId: string;
  name: string;
  photo?: number;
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
}) {
  const clipW = Math.round(width * 0.75);
  const right = clipW;
  const bx = right - 4;
  const by = 12 + 280 - 16;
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
    <View style={{ height: AREA_H, alignSelf: 'stretch' }}>
      <View style={{ position: 'absolute', left: 0, top: 12, width: clipW, height: SHEET_H }}>
        <Clipping date={date} birdId={birdId} width={clipW} photo={photo} focus={focus} caption={caption} credit={credit} paper={paper} still={still} alt={alt} />
      </View>
      <DateStamp
        ring={ring}
        day={stampDay}
        month={stampMonth}
        // After dark it is a sticker in the bird's colour with dark ink, readable over the photo and the page.
        color={paper.dark ? paper.onAccent : paper.accent}
        fill={paper.dark ? paper.accent : 'none'}
        speck={paper.dark ? paper.accent : paper.paper}
        accessibilityLabel={dateLong}
        style={{ position: 'absolute', left: right - 34, top: -10, opacity: paper.dark ? 1 : 0.9, transform: [{ rotate: '12deg' }] }}
      />
      {song.available && (
        <>
          {/* Sits on the top of the arrow, whether it takes one line or two. */}
          <View style={{ position: 'absolute', left: right + 10, top: 60, height: 92, width: noteW, justifyContent: 'flex-end' }}>
            <Text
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
  bar: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 10 },
  play: { position: 'absolute', width: 60, height: 60, borderRadius: 30, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
});
