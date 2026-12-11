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
        { name: 'Hummingbirds' },
        { name: 'Cranes' },
        { name: 'Plovers' },
        { name: 'Loons' },
        {
          name: 'Land birds',
          branches: [
            {
              name: 'Owls and woodpeckers',
              note: 'Surprisingly, closer to each other than to songbirds.',
              branches: [{ name: 'Owls' }, { name: 'Woodpeckers' }],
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
                    { name: 'Crows and vireos', branches: [{ name: 'Crows and jays' }, { name: 'Vireos' }] },
                    {
                      name: 'Chickadees, larks and swallows',
                      branches: [
                        { name: 'Chickadees and titmice' },
                        { name: 'Larks' },
                        { name: 'Swallows and warblers', branches: [{ name: 'Swallows' }, { name: 'Old World warblers' }] },
                      ],
                    },
                    { name: 'Kinglets' },
                    {
                      name: 'Thrushes, wrens and friends',
                      branches: [
                        { name: 'Waxwings' },
                        { name: 'Wrens and nuthatches', branches: [{ name: 'Wrens' }, { name: 'Nuthatches' }] },
                        { name: 'Mimics and starlings', branches: [{ name: 'Mockingbirds and thrashers' }, { name: 'Starlings' }] },
                        { name: 'Thrushes and flycatchers', branches: [{ name: 'Thrushes' }, { name: 'Old World flycatchers' }] },
                      ],
                    },
                    {
                      name: 'Sparrows, finches and friends',
                      branches: [
                        { name: 'Old World sparrows' },
                        { name: 'Accentors' },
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
