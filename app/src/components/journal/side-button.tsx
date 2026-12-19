/**
 * "Side button does: Snooze / Stop", on the Alarms page and in setup. It replaced a "stop snoozes
 * too" switch that people misread. Snooze means the side button (and Stop) snooze, leaving
 * "I'm up" to turn the alarm off; Stop means they turn it off.
 *
 * On Android the side buttons always turn the alarm off, so a ringing alarm can always be stopped
 * even when its screen doesn't show. There it's a plain statement, not a choice.
 *
 * Three looks to compare with ?side=1|2|3 in the web preview (3 is the default):
 *   1 Row: the handwritten label on the left, the two chips on the right.
 *   2 Stacked: the label, then two wide chips side by side.
 *   3 Drawn: a phone's edge with its button marked, beside the label and chips.
 */
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { SIDE_BUTTONS_STOP } from './alarm-bits';
import { Choice, Hand, LabelTape } from './bits';
import { FONT, type Paper } from './paper';
import { previewVariant } from './preview-variant';
import { Text } from './text';

export function SideButtonChoice({ paper, snoozes, onChange, width }: {
  paper: Paper;
  /** Whether the side button snoozes (the stored `stopSnoozes`). */
  snoozes: boolean;
  onChange: (snoozes: boolean) => void;
  /** Room across, for the stacked look's chips. */
  width: number;
}) {
  const look = previewVariant('side', 3);
  const fixed = SIDE_BUTTONS_STOP;
  const on = fixed ? false : snoozes;
  const what = fixed
    ? 'Volume or power turns the alarm off.'
    : on
      ? 'It snoozes, and so does Stop. Tap “I’m up” to turn the alarm off.'
      : 'It turns the alarm off, and so does Stop.';
  const chips = (wide?: number) =>
    fixed ? (
      <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={wide ? 44 : 34} size={12} minWidth={wide} label="STOP" accessibilityLabel="Side button stops the alarm" />
    ) : (
      <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup" accessibilityLabel="Side button does">
        {wide ? (
          [true, false].map((s) => (
            <LabelTape
              key={String(s)}
              color={on === s ? paper.dayAccent : paper.dash}
              ink={on === s ? '#FFFFFF' : paper.ink}
              light={on !== s}
              height={44}
              size={13}
              minWidth={wide}
              label={s ? 'SNOOZE' : 'STOP'}
              selected={on === s}
              onPress={() => onChange(s)}
            />
          ))
        ) : (
          <>
            <Choice paper={paper} tight tilt="-1.5deg" label="SNOOZE" selected={on} onPress={() => onChange(true)} />
            <Choice paper={paper} tight tilt="1.5deg" label="STOP" selected={!on} onPress={() => onChange(false)} />
          </>
        )}
      </View>
    );

  if (look === 2) {
    const chip = Math.floor((width - 10) / 2);
    return (
      <View style={styles.block}>
        <Hand paper={paper}>side button does</Hand>
        <View style={{ marginTop: 10 }}>{chips(fixed ? width : chip)}</View>
        <Text style={[styles.what, { color: paper.ink2 }]}>{what}</Text>
      </View>
    );
  }
  if (look === 3) {
    return (
      <View style={[styles.block, styles.row]}>
        <PhoneEdge paper={paper} />
        <View style={{ flex: 1 }}>
          <Hand paper={paper}>side button does</Hand>
          <View style={{ marginTop: 8, alignItems: 'flex-start' }}>{chips()}</View>
          <Text style={[styles.what, { color: paper.ink2 }]}>{what}</Text>
        </View>
      </View>
    );
  }
  return (
    <View style={styles.block}>
      <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 8 }]}>
        <Hand paper={paper}>side button does</Hand>
        {chips()}
      </View>
      <Text style={[styles.what, { color: paper.ink2 }]}>{what}</Text>
    </View>
  );
}

/** The right-hand edge of a phone, with its side button in the accent colour. */
function PhoneEdge({ paper }: { paper: Paper }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={34} height={84} viewBox="0 0 34 84">
      <Rect x={2} y={2} width={24} height={80} rx={9} fill="none" stroke={paper.ink2} strokeWidth={1.8} />
      <Path d="M27 22 h4 a2 2 0 0 1 2 2 v14 a2 2 0 0 1 -2 2 h-4" fill={paper.accent} stroke={paper.accent} strokeWidth={1.4} />
    </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  what: { marginTop: 8, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20 },
});
