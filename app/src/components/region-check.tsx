/**
 * First launch: shows the region the phone suggests and asks you to confirm it, since your region
 * decides which birds wake you and who you share a bird with.
 */
import { StyleSheet, Text, View } from 'react-native';

import { Body, Press, useTheme } from '@/components/ui';
import { REGION_NAMES } from '@/data/birds';
import { useStore } from '@/state/store';

export function RegionCheck() {
  const { ready, settings, detectedRegion, update } = useStore();
  const { C, SANS, display, look } = useTheme();
  if (!ready || settings.regionConfirmed) return null;

  const choose = (region: string) => update({ region, regionConfirmed: true });
  const others = Object.entries(REGION_NAMES).filter(([id]) => id !== detectedRegion);

  return (
    <View style={[StyleSheet.absoluteFill, styles.back]}>
      <View style={[styles.card, { backgroundColor: look.onFill, borderColor: C.line }]}>
        <Text style={[{ color: C.text }, display(28)]}>
          {detectedRegion ? `Are you in ${REGION_NAMES[detectedRegion]}?` : 'Where are you?'}
        </Text>
        <Body style={{ marginTop: 10 }}>
          Your region decides which birds wake you. Everyone in the same region hears the same bird each morning.
        </Body>
        {detectedRegion && (
          <Press onPress={() => choose('auto')} accessibilityRole="button" style={[styles.button, { backgroundColor: C.text }]}>
            <Text style={{ color: look.onFill, fontFamily: SANS, fontSize: 16 }}>Yes</Text>
          </Press>
        )}
        {others.map(([id, name]) => (
          <Press key={id} onPress={() => choose(id)} accessibilityRole="button" style={[styles.button, { borderColor: C.line, borderWidth: 1 }]}>
            <Text style={{ color: C.text, fontFamily: SANS, fontSize: 16 }}>{detectedRegion ? `No, ${name}` : name}</Text>
          </Press>
        ))}
        <Body style={{ marginTop: 14, fontSize: 13, color: C.faint }}>You can change this later in Settings.</Body>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 24 },
  button: { marginTop: 12, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
});
