//! This crate provides PL/SQL language support for the [tree-sitter] parsing library.
//!
//! ```
//! let code = "begin null; end;";
//! let mut parser = tree_sitter::Parser::new();
//! parser
//!     .set_language(&tree_sitter_plsql::LANGUAGE.into())
//!     .expect("Error loading PL/SQL parser");
//! let tree = parser.parse(code, None).unwrap();
//! assert!(!tree.root_node().has_error());
//! ```
//!
//! [tree-sitter]: https://tree-sitter.github.io/

use tree_sitter_language::LanguageFn;

extern "C" {
    fn tree_sitter_plsql() -> *const ();
}

/// The tree-sitter [`LanguageFn`] for this grammar.
pub const LANGUAGE: LanguageFn = unsafe { LanguageFn::from_raw(tree_sitter_plsql) };

/// The content of the [`node-types.json`] file for this grammar.
///
/// [`node-types.json`]: https://tree-sitter.github.io/tree-sitter/using-parsers/6-static-node-types
pub const NODE_TYPES: &str = include_str!("../../src/node-types.json");

/// The syntax highlighting query for this grammar.
pub const HIGHLIGHTS_QUERY: &str = include_str!("../../queries/highlights.scm");

/// The language injection query for this grammar.
pub const INJECTIONS_QUERY: &str = include_str!("../../queries/injections.scm");

/// The local variable query for this grammar.
pub const LOCALS_QUERY: &str = include_str!("../../queries/locals.scm");

/// The symbol tagging query for this grammar.
pub const TAGS_QUERY: &str = include_str!("../../queries/tags.scm");

#[cfg(test)]
mod tests {
    use tree_sitter::{Language, Parser, Query};

    #[test]
    fn test_can_load_grammar() {
        let mut parser = Parser::new();
        parser
            .set_language(&super::LANGUAGE.into())
            .expect("Error loading PL/SQL parser");
        let tree = parser.parse("begin x := q'[it's]'; end;", None).unwrap();
        assert!(!tree.root_node().has_error());
    }

    #[test]
    fn test_queries_are_valid() {
        let language = Language::from(super::LANGUAGE);
        for query in [
            super::HIGHLIGHTS_QUERY,
            super::INJECTIONS_QUERY,
            super::LOCALS_QUERY,
            super::TAGS_QUERY,
        ] {
            Query::new(&language, query).unwrap();
        }
    }
}
