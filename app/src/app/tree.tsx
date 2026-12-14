/**
 * The family tree, drawn the way someone might sketch it on a page of the journal: labels cut out
 * of paper, branches in wobbly pen, and every bird a stamp. It starts small and you grow it.
 * Tap a closed label to open that branch. Tap the label at the very top to climb one branch higher.
 * Opened from a bird's page, it starts on that bird and its lookalikes, at the branch where they part.
 * Birds are silhouettes until they've woken you, so it fills in over time.
 */
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { LayoutAnimation, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { starFor } from '@shared/quiz';

import { Signature } from '@/components/journal/app-name';
import { Hand, MaskingTape } from '@/components/journal/bits';
import { useReduceMotion } from '@/components/journal/motion';
import { Page } from '@/components/journal/page';
import { FONT, hashStr, rgba, seeded, type Paper } from '@/components/journal/paper';
import { useScreen } from '@/components/journal/screen';
import { MiniStamp } from '@/components/journal/stamp';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { birdById, birdByName, lookalikePhoto, photoFor, type Focus, type LibraryBird } from '@/data/birds';
import { FAMILY_TREE, LOOKALIKE_FAMILY, pathTo, type Branch } from '@/data/family-tree';
import { useStore } from '@/state/store';

const openBird = (id: string) => router.push({ pathname: '/', params: { bird: id } });

/* ---------- the tree, cut down to your birds ---------- */

/** A bird to put a stamp on: one from your library, or a lookalike that only shows up here. */
interface Kin {
  name: string;
  id?: string;
  /** In your library, so it counts and can still be a silhouette. */
  lib: boolean;
  photo?: number;
  focus?: Focus;
}

/** A branch, with the birds on it and under it. */
interface Limb {
  name: string;
  note?: string;
  /** Birds on this branch itself; only a family has any. */
  kin: Kin[];
  branches: Limb[];
  /** Every library bird at or below this branch. */
  ids: string[];
}

const byName = (a: Kin, b: Kin) => a.name.localeCompare(b.name);

/** Cuts off branches with none of your birds, and joins up forks that are left with one way to go. */
function prune(branch: Branch, families: Map<string, Kin[]>): Limb | undefined {
  if (!branch.branches) {
    const kin = families.get(branch.name);
    return kin ? { name: branch.name, kin, branches: [], ids: kin.flatMap((k) => (k.lib && k.id ? [k.id] : [])) } : undefined;
  }
  const branches = branch.branches.flatMap((b) => prune(b, families) ?? []);
  if (!branches.length) return undefined;
  if (branches.length === 1) return branches[0];
  return { name: branch.name, note: branch.note, kin: [], branches, ids: branches.flatMap((b) => b.ids) };
}

/** The names of the branches from `limb` down to a family. */
function pathNames(limb: Limb, family: string): string[] | undefined {
  if (!limb.branches.length) return limb.name === family ? [limb.name] : undefined;
  for (const b of limb.branches) {
    const below = pathNames(b, family);
    if (below) return [limb.name, ...below];
  }
  return undefined;
}

interface Model {
  root: Limb;
  /** Each branch's parent, by name. */
  parent: Map<string, string>;
  /** The bird the page was opened from, and its lookalikes. */
  spot: Set<string>;
  mine?: string;
  /** Where the tree starts: the highest branch showing, and the branches that are open. */
  top: string;
  open: string[];
}

/** The tree for your library, plus (opened from a bird) that bird's lookalikes as guests. */
function build(library: LibraryBird[], bird: LibraryBird | undefined): Model | undefined {
  const families = new Map<string, Kin[]>();
  const add = (family: string, kin: Kin) => {
    const list = families.get(family);
    if (list) list.push(kin);
    else families.set(family, [kin]);
  };
  const have = new Set<string>();
  for (const b of library) {
    if (!b.family) continue;
    const photo = photoFor(b.id);
    add(b.family, { name: b.commonName, id: b.id, lib: true, photo: photo?.source, focus: photo?.credit });
    have.add(b.commonName);
  }

  // The bird and the lookalikes that can be placed on the tree.
  const spot = new Set<string>();
  const spotFamilies = new Set<string>();
  if (bird?.family && pathTo(bird.family)) {
    spot.add(bird.commonName);
    spotFamilies.add(bird.family);
    for (const l of bird.lookalikes ?? []) {
      const own = birdByName(l.name);
      const family = own?.family ?? LOOKALIKE_FAMILY[l.name];
      if (!family || !pathTo(family)) continue;
      spot.add(l.name);
      spotFamilies.add(family);
      if (!have.has(l.name)) {
        const photo = lookalikePhoto(l.name);
        add(family, { name: l.name, id: own?.id, lib: false, photo: photo?.source, focus: photo?.credit });
        have.add(l.name);
      }
    }
  }
  for (const list of families.values()) list.sort(byName);

  const root = prune(FAMILY_TREE, families);
  if (!root) return undefined;
  const parent = new Map<string, string>();
  const link = (l: Limb) => l.branches.forEach((b) => (parent.set(b.name, l.name), link(b)));
  link(root);

  // Everything between the bird and its lookalikes starts open, and nothing else.
  const each = [...spotFamilies].flatMap((f) => {
    const path = pathNames(root, f);
    return path ? [path] : [];
  });
  if (!each.length) return { root, parent, spot: new Set(), top: root.name, open: [root.name] };
  let at = 0;
  while (each.every((p) => p[at] !== undefined && p[at] === each[0]![at])) at++;
  const top = each[0]![at - 1]!;
  const open = [...new Set(each.flatMap((p) => p.slice(at - 1)))];
  return { root, parent, spot, mine: bird?.commonName, top, open };
}

/* ---------- drawing ---------- */

const TRUNK_W = 16;
/** How far each level sits to the right of the one above it. */
const INDENT = TRUNK_W + 4;
/** Where a label's middle is, measured from the top of its row. */
const TWIG_Y = 21;

/** A pen stroke that isn't quite straight. */
const trunkPath = (seed: number) => {
  const r = seeded(seed);
  const x = () => 6 + (r() - 0.5) * 3;
  // Both ends sit on the same line, so one branch's stretch of trunk meets the next one's.
  const [b, c, d] = [x(), x(), x()];
  return `M6 0 C6 15 ${b} 15 ${b} 30 S${c} 45 ${c} 60 S${d} 75 ${d} 90 S6 105 6 120`;
};
const twigPath = (seed: number) => {
  const r = seeded(seed + 1);
  return `M6 0 C${5 + r() * 2} ${6 + r() * 4} ${8 + r() * 3} ${15 + r() * 3} ${TRUNK_W} ${TWIG_Y - 1}`;
};

/** One branch off the trunk: a wobbly line down the side, and a short twig to the label. */
function Twig({ seed, last, paper, children }: { seed: number; last: boolean; paper: Paper; children: ReactNode }) {
  const stroke = rgba(paper.dark ? '#F2EBE0' : '#3B2A1A', 0.62);
  return (
    <View style={{ paddingLeft: TRUNK_W }}>
      <Svg
        width={TRUNK_W}
        height={last ? TWIG_Y : '100%'}
        viewBox="0 0 16 120"
        preserveAspectRatio="none"
        style={{ position: 'absolute', left: 0, top: 0, bottom: last ? undefined : 0 }}>
        <Path d={trunkPath(seed)} fill="none" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
      <Svg width={TRUNK_W} height={TWIG_Y} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={twigPath(seed)} fill="none" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
      </Svg>
      {children}
    </View>
  );
}

/** A small hand-drawn arrow, pointing up. */
function Up({ color }: { color: string }) {
  return (
    <Svg width={14} height={18} viewBox="0 0 14 18">
      <Path d="M7 17 C6 12 8 7 7 2 M2 7 C4 5 6 3 7 2 C8 3 10 5 12 7" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A label cut from paper: kraft when it's closed, cream when it's open. */
function Scrap({ limb, state, have, paper, maxWidth, onPress }: {
  limb: Limb;
  state: 'closed' | 'open' | 'top';
  have: number;
  paper: Paper;
  maxWidth: number;
  onPress?: () => void;
}) {
  const closed = state === 'closed';
  const tilt = ((hashStr(limb.name) % 7) - 3) * 0.6;
  const total = limb.ids.length;
  const label = `${limb.name}, ${have} of ${total} met`;
  const body = (
    <View
      style={[
        styles.scrap,
        {
          maxWidth,
          backgroundColor: closed ? (hashStr(limb.name) % 2 ? paper.kraft : paper.soft) : paper.card,
          borderColor: closed ? paper.dash : rgba(paper.accent, 0.55),
          borderStyle: closed ? 'dashed' : 'solid',
          boxShadow: `0 2px 6px ${paper.shadow}`,
          transform: [{ rotate: `${tilt}deg` }],
        },
      ]}>
      <View style={{ flexShrink: 1 }}>
        <Text maxFontSizeMultiplier={1.25} style={[styles.scrapName, { color: closed ? paper.ink : paper.accent }]}>{limb.name.toLowerCase()}</Text>
        <Text maxFontSizeMultiplier={1.15} style={[styles.count, { color: have ? paper.accent : paper.ink2 }]}>{have} OF {total} MET</Text>
      </View>
      {!closed && <MaskingTape color={paper.tape} width={38} tilt={`${tilt * 4 - 4}deg`} style={{ top: -17, left: 8 + (hashStr(limb.name) % 30) }} />}
      {closed && <Text style={[styles.plus, { color: paper.accent }]}>+</Text>}
      {state === 'top' && onPress && <Up color={paper.accent} />}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={label}>{body}</View>;
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={closed ? 'Opens this branch' : state === 'top' ? 'Shows the branch above' : 'Closes this branch'}
      style={{ alignSelf: 'flex-start' }}>
      {body}
    </Press>
  );
}

interface Ctx {
  paper: Paper;
  met: Set<string>;
  scores: ReturnType<typeof useStore>['settings']['scores'];
  model: Model;
  top: string;
  open: Set<string>;
  /** Families showing all of their birds, not just the bird you came for and its lookalikes. */
  full: Set<string>;
  width: number;
  press: (limb: Limb) => void;
  showAll: (family: string) => void;
}

function Node({ limb, depth, c }: { limb: Limb; depth: number; c: Ctx }) {
  const { paper } = c;
  const isTop = limb.name === c.top;
  const opened = isTop || c.open.has(limb.name);
  const room = c.width - depth * INDENT;
  const have = limb.ids.filter((id) => c.met.has(id)).length;
  const climbs = isTop && c.model.parent.has(limb.name);
  // The very top of the whole tree has nowhere to go; anything else you can tap.
  const tappable = !isTop || climbs;

  return (
    <View>
      <Scrap limb={limb} state={!opened ? 'closed' : isTop ? 'top' : 'open'} have={have} paper={paper} maxWidth={room - 8} onPress={tappable ? () => c.press(limb) : undefined} />
      {opened && limb.note && (
        <View style={[styles.noteRow, { maxWidth: room - 8 }]}>
          <Svg width={26} height={20} viewBox="0 0 26 20" style={{ marginTop: 2 }}>
            <Path d="M24 16 C14 18 6 12 4 3 M4 3 L1 8 M4 3 L9 6" fill="none" stroke={paper.ink2} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
          <Text maxFontSizeMultiplier={1.25} style={[styles.note, { color: paper.ink2 }]}>{limb.note}</Text>
        </View>
      )}
      {opened && limb.branches.length > 0 && (
        <View style={{ marginLeft: 4, marginTop: 6 }}>
          {limb.branches.map((b, i) => (
            <Twig key={b.name} seed={hashStr(b.name)} last={i === limb.branches.length - 1} paper={paper}>
              <View style={{ paddingBottom: i === limb.branches.length - 1 ? 0 : 10 }}>
                <Node limb={b} depth={depth + 1} c={c} />
              </View>
            </Twig>
          ))}
        </View>
      )}
      {opened && limb.branches.length === 0 && <Stamps limb={limb} room={room} c={c} />}
    </View>
  );
}

/** A family's birds as stamps. Opened from a bird's page, just that bird and its lookalikes, with a way to see the rest. */
function Stamps({ limb, room, c }: { limb: Limb; room: number; c: Ctx }) {
  const { paper, model } = c;
  const picked = limb.kin.filter((k) => model.spot.has(k.name));
  const trim = picked.length > 0 && model.spot.size > 1 && !c.full.has(limb.name);
  const list = trim ? picked : limb.kin;
  const hidden = limb.kin.length - list.length;
  const gap = 12;
  const cols = room > 330 ? 4 : 3;
  const size = Math.max(44, Math.min(92, Math.floor((room - 14 - gap * (cols - 1)) / cols)));
  return (
    <View style={{ marginLeft: 6, marginTop: 14 }}>
      <View style={styles.stamps}>
        {list.map((k) => {
          const met = k.lib && k.id ? c.met.has(k.id) : true;
          return (
            <MiniStamp
              key={k.name}
              name={k.name}
              photo={k.photo}
              focus={k.focus}
              silhouette={!met}
              star={k.lib && k.id ? starFor(c.scores[k.id]) : undefined}
              size={size}
              paper={paper}
              mine={k.name === model.mine}
              onPress={k.id ? () => openBird(k.id!) : undefined}
            />
          );
        })}
      </View>
      {hidden > 0 && (
        <Press onPress={() => c.showAll(limb.name)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Show ${hidden} more ${hidden === 1 ? 'bird' : 'birds'} in ${limb.name}`} style={{ alignSelf: 'flex-start', marginTop: 10 }}>
          <Hand paper={paper}>+ {hidden} more</Hand>
        </Press>
      )}
    </View>
  );
}

function TreeView({ model, paper, met }: { model: Model; paper: Paper; met: Set<string> }) {
  const { settings } = useStore();
  const { width } = useScreen();
  const still = useReduceMotion();
  const [top, setTop] = useState(model.top);
  const [open, setOpen] = useState(() => new Set(model.open));
  const [full, setFull] = useState<Set<string>>(() => new Set());

  const byName = useMemo(() => {
    const all = new Map<string, Limb>();
    const walk = (l: Limb) => (all.set(l.name, l), l.branches.forEach(walk));
    walk(model.root);
    return all;
  }, [model]);

  // Branches grow in rather than jumping, unless the phone is set to reduce motion.
  const ease = () => {
    if (Platform.OS !== 'web' && !still) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };
  const press = (limb: Limb) => {
    ease();
    if (limb.name === top) {
      const up = model.parent.get(top);
      if (!up) return;
      setTop(up);
      setOpen((o) => new Set(o).add(up));
      return;
    }
    setOpen((o) => {
      const next = new Set(o);
      if (!next.delete(limb.name)) next.add(limb.name);
      return next;
    });
  };
  const showAll = (family: string) => {
    ease();
    setFull((f) => new Set(f).add(family));
  };

  const start = byName.get(top)!;
  const climbs = model.parent.has(top);
  const ctx: Ctx = { paper, met, scores: settings.scores, model, top, open, full, width: Math.min(width, 560) - 24, press, showAll };
  return (
    <View>
      {/* A dotted line trails off the top while there's more tree above. */}
      {climbs && (
        <Svg width={24} height={28} viewBox="0 0 24 28" style={{ marginLeft: 14 }}>
          <Path d="M12 28 C9 20 15 12 11 2" fill="none" stroke={rgba(paper.dark ? '#F2EBE0' : '#3B2A1A', 0.5)} strokeWidth={2.2} strokeLinecap="round" strokeDasharray="1 7" />
        </Svg>
      )}
      <View style={{ marginLeft: 4 }}>
        <Node limb={start} depth={0} c={ctx} />
      </View>
    </View>
  );
}

export default function TreeScreen() {
  const { library, settings, mystery } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ bird?: string }>();
  const navigation = useNavigation();
  // Leaving the page forgets which bird it was showing, so it opens on the whole tree next time.
  useFocusEffect(useCallback(() => () => navigation.setParams({ bird: undefined } as never), [navigation]));
  const bird = birdById(params.bird);
  // This morning's mystery bird stays a silhouette until it's been guessed.
  const met = useMemo(() => new Set(settings.met.filter((id) => id !== mystery?.birdId)), [settings.met, mystery?.birdId]);
  const model = useMemo(() => build(library, bird), [library, bird]);

  return (
    <Page paper={paper} title="Family tree" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        {bird && (
          <Press onPress={() => openBird(bird.id)} accessibilityRole="link" style={styles.back}>
            <Hand paper={paper}>← back to the {bird.commonName}</Hand>
          </Press>
        )}
        {/* A fresh tree for each bird, so it starts where that bird is. */}
        {model && <TreeView key={bird?.id ?? 'all'} model={model} paper={paper} met={met} />}
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 12 },
  back: { alignSelf: 'flex-start', marginLeft: 8, marginBottom: 16 },
  scrap: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 10, borderWidth: 1.5, borderRadius: 3, paddingHorizontal: 12, paddingVertical: 6, minHeight: 42 },
  scrapName: { fontFamily: FONT.hand, fontSize: 22, lineHeight: 24 },
  count: { fontFamily: FONT.mono, fontSize: 8.5, letterSpacing: 1.2, marginTop: 1 },
  plus: { fontFamily: FONT.hand, fontSize: 28, lineHeight: 28 },
  noteRow: { flexDirection: 'row', gap: 6, marginTop: 8, marginLeft: 14, transform: [{ rotate: '-1deg' }] },
  note: { flexShrink: 1, fontFamily: FONT.handLight, fontSize: 18, lineHeight: 20 },
  stamps: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 14 },
});
