/**
 * The picture the Share button sends: the bird's clipping with its date stamp, and its name in
 * cut-out letters underneath. It's saved as a PNG with nothing behind it, so it can be pasted
 * onto anything. It goes with a line about your morning; you see both, then send them.
 */
import { useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { Modal, Platform, Share, StyleSheet, View, useWindowDimensions, type ViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import { lastFired } from '@shared/queue';

import { Press } from '@/components/ui';
import { type Focus } from '@/data/birds';
import { useStore } from '@/state/store';

import { DawnAlarm } from '../../../modules/dawn-alarm';

import { DateStamp, LabelTape, TICKET_CREAM } from './bits';
import { clippingShapes, NEWSPRINT, SHEET_H, toPath, type Pt } from './clipping';
import { NameCollage } from './collage';
import { FONT, type Paper } from './paper';
import { Text } from './text';
import { FocusImage } from '@/components/journal/focus-image';

/** The clipping: nearly all photo, with a thin paper edge and a line for the credit. */
const SHEET_W = 320;
const PHOTO = 300;
const EDGE = 10;
const H = EDGE + PHOTO + 24;
/** Room round the outside for the stamp, the shadow and the tilt. */
const PAD = 22;
const CARD_W = SHEET_W + 2 * PAD;

export interface ShareBird {
  /** Seeds the scissor cuts and the cut-out letters, so they match the page. */
  id: string;
  date: string;
  name: string;
  photo?: number;
  focus?: Focus;
  /** The photo's author and licence. Its licence requires that it travels with the picture. */
  credit?: string;
  ring: string;
  stampDay: string;
  stampMonth: string;
  dateLong: string;
}

function Card({ ref, bird, paper }: { ref: Ref<ViewInstance>; bird: ShareBird; paper: Paper }) {
  // Same cuts as the clipping on the page, stretched to this one's height.
  const outline = useMemo(
    () => clippingShapes(bird.date, SHEET_W)[2].map(([x, y]): Pt => [x, (y * H) / SHEET_H]),
    [bird.date],
  );
  return (
    // No background colour anywhere on this view: whatever isn't paper stays see-through.
    <View ref={ref} collapsable={Platform.OS === 'web' ? undefined : false} style={{ width: CARD_W, padding: PAD }}>
      <View style={{ width: SHEET_W, height: H, transform: [{ rotate: '-2deg' }] }}>
        <Svg style={{ position: 'absolute', left: -PAD, top: -PAD }} width={SHEET_W + 2 * PAD} height={H + 2 * PAD} viewBox={`${-PAD} ${-PAD} ${SHEET_W + 2 * PAD} ${H + 2 * PAD}`}>
          <Path d={toPath(outline, 0, 6)} fill="rgba(40,28,16,0.10)" />
          <Path d={toPath(outline, 0, 2.5)} fill="rgba(40,28,16,0.16)" />
          <Path d={toPath(outline)} fill={NEWSPRINT} stroke="rgba(40,30,20,0.12)" strokeWidth={0.6} />
        </Svg>
        <View style={styles.photo}>
          {bird.photo && <FocusImage source={bird.photo} style={StyleSheet.absoluteFill} focus={bird.focus} />}
        </View>
        {bird.credit && (
          <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.credit}>
            Photo: {bird.credit}
          </Text>
        )}
      </View>
      <DateStamp
        ring={bird.ring}
        day={bird.stampDay}
        month={bird.stampMonth}
        color={paper.dayAccent}
        fill={TICKET_CREAM}
        outline
        speck={TICKET_CREAM}
        accessibilityLabel={bird.dateLong}
        style={styles.stamp}
      />
      <View style={{ marginTop: 10 }}>
        {/* Always in daylight colours, whatever mode the phone is in. */}
        <NameCollage name={bird.name} seed={bird.id} accent={paper.dayAccent} soft={paper.daySoft} width={SHEET_W - 44} dark={false} />
      </View>
    </View>
  );
}

/** The words sent with the picture. */
function morningMessage(snoozes: number) {
  const snoozed = snoozes === 0 ? "I didn't even hit snooze." : snoozes === 1 ? 'I snoozed once.' : `I snoozed ${snoozes} times.`;
  return `This little birdie woke me up! ${snoozed}`;
}

/** Shows the picture and message over the page, with a button to send them. */
export function SharePreview({ bird, paper, onClose }: { bird: ShareBird; paper: Paper; onClose: () => void }) {
  const card = useRef<ViewInstance>(null);
  const [failed, setFailed] = useState(false);
  // The installed app knows how many times you snoozed this morning's alarm. The − and + are
  // for fixing it, and for Expo Go, which has no alarms.
  const { queue, settings, update } = useStore();
  const rang = lastFired(queue)?.id;
  // Remembered: turn the snoozes off once and they stay off.
  const include = settings.shareSnoozes !== false;
  const toggle = () => update({ shareSnoozes: !include });
  const [counted, setCounted] = useState(0);
  const [change, setChange] = useState(0);
  const snoozes = Math.max(0, counted + change);
  const message = include ? morningMessage(snoozes) : 'This little birdie woke me up!';
  useEffect(() => {
    DawnAlarm?.snoozes?.()
      .then((s) => {
        if (s.alarmId === rang) setCounted(s.count);
      })
      .catch(() => {});
  }, [rang]);
  const { width, height } = useWindowDimensions();
  const [cardH, setCardH] = useState(480);
  // Shrinks to fit small phones. The saved picture is full size either way.
  const fit = Math.min(1, (width - 16) / CARD_W, (height - 320) / cardH);

  const send = async () => {
    setFailed(false);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      // The iPhone share sheet offers Copy and Save Image along with Messages and the rest.
      await Share.share({ message, url: uri });
    } catch {
      setFailed(true);
    }
  };

  return (
    // A Modal, so it covers everything else on screen.
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.back}>
        <View style={{ height: cardH * fit, justifyContent: 'center', alignItems: 'center' }}>
          <View onLayout={(e) => setCardH(e.nativeEvent.layout.height)} style={{ position: 'absolute', transform: [{ scale: fit }] }}>
            <Card ref={card} bird={bird} paper={paper} />
          </View>
        </View>
        <Text style={styles.message}>{message}</Text>
        <Press onPress={toggle} accessibilityRole="checkbox" accessibilityState={{ checked: include }} hitSlop={8} style={styles.check}>
          <Svg width={24} height={24}>
            <Path d="M4 5.5 C9 4 15 4.5 20 4 C20.5 10 19.5 15 20 20 C14 20.5 9 19.5 4.5 20 C4 15 4.5 10 4 5.5 Z" stroke="#E9DCC6" strokeWidth={1.8} fill="none" strokeLinejoin="round" />
            {include && <Path d="M7 12.5 L11 16.5 C13 11 17 6.5 22 2.5" stroke="#FBF6EA" strokeWidth={2.8} fill="none" strokeLinecap="round" />}
          </Svg>
          <Text maxFontSizeMultiplier={1.2} style={styles.checkText}>mention my snoozes</Text>
        </Press>
        {include && <View style={styles.counter}>
          <Press onPress={() => setChange((n) => (counted + n > 0 ? n - 1 : n))} accessibilityLabel="One fewer snooze" hitSlop={8} style={styles.step}>
            <Text maxFontSizeMultiplier={1.15} style={styles.stepGlyph}>−</Text>
          </Press>
          <Text maxFontSizeMultiplier={1.15} style={styles.count}>
            {snoozes} {snoozes === 1 ? 'SNOOZE' : 'SNOOZES'}
          </Text>
          <Press onPress={() => setChange((n) => n + 1)} accessibilityLabel="One more snooze" hitSlop={8} style={styles.step}>
            <Text maxFontSizeMultiplier={1.15} style={styles.stepGlyph}>+</Text>
          </Press>
        </View>}
        <View style={styles.buttons}>
          <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.5deg" height={44} size={15} label="SEND" onPress={send} />
          <LabelTape color="#E9DCC6" ink="#1F1B16" light tilt="1.5deg" height={40} size={14} label="CLOSE" onPress={onClose} />
        </View>
        {failed && <Text style={styles.note}>couldn&apos;t make the picture here. try it on your iPhone.</Text>}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#1E1A16', alignItems: 'center', justifyContent: 'center' },
  photo: { position: 'absolute', left: EDGE, top: EDGE, width: PHOTO, height: PHOTO, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  credit: { position: 'absolute', left: EDGE + 2, right: EDGE + 2, bottom: 6, textAlign: 'right', fontFamily: FONT.newsItalic, fontSize: 9, lineHeight: 12, color: '#4A433A' },
  stamp: { position: 'absolute', right: 0, top: 0, transform: [{ rotate: '8deg' }] },
  message: { marginTop: 10, paddingHorizontal: 30, textAlign: 'center', color: '#FBF6EA', fontFamily: FONT.hand, fontSize: 25, lineHeight: 28 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 12 },
  step: { width: 44, height: 32, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(233,220,198,0.6)', alignItems: 'center', justifyContent: 'center' },
  stepGlyph: { color: '#E9DCC6', fontFamily: FONT.sans, fontSize: 22, lineHeight: 25 },
  count: { minWidth: 104, textAlign: 'center', color: '#E9DCC6', fontFamily: FONT.mono, fontSize: 12, letterSpacing: 1.4 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  checkText: { color: '#E9DCC6', fontFamily: FONT.hand, fontSize: 22, lineHeight: 26 },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 20 },
  note: { marginTop: 18, paddingHorizontal: 30, textAlign: 'center', color: '#E9DCC6', fontFamily: FONT.hand, fontSize: 21, lineHeight: 23 },
});
