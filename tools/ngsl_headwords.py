#!/usr/bin/env python3
r"""
Chuyển NGSL 1.2 (đã tải về data/sources/ngsl-1.2/) thành danh sách từ chính cho việc sinh cụm.

Chạy (tại D:\ChunkUp):  python -I tools/ngsl_headwords.py
Ghi ra data/sources/ngsl-headwords.json — mỗi mục: lemma, rank (thứ hạng SFI), freq (tần suất/triệu),
forms (các dạng từ), function_word (từ chức năng, ít "giàu cụm"), in_library (đã có cụm trong thư viện).

Nguồn: Browne, C., Culligan, B. & Phillips, J. (2013). The New General Service List 1.2.
https://www.newgeneralservicelist.com — giấy phép CC BY-SA 4.0 (xem data/sources/README.md).
"""
from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

# Console Windows không phải UTF-8 → ép UTF-8 để in tiếng Việt không lỗi
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "data" / "sources" / "ngsl-1.2"
OUT = ROOT / "data" / "sources" / "ngsl-headwords.json"

# Từ chức năng: mạo từ, đại từ, liên từ, trợ động từ, số đếm... Không bỏ giới từ vì giới từ
# là "lõi" của nhiều cụm (depend ON, interested IN) — chỉ đánh dấu để khi chọn từ chính thì xếp sau.
FUNCTION_WORDS = set(
    """
    the a an and or but if so than then that this these those there here
    i you he she it we they me him her us them my your his its our their mine yours ours theirs
    myself yourself himself herself itself ourselves themselves
    who whom whose which what when where why how whether
    be have do will would shall should can could may might must
    not no yes all any some each every both either neither none
    one two three four five six seven eight nine ten hundred thousand million billion
    first second third
    of to in on at by for from with about as into onto upon
    oh ok okay hey hello
    """.split()
)


def main() -> int:
    stats = SRC / "NGSL_12_stats.csv"
    forms_file = SRC / "NGSL_12_lemmatized_for_teaching.csv"
    if not stats.exists() or not forms_file.exists():
        print(f"Thiếu file trong {SRC} — tải NGSL 1.2 trước (xem data/sources/README.md)")
        return 1

    rows = []
    with stats.open(encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            lemma = (r.get("Lemma") or "").strip().lower()
            if not lemma.isascii() or not lemma.replace("-", "").replace("'", "").isalpha():
                continue
            rows.append({
                "lemma": lemma,
                "rank": int(r["SFI Rank"]),
                "freq": float(r["Adjusted Frequency per Million (U)"] or 0),
            })

    forms: dict[str, list[str]] = {}
    with forms_file.open(encoding="utf-8", newline="") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("##"):
                continue
            parts = [p.strip().lower() for p in line.split(",") if p.strip()]
            # Từ đồng hình (found, left...) có thể lặp: gộp các dạng lại
            forms.setdefault(parts[0], [])
            for p in parts:
                if p not in forms[parts[0]]:
                    forms[parts[0]].append(p)

    library_headwords = set()
    for p in (ROOT / "data" / "seed").glob("*.json"):
        for e in json.loads(p.read_text(encoding="utf-8")):
            library_headwords.add(str(e.get("headword", "")).split(" ")[0].lower())
    for p in (ROOT / "data" / "library").rglob("*.json"):
        for e in json.loads(p.read_text(encoding="utf-8")):
            library_headwords.add(str(e.get("headword", "")).split(" ")[0].lower())

    out = [
        {
            **r,
            "forms": forms.get(r["lemma"], [r["lemma"]]),
            "function_word": r["lemma"] in FUNCTION_WORDS,
            "in_library": r["lemma"] in library_headwords,
        }
        for r in sorted(rows, key=lambda x: x["rank"])
    ]
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    content = [x for x in out if not x["function_word"]]
    print(f"Đã ghi {OUT.relative_to(ROOT)}: {len(out)} từ, {len(content)} từ nội dung, "
          f"{sum(x['in_library'] for x in out)} từ đã có cụm trong thư viện")
    missing = [x["lemma"] for x in out if x["lemma"] not in forms]
    if missing:
        print(f"⚠️  {len(missing)} từ không có trong file dạng từ: {', '.join(missing[:10])}…")
    return 0


if __name__ == "__main__":
    sys.exit(main())
