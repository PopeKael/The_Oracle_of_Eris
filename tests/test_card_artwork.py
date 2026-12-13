import hashlib
import re
import struct
import unittest
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
RANKS = {"Ace": 1, "Two": 2, "Three": 3, "Four": 4, "Five": 5, "Six": 6, "Seven": 7, "Eight": 8, "Nine": 9, "Ten": 10, "Page": 11, "Knight": 12, "Queen": 13, "King": 14}
SUITS = {"Cups", "Pentacles", "Swords", "Wands"}


def jpg_dimensions(data):
    if data[:2] != b"\xff\xd8":
        raise AssertionError("not a JPEG")
    i = 2
    while i < len(data) - 9:
        if data[i] != 255:
            i += 1
            continue
        marker = data[i + 1]
        length = int.from_bytes(data[i + 2:i + 4], "big")
        if marker in (192, 193, 194, 195, 198, 199, 201, 202, 203, 205, 206, 207):
            return struct.unpack(">HH", data[i + 5:i + 9])[::-1]
        i += 2 + length
    raise AssertionError("JPEG dimensions not found")


def card_id(name):
    stem = Path(name).stem
    if re.match(r"^\d{2}-", stem):
        stem = stem[3:]
    match = re.fullmatch(r"(Ace|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Page|Knight|Queen|King)-of-(Cups|Pentacles|Swords|Wands)", stem)
    if not match:
        raise AssertionError(f"unrecognized card filename: {name}")
    rank, suit = match.groups()
    return f"{suit.lower()}-{rank.lower()}", rank, suit


class MinorArcanaArtworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archives = sorted(ASSETS.glob("Eris-The-Four-*.zip"))
        cls.sources = {}
        for archive in cls.archives:
            with zipfile.ZipFile(archive) as zf:
                for name in zf.namelist():
                    if name.startswith("Cards/") and name.lower().endswith(".jpg"):
                        key, rank, suit = card_id(Path(name).name)
                        if key in cls.sources:
                            raise AssertionError(f"duplicate source front: {key}")
                        cls.sources[key] = (archive.name, name, zf.read(name), rank, suit)
        cls.manifest_text = (ROOT / "asset-manifest.js").read_text(encoding="utf-8")

    def test_exactly_56_unique_minor_fronts_are_supplied_and_mapped(self):
        self.assertEqual(len(self.archives), 14)
        self.assertEqual(len(self.sources), 56)
        entries = dict(re.findall(r'"([^"\n]+)"\s*:\s*"([^"]+)"', self.manifest_text))
        for key, (archive, source_name, data, rank, suit) in self.sources.items():
            expected = f"assets/cards/minor-arcana/{suit.lower()}/{Path(source_name).name}"
            self.assertEqual(entries.get(key), expected, key)
            self.assertEqual(jpg_dimensions(data), (1080, 1920), source_name)
            runtime = (ROOT / expected).read_bytes()
            self.assertEqual(hashlib.sha256(data).digest(), hashlib.sha256(runtime).digest(), key)

    def test_each_suit_has_ace_through_king_with_correct_rank_numbers(self):
        counts = Counter(suit for _, _, _, _, suit in self.sources.values())
        self.assertEqual(counts, {suit: 14 for suit in SUITS})
        for _, (_, _, _, rank, suit) in self.sources.items():
            self.assertIn(rank, RANKS)
            self.assertIn(suit, SUITS)

    def test_earthier_fives_are_the_only_finished_five_fronts(self):
        archive = ASSETS / "Eris-The-Four-Fives.zip"
        with zipfile.ZipFile(archive) as zf:
            cards = sorted(name for name in zf.namelist() if name.startswith("Cards/") and name.endswith(".jpg"))
            study = zf.read("Palette-study.md").decode("utf-8", errors="replace")
        self.assertIn("Earthier palette", study)
        self.assertEqual(len(cards), 4)
        self.assertEqual({Path(name).name for name in cards}, {f"Five-of-{suit}.jpg" for suit in SUITS})

    def test_nested_rank_archives_are_exact_duplicates_not_extra_artwork_sets(self):
        for archive in self.archives:
            with zipfile.ZipFile(archive) as zf:
                for name in zf.namelist():
                    if not name.lower().endswith(".zip"):
                        continue
                    nested = zf.read(name)
                    top_level = (ASSETS / name).read_bytes()
                    self.assertEqual(hashlib.sha256(nested).digest(), hashlib.sha256(top_level).digest(), f"{archive.name}:{name}")


if __name__ == "__main__":
    unittest.main()
