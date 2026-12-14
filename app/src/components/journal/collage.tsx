/**
 * The bird's name cut out of magazine scraps. The bird is the seed, so each one keeps its own
 * letters and colours. The reading setting can make them all one colour, or one clear font. Each line is sized to fill the width; long names break between words,
 * or after a hyphen, into lines of about the same length.
 */
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';

import { useStore } from '@/state/store';

import { useSvgId } from './bits';
import { hashStr, seeded } from './paper';

const SCRAP_TYPES = [
  { family: 'Fraunces_900Black', size: 30 },
  { family: 'Fraunces_400Regular_Italic', size: 33 },
  { family: 'BebasNeue_400Regular', size: 37, upper: true },
  { family: 'SpecialElite_400Regular', size: 29 },
  { family: 'DMSans_700Bold', size: 30 },
  { family: 'Nunito_900Black', size: 31 },
  { family: 'IBMPlexMono_600SemiBold', size: 27 },
  { family: 'Outfit_800ExtraBold', size: 31 },
];

type Finish = 'lines' | 'halftone' | 'gloss' | 'fade' | 'plain';
type Ink = 'plain' | 'bleed' | 'cmyk' | 'worn';

interface Scrap {
  text: string;
  family: string;
  size: number;
  bg: string;
  fg: string;
  padY: number;
  padX: number;
  ml: number;
  rot: number;
  dy: number;
  z: number;
  tape: boolean;
  tapeRot: number;
  finish: Finish;
  darkPaper: boolean;
  ink: Ink;
  /** Offsets of the cyan and magenta plates when the print is misregistered. */
  sx: number;
  sy: number;
}

function makeCollage(name: string, seed: string, accent: string, soft: string, scale: number, dark: boolean): { word: string; scraps: Scrap[] }[] {
  const rand = seeded(hashStr(seed));
  // Textures draw from their own stream, so adding them didn't reshuffle anyone's letters.
  const tr = seeded(hashStr(seed + '/print'));
  const pickOf = <T,>(list: readonly T[]) => list[Math.floor(tr() * list.length)]!;
  const ink = '#1F1B16';
  const papers = [
    { bg: '#ECE4D2', fg: ink, w: 3, plain: true, finish: 'lines halftone plain plain' },
    { bg: '#FFFDF9', fg: ink, w: 3, plain: true, finish: 'gloss plain plain' },
    { bg: dark ? '#F1EADB' : '#24201B', fg: dark ? ink : '#F6F1E9', w: 1.4, dark: !dark, finish: 'gloss halftone plain' },
    { bg: accent, fg: '#FFFFFF', w: 1.6, dark: true, finish: 'halftone gloss plain' },
    { bg: soft, fg: accent, w: 2, finish: 'halftone plain plain' },
    { bg: '#D8C3A0', fg: '#2B2118', w: 2, kraft: true, finish: 'plain plain lines' },
    { bg: '#F2E6BE', fg: ink, w: 1, plain: true, finish: 'fade plain plain' },
  ];
  type P = (typeof papers)[number];
  const total = papers.reduce((n, p) => n + p.w, 0);
  const pickPaper = (avoid: P | null) => {
    for (;;) {
      let r = rand() * total;
      const p = papers.find((q) => (r -= q.w) < 0) ?? papers[0]!;
      if (p !== avoid) return p;
    }
  };
  const pickType = (avoid: (typeof SCRAP_TYPES)[number] | null) => {
    for (;;) {
      const t = SCRAP_TYPES[Math.floor(rand() * SCRAP_TYPES.length)]!;
      if (t !== avoid) return t;
    }
  };
  // How the ink went down. Same draws as the mockup, though rough edges and worn ink need
  // SVG filters React Native doesn't have, so those scraps come out clean.
  const print = (paper: P) => {
    const finish = pickOf(paper.finish.split(' ')) as Finish;
    const kind = pickOf(['plain', 'plain', 'plain', 'bleed', 'bleed', 'cmyk', 'worn'] as const);
    const sx = (tr() < 0.5 ? -1 : 1) * (0.5 + tr() * 0.3);
    const sy = (tr() * 2 - 1) * 0.5;
    tr(); // the mockup's edge pick
    return { finish, ink: kind, sx, sy, darkPaper: !!paper.dark };
  };
  const out: Scrap[] = [];
  let lastType: (typeof SCRAP_TYPES)[number] | null = null;
  let lastPaper: P | null = null;
  const words = name.split(/\s+|(?<=-)/).map((word) => {
    const scraps: Scrap[] = [];
    let i = 0;
    while (i < word.length) {
      // One letter to a scrap, so no two in a row look alike.
      const first = i === 0;
      let text = word[i]!;
      i += 1;
      const type = pickType(lastType);
      const paper = pickPaper(lastPaper);
      lastType = type;
      lastPaper = paper;
      if (type.upper || rand() < 0.22) text = text.toUpperCase();
      const size = type.size * (0.86 + rand() * 0.14) * scale;
      const fg = paper.plain && rand() < 0.3 ? accent : paper.fg;
      const padY = (1 + rand() * 2) * scale;
      const padX = (rand(), 3 * scale);
      const ml = (first ? (rand(), 0) : (rand(), -0.5)) * scale;
      const rot = (rand() * 2 - 1) * 4.5;
      const dy = (rand() * 2 - 1) * 2.5 * scale;
      const z = 1 + Math.floor(rand() * 3);
      scraps.push({ text, family: type.family, size, bg: paper.bg, fg, padY, padX, ml, rot, dy, z, tape: false, tapeRot: 0, ...print(paper) });
    }
    out.push(...scraps);
    return { word, scraps };
  });
  if (rand() < 0.7) {
    const t = out[Math.floor(rand() * out.length)]!;
    t.tape = true;
    t.tapeRot = (rand() * 2 - 1) * 12;
  }
  return words;
}

