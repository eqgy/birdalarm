/**
 * Small paper things the journal is built from: label-maker tape, dotted card stock,
 * round rubber stamps, a postmark, a ticket outline and masking tape.
 */
import { useId, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Pattern, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';

import { Press } from '@/components/ui';

import { seeded, FONT, type Paper } from './paper';
import { Text, useFontFor } from './text';

/** An id that is safe inside url(#...). */
export function useSvgId(prefix: string) {
  return prefix + useId().replace(/[^a-zA-Z0-9_-]/g, '');
}

/** How far apart the dots are. */
export const DOT_GAP = 14;

/** The faint dot grid printed on the folders and card stock. */
export function Dots({ color }: { color: string }) {
  const id = useSvgId('dots');
  return (
    // The wrapper matters: on iPhone, a percentage-sized drawing put straight into a view with
    // padding stops short by that padding.
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={DOT_GAP} height={DOT_GAP} patternUnits="userSpaceOnUse">
            <Circle cx={DOT_GAP / 2} cy={DOT_GAP / 2} r={1.1} fill={color} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function Icon({ d, color, size = 16, width = 2.2 }: { d: string; color: string; size?: number; width?: number }) {
  // Wrapped in a View so it stacks above an absolutely placed background on web too.
  return (
    <View>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** A hand-drawn underline. */
export function Squiggle({ color, width = 190 }: { color: string; width?: number }) {
  const k = width / 190;
  const d = `M2 7 C ${40 * k} 2, ${80 * k} 9, ${120 * k} 5 S ${170 * k} 3, ${width - 2} 6`;
  return (
    <Svg width={width} height={10} viewBox={`0 0 ${width} 10`}>
      <Path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * Embossed plastic tape from a label maker, with pointed ends where it was cut.
 * Sized to its letters, so it measures itself before drawing the tape behind them.
 */
export function LabelTape({
  color, ink, tilt = '0deg', height = 34, onPress, label, icon, size = 15, light = false, accessibilityLabel, selected, minWidth, tight = false,
}: {
  color: string;
  ink: string;
  tilt?: string;
  height?: number;
  onPress?: () => void;
  label?: string;
  icon?: string;
  size?: number;
  /** Pale tape: the raised letters catch light from below instead of shadow from above. */
  light?: boolean;
  accessibilityLabel?: string;
  /** Set when the tape is one choice out of several. */
  selected?: boolean;
  /** For a button that should be wider than its word. */
  minWidth?: number;
  /** Less tape either side of the word, for a row that has to fit. */
  tight?: boolean;
}) {
  const [w, setW] = useState(0);
  const gloss = useSvgId('gloss');
  const cut = Math.round(height / 5);
  const points = `${cut},0 ${w - cut},0 ${w},${height / 2} ${w - cut},${height} ${cut},${height} 0,${height / 2}`;
  const body = (
    <View
      onLayout={(e) => setW(Math.round(e.nativeEvent.layout.width))}
      style={{ height, minWidth: minWidth ?? height, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: label && !tight ? 16 : 12 }}>
      {w > 0 && (
        <Svg style={StyleSheet.absoluteFill} width={w} height={height}>
          <Defs>
            <LinearGradient id={gloss} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} />
              <Stop offset="0.55" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Polygon points={points} fill={color} />
          <Polygon points={points} fill={`url(#${gloss})`} />
        </Svg>
      )}
      {icon && <Icon d={icon} color={ink} size={label ? 16 : 18} width={label ? 2.4 : 2.2} />}
      {label && (
        <Text maxFontSizeMultiplier={1.15}
          style={{
            color: ink,
            fontFamily: FONT.label,
            fontSize: size,
            letterSpacing: 2.5,
            textShadowColor: light ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.35)',
            textShadowOffset: { width: 0, height: light ? 1 : -1 },
            textShadowRadius: 0.01,
          }}>
          {label}
        </Text>
      )}
    </View>
  );
  return (
    <View style={{ transform: [{ rotate: tilt }] }}>
      {onPress ? (
        <Press
          onPress={onPress}
          accessibilityRole={selected === undefined ? 'button' : 'radio'}
          accessibilityState={selected === undefined ? undefined : { selected }}
          accessibilityLabel={accessibilityLabel ?? label}
          hitSlop={6}>
          {body}
        </Press>
      ) : (
        body
      )}
    </View>
  );
}

/** One of a set of choices: the picked one is punched into coloured tape, the rest into faded tape. */
export function Choice({ paper, label, selected, onPress, tilt, tight }: {
  paper: Paper; label: string; selected: boolean; onPress: () => void; tilt?: string; tight?: boolean;
}) {
  return (
    <LabelTape
      color={selected ? paper.dayAccent : paper.dash}
      ink={selected ? '#FFFFFF' : paper.ink}
      light={!selected}
      tilt={tilt}
      height={34}
      size={12}
      tight={tight}
      label={label}
      selected={selected}
      onPress={onPress}
    />
  );
}

/** Letters set around a circle, starting at nine o'clock and running clockwise over the top. */
function RingText({ text, cx, cy, r, size, color, family, spacing = 0 }: {
  text: string; cx: number; cy: number; r: number; size: number; color: string; family: string; spacing?: number;
}) {
  const font = useFontFor();
  const chars = [...text];
  const step = 360 / chars.length;
  return (
    <>
      {chars.map((ch, k) => {
        const deg = 180 + (k + 0.5) * step;
        const x = cx + r * Math.cos((deg * Math.PI) / 180);
        const y = cy + r * Math.sin((deg * Math.PI) / 180);
        return (
          <SvgText
            key={k}
            x={x}
            y={y}
            fontSize={size}
            fontFamily={font(family)}
            letterSpacing={spacing}
            fill={color}
            textAnchor="middle"
            transform={`rotate(${(deg + 90).toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})`}>
            {ch}
          </SvgText>
        );
      })}
    </>
  );
}

/** The round "Warble Awake" date stamp that sits on the clipping's corner. */
/** A scalloped circle, like the toothed edge of a stamp. */
function scallops(c: number, r: number, n: number) {
  const at = (k: number) => `${(c + r * Math.cos((k / n) * 2 * Math.PI)).toFixed(2)} ${(c + r * Math.sin((k / n) * 2 * Math.PI)).toFixed(2)}`;
  const bump = ((Math.PI * r) / n) * 1.15;
  return `M${at(0)} ` + Array.from({ length: n }, (_, k) => `A${bump} ${bump} 0 0 1 ${at(k + 1)}`).join(' ') + ' Z';
}

/** Little gaps where the ink didn't take. */
const SPECKS = (() => {
  const rand = seeded(7);
  return Array.from({ length: 90 }, () => {
    const a = rand() * 2 * Math.PI;
    const d = Math.sqrt(rand()) * 44;
    return { x: 46 + d * Math.cos(a), y: 46 + d * Math.sin(a), r: 0.4 + rand() * rand() * 1.5 };
  });
})();

export function DateStamp({ ring, day, month, color, speck, fill = 'none', outline = fill === 'none', style, accessibilityLabel, size = 98 }: {
  ring: string; day: string; month: string; color: string; speck: string; fill?: string; outline?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel: string; size?: number;
}) {
  const font = useFontFor();
  return (
    <View style={style} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel} pointerEvents="none">
      <Svg width={size} height={size} viewBox="-3 -3 98 98">
        <Path d={scallops(46, 46, 32)} fill={fill} stroke={outline ? color : 'none'} strokeWidth={1.3} />
        {/* Pressed by hand, so the inner rings break up. */}
        <Circle cx={46} cy={46} r={42.5} fill="none" stroke={color} strokeWidth={1.1} strokeDasharray="52 3 31 2 70 4 44 2" />
        <Circle cx={46} cy={46} r={25} fill="none" stroke={color} strokeWidth={1} strokeDasharray="40 2 25 1.5 60 3" />
        <RingText text={ring} cx={46} cy={46} r={31.2} size={7.4} color={color} family={FONT.mono} />
        <SvgText x={46} y={48} fontSize={24} fontFamily={font(FONT.serif)} fill={color} textAnchor="middle">{day}</SvgText>
        <SvgText x={46} y={61} fontSize={9} fontFamily={font(FONT.mono)} letterSpacing={1.5} fill={color} textAnchor="middle">{month}</SvgText>
        {SPECKS.map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={p.r} fill={speck} opacity={0.6} />)}
      </Svg>
    </View>
  );
}

/** A postmark with wavy cancellation lines, partly over the postage stamp. */
export function Postmark({ ring, day, month, color, ink = color, fill = 'none', style }: {
  ring: string; day: string; month: string; color: string; ink?: string; fill?: string; style?: StyleProp<ViewStyle>;
}) {
  const font = useFontFor();
  const wave = (y: number) => `M68 ${y} q 8 -5 16 0 t 16 0 t 16 0 t 16 0`;
  return (
    <View style={style} pointerEvents="none">
      <Svg width={132} height={70} viewBox="0 0 132 70">
        <Circle cx={33} cy={35} r={31} fill={fill} stroke={ink} strokeWidth={1.8} />
        <Circle cx={33} cy={35} r={18} fill="none" stroke={ink} strokeWidth={1.2} />
        <RingText text={ring} cx={33} cy={35} r={23.2} size={6.4} color={ink} family={FONT.mono} />
        <SvgText x={33} y={34} fontSize={7} fontFamily={font(FONT.mono)} letterSpacing={1} fill={ink} textAnchor="middle">{month}</SvgText>
        <SvgText x={33} y={45} fontSize={12} fontFamily={font(FONT.serif)} fill={ink} textAnchor="middle">{day}</SvgText>
        <Path d={`${wave(24)} ${wave(35)} ${wave(46)}`} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** A round rubber stamp, inked a little unevenly. */
export function RubberStamp({ lines, color, style }: { lines: string[]; color: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      pointerEvents="none"
      style={[
        { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderStyle: 'dashed', borderColor: color, alignItems: 'center', justifyContent: 'center', opacity: 0.88 },
        style,
      ]}>
      <View style={{ position: 'absolute', left: 5, top: 5, right: 5, bottom: 5, borderRadius: 31, borderWidth: 1.5, borderColor: color }} />
      {lines.map((l) => (
        <Text maxFontSizeMultiplier={1.15} key={l} style={{ color, fontFamily: FONT.monoBold, fontSize: 10, lineHeight: 12, letterSpacing: 1.2, textAlign: 'center' }}>
          {l}
        </Text>
      ))}
    </View>
  );
}

/** A strip of masking tape. */
export function MaskingTape({ color, width = 80, tilt = '4deg', style }: { color: string; width?: number; tilt?: string; style?: StyleProp<ViewStyle> }) {
  return <View pointerEvents="none" style={[{ position: 'absolute', width, height: 22, backgroundColor: color, transform: [{ rotate: tilt }] }, style]} />;
}

export const TICKET_CREAM = '#FBF6EA';

/** A ticket: cream card with a half-circle bite out of each end and a perforated stub. */
export function TicketShape({ width, height, stub, shadow, cream = TICKET_CREAM }: {
  width: number; height: number; stub: number; shadow: string; cream?: string;
}) {
  const r = 8;
  const mid = height / 2;
  const d = `M0 0 H${width} V${mid - r} A${r} ${r} 0 0 0 ${width} ${mid + r} V${height} H0 V${mid + r} A${r} ${r} 0 0 0 0 ${mid - r} Z`;
  return (
    <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={width} height={height + 6} pointerEvents="none">
      <Path d={d} fill={shadow} transform="translate(0 3)" opacity={0.55} />
      <Path d={d} fill={shadow} transform="translate(0 1.5)" opacity={0.45} />
      <Path d={d} fill={cream} />
      <Path d={`M${width - stub} 7 V${height - 7}`} stroke="#D3C6B1" strokeWidth={2} strokeDasharray="4 3" />
    </Svg>
  );
}

/** A dashed rule, like a line torn along perforations. */
export function DashedRule({ color }: { color: string }) {
  return (
    <Svg width="100%" height={1}>
      <Path d="M0 0.5 H2000" stroke={color} strokeWidth={1} strokeDasharray="4 3" />
    </Svg>
  );
}

/** Handwritten section heading in the bird's colour. */
export function Hand({ children, paper, style }: { children: ReactNode; paper: Paper; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ color: paper.accent, fontFamily: FONT.hand, fontSize: 22, lineHeight: 24 }, style]}>{children}</Text>;
}
