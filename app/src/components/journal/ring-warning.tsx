/**
 * Android: the warning at the top of the Alarms page when the phone won't let a ringing alarm show
 * itself or its Stop button. Three looks to compare, picked with ?ring=1|2|3 in the web preview
 * (which also fakes two missing permissions there). The real app uses DEFAULT_LOOK.
 *
 * 1. Taped note: a card taped in, one row per missing setting, each with its own button.
 * 2. Stamp strip: one short red strip and a single FIX IT button that walks through them in turn.
 * 3. Checklist: all three settings ticked or crossed, so you see what's fine as well.
 */
import { Platform, StyleSheet, View } from 'react-native';

import { Press } from '@/components/ui';
import { RING_CHECK_ORDER, RING_CHECK_TEXT, type RingCheck } from '@/state/ring-checks';

import type { RingChecks } from '../../../modules/dawn-alarm';

import { Dots, Hand, LabelTape, MaskingTape, RubberStamp } from './bits';
import { FONT, type Paper } from './paper';
import { Text } from './text';

export const DEFAULT_LOOK = 2;

/** In the web preview, ?ring=1|2|3 shows a look with notifications and full-screen alerts "off". */
export function previewRing(): { look: number; checks: RingChecks } | undefined {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return undefined;
  const look = Number(new URLSearchParams(location.search).get('ring'));
  if (!look) return undefined;
  return { look, checks: { notifications: false, fullScreen: false, exactAlarms: true } };
}

const stampRed = (paper: Paper) => (paper.dark ? '#EC9A92' : '#B03A3A');

type Props = { paper: Paper; checks: RingChecks; open: (which: RingCheck) => void; look?: number };

export function RingWarning({ look = DEFAULT_LOOK, ...props }: Props) {
  const missing = RING_CHECK_ORDER.filter((k) => !props.checks[k]);
  if (!missing.length) return null;
  if (look === 2) return <StampStrip {...props} missing={missing} />;
  if (look === 3) return <Checklist {...props} />;
  return <TapedNote {...props} missing={missing} />;
}

const headline = (missing: RingCheck[]) =>
  missing.includes('notifications') || missing.includes('fullScreen')
    ? 'you might not be able to stop it'
    : 'it might not ring on time';

/** 1. A card taped in at the top, one row and one button per missing setting. */
function TapedNote({ paper, missing, open }: Props & { missing: RingCheck[] }) {
  const red = stampRed(paper);
  return (
    <View accessibilityRole="alert" style={[styles.note, { backgroundColor: paper.card, boxShadow: `0 4px 14px ${paper.shadow}` }]}>
      <Dots color={paper.dot} />
      <MaskingTape color={paper.tape} tilt="-2deg" style={styles.noteTape} />
      <Hand paper={paper} style={[styles.noteHead, { color: red }]}>{headline(missing)}</Hand>
      {missing.map((k, i) => (
        <View key={k} style={[styles.row, i > 0 && { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: paper.dash }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowName, { color: paper.ink }]}>{RING_CHECK_TEXT[k].name} are off</Text>
            <Text style={[styles.rowWhy, { color: paper.ink2 }]}>{RING_CHECK_TEXT[k].why}</Text>
          </View>
          <LabelTape color={red} ink="#FFFFFF" height={32} size={12} tight label="TURN ON" accessibilityLabel={`Turn on ${RING_CHECK_TEXT[k].name}`} onPress={() => open(k)} />
        </View>
      ))}
    </View>
  );
}

/** 2. One compact strip and a single button; each press opens the next setting still off. */
function StampStrip({ paper, missing, open }: Props & { missing: RingCheck[] }) {
  const red = stampRed(paper);
  const names = missing.map((k) => RING_CHECK_TEXT[k].name.toLowerCase());
  return (
    <View accessibilityRole="alert" style={[styles.strip, { borderColor: red }]}>
      <RubberStamp lines={['TURN', 'ON']} color={red} style={styles.stripStamp} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.stripHead, { color: red }]}>{headline(missing)}</Text>
        <Text style={[styles.rowWhy, { color: paper.ink }]}>
          {names.join(' and ').replace(/^./, (c) => c.toUpperCase())} {missing.length === 1 ? 'is' : 'are'} off for Warble Awake.
        </Text>
        <View style={{ alignItems: 'flex-start', marginTop: 10 }}>
          <LabelTape color={red} ink="#FFFFFF" height={32} size={12} label={missing.length > 1 ? `FIX IT  1 OF ${missing.length}` : 'FIX IT'} onPress={() => open(missing[0]!)} />
        </View>
      </View>
    </View>
  );
}

/** 3. A handwritten checklist of all three settings: ticks for the fine ones, crosses for the rest. */
function Checklist({ paper, checks, open }: Props) {
  const red = stampRed(paper);
  return (
    <View accessibilityRole="alert" style={[styles.list, { borderColor: paper.dash }]}>
      <Hand paper={paper} style={{ color: red }}>before it rings</Hand>
      {RING_CHECK_ORDER.map((k) => {
        const ok = checks[k];
        const line = (
          <View style={styles.listRow}>
            <View style={[styles.box, { borderColor: ok ? paper.ink2 : red }]}>
              <Text style={[styles.mark, { color: ok ? paper.ink2 : red }]}>{ok ? '✓' : '✕'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.listName, { color: ok ? paper.ink2 : paper.ink, textDecorationLine: ok ? 'line-through' : 'none' }]}>
                {RING_CHECK_TEXT[k].name}
              </Text>
              {!ok && <Text style={[styles.rowWhy, { color: paper.ink2 }]}>{RING_CHECK_TEXT[k].why}</Text>}
            </View>
            {!ok && <Text style={[styles.listGo, { color: red }]}>turn on ›</Text>}
          </View>
        );
        return ok ? (
          <View key={k} accessible accessibilityLabel={`${RING_CHECK_TEXT[k].name}: on`}>{line}</View>
        ) : (
          <Press key={k} onPress={() => open(k)} accessibilityRole="button" accessibilityLabel={`${RING_CHECK_TEXT[k].name} are off. Turn on`}>
            {line}
          </Press>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { paddingHorizontal: 18, paddingTop: 22, paddingBottom: 8, marginBottom: 30, transform: [{ rotate: '-0.6deg' }] },
  noteTape: { top: -11, left: '50%', marginLeft: -40 },
  noteHead: { fontSize: 27, lineHeight: 30, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowName: { fontFamily: FONT.serif, fontSize: 18, lineHeight: 23 },
  rowWhy: { marginTop: 2, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20 },
  strip: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', padding: 14, borderWidth: 2, borderStyle: 'dashed', marginBottom: 26 },
  stripStamp: { transform: [{ rotate: '-10deg' }], marginTop: 2 },
  stripHead: { fontFamily: FONT.hand, fontSize: 24, lineHeight: 26 },
  list: { paddingHorizontal: 6, paddingVertical: 12, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderStyle: 'dashed', marginBottom: 26 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9, minHeight: 48 },
  box: { width: 26, height: 26, borderWidth: 2, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-3deg' }] },
  mark: { fontFamily: FONT.monoBold, fontSize: 15, lineHeight: 18 },
  listName: { fontFamily: FONT.serif, fontSize: 18, lineHeight: 23 },
  listGo: { fontFamily: FONT.hand, fontSize: 21, lineHeight: 24 },
});
