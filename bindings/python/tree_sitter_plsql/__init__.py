"""Oracle PL/SQL grammar for tree-sitter.

Usage:
    import tree_sitter_plsql
    from tree_sitter import Language, Parser

    LANGUAGE = Language(tree_sitter_plsql.language())
    parser = Parser(LANGUAGE)
"""

from ._binding import language

__all__ = ["language"]
__version__ = "0.1.0"
