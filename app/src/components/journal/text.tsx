/**
 * All the app's text. In easy-read mode every font becomes Lexend, a font designed to be easy
 * to read. Text also grows with the iPhone's text size setting, up to a limit that keeps the
 * layout together; places with a fixed size set a lower one.
 */
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { useStore } from '@/state/store';

/** What each font turns into. Lexend runs large next to handwriting, so each is sized to match. */
const EASY: Record<string, { family: string; scale: number }> = {
  Caveat_600SemiBold: { family: 'Lexend_600SemiBold', scale: 0.74 },
  Caveat_500Medium: { family: 'Lexend_400Regular', scale: 0.76 },
  Fraunces_400Regular: { family: 'Lexend_400Regular', scale: 0.9 },
  Fraunces_400Regular_Italic: { family: 'Lexend_400Regular', scale: 0.9 },
  IBMPlexSans_400Regular: { family: 'Lexend_400Regular', scale: 0.96 },
  IBMPlexMono_400Regular: { family: 'Lexend_400Regular', scale: 1 },
  IBMPlexMono_600SemiBold: { family: 'Lexend_600SemiBold', scale: 0.96 },
  DMSans_700Bold: { family: 'Lexend_700Bold', scale: 0.9 },
  OldStandardTT_400Regular: { family: 'Lexend_400Regular', scale: 0.92 },
  OldStandardTT_400Regular_Italic: { family: 'Lexend_400Regular', scale: 0.92 },
};

export function useEasyRead() {
  return useStore().settings.reading === 'easy';
}

/** For lettering drawn as graphics, like the stamps, which can't use `Text`. */
export function useFontFor() {
  const easy = useEasyRead();
  return (family: string) => (easy ? (EASY[family]?.family ?? family) : family);
}

export function Text({ style, maxFontSizeMultiplier = 1.6, ...props }: TextProps) {
  const easy = useEasyRead();
  let shown = style;
  if (easy) {
    const flat = StyleSheet.flatten(style) ?? {};
    const swap = flat.fontFamily ? EASY[flat.fontFamily] : undefined;
    if (swap) {
      const fontSize = flat.fontSize === undefined ? undefined : Math.round(flat.fontSize * swap.scale);
      const lineHeight =
        flat.lineHeight === undefined || fontSize === undefined ? flat.lineHeight : Math.max(flat.lineHeight, Math.round(fontSize * 1.28));
      shown = { ...flat, fontFamily: swap.family, ...(fontSize !== undefined && { fontSize }), ...(lineHeight !== undefined && { lineHeight }) };
    }
  }
  return <RNText {...props} maxFontSizeMultiplier={maxFontSizeMultiplier} style={shown} />;
}
