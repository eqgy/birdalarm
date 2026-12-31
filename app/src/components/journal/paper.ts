/**
 * Colours and small helpers for the Today page's "morning journal": paper, ink, and one accent
 * colour per bird, taken from its plumage. Light paper, or a warm dark when the phone is in dark mode.
 * Paper things (the cut-out letters, the clipping, tickets and stamps) keep their daylight
 * colours in the dark and are only dimmed a little, as real paper would be under a lamp.
 */

export interface Paper {
  dark: boolean;
  paper: string;
  card: string;
  kraft: string;
  ink: string;
  ink2: string;
  line: string;
  dash: string;
  shadow: string;
  shadowStrong: string;
  dot: string;
  onAccent: string;
  /** The bird's colour, for handwriting, stamps and the play button. */
  accent: string;
  /** A pale wash of it, for the visual folder and half-filled months. */
  soft: string;
  /** The location folder on a bird's page. */
  place: string;
  /** The bird's daylight colour: label-maker tape and cut-out letters stay the same day and night. */
  dayAccent: string;
  daySoft: string;
  /** Second label-maker tape, and the letters punched into it. */
  tapeB: string;
  tapeBInk: string;
  /** Masking tape, tinted with the accent. */
  tape: string;
  /** Laid over paper things in the dark to dim them. */
  paperDim: string;
}

const LIGHT = {
  paper: '#F6F1E9', card: '#FFFDF9', kraft: '#E9DCC6', ink: '#1F1B16', ink2: '#655D52', line: '#E3D9CB',
  dash: 'rgba(59,42,26,0.22)', shadow: 'rgba(59,42,26,0.16)', shadowStrong: 'rgba(59,42,26,0.24)',
  dot: 'rgba(59,42,26,0.10)', onAccent: '#FFFFFF', tapeB: '#1F1B16', tapeBInk: '#F6F1E9', paperDim: 'transparent',
};
const DARK = {
  paper: '#1D1B18', card: '#2A2622', kraft: '#332D26', ink: '#F2EBE0', ink2: '#B4A99A', line: '#3A3530',
  dash: 'rgba(255,240,220,0.18)', shadow: 'rgba(0,0,0,0.45)', shadowStrong: 'rgba(0,0,0,0.6)',
  dot: 'rgba(255,240,220,0.06)', onAccent: '#1D1B18', tapeB: '#E9DCC6', tapeBInk: '#1F1B16', paperDim: 'rgba(0,0,0,0.12)',
};

/** Each family: [daylight accent, daylight wash, after-dark accent, after-dark wash]. */
const HUES = {
  rust: ['#A9583A', '#F2DED3', '#E59E7E', '#3A2D26'],
  orange: ['#B2561C', '#F6DFCD', '#EFA06A', '#3D2C21'],
  red: ['#B03A3A', '#F3DADA', '#EC9A92', '#3C2828'],
  rose: ['#A8456A', '#F2DAE3', '#E395B4', '#3A2730'],
  gold: ['#9A6A12', '#F4E7C6', '#E8C062', '#38301F'],
  olive: ['#5E7A2E', '#E3EAD3', '#B5CB85', '#2C3222'],
  teal: ['#2E7C78', '#D5EAE8', '#86C9C2', '#243433'],
  blue: ['#2F66A8', '#DCE6F3', '#93B6E0', '#27303D'],
  slate: ['#4E5D6C', '#E0E5EA', '#A9B8C7', '#2A2F35'],
  violet: ['#5B4A86', '#E4E0EE', '#B3A7DA', '#2E2B38'],
  ink: ['#3E4048', '#E2E2E6', '#B3B6C2', '#2A2B30'],
  brown: ['#7A5A3A', '#EDE2D5', '#C9A57E', '#342C24'],
} as const;
type Hue = keyof typeof HUES;
/** The hues that read as a brown bird. */
const BROWNS: Hue[] = ['brown', 'rust'];

