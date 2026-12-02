"""Điền định nghĩa tiếng Anh cho thư viện (chế độ English, không chữ Việt nào).

Cách dùng:
    python tools/dien_nghia_en.py            # xem trước (không ghi)
    python tools/dien_nghia_en.py --write    # ghi vào data/library/*.json

- Nguồn: tools/data/meaning-en-*.tsv (id <TAB> nghĩa từ chính <TAB> nghĩa cụm), TỰ VIẾT — không chép từ điển nào.
- Áp cho data/library/*.json và data/seed/starter-sample.json.
- Khung câu có chữ Việt: thêm "pattern_en" ngay sau "pattern".
- Thêm "meaning_en" ngay sau "meaning_vi" và "meaning_en_chunk" ngay sau "meaning_vi_chunk".
- Ghi đè nếu đã có (nguồn TSV là bản gốc; sửa định nghĩa thì sửa TSV rồi chạy lại).
"""

from __future__ import annotations

import glob
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Nghĩa tiếng Anh cho các cụm "dễ nhầm" (contrast), theo tên cụm
CONTRAST_EN = {
    "used to do something": "to have done something regularly in the past, but not now",
    "remind someone to do something": "to tell someone not to forget to do something",
    "find something": "to discover something you were looking for",
    "see something": "to notice something with your eyes, often without trying",
    "wake up": "to stop sleeping (you may still be in bed)",
    "do homework": "to complete school work at home",
    "meet a deadline": "to finish something by the time it must be done",
    "allow for something": "to plan for something that might happen",
    "adjust to something": "to get used to a new situation",
    "deal with something": "to take action to solve a problem",
    "remind someone of something": "to make someone think of a similar person or thing",
    "used to do something": "to have done something regularly in the past, but not now",
    "there is no point in doing something": "doing something would be useless",
    "do research / do homework / do a task": "do = carry out an activity; make = create or produce something",
    "miss a deadline": "to not finish something by the time it must be done",
    "be consistent in something": "to always do something in the same way",
}

# Khung câu có ghi chú tiếng Việt → bản tiếng Anh (chỉ những cụm cần; cụm khác dùng chung "pattern")
PATTERN_EN = {
    "let-sb-v": "let + O + V (base form, no 'to')",
    "make-sb-v": "make + O + V (base form)",
    "so-adj-that": "so + adj/adv + that + clause",
    "give-sb-sth": "give + person + thing / give + thing + to + person",
    "explain-sth-to-sb": "explain + thing + to + person",
    "go-v-ing": "go + V-ing (leisure activities)",
    "as-soon-as": "as soon as + clause (present tense for the future)",
    "even-though": "even though / although + clause",
    "unless": "unless + clause (= if ... not)",
    "as-long-as": "as long as + clause",
    "the-more-the-more": "The + comparative ..., the + comparative ...",
    "arrive-at-in": "arrive at + small place / in + city, country",
    "talk-to-about": "talk to/with + person + about + topic",
    "agree-with": "agree with + person / opinion",
    "hear-from": "hear from + person",
    "make-sure": "make sure + (that) clause / to V",
    "get-married": "get married (to + person)",
    "say-goodbye": "say goodbye/hello (to + person)",
    "have-a-meeting": "have/hold + a meeting (with + person)",
    "be-married-to": "be married to + person",
    "be-angry-with": "be angry with + person / about + thing",
    "be-popular-with": "be popular with + people",
    "be-sure-about": "be sure about/of + N / (that) clause",
    "be-kind-to": "be kind/nice to + person",
    "the-reason-for": "the reason for + N / why + clause",
    "in-my-opinion": "in my/your opinion, + clause",
    "a-trip-to": "a trip/visit to + place",
    "send-an-email": "send + (sb) + an email / send an email to + person",
    "make-an-appointment": "make/book + an appointment (with + person)",
    "get-promoted": "get promoted (to + position)",
    "according-to": "according to + source",
    "as-a-result": "As a result, + clause / as a result of + N",
    "in-addition": "In addition, + clause / in addition to + N",
    "for-example": "for example / for instance, + example",
    "give-sb-a-lift": "give + O + a lift/ride (to + place)",
    "catch-up-with": "catch up (with + person / on + thing)",
    "keep-in-touch": "keep/stay in touch (with + person)",
    "set-the-alarm": "set + the/an alarm (for + time)",
    "ask-for-directions": "ask (sb) for directions (to + place)",
    "handle-sth": "S + handle + N (task / problem)",
    "it-takes-sb-time-to-v": "It + take + (O) + amount of time + to V",
    "take-sth-into-account": "S + take + N + into account | take into account + N (long)",
}

# Thư viện duyệt (indent 1) + bộ mẫu khởi đầu (indent 2) — giữ đúng định dạng từng file
TARGETS = [(f, 1) for f in sorted(glob.glob(str(ROOT / "data" / "library" / "*.json")))] + [
    (str(ROOT / "data" / "seed" / "starter-sample.json"), 2)
]


def load_tsv() -> dict[str, tuple[str, str]]:
    out: dict[str, tuple[str, str]] = {}
    for f in sorted(glob.glob(str(ROOT / "tools" / "data" / "meaning-en-*.tsv"))):
        for n, line in enumerate(Path(f).read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip():
                continue
            parts = line.split("\t")
            if len(parts) != 3:
                raise SystemExit(f"{f}:{n}: cần 3 cột, có {len(parts)}")
            out[parts[0]] = (parts[1].strip(), parts[2].strip())
    return out


def with_after(e: dict, after: str, key: str, value: str) -> dict:
    """Chèn key ngay sau `after` để giữ thứ tự khoá dễ đọc"""
    out = {}
    for k, v in e.items():
        if k == key:
            continue
        out[k] = v
        if k == after:
            out[key] = value
    return out


def main() -> int:
    write = "--write" in sys.argv
    tsv = load_tsv()
    filled, missing = 0, []
    for f, indent in TARGETS:
        entries = json.loads(Path(f).read_text(encoding="utf-8"))
        out = []
        for e in entries:
            if e["id"] not in tsv:
                missing.append(e["id"])
                out.append(e)
                continue
            word, chunk = tsv[e["id"]]
            e = with_after(e, "meaning_vi", "meaning_en", word)
            e = with_after(e, "meaning_vi_chunk", "meaning_en_chunk", chunk)
            if e["id"] in PATTERN_EN:
                e = with_after(e, "pattern", "pattern_en", PATTERN_EN[e["id"]])
            for c in e.get("contrast", []):
                if c["chunk"] not in CONTRAST_EN:
                    missing.append(f"{e['id']} › contrast {c['chunk']}")
                    continue
                c2 = with_after(c, "meaning_vi", "meaning_en", CONTRAST_EN[c["chunk"]])
                c.clear()
                c.update(c2)
            out.append(e)
            filled += 1
        if write:
            Path(f).write_text(json.dumps(out, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8", newline="\r\n")
    print(f"{'Đã điền' if write else 'Sẽ điền'} {filled} cụm; thiếu: {missing or 'không'}; TSV có {len(tsv)} dòng")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
