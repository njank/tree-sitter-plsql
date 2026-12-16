"""Python bindings for tree-sitter-plsql.

Builds one small C extension from the generated parser (src/parser.c),
the external scanner (src/scanner.c) and a PyCapsule shim
(bindings/python/tree_sitter_plsql/binding.c). The capsule is what
tree_sitter.Language() accepts since py-tree-sitter 0.22:

    import tree_sitter_plsql
    from tree_sitter import Language
    LANGUAGE = Language(tree_sitter_plsql.language())

Install straight from the repo checkout:

    pip install /path/to/tree-sitter-plsql

(needs a C compiler: MSVC/Build Tools on Windows, gcc via
`apt install build-essential python3-dev` on Debian/Ubuntu/WSL)
"""

from pathlib import Path
from platform import system
from sysconfig import get_config_var

from setuptools import Extension, setup

extra_compile_args = [] if system() == "Windows" else ["-std=c11"]

# Build against the stable ABI so one wheel per platform serves every CPython
# >= 3.10 (the floor of py-tree-sitter 0.25, the first release that loads
# ABI 15 parsers). Free-threaded builds (3.13t, 3.14t) have no limited API.
limited_api = not get_config_var("Py_GIL_DISABLED")

setup(
    name="tree-sitter-plsql",
    version="0.1.0",
    description="Oracle PL/SQL grammar for tree-sitter",
    long_description=Path("README.md").read_text(encoding="utf-8"),
    long_description_content_type="text/markdown",
    license="MIT",
    url="https://github.com/njank/tree-sitter-plsql",
    packages=["tree_sitter_plsql"],
    package_dir={"": "bindings/python"},
    ext_modules=[
        Extension(
            name="tree_sitter_plsql._binding",
            sources=[
                "bindings/python/tree_sitter_plsql/binding.c",
                "src/parser.c",
                "src/scanner.c",
            ],
            # Listed so the sdist ships them: parser.c and scanner.c include them.
            depends=[
                "src/tree_sitter/alloc.h",
                "src/tree_sitter/array.h",
                "src/tree_sitter/parser.h",
            ],
            include_dirs=["src"],
            extra_compile_args=extra_compile_args,
            define_macros=[("Py_LIMITED_API", "0x030A0000")] if limited_api else [],
            py_limited_api=limited_api,
        )
    ],
    options={"bdist_wheel": {"py_limited_api": "cp310"}} if limited_api else {},
    python_requires=">=3.10",
)
