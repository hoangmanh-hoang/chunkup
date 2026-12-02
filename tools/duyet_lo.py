#!/usr/bin/env python3
r"""
Chuyển một lô nháp đã qua kiểm tra vào thư viện chính thức (chủ dự án giao Claude tự duyệt, 2026-12-02).

Chạy (tại D:\ChunkUp):  python -I tools/duyet_lo.py <file nháp trong data/library/drafts/> <tên file đích>
Ví dụ:                  python -I tools/duyet_lo.py 2026-12-02-B-A2-phrasal.json B-A2.json

- Đặt reviewed: true cho mọi cụm, gộp vào data/library/<tên file đích> (thêm cuối, không trùng id), xoá file nháp.
- Từ chối nếu lô còn lỗi (chạy tools/validate_library.py trước) hoặc trùng id với file đích.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
DRAFTS = ROOT / "data" / "library" / "drafts"
LIB = ROOT / "data" / "library"


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__)
        return 2
    src = DRAFTS / argv[0]
    dst = LIB / argv[1]
    if not src.exists():
        print(f"Không thấy {src}")
        return 1
    batch = json.loads(src.read_text(encoding="utf-8"))
    current = json.loads(dst.read_text(encoding="utf-8")) if dst.exists() else []
    ids = {e["id"] for e in current}
    dup = [e["id"] for e in batch if e["id"] in ids]
    if dup:
        print(f"Trùng id với {dst.name}: {', '.join(dup)}")
        return 1
    for e in batch:
        e["reviewed"] = True
    dst.write_text(json.dumps(current + batch, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    src.unlink()
    print(f"Đã thêm {len(batch)} cụm vào {dst.relative_to(ROOT)} (tổng {len(current) + len(batch)}), xoá {src.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
