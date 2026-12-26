from unittest import TestCase, main

import tree_sitter_plsql
from tree_sitter import Language, Parser, Query


class TestBinding(TestCase):
    def setUp(self):
        self.language = Language(tree_sitter_plsql.language())

    def test_parses_a_block(self):
        tree = Parser(self.language).parse(b"begin x := q'[it's]'; end;\n/\n")
        self.assertEqual(tree.root_node.type, "source_file")
        self.assertFalse(tree.root_node.has_error)

    def test_sqlplus_commands_end_with_any_line_end(self):
        parser = Parser(self.language)
        for end in (b"\n", b"\r\n", b"\r"):
            with self.subTest(end):
                source = end.join([b"set define off", b"whenever sqlerror -", b"  exit failure", b"@@a.sql", b"begin null; end;", b"/", b""])
                nodes = parser.parse(source).root_node.children
                self.assertEqual(
                    [node.type for node in nodes],
                    ["sqlplus_command", "sqlplus_command", "sqlplus_command", "plsql_block", "/"],
                )
                self.assertEqual(nodes[1].text, b"whenever sqlerror -" + end + b"  exit failure")

    def test_ships_valid_queries(self):
        for name in ("HIGHLIGHTS_QUERY", "INJECTIONS_QUERY", "LOCALS_QUERY", "TAGS_QUERY"):
            with self.subTest(name):
                Query(self.language, getattr(tree_sitter_plsql, name))


if __name__ == "__main__":
    main()
