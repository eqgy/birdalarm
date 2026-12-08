import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Press, Screen, Title, useTheme } from '@/components/ui';
import { REGION_NAMES, focusOf, photoFor } from '@/data/birds';
import { useStore } from '@/state/store';

export default function LibraryScreen() {
  const { library, settings, region, toggleBlocked } = useStore();
  const { C, display, LABEL } = useTheme();
  const where = settings.worldwide || !region ? 'from around the world' : `from ${REGION_NAMES[region]}`;

  return (
    <Screen>
      <Title>Birds</Title>
      <Body style={{ marginBottom: 18 }}>
        {library.length} birds {where}. Tap a bird to read about it. Press and hold one to turn it off, so it won&apos;t wake you.
      </Body>
      <View style={styles.grid}>
        {library.map((bird) => {
          const on = !settings.blocked.includes(bird.id);
          const photo = photoFor(bird.id);
          return (
            <Press
              key={bird.id}
              onPress={() => router.push({ pathname: '/', params: { bird: bird.id } })}
              onLongPress={() => toggleBlocked(bird.id)}
              delayLongPress={600}
              accessibilityRole="link"
              accessibilityLabel={`${bird.commonName}${on ? '' : ', off'}`}
              accessibilityHint={on ? 'Hold to turn off' : 'Hold to turn back on'}
              accessibilityActions={[{ name: 'longpress', label: on ? 'Turn off' : 'Turn on' }]}
              onAccessibilityAction={() => toggleBlocked(bird.id)}
              depth={0.95}
              style={styles.tile}>
              <View style={[styles.photo, { backgroundColor: C.fill, opacity: on ? 1 : 0.3 }]}>
                {photo && (
                  <Image
                    source={photo.source}
                    style={StyleSheet.absoluteFill}
                    contentFit="cover"
                    contentPosition={focusOf(photo.credit)}
                    transition={300}
                  />
                )}
                {!on && (
                  <Text style={[styles.off, { color: C.text, fontFamily: LABEL }]}>OFF</Text>
                )}
              </View>
              <Text numberOfLines={2} style={[{ color: C.text, marginTop: 6, opacity: on ? 1 : 0.5 }, display(12.5)]}>
                {bird.commonName}
                {settings.favourites.includes(bird.id) && ' ♥'}
              </Text>
            </Press>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Three across, so about a dozen birds fit on one screen.
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  tile: { width: '31.5%' },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  off: { fontSize: 11, letterSpacing: 1.5 },
});
