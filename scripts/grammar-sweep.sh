#!/usr/bin/env bash
# Parse every PL/SQL file under a corpus root and report the clean-parse rate
# plus a ranked list of constructs that still produce ERROR/MISSING nodes.
# Adapted from iel/zed-plsql scripts/grammar-sweep.sh with a --grammar flag so
# the SAME script + SAME corpus + SAME tree-sitter CLI can measure competing
# grammars head-to-head.
#
# Usage:
#   scripts/grammar-sweep.sh ROOT [--grammar DIR] [--ext "pkb tpb pks tps"]
#                                 [--limit N] [--top N] [--report FILE]
#
#   ROOT       corpus root, e.g. /mnt/c/git
#   --grammar  grammar directory (default: this repo)
#   --ext      space-separated extensions (default: pkb tpb pks tps)
#   --limit    parse only the first N files (sanity run)
#   --top      show top N residual clusters (default 30)

set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
GRAMMAR_DIR="$REPO"

ROOT=""; LIMIT=""; TOP=30; REPORT=""; EXTS="pkb tpb pks tps"
while [ $# -gt 0 ]; do
  case "$1" in
    --grammar) GRAMMAR_DIR="$(cd "$2" && pwd)"; shift 2 ;;
    --ext) EXTS="$2"; shift 2 ;;
    --limit) LIMIT="$2"; shift 2 ;;
    --top) TOP="$2"; shift 2 ;;
    --report) REPORT="$2"; shift 2 ;;
    -*) echo "unknown flag: $1" >&2; exit 2 ;;
    *) ROOT="$1"; shift ;;
  esac
done
[ -n "$ROOT" ] && [ -d "$ROOT" ] || { echo "ERROR: pass an existing corpus root as first arg" >&2; exit 2; }
command -v tree-sitter >/dev/null || { echo "ERROR: tree-sitter CLI not on PATH (npm i -g tree-sitter-cli)" >&2; exit 2; }

JOBS="$(( $(nproc) > 2 ? $(nproc) - 2 : 1 ))"
echo "root   : $ROOT"
echo "grammar: $GRAMMAR_DIR"
echo "exts   : $EXTS"
echo "jobs   : $JOBS    limit: ${LIMIT:-none}"

filelist="$(mktemp)"; errlines="$(mktemp)"
trap 'rm -f "$filelist" "$errlines"' EXIT

# Same skip-dirs as both LSP walkers, so build copies aren't double-counted.
FIND_NAMES=(); first=1
for e in $EXTS; do
  if [ $first -eq 1 ]; then FIND_NAMES+=(-name "*.${e}"); first=0
  else FIND_NAMES+=(-o -name "*.${e}"); fi
done
find "$ROOT" -type f \( "${FIND_NAMES[@]}" \) \
  -not -path '*/target/*' -not -path '*/bin/*' -not -path '*/build/*' \
  -not -path '*/out/*' -not -path '*/node_modules/*' -not -path '*/.git/*' \
  -not -path '*/fixtures/*' -not -path '*/test/corpus/*' -not -path '*/example/*' \
  | sort > "$filelist"
[ -n "$LIMIT" ] && { head -n "$LIMIT" "$filelist" > "$filelist.tmp"; mv "$filelist.tmp" "$filelist"; }
total="$(wc -l < "$filelist")"
echo "files  : $total"
echo "parsing... (slow over /mnt/c — consider --limit for a first pass)"

# tree-sitter resolves the grammar from the cwd; -q prints one summary line
# only for files that fail, clean files print nothing.
( cd "$GRAMMAR_DIR" && xargs -a "$filelist" -P "$JOBS" -n 80 tree-sitter parse -q 2>/dev/null ) \
  | grep -E '\((ERROR|MISSING) ' > "$errlines" || true

{ python3 - "$errlines" "$total" "$TOP" <<'PY'
import sys, re, collections
errfile, total, top = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])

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
_id = re.compile(r'[A-Za-z_][A-Za-z0-9_$#]*')
def normalize(s):
    s = s.lower()
    s = re.sub(r"'[^']*'", "'S'", s)
    s = re.sub(r'"[^"]*"', '"Q"', s)
    s = re.sub(r'\b\d+\b', 'N', s)
    s = _id.sub(lambda m: m.group(0) if m.group(0) in KW else 'ID', s)
    s = re.sub(r'(?:\bID\b[\s,]*)+', 'ID ', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s[:90]

line_re = re.compile(r'^(.*?)\t.*?\((ERROR|MISSING)[^[]*\[(\d+), (\d+)\] - \[(\d+), (\d+)\]')
clusters = collections.Counter()
example = {}
files_err = 0
for raw in open(errfile, encoding='utf-8', errors='replace'):
    m = line_re.match(raw)
    if not m:
        continue
    path = m.group(1).rstrip()
    r1, c1, r2, c2 = int(m.group(3)), int(m.group(4)), int(m.group(5)), int(m.group(6))
    files_err += 1
    try:
        src = open(path, encoding='utf-8', errors='replace').read().splitlines()
    except OSError:
        continue
    line = src[r1] if r1 < len(src) else ''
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
PY
} | { if [ -n "$REPORT" ]; then tee "$REPORT"; else cat; fi; }

if [ -n "$REPORT" ]; then echo "(report written to $REPORT)"; fi
