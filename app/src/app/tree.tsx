/**
 * The family tree, read from the top down. On its own it's something to climb: start at all birds
 * and tap your way down a branch. Birds are silhouettes until they've woken you, so it fills in
 * over time. Opened from a bird's page, it shows just that bird and its lookalikes, and where
 * their branches part.
 */
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Signature } from '@/components/journal/aubade';
import { Hand, LabelTape } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, hashStr, type Paper } from '@/components/journal/paper';
import { Silhouette } from '@/components/journal/silhouette';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { birdById, birdByName, focusOf, lookalikePhoto, photoFor, type LibraryBird } from '@/data/birds';
import { FAMILY_TREE, LOOKALIKE_FAMILY, pathTo, type Branch } from '@/data/family-tree';
import { useStore } from '@/state/store';
import { useScreen } from '@/components/journal/screen';

const openBird = (id: string) => router.push({ pathname: '/', params: { bird: id } });

/** A round portrait, or a silhouette for a bird you haven't met. */
function Face({ bird, met, size, paper, ring }: { bird: LibraryBird; met: boolean; size: number; paper: Paper; ring?: string }) {
  const photo = photoFor(bird.id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: ring ? 3 : 2, borderColor: ring ?? paper.card, backgroundColor: '#D9D1C0' }}>
      {met && photo ? (
        <Image source={photo.source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(photo.credit)} />
      ) : (
        <Silhouette flip={hashStr(bird.id) % 2 === 0} />
      )}
    </View>
  );
}

/* ---------- climbing the whole tree ---------- */

/** A branch with the birds from your library that are on it. */
interface Limb {
  name: string;
  note?: string;
  birds: LibraryBird[];
  branches: Limb[];
}

/** Your birds in alphabetical order, sorted into their families in one pass. */
function byFamily(library: LibraryBird[]) {
  const families = new Map<string, LibraryBird[]>();
  for (const bird of [...library].sort((a, b) => a.commonName.localeCompare(b.commonName))) {
    if (!bird.family) continue;
    const kin = families.get(bird.family);
    if (kin) kin.push(bird);
    else families.set(bird.family, [bird]);
  }
  return families;
}

/** Cuts off branches with none of your birds, and joins up forks that are left with one way to go. */
function prune(branch: Branch, families: Map<string, LibraryBird[]>): Limb | undefined {
  if (!branch.branches) {
    const birds = families.get(branch.name);
    return birds ? { name: branch.name, birds, branches: [] } : undefined;
  }
  const branches = branch.branches.flatMap((b) => prune(b, families) ?? []);
  if (!branches.length) return undefined;
  if (branches.length === 1) return branches[0];
  return { name: branch.name, note: branch.note, branches, birds: branches.flatMap((b) => b.birds) };
}

