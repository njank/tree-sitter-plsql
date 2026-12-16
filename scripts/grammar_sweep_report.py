"""Cluster tree-sitter parse failures into ranked construct shapes.

Shared report backend for grammar-sweep.sh (WSL/Linux) and
grammar-sweep.ps1 (Windows). Reads the captured `tree-sitter parse -q`
failure lines, counts clean vs failing files, and normalizes the offending
source fragments so the same construct with different identifiers/literals
clusters together.

Usage: python grammar_sweep_report.py <errlines-file> <total-files> <top-n>
"""

import collections
import re
import sys

KW = set("""
create or replace type body package function procedure trigger view force authid
current_user is as object table of under map order member static constructor return
varchar2 varchar char number integer pls_integer binary_integer boolean date timestamp
clob blob raw long rowid not null in out inout nocopy begin end select insert update
delete merge from into where group having order by and or xor exists distinct unique all
union intersect minus case when then else elsif if loop for while forall over partition
within on overflow truncate error count listagg trim leading trailing both cast multiset
new self pragma exception raise default constant subtype rowtype index varray limit
rownum level connect start with using returning bulk collect ref cursor open close fetch
add drop alter rename to like between is_not desc asc values set commit rollback
""".split())

_id = re.compile(r"[A-Za-z_][A-Za-z0-9_$#]*")


def normalize(s: str) -> str:
    s = s.lower()
    s = re.sub(r"'[^']*'", "'S'", s)
    s = re.sub(r'"[^"]*"', '"Q"', s)
    s = re.sub(r"\b\d+\b", "N", s)
    s = _id.sub(lambda m: m.group(0) if m.group(0) in KW else "ID", s)
    s = re.sub(r"(?:\bID\b[\s,]*)+", "ID ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s[:90]


LINE_RE = re.compile(
    r"^(.*?)\t.*?\((ERROR|MISSING)[^[]*\[(\d+), (\d+)\] - \[(\d+), (\d+)\]"
)


def main() -> None:
    errfile, total, top = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    clusters = collections.Counter()
    example = {}
    files_err = 0
    for raw in open(errfile, encoding="utf-8", errors="replace"):
        m = LINE_RE.match(raw)
        if not m:
            continue
        path = m.group(1).rstrip()
        r1, c1, r2, c2 = (int(m.group(i)) for i in range(3, 7))
        files_err += 1
        try:
            src = open(path, encoding="utf-8", errors="replace").read().splitlines()
        except OSError:
            continue
        line = src[r1] if r1 < len(src) else ""
        snippet = (line[c1:c2] if r1 == r2 else line[c1:]).strip()
        raw_snip = snippet if len(snippet) >= 2 else line.strip()
        key = normalize(raw_snip)
        if not key:
            continue
        clusters[key] += 1
        example.setdefault(key, (path, r1 + 1, line.strip()[:140]))

    clean = total - files_err
    pct = (100.0 * clean / total) if total else 0.0
    print()
    print("=== grammar sweep ===")
    print(f"files parsed         : {total}")
    print(f"clean                : {clean}  ({pct:.1f}%)")
    print(f"with ERROR/MISSING   : {files_err}")
    print(f"distinct clusters    : {len(clusters)}")
    print()
    print(f"top {top} residual constructs (count | normalized offending token):")
    for i, (key, cnt) in enumerate(clusters.most_common(top), 1):
        path, ln, ex = example[key]
        print(f"{i:>3}. {cnt:>5}  {key}")
        print(f"             e.g. {path}:{ln}")
        print(f"                  {ex}")


if __name__ == "__main__":
    main()
