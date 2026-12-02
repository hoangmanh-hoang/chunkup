"""Điền IPA tự động từ CMUdict cho thư viện (docs/08 GĐ 11f).

Cách dùng:
    python tools/dien_ipa.py            # xem trước (không ghi)
    python tools/dien_ipa.py --write    # ghi vào data/library/*.json

- Chỉ điền mục CHƯA có "ipa" (không ghi đè IPA viết tay).
- CMUdict là tiếng Anh Mỹ (ARPAbet); đổi sang IPA theo cùng kiểu với dữ liệu mẫu (/əˈdʒʌstmənt/).
- Từ có nhiều cách đọc (record, present…): danh từ/tính từ lấy cách nhấn sớm nhất, động từ lấy cách nhấn muộn nhất.
- Nguồn: tools/data/cmudict.dict (github.com/cmusphinx/cmudict, giấy phép BSD — xem tools/data/LICENSE-cmudict).
"""

from __future__ import annotations

import glob
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DICT = ROOT / "tools" / "data" / "cmudict.dict"

VOWELS = {
    "AA": "ɑː", "AE": "æ", "AO": "ɔː", "AW": "aʊ", "AY": "aɪ", "EH": "e", "EY": "eɪ",
    "IH": "ɪ", "IY": "iː", "OW": "oʊ", "OY": "ɔɪ", "UH": "ʊ", "UW": "uː",
}
CONS = {
    "B": "b", "CH": "tʃ", "D": "d", "DH": "ð", "F": "f", "G": "ɡ", "HH": "h", "JH": "dʒ", "K": "k",
    "L": "l", "M": "m", "N": "n", "NG": "ŋ", "P": "p", "R": "r", "S": "s", "SH": "ʃ", "T": "t",
    "TH": "θ", "V": "v", "W": "w", "Y": "j", "Z": "z", "ZH": "ʒ",
}
# Cụm phụ âm được phép đứng đầu âm tiết (để đặt dấu nhấn ˈ đúng chỗ: re|ˈmind, ˈstr|ong…)
ONSETS = {
    tuple(x.split())
    for x in [
        "P L", "P R", "T R", "T W", "K L", "K R", "K W", "B L", "B R", "D R", "D W", "G L", "G R", "G W",
        "F L", "F R", "TH R", "SH R", "S L", "S M", "S N", "S P", "S T", "S K", "S W", "S F",
        "S P L", "S P R", "S T R", "S K R", "S K W", "P Y", "K Y", "B Y", "F Y", "M Y", "HH Y", "V Y",
    ]
}


def load_dict(path: Path) -> dict[str, list[list[str]]]:
    out: dict[str, list[list[str]]] = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.split("#", 1)[0].strip()
        if not line:
            continue
        word, *phones = line.split()
        word = re.sub(r"\(\d+\)$", "", word)
        out.setdefault(word, []).append(phones)
    return out


def _vowel(p: str) -> tuple[str, int] | None:
    m = re.fullmatch(r"([A-Z]{2})([012])", p)
    return (m.group(1), int(m.group(2))) if m else None


def to_ipa(phones: list[str]) -> str:
    """ARPAbet → IPA, dấu ˈ (nhấn chính) và ˌ (nhấn phụ) đặt trước âm tiết theo luật onset dài nhất."""
    bare = [re.sub(r"\d", "", p) for p in phones]
    vowel_idx = [i for i, p in enumerate(phones) if _vowel(p)]
    marks: dict[int, str] = {}
    multi = len(vowel_idx) > 1
    for k, vi in enumerate(vowel_idx):
        stress = _vowel(phones[vi])[1]  # type: ignore[index]
        if not multi or stress == 0:
            continue
        prev_v = vowel_idx[k - 1] if k > 0 else -1
        cons = bare[prev_v + 1 : vi]
        # onset = đoạn cuối dài nhất của cụm phụ âm mà hợp lệ
        start = vi
        for n in range(len(cons), 0, -1):
            tail = tuple(cons[-n:])
            if n == 1 or tail in ONSETS:
                start = vi - n
                break
        if k == 0:
            start = 0
        marks[start] = "ˈ" if stress == 1 else "ˌ"
    out = []
    for i, p in enumerate(phones):
        if i in marks:
            out.append(marks[i])
        v = _vowel(p)
        if v:
            base, stress = v
            if base == "AH":
                # âm tiết "l" cuối từ sau phụ âm: handle → /ˈhændl/
                nxt = phones[i + 1] if i + 1 < len(phones) else None
                if stress == 0 and nxt == "L" and i + 2 == len(phones) and i > 0 and not _vowel(phones[i - 1]):
                    continue
                out.append("ʌ" if stress else "ə")
            elif base == "IY" and stress == 0:
                # iː không nhấn: cuối từ là /i/ (happy), giữa từ là /ɪ/ (remind) như từ điển thường ghi
                out.append("i" if i == len(phones) - 1 else "ɪ")
            elif base == "ER":
                out.append("ɜːr" if stress else "ər")
            else:
                out.append(VOWELS[base])
        else:
            out.append(CONS[p])
    return "/" + "".join(out) + "/"


def stress_pos(phones: list[str]) -> int:
    vs = [i for i, p in enumerate(phones) if _vowel(p)]
    for k, i in enumerate(vs):
        if _vowel(phones[i])[1] == 1:  # type: ignore[index]
            return k
    return 0


def pick(prons: list[list[str]], pos: str) -> list[str]:
    if len(prons) == 1:
        return prons[0]
    first = prons[0]
    # chỉ chọn theo từ loại khi các cách đọc khác nhau về chỗ nhấn (record, present, object…)
    if len({stress_pos(p) for p in prons}) == 1:
        return first
    if pos == "verb":
        return max(prons, key=stress_pos)
    if pos in ("noun", "adjective"):
        return min(prons, key=stress_pos)
    return first


def main() -> int:
    write = "--write" in sys.argv
    cmu = load_dict(DICT)
    # Kiểm chứng với IPA viết tay của bản mẫu (in ra để chủ dự án đối chiếu bằng mắt)
    seed = json.loads((ROOT / "data" / "seed" / "starter-sample.json").read_text(encoding="utf-8"))
    print("Đối chiếu với IPA viết tay trong bản mẫu:")
    for e in seed:
        hw = e["headword"].lower()
        if e.get("ipa") and hw in cmu:
            auto = to_ipa(pick(cmu[hw], e["pos"]))
            print(f"  {hw:12} tay {e['ipa']:16} tự động {auto}")

    filled, missing = 0, []
    for f in sorted(glob.glob(str(ROOT / "data" / "library" / "*.json"))):
        entries = json.loads(Path(f).read_text(encoding="utf-8"))
        changed = False
        out = []
        for e in entries:
            hw = e["headword"].lower()
            if e.get("ipa") or e["pos"] == "phrase" or " " in hw:
                out.append(e)
                continue
            if hw not in cmu:
                missing.append(hw)
                out.append(e)
                continue
            ipa = to_ipa(pick(cmu[hw], e["pos"]))
            # giữ thứ tự khoá: "ipa" ngay sau "pos" như dữ liệu mẫu
            e2 = {}
            for k, v in e.items():
                e2[k] = v
                if k == "pos":
                    e2["ipa"] = ipa
            out.append(e2)
            filled += 1
            changed = True
        if changed and write:
            Path(f).write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\r\n")
    print(f"{'Đã điền' if write else 'Sẽ điền'} {filled} IPA; không có trong CMUdict: {missing or 'không'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
