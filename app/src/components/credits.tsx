/**
 * Credits for the recordings, photos and fonts, shown in Settings. Folded up by default;
 * tapping a group opens it.
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { DashedRule } from '@/components/journal/bits';
import { FONT, type Paper } from '@/components/journal/paper';
import { Press } from '@/components/ui';
import { LOOKALIKE_CREDITS, PHOTO_CREDITS, RECORDING_CREDITS } from '@/data/birds';
import { Text } from '@/components/journal/text';

function Group({ title, note, lines, paper }: { title: string; note: string; lines: { key: string; who: string; rest: string }[]; paper: Paper }) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Press onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head} depth={0.985}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: paper.ink, fontFamily: FONT.serif, fontSize: 19, lineHeight: 25 }}>{title}</Text>
          <Text style={{ color: paper.ink2, fontFamily: FONT.sans, fontSize: 13, lineHeight: 18, marginTop: 2 }}>{note}</Text>
        </View>
        <Text style={{ color: paper.accent, fontFamily: FONT.hand, fontSize: 30, lineHeight: 32 }}>{open ? '−' : '+'}</Text>
      </Press>
      {open &&
        lines.map((l) => (
          <Text key={l.key} style={{ color: paper.ink2, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19, marginBottom: 6 }}>
            <Text style={{ color: paper.ink }}>{l.who}</Text>: {l.rest}
          </Text>
        ))}
      {open && <View style={{ height: 8 }} />}
      <DashedRule color={paper.dash} />
    </View>
  );
}

export function Credits({ paper }: { paper: Paper }) {
  return (
    <View>
      <Group
        paper={paper}
        title="Bird songs"
        note={`${RECORDING_CREDITS.length} recordings from xeno-canto and Wikimedia Commons, shared under Creative Commons or in the public domain`}
        lines={RECORDING_CREDITS.map((r) => ({ key: r.bird, who: r.bird, rest: `${r.recordist}, ${r.licenseFull}, ${r.xcNumber || r.sourceLabel}` }))}
      />
      <Group
        paper={paper}
        title="Bird photos"
        note={`${PHOTO_CREDITS.length} photos from Wikimedia Commons`}
        lines={PHOTO_CREDITS.map((p) => ({ key: p.bird, who: p.bird, rest: `${p.artist}, ${p.license}` }))}
      />
      <Group
        paper={paper}
        title="Lookalike photos"
        note={`${LOOKALIKE_CREDITS.length} more photos from Wikimedia Commons`}
        lines={LOOKALIKE_CREDITS.map((p) => ({ key: p.bird, who: p.bird, rest: `${p.artist}, ${p.license}` }))}
      />
      <Group
        paper={paper}
        title="Range maps"
        note="Where each bird lives"
        lines={[
          { key: 'ebird', who: 'Sightings', rest: 'eBird Observation Dataset, Cornell Lab of Ornithology, via GBIF.org, CC BY 4.0' },
          { key: 'ne', who: 'Coastlines and lakes', rest: 'Natural Earth, public domain' },
        ]}
      />
      <Group
        paper={paper}
        title="Fonts"
        note="Free, open-source fonts"
        lines={[
          { key: 'ofl', who: 'SIL Open Font License', rest: 'Bebas Neue, Caveat, DM Sans, Fraunces, IBM Plex Mono, IBM Plex Sans, Lexend, Nunito, Old Standard TT, Outfit' },
          { key: 'apache', who: 'Apache License 2.0', rest: 'Special Elite' },
        ]}
      />
      <Text style={{ marginTop: 16, color: paper.ink2, fontFamily: FONT.sans, fontSize: 13, lineHeight: 19 }}>
        The songs are trimmed and evened out in volume for the alarm, and some background noise is filtered from the Painted Bunting. The bird write-ups were written for Warble Awake.
        The app is free and open source.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
});
