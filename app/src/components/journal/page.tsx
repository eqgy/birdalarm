/**
 * Every page but Today: the label-maker bar, the page's name cut out of magazine scraps
 * (it stays put), and the page itself, which fades out as it scrolls up under the name.
 */
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NameCollage } from './collage';
import { PageEndProvider, useEndWatch } from './page-end';
import type { Paper } from './paper';
import { PageFade, PaperTexture } from './texture';
import { BAR_ROW, TopBar, type Section } from './top-bar';
import { useScreen } from '@/components/journal/screen';

export function Page({ paper, title, current, children }: { paper: Paper; title: string; current: Section; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width } = useScreen();
  // Where the scrolling part starts, below the name.
  const [top, setTop] = useState(0);
  const end = useEndWatch();
  return (
    <View style={{ flex: 1, backgroundColor: paper.paper }}>
      <PaperTexture paper={paper} />
      <View style={{ paddingTop: insets.top + BAR_ROW + 14, paddingHorizontal: 14, paddingBottom: 4 }}>
        {/* Short names get the same size of letter as long ones, not stretched across the screen. */}
        <NameCollage name={title} seed={title} accent={paper.dayAccent} soft={paper.daySoft} width={Math.min(width - 28, title.length * 40)} dark={paper.dark} />
      </View>
      <View style={{ flex: 1 }} onLayout={(e) => setTop(e.nativeEvent.layout.y)}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          scrollEventThrottle={32}
          onScroll={end.onScroll}
          onLayout={end.onLayout}
          onContentSizeChange={end.onContentSizeChange}>
          <PageEndProvider value={end.value}>{children}</PageEndProvider>
        </ScrollView>
        <PageFade paper={paper} offset={top} />
      </View>
      <TopBar paper={paper} current={current} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingTop: 22 },
});
