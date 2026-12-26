"""Build the Windows x64 wheel on Linux or WSL, for PCs without Visual C++.

    sudo apt install gcc-mingw-w64-x86-64 python3-pip python3-dev
    python3 scripts/windows_wheel.py ["/mnt/c/Program Files/Python313"]

The argument is a Windows Python with its headers, by default the newest one in C:\\Program Files.
The wheel goes to dist/ and works with every CPython from 3.10.
"""

import hashlib
import subprocess
import sys
import tempfile
import zipfile
from base64 import urlsafe_b64encode
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES = ["bindings/python/tree_sitter_plsql/binding.c", "src/parser.c", "src/scanner.c"]
BINARY = "tree_sitter_plsql/_binding.pyd"


def windows_python():
    if len(sys.argv) > 1:
        return Path(sys.argv[1])
    found = [p for p in Path("/mnt/c/Program Files").glob("Python3*") if (p / "include").is_dir()]
    if not found:
        sys.exit("No Windows Python in C:\\Program Files, pass its folder as argument.")
    return max(found, key=lambda p: int(p.name.removeprefix("Python").split("-")[0]))


def run(*command):
    subprocess.run([str(part) for part in command], cwd=ROOT, check=True)


def main():
    python = windows_python()
    print(f"Headers and python3.dll from {python}")
    with tempfile.TemporaryDirectory() as tmp:
        binary = Path(tmp, "_binding.pyd")
        run(
            "x86_64-w64-mingw32-gcc", "-shared", "-static-libgcc", "-O2", "-s", "-std=c11",
            "-DPy_LIMITED_API=0x030A0000", "-Isrc", f"-I{python / 'include'}",
            *SOURCES, python / "python3.dll", "-o", binary,
        )
        # The Linux wheel supplies the metadata, the Python files and the queries.
        run(sys.executable, "-m", "pip", "wheel", "--quiet", "--no-deps", "--wheel-dir", tmp, ".")
        linux = next(Path(tmp).glob("*.whl"))
        name, version = linux.name.split("-")[:2]
        wheel = ROOT / "dist" / f"{name}-{version}-cp310-abi3-win_amd64.whl"
        wheel.parent.mkdir(exist_ok=True)
        repack(linux, wheel, binary.read_bytes())
    print(f"Built {wheel.relative_to(ROOT)}")


def repack(linux, wheel, binary):
    record = []
    with zipfile.ZipFile(linux) as source, zipfile.ZipFile(wheel, "w", zipfile.ZIP_DEFLATED) as target:

        def add(path, data):
            target.writestr(path, data)
            digest = urlsafe_b64encode(hashlib.sha256(data).digest()).rstrip(b"=").decode()
            record.append(f"{path},sha256={digest},{len(data)}")

        for path in source.namelist():
            if path.endswith((".so", "/RECORD", "/")):
                continue
            data = source.read(path)
            if path.endswith(".dist-info/WHEEL"):
                lines = data.decode().splitlines()
                lines = [line for line in lines if line and not line.startswith("Tag:")]
                data = "\n".join([*lines, "Tag: cp310-abi3-win_amd64", ""]).encode()
                dist_info = path.rpartition("/")[0]
            add(path, data)
        add(BINARY, binary)
        record.append(f"{dist_info}/RECORD,,")
        target.writestr(f"{dist_info}/RECORD", "\n".join([*record, ""]))


if __name__ == "__main__":
    main()