/** One branch to tap: its name, a few of its birds, and how many you've met. */
function Twig({ limb, met, paper, onPress }: { limb: Limb; met: Set<string>; paper: Paper; onPress: () => void }) {
  const have = limb.birds.filter((b) => met.has(b.id));
  // Birds you've met go first, so the card shows them off.
  const faces = [...have, ...limb.birds.filter((b) => !met.has(b.id))].slice(0, 3);
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${limb.name}, ${have.length} of ${limb.birds.length} met`}
      style={[styles.twig, { backgroundColor: paper.card, boxShadow: `0 3px 8px ${paper.shadow}` }]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.twigName, { color: paper.ink }]}>{limb.name}</Text>
      <View style={styles.twigFaces}>
        {faces.map((b) => (
          <Face key={b.id} bird={b} met={met.has(b.id)} size={30} paper={paper} />
        ))}
      </View>
      <Text maxFontSizeMultiplier={1.3} style={[styles.count, { color: have.length ? paper.accent : paper.ink2 }]}>
        {have.length} OF {limb.birds.length} MET
      </Text>
    </Press>
  );
}

function Climb({ paper, met }: { paper: Paper; met: Set<string> }) {
  const { library } = useStore();
  // The names of the branches you've climbed down, top first.
  const [trail, setTrail] = useState<string[]>([]);
  // Only rebuilt when your birds change, not on every tap.
  const root = useMemo(() => prune(FAMILY_TREE, byFamily(library)), [library]);
  if (!root) return null;

  const climbed: Limb[] = [root];
  for (const name of trail) {
    const next = climbed[climbed.length - 1]!.branches.find((b) => b.name === name);
    if (!next) break;
    climbed.push(next);
  }
  const here = climbed[climbed.length - 1]!;
  const line = paper.accent;
  const rows: Limb[][] = [];
  for (let i = 0; i < here.branches.length; i += 2) rows.push(here.branches.slice(i, i + 2));

  return (
    <View>
      {/* The way you came, from the top. Tap any of it to climb back up. */}
      {climbed.slice(0, -1).map((limb, i) => (
        <View key={limb.name} style={styles.centre}>
          <Press onPress={() => setTrail(trail.slice(0, i))} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Back up to ${limb.name}`}>
            <Hand paper={paper} style={{ color: paper.ink2 }}>{limb.name.toLowerCase()}</Hand>
          </Press>
          <View style={[styles.stem, { height: 18, backgroundColor: line }]} />
        </View>
      ))}

      <View style={styles.centre}>
        <View style={[styles.here, { borderColor: line }]}>
          <Text style={[styles.hereName, { color: paper.ink }]}>{here.name}</Text>
          <Text style={[styles.count, { color: paper.accent }]}>
            {here.birds.filter((b) => met.has(b.id)).length} OF {here.birds.length} MET
          </Text>
        </View>
        {here.note && <Text style={[styles.note, { color: paper.ink2 }]}>{here.note}</Text>}
        <View style={[styles.stem, { height: 20, backgroundColor: line }]} />
      </View>

      {rows.map((row, i) => (
        <View key={row[0]!.name} style={styles.row}>
          {/* The trunk runs down the middle and stops at the last pair of branches. */}
          <View style={[styles.trunk, { backgroundColor: line }, i === rows.length - 1 ? (row.length === 2 ? { height: '50%' } : { height: 12 }) : { bottom: 0 }]} />
          {row.length === 2 ? (
            <>
              <View style={styles.side}>
                <Twig limb={row[0]!} met={met} paper={paper} onPress={() => setTrail([...trail, row[0]!.name])} />
              </View>
              <View style={[styles.arm, { backgroundColor: line }]} />
              <View style={styles.side}>
                <Twig limb={row[1]!} met={met} paper={paper} onPress={() => setTrail([...trail, row[1]!.name])} />
              </View>
            </>
          ) : (
            <View style={styles.alone}>
              <Twig limb={row[0]!} met={met} paper={paper} onPress={() => setTrail([...trail, row[0]!.name])} />
            </View>
          )}
        </View>
      ))}

      {!here.branches.length && (
        <View style={styles.leaves}>
          {here.birds.map((b) => (
            <Press key={b.id} onPress={() => openBird(b.id)} accessibilityRole="link" accessibilityLabel={`${b.commonName}${met.has(b.id) ? '' : ', not met yet'}`} style={styles.leaf}>
              <Face bird={b} met={met.has(b.id)} size={78} paper={paper} />
              <Text maxFontSizeMultiplier={1.3} numberOfLines={2} style={[styles.leafName, { color: paper.ink }]}>{b.commonName}</Text>
            </Press>
          ))}
        </View>
      )}
    </View>
  );
}

/* ---------- one bird and its lookalikes ---------- */

interface Relative {
  name: string;
  /** The bird in the app, if it has a page. */
  id?: string;
  photo?: number;
  focus?: { focusX?: number; focusY?: number };
  /** Names of the branches from the top of the tree down to its family. */
  path: string[];
}

function relative(name: string): Relative | undefined {
  const own = birdByName(name);
  const family = own?.family ?? LOOKALIKE_FAMILY[name];
  const path = family ? pathTo(family)?.map((b) => b.name) : undefined;
  if (!path) return undefined;
  const photo = lookalikePhoto(name);
  return { name, id: own?.id, photo: photo?.source, focus: photo?.credit, path };
}

/** A fork in the little diagram: either it splits further, or it's one bird at the bottom. */
interface Node {
  label: string;
  bird?: Relative;
  children: Node[];
}

