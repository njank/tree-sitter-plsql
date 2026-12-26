"""C extension of the Python bindings, the metadata is in pyproject.toml.

tree_sitter.Language() takes the capsule that tree_sitter_plsql.language() returns.
Building needs a C compiler: MSVC on Windows, gcc or clang elsewhere.
"""

from platform import system
from sysconfig import get_config_var

from setuptools import Extension, setup

# Free-threaded builds (3.13t, 3.14t) have no limited API.
limited_api = not get_config_var("Py_GIL_DISABLED")

setup(
    ext_modules=[
        Extension(
            name="tree_sitter_plsql._binding",
            sources=[
                "bindings/python/tree_sitter_plsql/binding.c",
                "src/parser.c",
                "src/scanner.c",
            ],
            # Listed so the sdist ships them.
            depends=[
                "src/tree_sitter/alloc.h",
                "src/tree_sitter/array.h",
                "src/tree_sitter/parser.h",
            ],
            include_dirs=["src"],
            extra_compile_args=["/std:c11", "/utf-8"] if system() == "Windows" else ["-std=c11"],
            define_macros=[("Py_LIMITED_API", "0x030A0000")] if limited_api else [],
            py_limited_api=limited_api,
        )
    ],
    options={"bdist_wheel": {"py_limited_api": "cp310"}} if limited_api else {},
)
