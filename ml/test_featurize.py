"""Tests for the featurizer and the exported model.

Run from the ml folder:   python test_featurize.py     (or:  pytest)
The same numbers are checked in JavaScript by Test.html in the repo root.
"""
import json
from pathlib import Path

from featurize import featurize, fnv1a


def checksum(v):
    return sum(i * c for i, c in enumerate(v))


def test_fnv1a_known_values():
    # Standard FNV-1a (32-bit) test vectors
    assert fnv1a(b"") == 0x811C9DC5
    assert fnv1a(b"a") == 0xE40C292C
    assert fnv1a(b"foobar") == 0xBF9CF968


def test_size_and_ngram_count():
    v = featurize("buy milk")
    assert len(v) == 2048
    assert sum(v) == 24            # 9 + 8 + 7 n-grams of " buy milk "


def test_checksums():
    assert checksum(featurize("buy milk")) == 21941
    assert checksum(featurize("call mom")) == 28353
    assert checksum(featurize("caf\u00e9")) == 10138


def test_normalization():
    assert featurize("Buy  Milk ") == featurize("buy milk")


def test_empty_text():
    assert sum(featurize("")) == 1  # only the two padding spaces remain


def test_accents_count_as_single_characters():
    assert sum(featurize("caf\u00e9")) == 12


def test_exported_model_has_the_right_shape():
    path = Path(__file__).resolve().parent / "model.json"
    if not path.exists():
        return  # run export_model.py first
    model = json.loads(path.read_text())
    assert model["size"] == 2048
    assert len(model["coef"]) == 2048
    assert isinstance(model["intercept"], float)


if __name__ == "__main__":
    tests = [(name, fn) for name, fn in sorted(globals().items()) if name.startswith("test_")]
    failed = 0
    for name, fn in tests:
        try:
            fn()
            print("PASS", name)
        except AssertionError as err:
            failed += 1
            print("FAIL", name, err)
    print(f"\n{len(tests) - failed} of {len(tests)} passed")
    raise SystemExit(1 if failed else 0)