/** Newsprint's line screen, or a colour page's dot screen. */
function Screen({ kind, darkPaper }: { kind: 'lines' | 'halftone'; darkPaper: boolean }) {
  const id = useSvgId('screen');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          {kind === 'lines' ? (
            <Pattern id={id} width={3} height={3} patternUnits="userSpaceOnUse">
              <Rect width={3} height={1} fill="rgba(40,28,16,0.045)" />
            </Pattern>
          ) : (
            <Pattern id={id} width={3} height={3} patternUnits="userSpaceOnUse">
              <Circle cx={1.5} cy={1.5} r={0.8} fill={darkPaper ? 'rgba(255,248,235,0.11)' : 'rgba(40,28,16,0.09)'} />
            </Pattern>
          )}
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function ScrapView({ s: cut, shadow, dim, k }: { s: Scrap; shadow: string; dim: string; k: number }) {
  const s = { ...cut, size: cut.size * k, padX: cut.padX * k, padY: cut.padY * k, ml: cut.ml * k, dy: cut.dy * k };
  // Lexend sits taller than the others and needs more room.
  const lineHeight = Math.round(s.size * (s.family.startsWith('Lexend') ? 1.28 : 1.12));
  const text = { fontFamily: s.family, fontSize: s.size, lineHeight, includeFontPadding: false } as const;
  return (
    <View
      style={{
        zIndex: s.z,
        marginLeft: s.ml,
        paddingVertical: s.padY,
        paddingHorizontal: s.padX,
        backgroundColor: s.bg,
        boxShadow: `0 1px 3px ${shadow}`,
        transform: [{ translateY: s.dy }, { rotate: `${s.rot.toFixed(1)}deg` }],
      }}>
      {(s.finish === 'lines' || s.finish === 'halftone') && <Screen kind={s.finish} darkPaper={s.darkPaper} />}
      {s.finish === 'gloss' && (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
          locations={[0.3, 0.45, 0.6]}
          start={{ x: 0, y: 0.2 }}
          end={{ x: 1, y: 0.8 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {s.finish === 'fade' && (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,250,235,0.26)', 'rgba(255,250,235,0)']}
          locations={[0, 0.75]}
          start={{ x: 0.7, y: 0 }}
          end={{ x: 0.3, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View>
        {s.ink === 'cmyk' && (
          <>
            <Text allowFontScaling={false} style={[text, styles.plate, { color: 'rgba(0,160,215,0.34)', left: s.sx, top: s.sy }]}>{s.text}</Text>
            <Text allowFontScaling={false} style={[text, styles.plate, { color: 'rgba(225,20,120,0.26)', left: -s.sx * 0.8, top: -s.sy }]}>{s.text}</Text>
          </>
        )}
        <Text
          allowFontScaling={false}
          style={[
            text,
            { color: s.fg },
            s.ink === 'bleed' && { textShadowColor: s.fg, textShadowRadius: 0.7, textShadowOffset: { width: 0, height: 0 } },
          ]}>
          {s.text}
        </Text>
      </View>
      {s.tape && (
        <View style={[styles.tape, { transform: [{ rotate: `${s.tapeRot.toFixed(1)}deg` }] }]} />
      )}
      {dim !== 'transparent' && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: dim }]} />}
    </View>
  );
}

type Word = { word: string; scraps: Scrap[] };

// The plain paper and ink used when the colours or fonts are calmed down.
const PLAIN = { bg: '#FFFDF9', fg: '#1F1B16', finish: 'plain', ink: 'plain', darkPaper: false, tape: false } as const;

/** The same letters, all in black on cream. */
const oneColour = (words: Word[]): Word[] => words.map((w) => ({ ...w, scraps: w.scraps.map((s) => ({ ...s, ...PLAIN })) }));

/** Each word on one straight strip of paper, in a font that's easy to read. */
const easyRead = (name: string): Word[] =>
  name.split(/\s+|(?<=-)/).map((word, i) => ({
    word,
    scraps: [
      { ...PLAIN, text: word, family: 'Lexend_700Bold', size: 28, padY: 3, padX: 7, ml: 0, rot: i % 2 ? 0.8 : -0.8, dy: 0, z: 1, tapeRot: 0, sx: 0, sy: 0 },
    ],
  }));

/** Splits the words into lines of roughly equal length. */
function toLines(words: Word[]): Word[][] {
  const total = words.reduce((n, w) => n + w.word.length + 1, -1);
  const count = Math.min(words.length, total <= 16 ? 1 : total <= 32 ? 2 : 3);
  const lines: Word[][] = [[]];
  let used = 0;
  words.forEach((w, i) => {
    const line = lines[lines.length - 1]!;
    const past = used + w.word.length / 2 > (total / count) * lines.length;
    if (line.length && lines.length < count && (past || words.length - i <= count - lines.length)) lines.push([]);
    lines[lines.length - 1]!.push(w);
    used += w.word.length + 1;
  });
  return lines;
}

/** One line, grown or shrunk until it is as wide as the space. Short names stop at twice the size. */
function Line({ words, width, shadow, dim }: { words: Word[]; width: number; shadow: string; dim: string }) {
  const [k, setK] = useState(1);
  return (
    // The outer row lets the line be as wide as its letters, even when that's wider than the screen.
    // Without it the iPhone reports a long line as screen-wide, so it never shrinks to fit.
    <View style={styles.centred}>
      <View
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (!w) return;
          const next = Math.min(2, (k * width) / w);
          if (Math.abs(next - k) > 0.015) setK(next);
        }}
        style={styles.row}>
        {words.map(({ word, scraps }, i) => (
          <View key={i} style={[styles.row, { marginRight: i === words.length - 1 ? 0 : (word.endsWith('-') ? 2 : 12) * k }]}>
            {scraps.map((s, j) => (
              <ScrapView key={j} s={s} k={k} shadow={shadow} dim={dim} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/** The page's title, filling `width`. `as` shows one reading setting whatever yours is, for trying them out. */
export function NameCollage({ name, seed, accent, soft, width, dark, as }: {
  name: string; seed: string; accent: string; soft: string; width: number; dark: boolean; as?: 'journal' | 'calm' | 'easy';
}) {
  const own = useStore().settings.reading;
  const reading = as ?? own;
  const lines = useMemo(() => {
    if (reading === 'easy') return toLines(easyRead(name));
    const words = makeCollage(name, seed, accent, soft, 1, dark);
    return toLines(reading === 'calm' ? oneColour(words) : words);
  }, [name, seed, accent, soft, dark, reading]);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={name} style={styles.name}>
      {lines.map((words, i) => (
        // Keyed by the setting too, so each line is measured again when it changes.
        <Line key={`${reading}${i}`} words={words} width={width} shadow={dark ? 'rgba(0,0,0,0.5)' : 'rgba(40,28,16,0.28)'} dim={dark ? 'rgba(0,0,0,0.12)' : 'transparent'} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  name: { gap: 8, paddingVertical: 6 },
  row: { flexDirection: 'row', alignItems: 'center' },
  centred: { flexDirection: 'row', justifyContent: 'center' },
  plate: { position: 'absolute' },
  tape: { position: 'absolute', left: '50%', top: -7, width: 30, height: 12, marginLeft: -15, backgroundColor: 'rgba(244,236,214,0.78)' },
});
