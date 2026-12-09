/**
 * A bird's photo full screen. Pinch to zoom, drag to look around, just like in Photos.
 * VoiceOver users can close it with the two-finger "escape" scrub.
 */
import { Image } from 'expo-image';
import { Modal, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LabelTape } from './bits';
import { FONT } from './paper';
import { Text } from './text';

export function PhotoZoom({ source, name, credit, onClose }: { source: number; name: string; credit?: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <View style={styles.back} accessibilityViewIsModal onAccessibilityEscape={onClose}>
        <ScrollView
          minimumZoomScale={1}
          maximumZoomScale={5}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.middle}>
          <Image source={source} style={{ width, height: height * 0.7 }} contentFit="contain" accessible accessibilityLabel={`Photo of the ${name}`} />
        </ScrollView>
        <View style={[styles.close, { top: insets.top + 10 }]}>
          <LabelTape color="#E9DCC6" ink="#1F1B16" light height={44} size={14} label="CLOSE" onPress={onClose} />
        </View>
        <View pointerEvents="none" style={[styles.below, { paddingBottom: insets.bottom + 14 }]}>
          <Text style={styles.words}>Pinch to zoom</Text>
          {credit ? <Text style={styles.words}>Photo: {credit}</Text> : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: '#12100E' },
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', right: 20 },
  below: { paddingTop: 10, paddingHorizontal: 24, alignItems: 'center' },
  words: { textAlign: 'center', color: '#E9DCC6', fontFamily: FONT.sans, fontSize: 13, lineHeight: 19 },
});
