/**
 * Today: the bird of the morning as a page from a journal.
 *
 * - A label-maker bar across the top: your next alarm, Birds and Settings.
 * - The bird's name cut out of magazine scraps, which stays at the top, and its photo as a newspaper clipping that uncrumples once a day.
 *   A date stamp sits on its corner and the play button on the other.
 * - Three folders wait in a pile at the bottom: song, location and visual.
 *   Scroll to open them in turn, or tap a tab to jump. Passed tabs pile up under the bar.
 * - Light or dark to match the phone. Holds still with Reduce Motion.
 */
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, type ScrollViewInstance, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { lastFired } from '@shared/queue';
import { starFor } from '@shared/quiz';

import { Signature } from '@/components/journal/app-name';
import { LabelTape } from '@/components/journal/bits';
import { SharePreview } from '@/components/journal/share-card';
import { NameCollage } from '@/components/journal/collage';
import {
  FolderBody, FolderHeader, HEADER_H, type TabLook, LocationPage, PILE_STEP, PinnedFolder, pileTop, TUCK, SongPage, VisualPage, type Song,
} from '@/components/journal/folders';
import { areaH, ClippingArea } from '@/components/journal/hero';
import { FONT, mixHex, paperFor, type Paper } from '@/components/journal/paper';
import { PaperTexture } from '@/components/journal/texture';
import { PhotoZoom } from '@/components/journal/photo-zoom';
import { BAR_ROW, FOLD, MARGIN, TopBar } from '@/components/journal/top-bar';
import { useDark } from '@/components/journal/use-dark';
import { birdById, birdByName, birdOfDay, familyMates, localDateKey, lookalikePhoto, photoFor, recordingFor, shortArtist, type LibraryBird } from '@/data/birds';
import { useStore } from '@/state/store';
import { Text } from '@/components/journal/text';
import { StarMark } from '@/components/journal/star';
import { MorningGuess } from '@/components/journal/morning-guess';
import { useReduceMotion } from '@/components/journal/motion';
import { useScreen } from '@/components/journal/screen';
import { previewVariant } from '@/components/journal/preview-variant';

const NATIVE = Platform.OS !== 'web';

/** The space around the photo and the gaps under it: roomy on a tall screen, tight on a short one. */
const ROOMY = { pad: 20 + 32, gaps: 30 + 24 };
const COMPACT = { pad: 10 + 8, gaps: 14 + 14 };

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
  const { ready, queue, library, settings, mystery } = useStore();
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
  // In guess mode, this morning's bird stays secret until you've had a go.
  if (mystery && (!picked || picked.id === mystery.birdId)) return <MorningGuess key={mystery.id} alarm={mystery} />;
  const bird = picked ?? todays;
  const label = picked && picked.id !== todays.id ? 'from the library' : woke ? 'woke you up' : "today's bird";
  // A fresh scene per bird, so the page starts at the top.
  return <BirdScene key={bird.id} bird={bird} label={label} date={today} wokeAt={label === 'woke you up' ? rang?.fireAt : undefined} />;
}