/** Joins the birds' paths into a tree that only has the forks where they actually part. */
function join(birds: Relative[], depth: number): Node {
  const label = birds[0]!.path[depth]!;
  if (birds.length === 1) return { label: birds[0]!.name, bird: birds[0], children: [] };
  // Everyone's still on the same branch: keep going down.
  if (birds.every((b) => b.path[depth + 1] !== undefined && b.path[depth + 1] === birds[0]!.path[depth + 1])) return join(birds, depth + 1);
  // Birds of one family split apart at the family itself.
  if (birds.every((b) => depth === b.path.length - 1)) return { label, children: birds.map((b) => ({ label: b.name, bird: b, children: [] })) };
  const groups = new Map<string, Relative[]>();
  for (const b of birds) {
    const key = b.path[depth + 1] ?? b.name;
    groups.set(key, [...(groups.get(key) ?? []), b]);
  }
  return { label, children: [...groups.values()].map((g) => join(g, depth + 1)) };
}

const height = (n: Node): number => (n.children.length ? 1 + Math.max(...n.children.map(height)) : 0);

const LEVEL = 74;
const TOP = 30;

function Diagram({ root, mine, width, paper }: { root: Node; mine: string; width: number; paper: Paper }) {
  const bottom = TOP + height(root) * LEVEL;
  const leaves: Node[] = [];
  const collect = (n: Node) => (n.children.length ? n.children.forEach(collect) : leaves.push(n));
  collect(root);
  const slot = width / leaves.length;
  const face = Math.min(78, slot - 10);

  // Where each fork and bird goes: birds spread along the bottom, forks centred over theirs.
  const placed: { node: Node; x: number; y: number }[] = [];
  let lines = '';
  const place = (n: Node): { x: number; y: number } => {
    if (!n.children.length) {
      const at = { x: (leaves.indexOf(n) + 0.5) * slot, y: bottom };
      placed.push({ node: n, ...at });
      return at;
    }
    const below = n.children.map(place);
    const at = { x: (below[0]!.x + below[below.length - 1]!.x) / 2, y: bottom - height(n) * LEVEL };
    placed.push({ node: n, ...at });
    for (const child of below) lines += `M${at.x} ${at.y + 14} V${at.y + 32} H${child.x} V${child.y} `;
    return at;
  };
  place(root);

  return (
    <View style={{ width, height: bottom + face + 56 }}>
      <Svg width={width} height={bottom + 2} style={StyleSheet.absoluteFill}>
        <Path d={lines} fill="none" stroke={paper.accent} strokeWidth={2.4} strokeLinejoin="round" />
      </Svg>
      {placed.map(({ node, x, y }) => {
        const bird = node.bird;
        if (!bird) {
          const w = Math.min(width, 220);
          return (
            <View key={node.label} style={{ position: 'absolute', left: Math.max(0, Math.min(width - w, x - w / 2)), top: y - 16, width: w, alignItems: 'center' }}>
              <View style={{ backgroundColor: paper.paper, paddingHorizontal: 8 }}>
                <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[styles.forkName, { color: paper.accent }]}>{node.label.toLowerCase()}</Text>
              </View>
            </View>
          );
        }
        const own = bird.name === mine;
        const body = (
          <>
            <View style={{ width: face, height: face, borderRadius: face / 2, overflow: 'hidden', borderWidth: own ? 4 : 2, borderColor: own ? paper.accent : paper.card, backgroundColor: '#D9D1C0' }}>
              {bird.photo ? <Image source={bird.photo} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(bird.focus)} /> : <Silhouette flip={false} />}
            </View>
            <Text maxFontSizeMultiplier={1.15} numberOfLines={3} style={[styles.diagramName, { color: paper.ink, fontFamily: own ? FONT.serif : FONT.sans, textDecorationLine: bird.id && !own ? 'underline' : 'none' }]}>
              {bird.name}
            </Text>
          </>
        );
        const style = { position: 'absolute' as const, left: x - slot / 2, top: y, width: slot, alignItems: 'center' as const };
        return bird.id && !own ? (
          <Press key={bird.name} onPress={() => openBird(bird.id!)} accessibilityRole="link" accessibilityLabel={`Open the ${bird.name}`} style={style}>{body}</Press>
        ) : (
          <View key={bird.name} style={style}>{body}</View>
        );
      })}
    </View>
  );
}

/** Where two birds' branches last share a name, said in a sentence. */
function kinship(me: Relative, other: Relative): string {
  let i = 0;
  while (i < me.path.length && me.path[i] === other.path[i]) i++;
  const shared = me.path[i - 1]!;
  if (i === me.path.length) return `The ${other.name} is a close cousin. Both are in the same family: ${shared.toLowerCase()}.`;
  if (i <= 2) return `The ${other.name} looks similar but is only a very distant relative.`;
  return `The ${other.name} is further off. Their branches part at “${shared.toLowerCase()}”.`;
}

