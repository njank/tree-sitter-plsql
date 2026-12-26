from typing import Final

__version__: Final[str]

HIGHLIGHTS_QUERY: Final[str]
"""The syntax highlighting query for this grammar."""

INJECTIONS_QUERY: Final[str]
"""The language injection query for this grammar."""

LOCALS_QUERY: Final[str]
"""The local variable query for this grammar."""

TAGS_QUERY: Final[str]
"""The symbol tagging query for this grammar."""

def language() -> object:
    """The capsule that tree_sitter.Language() takes."""
