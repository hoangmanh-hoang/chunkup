#!/usr/bin/env python3
"""
Sinh bảng đối chiếu cho bản TypeScript của mini-ngôn ngữ match.

Chạy (tại D:\\ChunkUp):  python tools/xuat_match_fixture.py
Ghi ra tests/fixtures/match-python.json: với MỌI câu trong dữ liệu mẫu (ví dụ, biến đổi,
đối chiếu, lỗi hay gặp) × MỌI mục, bản Python trả khớp hay không. Kèm tokenize và forms
của mọi lemma trong mẫu. Test Vitest đòi bản TS cho đúng từng ô của bảng này.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate_library import IRREGULAR, forms, parse_pattern, sentence_matches, tokenize  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "data" / "seed" / "starter-sample.json"
OUT = ROOT / "tests" / "fixtures" / "match-python.json"

# Câu dò từng luật riêng (độ dài [N], [V-ing] ngắn, viết tắt, bất quy tắc, gấp đôi phụ âm...)
PROBE_SENTENCES = [
    "We should take the report into account.",
    "We should take the very big old report into account.",
    "We should take the big old report into account.",
    "It is worth trying.",
    "It is worth it.",
    "I sing a song.",
    "They keep sing loudly.",
    "Keep doing it.",
    "They lost track of time.",
    "She loses her keys.",
    "She's here and it's fine, but what's that?",
    "He can't go and won't stay, I'd say they're late.",
    "The customer's order was stopped and planned.",
    "We stopped, studied, tried and carried bags.",
    "Students are allowed to leave.",
    "Don't you think so?",
    "I look forward to hearing from you.",
    "They made a decision quickly.",
    "It takes me ten minutes to walk there.",
    "Prices rose sharply.",
    "A an the.",
    "Visit, visited, visiting, opened, played, cried, agreed.",
]
PROBE_PATTERNS = [
    "take [N] into account",
    "worth [V-ing]",
    "worth [V]",
    "keep [V-ing]",
    "lose track",
    "lose [0-1] key",
    "be [0-2] allow to [V]",
    "it be",
    "can not go",
    "will not stay",
    "would say",
    "stop",
    "plan",
    "study",
    "try",
    "carry",
    "customer order",
    "do not you",
    "look forward to [V-ing]",
    "make a decision",
    "take [1-2] [N] to [V]",
    "[V]",
    "visit",
    "open",
    "play",
    "cry",
    "agree",
    "rise",
]


def main() -> int:
    entries = json.loads(SEED.read_text(encoding="utf-8"))
    sentences: list[str] = []
    for e in entries:
        sentences += [x["en"] for x in e["examples"]]
        sentences += [x["en"] for x in e["variations"]]
        sentences += [c["example"]["en"] for c in e.get("contrast", [])]
        for ce in e.get("common_errors", []):
            sentences += [ce["wrong"], ce["right"]]
    sentences = sorted(set(sentences))
    lemmas = sorted({tok for e in entries for p in e["match"] for kind, tok in parse_pattern(p) if kind == "word"})
    extra = ["stop", "plan", "study", "try", "fix", "watch", "agree", "visit", "open", "play", "cry", "carry", "rise"]
    extra += list(IRREGULAR)
    out = {
        "note": "Sinh tự động bởi tools/xuat_match_fixture.py — không sửa tay",
        "tokenize": {s: tokenize(s) for s in sentences + PROBE_SENTENCES},
        "forms": {w: sorted(forms(w)) for w in sorted(set(lemmas) | set(extra))},
        "matches": {e["id"]: [s for s in sentences if sentence_matches(s, e["match"])] for e in entries},
        "sentences": sentences,
        "probes": [[s, p, sentence_matches(s, [p])] for s in PROBE_SENTENCES for p in PROBE_PATTERNS],
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    n = sum(len(v) for v in out["matches"].values())
    print(f"Đã ghi {OUT.relative_to(ROOT)}: {len(sentences)} câu × {len(entries)} mục, {n} cặp khớp, {len(out['forms'])} lemma")
    return 0


if __name__ == "__main__":
    sys.exit(main())
