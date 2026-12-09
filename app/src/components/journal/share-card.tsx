/**
 * The picture the Share button sends: the bird's clipping with its date stamp, and its name in
 * cut-out letters underneath. It's saved as a PNG with nothing behind it, so it can be pasted
 * onto anything. You see it first, then send it.
 */
import { Image } from 'expo-image';
import { useMemo, useRef, useState, type Ref } from 'react';
import { Modal, Platform, Share, StyleSheet, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { captureRef } from 'react-native-view-shot';

import { type Focus, focusOf } from '@/data/birds';

import { DateStamp, LabelTape, TICKET_CREAM } from './bits';
import { clippingShapes, NEWSPRINT, SHEET_H, toPath, type Pt } from './clipping';
import { NameCollage } from './collage';
import { FONT, type Paper } from './paper';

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
    <View ref={ref} collapsable={false} style={{ width: CARD_W, padding: PAD }}>
      <View style={{ width: SHEET_W, height: H, transform: [{ rotate: '-2deg' }] }}>
        <Svg style={{ position: 'absolute', left: -PAD, top: -PAD }} width={SHEET_W + 2 * PAD} height={H + 2 * PAD} viewBox={`${-PAD} ${-PAD} ${SHEET_W + 2 * PAD} ${H + 2 * PAD}`}>
          <Path d={toPath(outline, 0, 6)} fill="rgba(40,28,16,0.10)" />
          <Path d={toPath(outline, 0, 2.5)} fill="rgba(40,28,16,0.16)" />
          <Path d={toPath(outline)} fill={NEWSPRINT} stroke="rgba(40,30,20,0.12)" strokeWidth={0.6} />
        </Svg>
        <View style={styles.photo}>
          {bird.photo && <Image source={bird.photo} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={focusOf(bird.focus)} />}
        </View>
        {bird.credit && (
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.credit}>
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

/** Shows the picture over the page, with a button to send it. */
export function SharePreview({ bird, paper, onClose }: { bird: ShareBird; paper: Paper; onClose: () => void }) {
  const card = useRef<ViewInstance>(null);
  const [failed, setFailed] = useState(false);
  const { width, height } = useWindowDimensions();
  const [cardH, setCardH] = useState(480);
  // Shrinks to fit small phones. The saved picture is full size either way.
  const fit = Math.min(1, (width - 16) / CARD_W, (height - 230) / cardH);

  const send = async () => {
    setFailed(false);
    try {
      const uri = await captureRef(card, { format: 'png', quality: 1, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' });
      // The iPhone share sheet offers Copy and Save Image along with Messages and the rest.
      await Share.share({ url: uri });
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
        <View style={styles.buttons}>
          <LabelTape color={paper.dayAccent} ink="#FFFFFF" tilt="-1.5deg" height={44} size={15} label="SEND PICTURE" onPress={send} />
          <LabelTape color="#E9DCC6" ink="#1F1B16" light tilt="1.5deg" height={40} size={14} label="CLOSE" onPress={onClose} />
        </View>
        <Text style={styles.note}>
          {failed ? "couldn't make the picture here. try it on your iPhone." : 'the background is see-through, so it can go on anything'}
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(24,20,16,0.96)', alignItems: 'center', justifyContent: 'center' },
  photo: { position: 'absolute', left: EDGE, top: EDGE, width: PHOTO, height: PHOTO, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  credit: { position: 'absolute', left: EDGE + 2, right: EDGE + 2, bottom: 6, textAlign: 'right', fontFamily: FONT.newsItalic, fontSize: 9, lineHeight: 12, color: '#4A433A' },
  stamp: { position: 'absolute', right: 0, top: 0, transform: [{ rotate: '8deg' }] },
  buttons: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 18 },
  note: { marginTop: 18, paddingHorizontal: 30, textAlign: 'center', color: '#E9DCC6', fontFamily: FONT.hand, fontSize: 21, lineHeight: 23 },
});
