"""Every bird family in the library has exactly one place on the app's family tree."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class FamilyTree(unittest.TestCase):
    def test_every_family_is_on_the_tree_once(self):
        source = (ROOT / "app/src/data/family-tree.ts").read_text(encoding="utf-8")
        tree = source[source.index("export const FAMILY_TREE"):]
        # A family is a branch written as { name: '...' } with nothing else in it.
        tips = re.findall(r"\{ name: '([^']+)' \}", tree)
        birds = json.loads((ROOT / "app/src/data/birds.json").read_text(encoding="utf-8"))
        families = {b["family"] for b in birds}
        self.assertEqual(sorted(families - set(tips)), [], "families missing from the tree")
        self.assertEqual(len(tips), len(set(tips)), "a family appears twice")


if __name__ == "__main__":
    unittest.main()
