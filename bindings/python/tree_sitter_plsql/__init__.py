"""Oracle PL/SQL grammar for tree-sitter.

Usage:
    import tree_sitter_plsql
    from tree_sitter import Language, Parser

    LANGUAGE = Language(tree_sitter_plsql.language())
    parser = Parser(LANGUAGE)
"""

from importlib.metadata import PackageNotFoundError, version
from importlib.resources import files

from ._binding import language

try:
    __version__ = version("tree-sitter-plsql")
except PackageNotFoundError:
    __version__ = "unknown"

_QUERIES = {
    "HIGHLIGHTS_QUERY": "highlights.scm",
    "INJECTIONS_QUERY": "injections.scm",
    "LOCALS_QUERY": "locals.scm",
    "TAGS_QUERY": "tags.scm",
}

__all__ = ["language", *_QUERIES]


def __getattr__(name):
    if name in _QUERIES:
        query = files(f"{__name__}.queries").joinpath(_QUERIES[name]).read_text(encoding="utf-8")
        globals()[name] = query
        return query
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


def __dir__():
    return sorted({*globals(), *__all__})
