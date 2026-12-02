#!/usr/bin/env python3
"""
Kiểm tra dữ liệu thư viện cụm từ của ChunkUp.

Cách chạy (tại thư mục D:\\ChunkUp):
    pip install jsonschema                      # cài 1 lần
    python tools/validate_library.py            # kiểm tra data/seed + data/library
    python tools/validate_library.py data/library/drafts/2026-12-05-A-B1.json

Kiểm tra 2 lớp:
  1. Đúng schema (data/schema/chunk.schema.json).
  2. Luật chất lượng (docs/04 mục 5): id/cụm không trùng, mỗi câu ví dụ thật sự
     chứa cụm (khớp mẫu `match`), độ dài câu, câu chia cụm khớp câu gốc,
     biến đổi có ít nhất 2 nhãn khác nhau...

Thoát với mã 1 nếu có LỖI (để Claude Code / CI biết mà sửa). CẢNH BÁO không làm hỏng.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

# Windows console đôi khi không phải UTF-8 → ép UTF-8 để in tiếng Việt không lỗi
try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "data" / "schema" / "chunk.schema.json"
DEFAULT_PATHS = [ROOT / "data" / "seed", ROOT / "data" / "library"]

MIN_WORDS, MAX_WORDS = 5, 20  # độ dài câu ví dụ cho phép (số từ)

# ---------------------------------------------------------------------------
# 1) Tách từ + sinh các dạng biến đổi của một lemma (để khớp allows/allowed/...)
# ---------------------------------------------------------------------------

# Động từ bất quy tắc hay gặp trong các mẫu cụm. Thêm vào đây khi sinh cụm mới.
IRREGULAR: dict[str, set[str]] = {
    "be": {"be", "am", "is", "are", "was", "were", "been", "being"},
    "have": {"have", "has", "had", "having"},
    "do": {"do", "does", "did", "done", "doing"},
    "take": {"take", "takes", "took", "taken", "taking"},
    "make": {"make", "makes", "made", "making"},
    "deal": {"deal", "deals", "dealt", "dealing"},
    "pay": {"pay", "pays", "paid", "paying"},
    "meet": {"meet", "meets", "met", "meeting"},
    "get": {"get", "gets", "got", "gotten", "getting"},
    "go": {"go", "goes", "went", "gone", "going"},
    "keep": {"keep", "keeps", "kept", "keeping"},
    "hold": {"hold", "holds", "held", "holding"},
    "give": {"give", "gives", "gave", "given", "giving"},
    "bring": {"bring", "brings", "brought", "bringing"},
    "think": {"think", "thinks", "thought", "thinking"},
    "spend": {"spend", "spends", "spent", "spending"},
    "lead": {"lead", "leads", "led", "leading"},
    "run": {"run", "runs", "ran", "running"},
    "set": {"set", "sets", "setting"},
    "put": {"put", "puts", "putting"},
    "find": {"find", "finds", "found", "finding"},
    "come": {"come", "comes", "came", "coming"},
    "build": {"build", "builds", "built", "building"},
    "draw": {"draw", "draws", "drew", "drawn", "drawing"},
    "catch": {"catch", "catches", "caught", "catching"},
    "lose": {"lose", "loses", "lost", "losing"},
    "tell": {"tell", "tells", "told", "telling"},
    "forget": {"forget", "forgets", "forgot", "forgotten", "forgetting"},
    "show": {"show", "shows", "showed", "shown", "showing"},
    "feel": {"feel", "feels", "felt", "feeling"},
    "let": {"let", "lets", "letting"},
    "say": {"say", "says", "said", "saying"},
    "know": {"know", "knows", "knew", "known", "knowing"},
    "learn": {"learn", "learns", "learned", "learnt", "learning"},
    "wake": {"wake", "wakes", "woke", "woken", "waking"},
    "grow": {"grow", "grows", "grew", "grown", "growing"},
    "sit": {"sit", "sits", "sat", "sitting"},
    "write": {"write", "writes", "wrote", "written", "writing"},
    "throw": {"throw", "throws", "threw", "thrown", "throwing"},
    "hear": {"hear", "hears", "heard", "hearing"},
    "break": {"break", "breaks", "broke", "broken", "breaking"},
    "hang": {"hang", "hangs", "hung", "hanged", "hanging"},
    "buy": {"buy", "buys", "bought", "buying"},
    "sell": {"sell", "sells", "sold", "selling"},
    "teach": {"teach", "teaches", "taught", "teaching"},
    "speak": {"speak", "speaks", "spoke", "spoken", "speaking"},
    "understand": {"understand", "understands", "understood", "understanding"},
    "choose": {"choose", "chooses", "chose", "chosen", "choosing"},
    "drive": {"drive", "drives", "drove", "driven", "driving"},
    "eat": {"eat", "eats", "ate", "eaten", "eating"},
    "drink": {"drink", "drinks", "drank", "drunk", "drinking"},
    "begin": {"begin", "begins", "began", "begun", "beginning"},
    "fall": {"fall", "falls", "fell", "fallen", "falling"},
    "fly": {"fly", "flies", "flew", "flown", "flying"},
    "leave": {"leave", "leaves", "left", "leaving"},
    "lend": {"lend", "lends", "lent", "lending"},
    "mean": {"mean", "means", "meant", "meaning"},
    "send": {"send", "sends", "sent", "sending"},
    "stand": {"stand", "stands", "stood", "standing"},
    "wear": {"wear", "wears", "wore", "worn", "wearing"},
    "win": {"win", "wins", "won", "winning"},
    "sleep": {"sleep", "sleeps", "slept", "sleeping"},
    "become": {"become", "becomes", "became", "becoming"},
    "forgive": {"forgive", "forgives", "forgave", "forgiven", "forgiving"},
    "see": {"see", "sees", "saw", "seen", "seeing"},
    "rise": {"rise", "rises", "rose", "risen", "rising"},
    "cut": {"cut", "cuts", "cutting"},
    "hurt": {"hurt", "hurts", "hurting"},
    "cost": {"cost", "costs", "costing"},
    "shut": {"shut", "shuts", "shutting"},
    "read": {"read", "reads", "reading"},
    "feed": {"feed", "feeds", "fed", "feeding"},
    "fight": {"fight", "fights", "fought", "fighting"},
    "forbid": {"forbid", "forbids", "forbade", "forbidden", "forbidding"},
    "ride": {"ride", "rides", "rode", "ridden", "riding"},
    "steal": {"steal", "steals", "stole", "stolen", "stealing"},
    "swim": {"swim", "swims", "swam", "swum", "swimming"},
    "tear": {"tear", "tears", "tore", "torn", "tearing"},
    "light": {"light", "lights", "lit", "lighted", "lighting"},
    "sink": {"sink", "sinks", "sank", "sunk", "sinking"},
}

VOWELS = set("aeiou")


def forms(lemma: str) -> set[str]:
    """Trả về tập dạng có thể gặp của một lemma (số nhiều, ngôi 3, -ed, -ing)."""
    if lemma in IRREGULAR and IRREGULAR[lemma]:
        return IRREGULAR[lemma]
    f = {lemma}
    # số nhiều / ngôi thứ 3
    if lemma.endswith(("s", "x", "z", "ch", "sh")):
        f.add(lemma + "es")
    elif len(lemma) > 2 and lemma.endswith("y") and lemma[-2] not in VOWELS:
        f.add(lemma[:-1] + "ies")
    else:
        f.add(lemma + "s")
    # quá khứ / phân từ / V-ing
    if lemma.endswith("e"):
        f |= {lemma + "d", lemma[:-1] + "ing"}
    elif len(lemma) > 2 and lemma.endswith("y") and lemma[-2] not in VOWELS:
        f |= {lemma[:-1] + "ied", lemma + "ing"}
    else:
        f |= {lemma + "ed", lemma + "ing"}
        # gấp đôi phụ âm cuối kiểu stop → stopped (phụ âm–nguyên âm–phụ âm)
        if (len(lemma) >= 3 and lemma[-1] not in VOWELS | {"w", "x", "y"}
                and lemma[-2] in VOWELS and lemma[-3] not in VOWELS):
            f |= {lemma + lemma[-1] + "ed", lemma + lemma[-1] + "ing"}
    return f


def tokenize(sentence: str) -> list[str]:
    """Chữ thường, mở rộng viết tắt, bỏ sở hữu cách, tách thành từ."""
    s = sentence.lower().replace("’", "'")
    s = re.sub(r"\b(it|that|there|he|she|what|who|where|here)'s\b", r"\1 is", s)
    s = s.replace("can't", "can not").replace("won't", "will not")
    for a, b in (("n't", " not"), ("'re", " are"), ("'m", " am"),
                 ("'ll", " will"), ("'ve", " have"), ("'d", " would")):
        s = s.replace(a, b)
    s = re.sub(r"'s\b", "", s)  # customer's → customer
    return re.findall(r"[a-z]+(?:-[a-z]+)*", s)


# ---------------------------------------------------------------------------
# 2) Mini-ngôn ngữ `match` (docs/04 mục 3)
#    từ thường = lemma · [a-b] = chen a..b từ · [V] · [V-ing] · [N] (1–4 từ)
# ---------------------------------------------------------------------------

DETERMINERS = {"the", "a", "an", "this", "that", "these", "those", "my", "your",
               "his", "her", "our", "their", "its"}


def parse_pattern(p: str) -> list[tuple[str, object]]:
    out: list[tuple[str, object]] = []
    for tok in p.split():
        m = re.fullmatch(r"\[(\d+)-(\d+)\]", tok)
        if m:
            out.append(("gap", (int(m.group(1)), int(m.group(2)))))
        elif tok == "[V]":
            out.append(("V", None))
        elif tok == "[V-ing]":
            out.append(("VING", None))
        elif tok == "[N]":
            out.append(("N", None))
        elif re.fullmatch(r"[a-z]+(?:-[a-z]+)*", tok):
            out.append(("word", tok))
        else:
            raise ValueError(f"mẫu match không hợp lệ: '{tok}' trong '{p}'")
    return out


def _match_at(pat, toks, pi: int, ti: int) -> bool:
    if pi == len(pat):
        return True
    kind, val = pat[pi]
    if kind == "gap":
        lo, hi = val
        return any(ti + k <= len(toks) and _match_at(pat, toks, pi + 1, ti + k)
                   for k in range(lo, hi + 1))
    if kind == "N":  # cụm danh từ 1–4 từ (kiểm tra lỏng)
        return any(ti + k <= len(toks) and _match_at(pat, toks, pi + 1, ti + k)
                   for k in range(1, 5))
    if ti >= len(toks):
        return False
    tok = toks[ti]
    if kind == "word":
        ok = tok in forms(val)
    elif kind == "V":
        ok = tok not in DETERMINERS
    elif kind == "VING":
        ok = tok.endswith("ing") and len(tok) > 4
    else:
        ok = False
    return ok and _match_at(pat, toks, pi + 1, ti + 1)


def sentence_matches(sentence: str, patterns: list[str]) -> bool:
    toks = tokenize(sentence)
    for p in patterns:
        pat = parse_pattern(p)
        if any(_match_at(pat, toks, 0, i) for i in range(len(toks))):
            return True
    return False


# ---------------------------------------------------------------------------
# 3) Đọc file + kiểm tra
# ---------------------------------------------------------------------------

def load_entries(paths: list[Path]) -> list[tuple[Path, dict]]:
    files: list[Path] = []
    for p in paths:
        if p.is_dir():
            files += sorted(p.rglob("*.json"))
        elif p.suffix == ".json" and p.exists():
            files.append(p)
    entries: list[tuple[Path, dict]] = []
    for f in files:
        data = json.loads(f.read_text(encoding="utf-8"))
        if not isinstance(data, list):
            print(f"❌ {f}: file phải là MẢNG các mục")
            sys.exit(1)
        entries += [(f, e) for e in data]
    return entries


def main(argv: list[str]) -> int:
    try:
        from jsonschema import Draft202012Validator
    except ImportError:
        print("Thiếu thư viện jsonschema → chạy: pip install jsonschema")
        return 2

    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema)
    paths = [Path(a) for a in argv] if argv else DEFAULT_PATHS
    entries = load_entries(paths)
    if not entries:
        print("Không tìm thấy mục nào để kiểm tra.")
        return 0

    errors: dict[str, list[str]] = {}
    warnings: dict[str, list[str]] = {}
    seen_ids: dict[str, Path] = {}
    seen_chunks: dict[str, str] = {}
    seen_examples: dict[str, str] = {}
    all_chunks = {str(e.get("chunk", "")).lower() for _, e in entries}
    missing_contrast: set[str] = set()

    for f, e in entries:
        eid = str(e.get("id", f"<thiếu id trong {f.name}>"))
        errs = errors.setdefault(eid, [])
        warns = warnings.setdefault(eid, [])

        # (1) schema
        for err in sorted(validator.iter_errors(e), key=lambda x: list(x.path)):
            loc = "/".join(str(x) for x in err.path) or "(gốc)"
            errs.append(f"schema · {loc}: {err.message}")
        if errs:
            continue  # sai schema thì không kiểm tra tiếp cho đỡ rối

        # (2) trùng id / trùng cụm
        if eid in seen_ids:
            errs.append(f"trùng id với mục trong {seen_ids[eid].name}")
        seen_ids[eid] = f
        ck = e["chunk"].lower()
        if ck in seen_chunks and seen_chunks[ck] != eid:
            errs.append(f"trùng cụm '{e['chunk']}' với {seen_chunks[ck]}")
        seen_chunks[ck] = eid

        # (3) mẫu match hợp lệ + mỗi câu ví dụ phải chứa cụm
        try:
            for p in e["match"]:
                parse_pattern(p)
        except ValueError as ex:
            errs.append(str(ex))
            continue
        for i, ex in enumerate(e["examples"], 1):
            en = ex["en"]
            if not sentence_matches(en, e["match"]):
                errs.append(f"ví dụ {i} không khớp mẫu match {e['match']}: \"{en}\"")
            n = len(tokenize(en))
            if not (MIN_WORDS <= n <= MAX_WORDS):
                errs.append(f"ví dụ {i} dài {n} từ (cho phép {MIN_WORDS}–{MAX_WORDS})")
            if "chunked" in ex and ex["chunked"].replace(" | ", " ").strip() != en.strip():
                errs.append(f"ví dụ {i}: 'chunked' bỏ ' | ' không ra đúng câu en")
            key = en.strip().lower()
            if key in seen_examples and seen_examples[key] != eid:
                errs.append(f"ví dụ {i} trùng câu với {seen_examples[key]}")
            seen_examples[key] = eid

        # (4) biến đổi phải đa dạng
        if len({v["label"] for v in e["variations"]}) < 2:
            errs.append("variations cần ít nhất 2 nhãn khác nhau")

        # (5) cảnh báo mềm
        for c in e.get("contrast", []):
            # coi là "đã có" nếu trùng tên cụm, hoặc câu ví dụ đối chiếu khớp mẫu của một mục khác
            # mà headword của mục đó xuất hiện trong tên cụm đối chiếu (tránh khớp nhầm)
            has_entry = c["chunk"].lower() in all_chunks or any(
                other is not e
                and str(other.get("headword", "")).split(" ")[0].lower() in c["chunk"].lower()
                and sentence_matches(c["example"]["en"], other.get("match", []))
                for _, other in entries)
            if not has_entry:
                missing_contrast.add(c["chunk"])
        if e["pos"] != "phrase" and " " not in e["headword"] and "ipa" not in e:
            warns.append("thiếu ipa (nên điền tự động từ CMUdict)")
        if not e.get("common_errors"):
            warns.append("chưa có common_errors (lỗi hay gặp)")

    # ---- báo cáo ----
    n_err = sum(1 for v in errors.values() if v)
    n_ok = len(entries) - n_err
    print(f"\nKiểm tra {len(entries)} mục từ {len({str(f) for f, _ in entries})} file")
    print("-" * 64)
    for eid in errors:
        if errors[eid]:
            print(f"❌ {eid}")
            for m in errors[eid]:
                print(f"     · {m}")
        elif warnings[eid]:
            print(f"⚠️  {eid}: " + "; ".join(warnings[eid]))
        else:
            print(f"✅ {eid}")
    print("-" * 64)
    print(f"Đạt: {n_ok} · Lỗi: {n_err} · Cảnh báo: {sum(1 for v in warnings.values() if v)}")
    if missing_contrast:
        print(f"ℹ️  {len(missing_contrast)} cụm đối chiếu chưa có mục riêng (gợi ý cho lô sau):")
        for c in sorted(missing_contrast):
            print(f"     · {c}")
    return 1 if n_err else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
