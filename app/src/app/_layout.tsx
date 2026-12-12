import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { MAX_WIDTH } from '@/components/journal/screen';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { RegionCheck } from '@/components/region-check';
import { StoreProvider } from '@/state/store';
import { FONTS } from '@/theme';

// Transparent screens, so the paper colour behind them shows while one is loading.
const THEME = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: 'transparent' } };

function Shell() {
  const [loaded, error] = useFonts(FONTS);
  const paper = useDayPaper();
  return (
    <View style={{ flex: 1, backgroundColor: paper.paper }}>
      <StatusBar style={paper.dark ? 'light' : 'dark'} />
      {/* On an iPad the pages stay phone-shaped, in the middle, on plain paper. */}
      {(loaded || error) && (
        <View style={{ flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', overflow: 'hidden' }}>
        <Tabs>
          <TabSlot style={{ flex: 1 }} />
          {/* Declares the screens. There's no tab bar: you get around with the tapes at the top of each page. */}
          <TabList style={{ display: 'none' }}>
            <TabTrigger name="today" href="/" />
            <TabTrigger name="alarms" href="/alarms" />
            <TabTrigger name="library" href="/library" />
            <TabTrigger name="tree" href="/tree" />
            <TabTrigger name="quiz" href="/quiz" />
            <TabTrigger name="settings" href="/settings" />
          </TabList>
        </Tabs>
        </View>
      )}
      {(loaded || error) && <RegionCheck />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider value={THEME}>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </ThemeProvider>
  );
}
