#!/usr/bin/env python3
"""GABERIL-001: exploratory, phrase-first surface analyzer; no translations inferred."""
from __future__ import annotations
import argparse, json, re
from collections import Counter
from pathlib import Path

TOKEN_RE = re.compile(r"[A-Za-z]+(?:['’][A-Za-z]+)?")
BOUNDARY_RE = re.compile(r"[:,;.!?]+")

def extract_phrases(text):
    """Use punctuation as tentative phrase boundaries, preserving source order and spans."""
    records = []
    position = 0
    for match in list(BOUNDARY_RE.finditer(text)) + [None]:
        end = match.start() if match else len(text)
        raw = text[position:end]
        tokens = [m.group(0).lower() for m in TOKEN_RE.finditer(raw)]
        if tokens:
            records.append({
                "id": f"phrase-{len(records)+1:03d}",
                "surface": raw.strip(),
                "span": [position, end],
                "tokens": tokens,
                "after_boundary": match.group(0) if match else None,
                "meaning": None,
                "meaning_status": "unverified",
                "segmentation_basis": "visible punctuation only",
            })
        position = match.end() if match else end
    return records

def analyse(text, *, source="unattributed"):
    phrases = extract_phrases(text)
    words = [w for p in phrases for w in p["tokens"]]
    forms = Counter(words)
    bigrams = Counter(zip(words, words[1:]))
    trigrams = Counter(zip(words, words[1:], words[2:]))
    return {
        "experiment": "GABERIL-001", "source": source,
        "data_class": "public_excerpt_or_user_supplied",
        "status": "exploratory_only",
        "metrics": {
            "token_count": len(words),
            "unique_token_count": len(forms),
            "type_token_ratio": round(len(forms)/len(words), 6) if words else None,
            "phrase_count": len(phrases),
            "phrase_lengths_tokens": [len(p["tokens"]) for p in phrases],
            "repeated_forms": {k: v for k, v in sorted(forms.items()) if v > 1},
            "repeated_bigrams": {" ".join(k): v for k, v in sorted(bigrams.items()) if v > 1},
            "repeated_trigrams": {" ".join(k): v for k, v in sorted(trigrams.items()) if v > 1},
        },
        "phrase_ir": phrases,
        "limitations": [
            "Whitespace may not mark word boundaries.",
            "Punctuation may not mark semantic phrases.",
            "One brief example cannot establish stable semantics or syntax.",
            "Recurring forms are not necessarily translatable words.",
            "No matched controls or independent model samples were run.",
        ],
        "next_tests": [
            "Collect independent, provenance-grounded samples.",
            "Pre-register phrase boundaries and null controls.",
            "Test candidate meanings against held-out contexts.",
            "Compare with matched syllable-shaped pseudolanguage.",
        ],
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("file", type=Path)
    parser.add_argument("--json", type=Path, default=None)
    args = parser.parse_args()
    result = analyse(args.file.read_text(encoding="utf-8"), source=str(args.file))
    output = json.dumps(result, indent=2, ensure_ascii=False)
    if args.json:
        args.json.write_text(output + "\n", encoding="utf-8")
    else:
        print(output)

if __name__ == "__main__":
    main()
