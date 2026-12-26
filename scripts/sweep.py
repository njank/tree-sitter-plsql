"""Parse every PL/SQL file below a folder and rank the constructs that fail.

    python scripts/sweep.py C:/git --report before.txt
    python scripts/sweep.py C:/git --baseline before.txt

--report writes the list of failing files, --baseline shows what changed since such a report. --grammar runs another grammar over the same files. Needs the tree-sitter CLI on the PATH or in node_modules (npm install).
"""

import argparse
import collections
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
EXTENSIONS = "pks,pkb,tps,tpb,prc,fct,fnc,trg,vw,view,sql"
SKIPPED_FOLDERS = {".git", "bin", "build", "node_modules", "out", "target"}
FAILURE = re.compile(r"^(.*?)\s*\tParse:.*\((?:ERROR|MISSING)[^\[]*\[(\d+), (\d+)\] - \[(\d+), (\d+)\]\)$")


def find_files(root: Path, extensions: set[str]) -> list[str]:
    files = []
    for folder, folders, names in os.walk(root):
        folders[:] = [name for name in folders if name not in SKIPPED_FOLDERS]
        files += [os.path.join(folder, name) for name in names if name.rpartition(".")[2].lower() in extensions]
    return sorted(files)


def parse(files: list[str], grammar: Path) -> dict[str, tuple[int, ...]]:
    """Failing file -> position of its first error."""
    cli = shutil.which("tree-sitter") or shutil.which("tree-sitter", path=str(REPO / "node_modules" / ".bin"))
    if cli is None:
        sys.exit("tree-sitter CLI not found, run npm install")
    with tempfile.TemporaryDirectory() as folder:
        paths = Path(folder, "paths.txt")
        paths.write_text("\n".join(files), encoding="utf-8")
        result = subprocess.run(
            [cli, "parse", "--quiet", "--paths", str(paths)], cwd=grammar, capture_output=True, encoding="utf-8", errors="replace"
        )
    failures = {m[1]: tuple(map(int, m.groups()[1:])) for m in map(FAILURE.match, result.stdout.splitlines()) if m}
    if result.returncode and not failures:
        sys.exit(result.stderr)
    return failures


def source_at(path: str, position: tuple[int, ...]) -> tuple[str, str]:
    """The text of an error and the line it is on."""
    row, column, end_row, end_column = position
    lines = Path(path).read_bytes().split(b"\n")
    line = lines[row] if row < len(lines) else b""
    text = line[column:end_column] if row == end_row else line[column:]
    return text.decode("utf-8", "replace").strip(), line.decode("utf-8", "replace").strip()


def shape(text: str, keywords: set[str]) -> str:
    """The same for code that differs only in names and literals."""
    text = re.sub(r"'[^']*'", "'S'", text.lower())
    text = re.sub(r"\b\d+\b", "1", text)
    text = re.sub(r"[a-z_][\w$#]*", lambda m: m[0].upper() if m[0] in keywords else "x", text)
    return re.sub(r"\s+", " ", re.sub(r"\bx(?:[\s,.]+x)+\b", "x", text)).strip()[:90]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("root", type=Path)
    parser.add_argument("--ext", default=EXTENSIONS, help="comma separated, default: %(default)s")
    parser.add_argument("--limit", type=int, help="parse only the first files")
    parser.add_argument("--top", type=int, default=30, help="number of constructs to show")
    parser.add_argument("--grammar", type=Path, default=REPO)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--baseline", type=Path)
    args = parser.parse_args()

    files = find_files(args.root, set(args.ext.lower().split(",")))[: args.limit]
    if not files:
        sys.exit("no files found")
    failures = parse(files, args.grammar.resolve())
    print(f"{len(files)} files, {len(files) - len(failures)} clean ({1 - len(failures) / len(files):.2%})")

    node_types = json.loads((REPO / "src" / "node-types.json").read_text(encoding="utf-8"))
    keywords = {node["type"][3:] for node in node_types if node["type"].startswith("kw_")}
    shapes = collections.defaultdict(list)
    for path, position in failures.items():
        text, line = source_at(path, position)
        shapes[shape(text if len(text) > 1 else line, keywords)].append((path, position[0] + 1, line[:140]))
    for construct, places in sorted(shapes.items(), key=lambda item: -len(item[1]))[: args.top]:
        path, row, line = places[0]
        print(f"\n{len(places):5}  {construct}\n       {path}:{row}\n       {line}")

    if args.baseline:
        before = set(args.baseline.read_text(encoding="utf-8").splitlines())
        for title, paths in ("newly failing", failures.keys() - before), ("fixed", before.intersection(files) - failures.keys()):
            print(f"\n{title}: {len(paths)}", *sorted(paths), sep="\n  ")
    if args.report:
        args.report.write_text("".join(f"{path}\n" for path in sorted(failures)), encoding="utf-8")


if __name__ == "__main__":
    main()