function Related({ bird, paper }: { bird: LibraryBird; paper: Paper }) {
  const { width } = useScreen();
  const me = relative(bird.commonName);
  if (!me) return null;
  const others = (bird.lookalikes ?? []).flatMap((l) => relative(l.name) ?? []).slice(0, 3);
  // A bird with no lookalikes is shown next to a relative from the same family.
  const all = [me, ...others];

  return (
    <View style={styles.centre}>
      <Text style={[styles.intro, { color: paper.ink }]}>
        {others.length
          ? `How the ${bird.commonName} is related to the birds it gets mistaken for. The lower down two lines join, the closer they are.`
          : `The ${bird.commonName} is one of the ${bird.family?.toLowerCase()}.`}
      </Text>
      <Diagram root={join(all, 0)} mine={me.name} width={Math.min(width, 560) - 24} paper={paper} />
      {others.map((o) => (
        <Text key={o.name} style={[styles.kin, { color: paper.ink2 }]}>{kinship(me, o)}</Text>
      ))}
      <View style={styles.buttons}>
        <LabelTape color={paper.dayAccent} ink="#FFFFFF" height={36} size={13} label="SEE THE WHOLE TREE" onPress={() => router.setParams({ bird: undefined })} />
      </View>
      <Press onPress={() => openBird(bird.id)} accessibilityRole="link" style={{ marginTop: 16 }}>
        <Hand paper={paper}>← back to the {bird.commonName}</Hand>
      </Press>
    </View>
  );
}

export default function TreeScreen() {
  const { settings, mystery } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ bird?: string }>();
  const navigation = useNavigation();
  // Leaving the page forgets which bird it was showing, so it opens on the whole tree next time.
  useFocusEffect(useCallback(() => () => navigation.setParams({ bird: undefined } as never), [navigation]));
  const bird = birdById(params.bird);
  // This morning's mystery bird stays a silhouette until it's been guessed.
  const met = new Set(settings.met.filter((id) => id !== mystery?.birdId));

  return (
    <Page paper={paper} title="Family tree" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        {bird ? (
          <Related bird={bird} paper={paper} />
        ) : (
          <>
            <Text style={[styles.intro, { color: paper.ink }]}>Tap a branch to climb down it. Birds fill in once they’ve woken you.</Text>
            <Climb paper={paper} met={met} />
          </>
        )}
        <Text style={[styles.credit, { color: paper.ink2 }]}>Simplified from DNA studies of how birds are related.</Text>
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 12 },
  intro: { marginBottom: 22, marginHorizontal: 12, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  centre: { alignItems: 'center' },
  stem: { width: 2 },
  here: { alignItems: 'center', borderWidth: 2, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 10 },
  hereName: { fontFamily: FONT.serif, fontSize: 21, lineHeight: 27, textAlign: 'center' },
  note: { marginTop: 8, marginHorizontal: 20, fontFamily: FONT.sans, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  count: { marginTop: 4, fontFamily: FONT.mono, fontSize: 9, letterSpacing: 1.2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingBottom: 0, minHeight: 130 },
  trunk: { position: 'absolute', left: '50%', marginLeft: -1, top: 0, width: 2 },
  side: { flex: 1, paddingVertical: 8 },
  arm: { width: 28, height: 2 },
  alone: { flex: 1, alignItems: 'center', paddingTop: 12, paddingBottom: 8 },
  twig: { alignItems: 'center', alignSelf: 'stretch', minWidth: 150, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 10 },
  twigName: { fontFamily: FONT.serif, fontSize: 15, lineHeight: 20, textAlign: 'center' },
  twigFaces: { flexDirection: 'row', gap: 4, marginTop: 8, marginBottom: 2 },
  leaves: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  leaf: { width: 96, alignItems: 'center' },
  leafName: { marginTop: 6, fontFamily: FONT.sans, fontSize: 13, lineHeight: 17, textAlign: 'center' },
  forkName: { fontFamily: FONT.hand, fontSize: 20, lineHeight: 24 },
  diagramName: { marginTop: 6, paddingHorizontal: 2, fontSize: 12, lineHeight: 15, textAlign: 'center' },
  kin: { marginTop: 10, marginHorizontal: 16, fontFamily: FONT.sans, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  buttons: { marginTop: 20 },
  credit: { marginTop: 24, fontFamily: FONT.sans, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
