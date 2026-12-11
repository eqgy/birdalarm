/**
 * The family tree: how the birds in your library are related, drawn as branches down the page.
 * Everything it needs ships with the app.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Signature } from '@/components/journal/aubade';
import { Hand } from '@/components/journal/bits';
import { Page } from '@/components/journal/page';
import { FONT, type Paper } from '@/components/journal/paper';
import { Text } from '@/components/journal/text';
import { useDayPaper } from '@/components/journal/use-day-paper';
import { Press } from '@/components/ui';
import { focusOf, photoFor, type LibraryBird } from '@/data/birds';
import { FAMILY_TREE, type Branch } from '@/data/family-tree';
import { useStore } from '@/state/store';

/** A branch with only the birds you have on it. */
interface Limb {
  name: string;
  note?: string;
  birds?: LibraryBird[];
  branches?: Limb[];
}

/** Cuts off branches with none of your birds, and joins up forks that are left with one way to go. */
function prune(branch: Branch, library: LibraryBird[]): Limb | undefined {
  if (!branch.branches) {
    const birds = library.filter((b) => b.family === branch.name).sort((a, b) => a.commonName.localeCompare(b.commonName));
    return birds.length ? { name: branch.name, birds } : undefined;
  }
  const branches = branch.branches.flatMap((b) => prune(b, library) ?? []);
  if (!branches.length) return undefined;
  if (branches.length === 1) return branches[0];
  return { name: branch.name, note: branch.note, branches };
}

function Face({ bird, paper }: { bird: LibraryBird; paper: Paper }) {
  const photo = photoFor(bird.id);
  return (
    <Press
      onPress={() => router.push({ pathname: '/', params: { bird: bird.id } })}
      accessibilityRole="link"
      accessibilityLabel={bird.commonName}
      hitSlop={3}
      style={[styles.face, { borderColor: paper.card }]}>
      {photo && <Image source={photo.source} style={{ flex: 1 }} contentFit="cover" contentPosition={focusOf(photo.credit)} />}
    </Press>
  );
}

function Fork({ limb, paper }: { limb: Limb; paper: Paper }) {
  const line = paper.accent;
  return (
    <View>
      {limb.birds ? (
        <>
          <Text style={[styles.family, { color: paper.ink }]}>{limb.name}</Text>
          <View style={styles.faces}>
            {limb.birds.map((b) => (
              <Face key={b.id} bird={b} paper={paper} />
            ))}
          </View>
        </>
      ) : (
        <>
          <Hand paper={paper} style={styles.group}>{limb.name.toLowerCase()}</Hand>
          {limb.note && <Text style={[styles.note, { color: paper.ink2 }]}>{limb.note}</Text>}
          <View style={{ marginTop: 6 }}>
            {limb.branches!.map((child, i) => {
              const last = i === limb.branches!.length - 1;
              return (
                <View key={child.name} style={styles.child}>
                  {/* The trunk stops at the last branch. */}
                  <View style={[styles.trunk, { backgroundColor: line }, last ? { height: 14 } : { bottom: 0 }]} />
                  <View style={[styles.twig, { backgroundColor: line }]} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Fork limb={child} paper={paper} />
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}

export default function TreeScreen() {
  const { library } = useStore();
  const paper = useDayPaper();
  const insets = useSafeAreaInsets();
  const tree = prune(FAMILY_TREE, library);

  return (
    <Page paper={paper} title="Family tree" current="birds">
      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={[styles.intro, { color: paper.ink }]}>
          The sooner two branches meet, the more closely those birds are related. Tap a bird to read about it.
        </Text>
        {tree && <Fork limb={tree} paper={paper} />}
        <Text style={[styles.credit, { color: paper.ink2 }]}>Simplified from DNA studies of how birds are related.</Text>
        <Signature paper={paper} />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18 },
  intro: { marginBottom: 20, fontFamily: FONT.sans, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  group: { fontSize: 22, lineHeight: 28 },
  note: { fontFamily: FONT.sans, fontSize: 13, lineHeight: 18 },
  family: { fontFamily: FONT.serif, fontSize: 16, lineHeight: 28 },
  faces: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 2, paddingBottom: 4 },
  face: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, overflow: 'hidden', backgroundColor: '#D9D1C0' },
  child: { flexDirection: 'row', paddingBottom: 8 },
  trunk: { position: 'absolute', left: 2, top: 0, width: 2 },
  twig: { marginLeft: 3, marginRight: 4, marginTop: 13, width: 8, height: 2 },
  credit: { marginTop: 16, fontFamily: FONT.sans, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