function BirdScene({ bird, label, date, wokeAt }: { bird: LibraryBird; label: string; date: string; wokeAt?: number }) {
  const { library, settings, update } = useStore();
  const { width, height } = useScreen();
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const dark = useDark();
  const paper = paperFor(bird.id, dark);
  const song = useSong(bird);
  const [scrollY] = useState(() => new Animated.Value(0));
  const scroller = useRef<ScrollViewInstance>(null);
  const [viewH, setViewH] = useState(height);
  // Heights of the opening part and of each folder's body, for working out where the tabs are.
  const [heroH, setHeroH] = useState<number>();
  const [bodyH, setBodyH] = useState<(number | undefined)[]>([undefined, undefined, undefined]);

  const open = (id: string) => router.push({ pathname: '/', params: { bird: id } });
  const photo = photoFor(bird.id);
  const cw = width - 2 * MARGIN;
  const barH = insets.top + BAR_ROW;
  // The name stays under the bar; everything below starts from the bottom of it.
  const [titleH, setTitleH] = useState(64);
  const topH = barH + titleH;
  // Keep the pile clear of the home indicator.
  const lift = Math.max(0, insets.bottom - 14);

  // The moment the page opened, for the date stamp.
  const [now] = useState(() => new Date());
  const stampDay = String(now.getDate());
  const stampMonth = SHORT_MONTHS[now.getMonth()]!.toUpperCase();
  const dateLong = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const regionWords = bird.regions.includes('north-america') ? 'most of the US' : 'western Europe';
  const firstMark = bird.marks?.[0];
  const caption = firstMark ? `${firstMark.charAt(0).toUpperCase()}${firstMark.slice(1)}.` : `The ${bird.commonName}.`;

  const fav = settings.favourites.includes(bird.id);
  const star = starFor(settings.scores[bird.id]);
  const toggleFav = () =>
    update({ favourites: fav ? settings.favourites.filter((id) => id !== bird.id) : [...settings.favourites, bird.id] });
  // Share shows a picture of the bird to send.
  const [sharing, setSharing] = useState(false);
  const [zooming, setZooming] = useState(false);

  const woke = wokeAt !== undefined ? splitTime(fmtTime(wokeAt)) : undefined;
  const stub = woke
    ? { big: woke.hm, small: 'WOKE YOU', alarm: true }
    : { top: stampMonth, big: stampDay, small: label === 'from the library' ? 'LOOKED UP' : 'TODAY', alarm: false };

  const folders: { label: string; bg: string; look?: TabLook }[] = [
    { label: 'song', bg: paper.card },
    { label: 'location', bg: paper.place },
    visualFolder(paper, previewVariant('vtab', 1)),
  ];
  const count = folders.length;
  // The opening part of the page is tall enough that all three tabs start in the pile.
  const heroMin = pileTop(0, count, viewH, lift) - topH + 2;
  // On a shorter screen the photo shrinks, so the tabs don't cover the buttons under it.
  // What's under the photo is measured without its gaps, so the answer doesn't depend on the
  // gaps it picks. (Measuring them in would make it flip back and forth, and the page would jump.)
  const [lower, setLower] = useState<number>();
  const need = lower === undefined ? 0 : lower;
  // Room left for the photo. A tall photo grows into it; with none to spare it stays the usual size.
  const room = lower === undefined ? undefined : heroMin - (ROOMY.pad + ROOMY.gaps + need);
  const AREA_H = areaH(cw, photo?.shape, room);
  const tight = room !== undefined && room < AREA_H;
  const gaps = tight ? COMPACT : ROOMY;
  const fit = tight ? Math.max(0.6, Math.min(1, (heroMin - (COMPACT.pad + COMPACT.gaps + need)) / AREA_H)) : 1;
  const measureLower = (height: number) => {
    const next = height - gaps.gaps;
    if (lower === undefined || Math.abs(next - lower) > 1) setLower(next);
  };
  // Worked out from heights, because the web only reports a layout when something changes size, not when it moves.
  const headerY: (number | undefined)[] = [];
  let y = heroH === undefined ? undefined : topH + heroH;
  for (let i = 0; i < count; i++) {
    headerY.push(y === undefined || i === 0 ? y : y - TUCK);
    const h = bodyH[i];
    y = y === undefined || h === undefined ? undefined : headerY[i]! + HEADER_H + h;
  }
  // Where each tab comes to rest under the bar.
  const pinTop = (i: number) => topH - 2 + i * PILE_STEP;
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
      birdId={bird.id}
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
      scrollY={scrollY}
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
      onTree={() => router.navigate({ pathname: '/tree', params: { bird: bird.id } })}
    />,
  ];

  return (
    <View style={{ flex: 1, backgroundColor: paper.paper }}>
      <PaperTexture paper={paper} />
      <Animated.ScrollView
        ref={scroller}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE })}
        contentContainerStyle={{ paddingTop: topH }}>
        <View style={{ minHeight: heroMin }} onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>

          <View style={{ paddingHorizontal: MARGIN, paddingTop: tight ? 10 : 20, paddingBottom: tight ? 8 : 32 }}>
            {/* Scaling doesn't change the space it takes up, so the margins take the slack. */}
            <View style={{ transform: [{ scale: fit }], marginVertical: (-AREA_H * (1 - fit)) / 2 }}>
              <ClippingArea
                width={cw}
                room={room}
                paper={paper}
                date={date}
                birdId={bird.id}
                name={bird.commonName}
                photo={photo?.source}
                shape={photo?.shape}
                focus={photo?.credit}
                caption={caption}
                credit={photo ? `${shortArtist(photo.credit.artist)}, ${photo.credit.license}` : undefined}
                alt={`Photo of the ${bird.commonName}`}
                ring={`WARBLE AWAKE · ${label.toUpperCase()} · `}
                stampDay={stampDay}
                stampMonth={stampMonth}
                dateLong={dateLong}
                song={song}
                still={still}
                onZoom={() => setZooming(true)}
              />
            </View>
            <View onLayout={(e) => measureLower(e.nativeEvent.layout.height)}>
            <Text style={[styles.hand, { marginTop: tight ? 14 : 30, color: paper.accent }]}>did you know?</Text>
            <Text style={[styles.fact, { color: paper.ink }]}>{bird.fact}</Text>

            <View style={[styles.actions, tight && { marginTop: 14 }]}>
              <LabelTape
                color={paper.tapeB}
                ink={paper.tapeBInk}
                light
                tilt="-1deg"
                height={30}
                size={13}
                // ︎ keeps the hearts as plain ink; without it iPhones draw a red emoji.
                label={fav ? '♥︎ FAVORITE' : '♡︎ FAVORITE'}
                accessibilityLabel={fav ? 'Favorite. Tap to remove' : 'Add to favorites'}
                onPress={toggleFav}
              />
              {label !== 'from the library' && (
                <LabelTape color={paper.tapeB} ink={paper.tapeBInk} light tilt="1.5deg" height={30} size={13} label="SHARE" onPress={() => setSharing(true)} />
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
            look={f.look}
          />,
          <FolderBody key={`b${i}`} bg={f.bg} paper={paper} fold={FOLD} pad={MARGIN - FOLD} last={i === count - 1} onHeight={(h) => setBodyH((prev) => (prev[i] === h ? prev : prev.map((v, j) => (j === i ? h : v))))} label={`${f.label} folder`}>
            {pages[i]}
            {i === count - 1 && <Signature paper={paper} />}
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
          look={f.look}
          naturalY={headerY[i]}
          scrollY={scrollY}
          onPress={() => jump(i)}
        />
      ))}

      <TopBar paper={paper} current="today" />
      <View
        onLayout={(e) => setTitleH(e.nativeEvent.layout.height)}
        style={{ position: 'absolute', left: 0, right: 0, top: barH, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 8, backgroundColor: paper.paper }}>
        <PaperTexture paper={paper} offset={barH} />
        <NameCollage name={bird.commonName} seed={bird.id} accent={paper.dayAccent} soft={paper.daySoft} width={width - 28} dark={dark} />
        {/* The Latin name, written under the cut-out letters like a note on the page. */}
        <View style={styles.latinRow}>
          <Text maxFontSizeMultiplier={1.2} style={[styles.latin, { color: paper.accent }]}>{bird.scientificName}</Text>
          {star && <StarMark star={star} size={20} />}
        </View>
      </View>

      {zooming && photo && (
        <PhotoZoom
          source={photo.source}
          name={bird.commonName}
          credit={`${shortArtist(photo.credit.artist)}, ${photo.credit.license}`}
          onClose={() => setZooming(false)}
        />
      )}

      {sharing && (
        <SharePreview
          paper={paper}
          onClose={() => setSharing(false)}
          bird={{
            id: bird.id,
            date,
            name: bird.commonName,
            photo: photo?.source,
            focus: photo?.credit,
            credit: photo ? `${shortArtist(photo.credit.artist)}, ${photo.credit.license}` : undefined,
            ring: `WARBLE AWAKE · ${label.toUpperCase()} · `,
            stampDay,
            stampMonth,
            dateLong,
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  latinRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 2, transform: [{ rotate: '-1.5deg' }] },
  latin: { fontFamily: FONT.hand, fontSize: 23, lineHeight: 26 },
  hand: { fontFamily: FONT.hand, fontSize: 21, lineHeight: 22 },
  fact: { marginTop: 2, fontFamily: FONT.handLight, fontSize: 21, lineHeight: 24 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 24 },
});

/**
 * The visual folder, which used to be the bird's palest tint and all but vanished, worst after
 * dark. Four ways to make it stand out, picked with ?vtab=0|1|2|3|4 in the web preview (0 is the old look). The app uses 1.
 * 1. The whole folder in a stronger tint of the bird's colour.
 * 2. The tab alone filled with the bird's colour.
 * 3. A label-maker strip on the tab.
 * 4. The tab outlined in the bird's colour, its word in that colour too.
 */
function visualFolder(paper: Paper, look: number): { label: string; bg: string; look?: TabLook } {
  const label = 'visual';
  const strong = paper.dark ? mixHex(paper.card, paper.accent, 0.32) : mixHex(paper.card, paper.dayAccent, 0.26);
  switch (look) {
    case 1: return { label, bg: strong };
    case 2: return { label, bg: paper.soft, look: { tab: paper.accent, ink: paper.onAccent } };
    case 3: return { label, bg: paper.soft, look: { tape: { color: paper.accent, ink: paper.onAccent } } };
    case 4: return { label, bg: paper.soft, look: { edge: paper.accent, ink: paper.accent } };
    default: return { label, bg: paper.soft };
  }
}
