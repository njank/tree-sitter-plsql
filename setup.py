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

from platform import system

from setuptools import Extension, setup

extra_compile_args = [] if system() == "Windows" else ["-std=c11"]

setup(
    name="tree-sitter-plsql",
    version="0.1.0",
    description="Oracle PL/SQL grammar for tree-sitter",
    long_description=__doc__,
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
            include_dirs=["src"],
            extra_compile_args=extra_compile_args,
        )
    ],
    python_requires=">=3.9",
)
