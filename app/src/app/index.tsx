/**
 * Today: the bird of the morning as a page from a journal.
 *
 * - A label-maker bar across the top: your next alarm, Birds and Settings. Under it,
 *   the bird's name cut out of magazine scraps; it slides away as you scroll.
 * - Its photo as a newspaper clipping that uncrumples once a day.
 *   A date stamp sits on its corner and the play button on the other.
 * - Three folders wait in a pile at the bottom: song, location and visual.
 *   Scroll to open them in turn, or tap a tab to jump. Passed tabs pile up under the bar.
 * - Light by day and a warm dark after sunset. Holds still with Reduce Motion.
 */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Share, type ScrollViewInstance, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lastFired } from '@shared/queue';

import { LabelTape } from '@/components/journal/bits';
import { NameCollage } from '@/components/journal/collage';
import {
  FolderBody, FolderHeader, HEADER_H, LocationPage, PILE_STEP, PinnedFolder, pileTop, TUCK, SongPage, VisualPage, type Song,
} from '@/components/journal/folders';
import { BAR_ROW, ClippingArea, TopBar } from '@/components/journal/hero';
import { FONT, paperFor } from '@/components/journal/paper';
import { useAfterDark } from '@/components/journal/use-after-dark';
import { birdById, birdByName, birdOfDay, familyMates, localDateKey, lookalikePhoto, photoFor, recordingFor, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';

const NATIVE = Platform.OS !== 'web';
const MARGIN = 28;
const FOLD = 8;

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** The first quoted song phrase in the "Listen for" text, e.g. drink-your-tea!. */
function songQuote(listen: string): string | undefined {
  return listen.match(/"([^"]{3,70})"/)?.[1]?.replace(/[.,]$/, '');
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "All year", or the main stretch of months, e.g. "May to Sep" or "Oct to Apr". */
function seasonSummary(months: string): string {
  // Around every month (even if fewer in some), e.g. the robin: say so, not just the busiest stretch.
  if (!months.includes('0')) return 'All year';
  const on = (i: number) => months[(i + 12) % 12] === '2';
  const start = [...Array(12).keys()].find((i) => on(i) && !on(i - 1));
  if (start === undefined) return 'All year';
  let end = start;
  while (on(end + 1) && (end + 1) % 12 !== start) end++;
  return `${SHORT_MONTHS[start]} to ${SHORT_MONTHS[end % 12]}`;
}

function seasonWords(months: string) {
  if (!months.includes('0')) return 'all year';
  return `mostly ${MONTH_NAMES.filter((_, i) => months[i] === '2').join(', ')}`;
}

const fmtTime = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
/** "6:30 AM" into "6:30" and "AM"; 24-hour clocks have no second part. */
const splitTime = (s: string) => {
  const m = s.match(/^(\d{1,2}[:.]\d{2})\s*(.*)$/);
  return m ? { hm: m[1]!, suffix: m[2]! } : { hm: s, suffix: '' };
};

/** The bird's recording: one player shared by the button on the clipping and the ticket. */
function useSong(bird: LibraryBird): Song {
  const rec = recordingFor(bird.id);
  const player = useAudioPlayer(rec?.source ?? null);
  const status = useAudioPlayerStatus(player);
  // Play even with the ring switch on silent, like the alarm would.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);
  // Stop when you leave the page.
  useFocusEffect(useCallback(() => () => player.pause(), [player]));
  const playing = status.playing;
  const toggle = () => {
    if (playing) return player.pause();
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.2)) player.seekTo(0);
    player.play();
  };
  return {
    available: !!rec,
    playing,
    progress: status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0,
    toggle,
    credit: rec ? `Recorded by ${rec.recordist} · ${rec.xcNumber || rec.sourceLabel} · ${rec.licenseFull}` : undefined,
  };
}