// Picked by eye from each bird's most noticeable colour: the cardinal's red, the bluebird's blue.
const BIRD_HUE: Record<string, Hue> = {
  'american-robin': 'orange', 'northern-cardinal': 'red', 'black-capped-chickadee': 'slate', 'wood-thrush': 'rust',
  'song-sparrow': 'brown', 'carolina-wren': 'rust', 'white-throated-sparrow': 'brown', 'hermit-thrush': 'rust',
  'blue-jay': 'blue', 'mourning-dove': 'brown', 'northern-mockingbird': 'slate', 'house-wren': 'brown',
  'tufted-titmouse': 'slate', 'american-goldfinch': 'gold', 'red-winged-blackbird': 'red', 'eastern-bluebird': 'blue',
  'baltimore-oriole': 'orange', 'rose-breasted-grosbeak': 'rose', 'red-eyed-vireo': 'olive', 'eastern-towhee': 'rust',
  'gray-catbird': 'slate', 'brown-thrasher': 'rust', 'western-meadowlark': 'gold', 'swainsons-thrush': 'brown',
  veery: 'rust', ovenbird: 'olive', 'yellow-warbler': 'gold', 'common-yellowthroat': 'gold', 'indigo-bunting': 'blue',
  'chipping-sparrow': 'rust', 'dark-eyed-junco': 'slate', 'house-finch': 'red', 'eastern-phoebe': 'slate',
  'white-crowned-sparrow': 'brown', 'western-tanager': 'orange', 'barred-owl': 'brown', 'european-robin': 'orange',
  'common-blackbird': 'ink', 'song-thrush': 'brown', 'eurasian-wren': 'brown', 'common-chaffinch': 'rose',
  'eurasian-blackcap': 'slate', 'carolina-chickadee': 'slate', 'white-breasted-nuthatch': 'blue',
  'downy-woodpecker': 'red', 'red-bellied-woodpecker': 'red', 'northern-flicker': 'rust', 'cedar-waxwing': 'gold',
  'american-crow': 'ink', 'common-grackle': 'violet', 'eastern-meadowlark': 'gold', 'scarlet-tanager': 'red',
  'purple-finch': 'rose', 'ruby-throated-hummingbird': 'teal', killdeer: 'rust', 'great-horned-owl': 'brown',
  'eastern-wood-pewee': 'olive', 'eastern-kingbird': 'ink', 'spotted-towhee': 'rust', 'stellers-jay': 'blue',
  'black-headed-grosbeak': 'orange', 'house-sparrow': 'brown', 'european-starling': 'violet', 'great-tit': 'gold',
  'eurasian-blue-tit': 'blue', dunnock: 'slate', 'european-goldfinch': 'red', 'common-nightingale': 'rust',
  'eurasian-skylark': 'brown', 'red-headed-woodpecker': 'red', 'winter-wren': 'brown',
  'black-throated-green-warbler': 'olive', 'great-crested-flycatcher': 'gold', dickcissel: 'gold',
  'field-sparrow': 'rust', 'fox-sparrow': 'rust', 'wild-turkey': 'brown', 'common-loon': 'ink',
  'red-breasted-nuthatch': 'rust', 'ruby-crowned-kinglet': 'olive', 'bewicks-wren': 'brown', wrentit: 'brown',
  'horned-lark': 'gold', 'hooded-warbler': 'gold', 'pileated-woodpecker': 'red', 'mountain-chickadee': 'slate',
  'black-and-white-warbler': 'ink', 'chestnut-sided-warbler': 'rust', 'yellow-breasted-chat': 'gold',
  'warbling-vireo': 'olive', 'white-eyed-vireo': 'olive', 'black-phoebe': 'ink', 'barn-swallow': 'blue',
  'purple-martin': 'violet', 'great-tailed-grackle': 'violet', 'painted-bunting': 'rose', 'california-quail': 'slate',
  'northern-bobwhite': 'brown', 'sandhill-crane': 'slate', 'american-redstart': 'orange', 'pine-warbler': 'olive',
  'northern-parula': 'blue', 'brown-headed-cowbird': 'brown', 'orchard-oriole': 'rust', 'bullocks-oriole': 'orange',
  'lazuli-bunting': 'blue', 'summer-tanager': 'red', 'common-raven': 'ink', 'eastern-screech-owl': 'brown',
  'prothonotary-warbler': 'gold', 'marsh-wren': 'brown', 'savannah-sparrow': 'brown',
  'yellow-bellied-sapsucker': 'red', 'wood-duck': 'teal',
};

/** A colour `t` of the way from `a` to `b` (both #RRGGBB). */
export function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.replace('#', ''), 16);
  const pb = parseInt(b.replace('#', ''), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join('');
}

export function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const made = new Map<string, Paper>();

/** One object per bird and mode, so screens can tell that nothing changed and skip redrawing. */
export function paperFor(birdId: string, dark: boolean): Paper {
  const key = `${birdId}/${dark}`;
  let paper = made.get(key);
  if (!paper) made.set(key, (paper = mix(birdId, dark)));
  return paper;
}

function mix(birdId: string, dark: boolean): Paper {
  const hue = BIRD_HUE[birdId] ?? 'brown';
  const [dayAccent, daySoft, nightAccent, nightSoft] = HUES[hue];
  const base = dark ? DARK : LIGHT;
  return {
    dark,
    ...base,
    accent: dark ? nightAccent : dayAccent,
    soft: dark ? nightSoft : daySoft,
    // After dark, a brown bird's folders are all much the same brown, so location is lighter.
    place: dark && BROWNS.includes(hue) ? '#463B30' : base.kraft,
    dayAccent,
    daySoft,
    tape: rgba(dark ? nightAccent : dayAccent, dark ? 0.45 : 0.35),
  };
}

/** FNV-1a: the same string always gives the same number, so a date gives the same collage everywhere. */
export const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** A small seeded random number generator (mulberry32). */
export const seeded = (seed: number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const FONT = {
  hand: 'Caveat_600SemiBold',
  handLight: 'Caveat_500Medium',
  serif: 'Fraunces_400Regular',
  serifItalic: 'Fraunces_400Regular_Italic',
  sans: 'IBMPlexSans_400Regular',
  mono: 'IBMPlexMono_400Regular',
  monoBold: 'IBMPlexMono_600SemiBold',
  label: 'DMSans_700Bold',
  news: 'OldStandardTT_400Regular',
  newsItalic: 'OldStandardTT_400Regular_Italic',
} as const;

/** Feather-style line icons (24 x 24). */
export const ICONS = {
  alarm: 'M12 6a7 7 0 1 0 0 14a7 7 0 1 0 0-14M12 9.5V13l2.5 1.5M5 4.5 3 6.5M19 4.5l2 2',
  sliders:
    'M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1M15 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4M9 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M17 15a2 2 0 1 0 0 4a2 2 0 1 0 0-4',
  play: 'M5 2.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 5 2.5z',
};
