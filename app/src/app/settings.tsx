/** Settings, filed in folders: reading, your region, which birds, and credits. */
import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { Credits } from '@/components/credits';
import { NameEntry, Signature } from '@/components/journal/app-name';
import { Choice, Hand } from '@/components/journal/bits';
import { NameCollage } from '@/components/journal/collage';
import { Folder } from '@/components/journal/folders';
import { Page } from '@/components/journal/page';
import { FONT } from '@/components/journal/paper';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Toggle } from '@/components/ui';
import { REGION_NAMES } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';
import { SETTINGS_LINES, useVisitLine } from '@/data/footer-lines';

const VERSION = Constants.expoConfig?.version;

const READING = [
  { id: 'journal', label: 'JOURNAL', note: 'Cut-out letters in every color, with handwriting.' },
  { id: 'calm', label: 'ONE COLOR', note: 'The cut-out letters are all black on cream.' },
  { id: 'easy', label: 'EASY READ', note: 'One clear font everywhere, called Lexend, and no handwriting.' },
] as const;

export default function SettingsScreen() {
  const { settings, region, detectedRegion, update } = useStore();
  const paper = useDayPaper();
  const regionName = region ? REGION_NAMES[region] : undefined;
  const note = [styles.note, { color: paper.ink }];
  const line = SETTINGS_LINES[useVisitLine('settings', SETTINGS_LINES.length)];

  return (
    <Page paper={paper} title="Settings" current="settings">
      <Folder index={0} label="reading" bg={paper.card} paper={paper}>
        <Hand paper={paper}>how should it read?</Hand>
        <View style={styles.choices}>
          {READING.map((opt, i) => (
            <Choice key={opt.id} paper={paper} tilt={i % 2 ? '1deg' : '-1deg'} label={opt.label} selected={settings.reading === opt.id} onPress={() => update({ reading: opt.id })} />
          ))}
        </View>
        <View style={styles.sample}>
          <NameCollage name="Blue Jay" seed="blue-jay" accent={paper.dayAccent} soft={paper.daySoft} width={210} dark={paper.dark} />
        </View>
        <Text style={note}>{READING.find((o) => o.id === settings.reading)?.note}</Text>
        <Text style={note}>
          Text also grows with your iPhone&apos;s text size: Settings › Accessibility › Display &amp; Text Size. To zoom in
          on a bird, tap its photo.
        </Text>
      </Folder>

      <Folder index={1} label="region" bg={paper.kraft} paper={paper}>
        <Hand paper={paper}>where do you wake up?</Hand>
        <View style={styles.choices}>
          {[
            { id: 'auto', name: detectedRegion ? `Auto (${REGION_NAMES[detectedRegion]})` : 'Auto' },
            ...Object.entries(REGION_NAMES).map(([id, name]) => ({ id, name })),
          ].map((opt, i) => (
            <Choice key={opt.id} paper={paper} tilt={i % 2 ? '1deg' : '-1deg'} label={opt.name.toUpperCase()} selected={settings.region === opt.id} onPress={() => update({ region: opt.id })} />
          ))}
        </View>
        <Text style={note}>
          Auto uses your phone&apos;s region setting, never your location. If you change it, you&apos;ll hear a
          different bird from family who haven&apos;t.
        </Text>
      </Folder>

      <Folder index={2} label="birds" bg={paper.soft} paper={paper}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Hand paper={paper}>worldwide birds</Hand>
            <Text style={[note, { marginTop: 4 }]}>
              {regionName
                ? `Off: only birds from ${regionName}.`
                : "Your region isn't in the library yet, so all birds are used."}
            </Text>
          </View>
          <Toggle
            paper={paper}
            label="Worldwide birds"
            value={settings.worldwide || !regionName}
            onChange={(worldwide) => update({ worldwide })}
          />
        </View>
        <View style={[styles.row, { marginTop: 24 }]}>
          <View style={{ flex: 1 }}>
            <Hand paper={paper}>guess mode</Hand>
            <Text style={[note, { marginTop: 4 }]}>
              {settings.guessMode
                ? 'The alarm sings without saying who. Guess before you see. Right first time can earn a gold star.'
                : 'Off: the alarm tells you which bird is singing.'}
            </Text>
          </View>
          <Toggle paper={paper} label="Guess mode" value={settings.guessMode} onChange={(guessMode) => update({ guessMode })} />
        </View>
      </Folder>

      <Folder index={3} last label="credits" bg={paper.card} paper={paper}>
        <Credits paper={paper} />
        <Text style={[styles.promise, { color: paper.accent }]}>
          no account, no tracking, no network. everything stays on this phone.
        </Text>
        <NameEntry paper={paper} />
        <Signature paper={paper} line={line} version={VERSION} />
      </Folder>
    </Page>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 14 },
  sample: { marginTop: 18 },
  note: { marginTop: 16, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  promise: { marginTop: 28, fontFamily: FONT.hand, fontSize: 23, lineHeight: 26, textAlign: 'center' },
});