export default function TodayScreen() {
  const { ready, queue, library, settings } = useStore();
  const params = useLocalSearchParams<{ bird?: string }>();
  const navigation = useNavigation();
  // Leaving the tab forgets the opened bird, so Today shows today's bird when you come back.
  useFocusEffect(
    useCallback(() => () => navigation.setParams({ bird: undefined } as never), [navigation]),
  );
  const [today] = useState(() => localDateKey());
  if (!ready) return <View style={{ flex: 1 }} />;

  // The bird that actually woke you, if an alarm has rung; otherwise a bird of the day.
  const rang = lastFired(queue);
  const woke = birdById(rang?.birdId);
  const todays = woke ?? birdOfDay(today, library, settings.blocked);
  // A bird opened from the Birds list or a link on this page.
  const picked = birdById(params.bird);
  const bird = picked ?? todays;
  const label = picked && picked.id !== todays.id ? 'from the library' : woke ? 'woke you up' : "today's bird";
  // A fresh scene per bird, so the page starts at the top.
  return <BirdScene key={bird.id} bird={bird} label={label} date={today} wokeAt={label === 'woke you up' ? rang?.fireAt : undefined} />;
}

function BirdScene({ bird, label, date, wokeAt }: { bird: LibraryBird; label: string; date: string; wokeAt?: number }) {
  const { library, queue, settings, update, region } = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const dark = useAfterDark(region);
  const paper = paperFor(bird.id, dark);
  const song = useSong(bird);
  const [scrollY] = useState(() => new Animated.Value(0));
  const scroller = useRef<ScrollViewInstance>(null);
  const [viewH, setViewH] = useState(height);
  // Height of the name block, which depends on how the name wraps.
  const [titleH, setTitleH] = useState(90);
  // Heights of the opening part and of each folder's body, for working out where the tabs are.
  const [heroH, setHeroH] = useState<number>();
  const [bodyH, setBodyH] = useState<(number | undefined)[]>([undefined, undefined, undefined]);

  const open = (id: string) => router.push({ pathname: '/', params: { bird: id } });
  const photo = photoFor(bird.id);
  const cw = width - 2 * MARGIN;
  const scale = Math.min(1, cw / 350);
  const barH = insets.top + BAR_ROW;
  // Keep the pile clear of the home indicator.
  const lift = Math.max(0, insets.bottom - 14);

  // The moment the page opened: the date stamp, and which alarm is next.
  const [now] = useState(() => new Date());
  const stampDay = String(now.getDate());
  const stampMonth = SHORT_MONTHS[now.getMonth()]!.toUpperCase();
  const dateLong = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const next = queue.upcoming.find((a) => a.fireAt > now.getTime());
  const regionWords = bird.regions.includes('north-america') ? 'most of the US' : 'western Europe';
  const firstMark = bird.marks?.[0];
  const caption = firstMark ? `${firstMark.charAt(0).toUpperCase()}${firstMark.slice(1)}.` : `The ${bird.commonName}.`;

  const fav = settings.favourites.includes(bird.id);
  const toggleFav = () =>
    update({ favourites: fav ? settings.favourites.filter((id) => id !== bird.id) : [...settings.favourites, bird.id] });
  const share = () => {
    const quote = bird.listen ? songQuote(bird.listen) : undefined;
    const first = label === 'woke you up' ? `Woke up to the ${bird.commonName} today.` : `Today's bird is the ${bird.commonName}.`;
    Share.share({ message: [first, quote && `Listen for "${quote}".`, 'Dawn Chorus'].filter(Boolean).join(' ') }).catch(() => {});
  };

  const woke = wokeAt !== undefined ? splitTime(fmtTime(wokeAt)) : undefined;
  const stub = woke
    ? { big: woke.hm, small: 'WOKE YOU', alarm: true }
    : { top: stampMonth, big: stampDay, small: label === 'from the library' ? 'LOOKED UP' : 'TODAY', alarm: false };

  const folders = [
    { label: 'song', bg: paper.card },
    { label: 'location', bg: paper.kraft },
    { label: 'visual', bg: paper.soft },
  ];
  const count = folders.length;
  // The opening part of the page is tall enough that all three tabs start in the pile.
  const heroMin = pileTop(0, count, viewH, lift) - barH + 2;
  // Worked out from heights, because the web only reports a layout when something changes size, not when it moves.
  const headerY: (number | undefined)[] = [];
  let y = heroH === undefined ? undefined : barH + heroH;
  for (let i = 0; i < count; i++) {
    headerY.push(y === undefined || i === 0 ? y : y - TUCK);
    const h = bodyH[i];
    y = y === undefined || h === undefined ? undefined : headerY[i]! + HEADER_H + h;
  }
  // Where each tab comes to rest under the bar.
  const pinTop = (i: number) => barH - 2 + i * PILE_STEP;
  const jump = (i: number) => {
    const y = headerY[i];
    if (y !== undefined) scroller.current?.scrollTo({ y: Math.max(0, y - pinTop(i)), animated: true });
  };

  const lookalikes = (bird.lookalikes ?? []).map((l) => {
    const other = birdByName(l.name);
    const p = lookalikePhoto(l.name);
    return { name: l.name, tell: l.tell, photo: p?.source, focus: p?.credit, open: other ? () => open(other.id) : undefined };
  });
  const mates = familyMates(bird, library).map((m) => ({
    id: m.id, name: m.commonName, photo: photoFor(m.id)?.source, focus: photoFor(m.id)?.credit, open: () => open(m.id),
  }));

  const pages = [
    <SongPage
      key="song"
      paper={paper}
      name={bird.commonName}
      quote={bird.listen ? songQuote(bird.listen) : undefined}
      listen={bird.listen}
      song={song}
      width={cw}
      stub={stub}
    />,
    <LocationPage
      key="location"
      paper={paper}
      folderBg={folders[1]!.bg}
      name={bird.commonName}
      habitat={bird.habitat}
      months={bird.months}
      monthsLabel={bird.months ? `Across ${regionWords}: ${seasonWords(bird.months)}` : ''}
      season={bird.seasonNote ?? (bird.months ? `${seasonSummary(bird.months)} across ${regionWords}.` : undefined)}
      size={bird.size}
      photo={photo?.source}
      focus={photo?.credit}
      postmark={`${bird.months ? seasonSummary(bird.months).toUpperCase() : 'SEEN'} · ${regionWords.toUpperCase()} · `}
      stampDay={stampDay}
      stampMonth={stampMonth}
    />,
    <VisualPage
      key="visual"
      paper={paper}
      name={bird.commonName}
      marks={bird.marks}
      plumage={bird.plumage}
      photo={photo?.source}
      focus={photo?.credit}
      lookalikes={lookalikes}
      family={bird.family}
      mates={mates}
      nameNote={bird.nameNote}
    />,
  ];

  return (
    <View style={{ flex: 1, backgroundColor: paper.paper }}>
      <Animated.ScrollView
        ref={scroller}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE })}
        contentContainerStyle={{ paddingTop: barH }}>
        <View style={{ minHeight: heroMin }} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
          {/* Part of the bar while you're at the top; scrolls up under it and fades. */}
          <Animated.View
            onLayout={(e) => setTitleH(e.nativeEvent.layout.height)}
            style={{
              paddingHorizontal: MARGIN,
              paddingBottom: 18,
              opacity: scrollY.interpolate({ inputRange: [0, titleH * 0.85], outputRange: [1, 0], extrapolate: 'clamp' }),
              transform: [{ scale: scrollY.interpolate({ inputRange: [0, titleH], outputRange: [1, 0.96], extrapolate: 'clamp' }) }],
              transformOrigin: '0% 50%',
            }}>
            <NameCollage name={bird.commonName} seed={bird.id} accent={paper.dayAccent} soft={paper.daySoft} scale={bird.commonName.length > 18 ? scale * 0.8 : scale} dark={dark} />
            <Text style={[styles.latin, { color: paper.ink2 }]}>{bird.scientificName}</Text>
          </Animated.View>

          <View style={{ paddingHorizontal: MARGIN, paddingTop: 20, paddingBottom: 32 }}>
            <View>
              <ClippingArea
                width={cw}
                paper={paper}
                date={date}
                birdId={bird.id}
                name={bird.commonName}
                photo={photo?.source}
                focus={photo?.credit}
                caption={caption}
                credit={photo ? `${photo.credit.artist}, ${photo.credit.license}` : undefined}
                alt={`Photo of the ${bird.commonName}`}
                ring={`DAWN CHORUS · ${label.toUpperCase()} · `}
                stampDay={stampDay}
                stampMonth={stampMonth}
                dateLong={dateLong}
                song={song}
                still={still}
              />
            </View>

            <Text style={[styles.hand, { marginTop: 22, color: paper.accent }]}>did you know?</Text>
            <Text style={[styles.fact, { color: paper.ink }]}>{bird.fact}</Text>

            <View style={styles.actions}>
              <LabelTape
                color={paper.tapeB}
                ink={paper.tapeBInk}
                light
                tilt="-1deg"
                height={30}
                size={13}
                label={fav ? '♥ FAVOURITE' : '♡ FAVOURITE'}
                accessibilityLabel={fav ? 'Favourite. Tap to remove' : 'Add to favourites'}
                onPress={toggleFav}
              />
              {label !== 'from the library' && (
                <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="1.5deg" height={30} size={13} label="SHARE" onPress={share} />
              )}
              {label === 'from the library' && (
                <LabelTape
                  color={paper.tapeB}
                  ink={paper.tapeBInk}
                  light
                  tilt="1deg"
                  height={30}
                  size={13}
                  label="← TODAY'S BIRD"
                  accessibilityLabel="Back to today's bird"
                  onPress={() => router.setParams({ bird: undefined })}
                />
              )}
            </View>
          </View>
        </View>

        {folders.map((f, i) => [
          <FolderHeader
            key={`h${i}`}
            index={i}
            count={count}
            label={f.label}
            bg={f.bg}
            paper={paper}
            width={width}
            margin={MARGIN}
            fold={FOLD}
            lift={lift}
            viewH={viewH}
            naturalY={headerY[i]}
            scrollY={scrollY}
            onPress={() => jump(i)}
          />,
          <FolderBody key={`b${i}`} index={i} bg={f.bg} paper={paper} fold={FOLD} pad={MARGIN - FOLD} last={i === count - 1} onHeight={(h) => setBodyH((prev) => (prev[i] === h ? prev : prev.map((v, j) => (j === i ? h : v))))} label={`${f.label} folder`}>
            {pages[i]}
          </FolderBody>,
        ])}
      </Animated.ScrollView>

      {folders.map((f, i) => (
        <PinnedFolder
          key={f.label}
          index={i}
          label={f.label}
          bg={f.bg}
          paper={paper}
          width={width}
          margin={MARGIN}
          fold={FOLD}
          top={pinTop(i)}
          naturalY={headerY[i]}
          scrollY={scrollY}
          onPress={() => jump(i)}
        />
      ))}

      <TopBar
        paper={paper}
        top={insets.top}
        margin={MARGIN}
        alarm={next ? fmtTime(next.fireAt) : undefined}
        onAlarm={() => router.navigate('/alarms')}
        onBirds={() => router.navigate('/library')}
        onSettings={() => router.navigate('/settings')}
      />
      {/* The bar's shadow: under the name at first, then under the tapes once it has gone. */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: barH + titleH,
          height: 14,
          transform: [{ translateY: scrollY.interpolate({ inputRange: [0, titleH], outputRange: [0, -titleH], extrapolate: 'clamp' }) }],
        }}>
        <LinearGradient colors={[dark ? 'rgba(0,0,0,0.38)' : 'rgba(59,42,26,0.13)', 'rgba(59,42,26,0)']} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  latin: { marginTop: 8, fontFamily: FONT.serifItalic, fontSize: 15, lineHeight: 20 },
  hand: { fontFamily: FONT.hand, fontSize: 21, lineHeight: 22 },
  fact: { marginTop: 2, fontFamily: FONT.handLight, fontSize: 21, lineHeight: 24 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 24 },
});
