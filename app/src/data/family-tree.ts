/**
 * How the bird families in the app are related, simplified from large DNA studies of birds
 * (Prum and others 2015; Oliveros and others 2019). Branches that join sooner are closer
 * relatives. Where the studies disagree about the order, the branches simply split together.
 *
 * A branch with no branches of its own is a family, and its name must match `family` in
 * birds.json (pipeline/tests/test_family_tree.py checks that none is missing).
 */
export interface Branch {
  name: string;
  /** A line about what the birds on this branch share. */
  note?: string;
  branches?: Branch[];
}

export const FAMILY_TREE: Branch = {
  name: 'All birds',
  branches: [
    {
      name: 'Ducks and game birds',
      note: 'The first of these to go their own way. A duck is a very distant cousin of a robin.',
      branches: [
        { name: 'Ducks' },
        { name: 'Game birds', branches: [{ name: 'New World quail' }, { name: 'Pheasants and turkeys' }] },
      ],
    },
    {
      name: 'Everyone else',
      branches: [
        { name: 'Pigeons and doves' },
        { name: 'Nightjars and hummingbirds', branches: [{ name: 'Nightjars' }, { name: 'Hummingbirds' }] },
        { name: 'Cranes' },
        { name: 'Plovers' },
        { name: 'Water birds', branches: [{ name: 'Loons' }, { name: 'Cormorants' }, { name: 'Herons' }] },
        {
          name: 'Land birds',
          branches: [
            {
              name: 'Owls and woodpeckers',
              note: 'Surprisingly, closer to each other than to songbirds.',
              branches: [
                { name: 'Owls and barn owls', branches: [{ name: 'Owls' }, { name: 'Barn owls' }] },
                { name: 'Woodpeckers' },
              ],
            },
            {
              name: 'Perching birds',
              note: 'Three toes forward and one back. More than half of all birds are on this branch.',
              branches: [
                { name: 'Tyrant flycatchers' },
                {
                  name: 'Songbirds',
                  note: 'They learn their songs by listening to grown birds.',
                  branches: [
                    { name: 'Crows and vireos', branches: [{ name: 'Crows and jays' }, { name: 'Shrikes' }, { name: 'Vireos' }] },
                    {
                      name: 'Chickadees, larks and swallows',
                      branches: [
                        { name: 'Chickadees and titmice' },
                        { name: 'Larks' },
                        { name: 'Bushtits' },
                        { name: 'Swallows and warblers', branches: [{ name: 'Swallows' }, { name: 'Old World warblers' }] },
                      ],
                    },
                    { name: 'Kinglets' },
                    {
                      name: 'Thrushes, wrens and friends',
                      branches: [
                        { name: 'Waxwings' },
                        { name: 'Wrens and nuthatches', branches: [{ name: 'Wrens' }, { name: 'Nuthatches' }, { name: 'Treecreepers' }] },
                        { name: 'Mimics and starlings', branches: [{ name: 'Mockingbirds and thrashers' }, { name: 'Starlings' }] },
                        { name: 'Thrushes and flycatchers', branches: [{ name: 'Thrushes' }, { name: 'Old World flycatchers' }] },
                      ],
                    },
                    {
                      name: 'Sparrows, finches and friends',
                      branches: [
                        { name: 'Old World sparrows' },
                        { name: 'Accentors' },
                        { name: 'Wagtails and pipits' },
                        { name: 'Finches' },
                        {
                          name: 'American songbirds',
                          note: 'A big family group that spread across the Americas.',
                          branches: [
                            { name: 'New World sparrows' },
                            { name: 'Cardinals and grosbeaks' },
                            {
                              name: 'Warblers and blackbirds',
                              branches: [{ name: 'New World warblers' }, { name: 'Blackbirds and orioles' }, { name: 'Chats' }],
                            },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** Families of the lookalike birds that don't have a page of their own, so they can be placed too. */
export const LOOKALIKE_FAMILY: Record<string, string> = {
  'American Tree Sparrow': 'New World sparrows',
  'Clay-colored Sparrow': 'New World sparrows',
  'Golden-crowned Sparrow': 'New World sparrows',
  "Lincoln's Sparrow": 'New World sparrows',
  'Vesper Sparrow': 'New World sparrows',
  'Lark Bunting': 'New World sparrows',
  'Bay-breasted Warbler': 'New World warblers',
  'Black-throated Gray Warbler': 'New World warblers',
  'Blackburnian Warbler': 'New World warblers',
  'Blackpoll Warbler': 'New World warblers',
  'Kentucky Warbler': 'New World warblers',
  'Northern Waterthrush': 'New World warblers',
  'Tennessee Warbler': 'New World warblers',
  "Townsend's Warbler": 'New World warblers',
  "Wilson's Warbler": 'New World warblers',
  'Yellow-rumped Warbler': 'New World warblers',
  'Yellow-throated Warbler': 'New World warblers',
  'American Pipit': 'Wagtails and pipits',
  'Meadow Pipit': 'Wagtails and pipits',
  'Ash-throated Flycatcher': 'Tyrant flycatchers',
  "Bell's Vireo": 'Vireos',
  "Hutton's Vireo": 'Vireos',
  'Philadelphia Vireo': 'Vireos',
  'Yellow-throated Vireo': 'Vireos',
  'Black-chinned Hummingbird': 'Hummingbirds',
  'Black-crested Titmouse': 'Chickadees and titmice',
  'Coal Tit': 'Chickadees and titmice',
  'Marsh Tit': 'Chickadees and titmice',
  'Blue Grosbeak': 'Cardinals and grosbeaks',
  'Pyrrhuloxia': 'Cardinals and grosbeaks',
  'Boat-tailed Grackle': 'Blackbirds and orioles',
  'Bohemian Waxwing': 'Waxwings',
  'Brambling': 'Finches',
  'Eurasian Bullfinch': 'Finches',
  'Lesser Goldfinch': 'Finches',
  'Bushtit': 'Bushtits',
  'California Scrub-Jay': 'Crows and jays',
  'Fish Crow': 'Crows and jays',
  'Cliff Swallow': 'Swallows',
  'Tree Swallow': 'Swallows',
  'Common Redstart': 'Old World flycatchers',
  'Common Starling': 'Starlings',
  'Double-crested Cormorant': 'Cormorants',
  'Eurasian Collared-Dove': 'Pigeons and doves',
  'Rock Pigeon': 'Pigeons and doves',
  'Eurasian Treecreeper': 'Treecreepers',
  "Gambel's Quail": 'New World quail',
  'Garden Warbler': 'Old World warblers',
  'Golden-crowned Kinglet': 'Kinglets',
  'Great Blue Heron': 'Herons',
  'Hairy Woodpecker': 'Woodpeckers',
  'Hooded Merganser': 'Ducks',
  'Mallard': 'Ducks',
  'Loggerhead Shrike': 'Shrikes',
  'Long-billed Thrasher': 'Mockingbirds and thrashers',
  'Lesser Nighthawk': 'Nightjars',
  'Long-eared Owl': 'Owls',
  'Short-eared Owl': 'Owls',
  'Spotted Owl': 'Owls',
  'Western Screech Owl': 'Owls',
  'Mistle Thrush': 'Thrushes',
  'Redwing': 'Thrushes',
  'Ring Ouzel': 'Thrushes',
  'Varied Thrush': 'Thrushes',
  'Western Bluebird': 'Thrushes',
  'Pacific Wren': 'Wrens',
  'Rock Wren': 'Wrens',
  'Sedge Wren': 'Wrens',
  'Red-throated Loon': 'Loons',
  'Semipalmated Plover': 'Plovers',
};

// Every family's way down from the top, found in one walk of the tree.
const PATHS = new Map<string, Branch[]>();
function walk(branch: Branch, above: Branch[]) {
  const path = [...above, branch];
  if (branch.branches) branch.branches.forEach((b) => walk(b, path));
  else PATHS.set(branch.name, path);
}
walk(FAMILY_TREE, []);

/** The branches from the top of the tree down to a family, both ends included. */
export const pathTo = (family: string): Branch[] | undefined => PATHS.get(family);
