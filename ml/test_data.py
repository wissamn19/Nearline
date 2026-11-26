"""Checks on the training data. Run them before every retrain:  python -m pytest"""
import re
from pathlib import Path

import pandas as pd

CSV = Path(__file__).resolve().parent / "data" / "captures.csv"


def load():
    return pd.read_csv(CSV)


def norm(series):
    return series.astype(str).str.lower().str.strip()


def test_has_the_needed_columns():
    assert {"text", "label"} <= set(load().columns)


def test_labels_are_only_task_or_note():
    labels = set(norm(load().label))
    assert labels <= {"task", "note"}, f"unexpected labels: {labels - {'task', 'note'}}"


def test_no_empty_text():
    df = load()
    assert df.text.notna().all()
    assert (df.text.astype(str).str.strip() != "").all()


def test_no_duplicate_texts():
    df = load()
    dupes = df[norm(df.text).duplicated(keep=False)].text.tolist()
    assert not dupes, f"duplicate texts: {dupes}"


def test_classes_are_roughly_balanced():
    shares = norm(load().label).value_counts(normalize=True)
    assert shares.min() >= 0.35, f"one class is too small: {shares.to_dict()}"


def test_no_reminder_times_or_bang_prefix_in_text():
    # The app removes "@17:30" and the leading "!" before classifying, so training must not see them.
    bad = [t for t in load().text.astype(str) if re.search(r"@\d{1,2}:\d{2}", t) or t.startswith("!")]
    assert not bad, f"remove these markers from the text: {bad}"