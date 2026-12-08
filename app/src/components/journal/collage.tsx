/**
 * The bird's name cut out of magazine scraps. The bird is the seed, so each one keeps its own
 * letters and colours. Long names wrap between words, and after a hyphen.
 */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { hashStr, seeded } from './paper';

const SCRAP_TYPES = [
  { family: 'Fraunces_900Black', size: 30 },
  { family: 'Fraunces_400Regular_Italic', size: 33 },
  { family: 'DMSans_700Bold', size: 30 },
  { family: 'Nunito_900Black', size: 31 },
  { family: 'IBMPlexMono_600SemiBold', size: 27 },
  { family: 'Outfit_800ExtraBold', size: 31 },
];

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
}

function makeCollage(name: string, seed: string, accent: string, soft: string, scale: number, dark: boolean): { word: string; scraps: Scrap[] }[] {
  const rand = seeded(hashStr(seed));
  const ink = '#1F1B16';
  const papers = [
    { bg: '#ECE4D2', fg: ink, w: 3, plain: true },
    { bg: '#FFFDF9', fg: ink, w: 3, plain: true },
    { bg: dark ? '#F1EADB' : '#24201B', fg: dark ? ink : '#F6F1E9', w: 1.4 },
    { bg: accent, fg: '#FFFFFF', w: 1.6 },
    { bg: soft, fg: accent, w: 2 },
    { bg: '#D8C3A0', fg: '#2B2118', w: 2, kraft: true },
    { bg: '#F2E6BE', fg: ink, w: 1, plain: true },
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
  let lastType: (typeof SCRAP_TYPES)[number] | null = null;
  let lastPaper: P | null = null;
  const words = name.split(/\s+|(?<=-)/).map((word) => {
    const scraps: Scrap[] = [];
    let i = 0;
    while (i < word.length) {
      const r = rand();
      const len = Math.min(r < 0.55 ? 1 : r < 0.85 ? 2 : 3, word.length - i);
      const first = i === 0;
      let text = word.slice(i, i + len);
      i += len;
      const type = pickType(lastType);
      const paper = pickPaper(lastPaper);
      lastType = type;
      lastPaper = paper;
      const size = type.size * (0.97 + rand() * 0.06) * scale;
      const fg = paper.plain && rand() < 0.3 ? accent : paper.fg;
      const padY = (1 + rand() * 2) * scale;
      const padX = (4 + rand() * 3) * scale;
      const ml = (first ? 0 : 0.5 + rand()) * scale;
      const rot = (rand() * 2 - 1) * 2.5;
      const dy = (rand() * 2 - 1) * 1.5 * scale;
      const z = 1 + Math.floor(rand() * 3);
      scraps.push({ text, family: type.family, size, bg: paper.bg, fg, padY, padX, ml, rot, dy, z });
    }
    return { word, scraps };
  });
  return words;
}

function ScrapView({ s, shadow }: { s: Scrap; shadow: string }) {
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
      <Text style={{ color: s.fg, fontFamily: s.family, fontSize: s.size, lineHeight: Math.round(s.size * 1.12), includeFontPadding: false }}>{s.text}</Text>
    </View>
  );
}

/** The page's title. `scale` shrinks it on narrow phones. */
export function NameCollage({ name, seed, accent, soft, scale, dark }: { name: string; seed: string; accent: string; soft: string; scale: number; dark: boolean }) {
  const words = useMemo(() => makeCollage(name, seed, accent, soft, scale, dark), [name, seed, accent, soft, scale, dark]);
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={name} style={styles.name}>
      {words.map(({ word, scraps }, w) => (
        <View key={w} style={[styles.row, { marginRight: word.endsWith('-') ? 3 : 18 * scale }]}>
          {scraps.map((s, i) => (
            <ScrapView key={i} s={s} shadow={dark ? 'rgba(0,0,0,0.5)' : 'rgba(40,28,16,0.28)'} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  name: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
