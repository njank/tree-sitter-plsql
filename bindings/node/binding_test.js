const assert = require("node:assert");
const { test } = require("node:test");
const Parser = require("tree-sitter");
const PlSql = require(".");

const parser = new Parser();
parser.setLanguage(PlSql);

test("parses a block", () => {
  const { rootNode } = parser.parse("begin x := q'[it's]'; end;\n/\n");
  assert.strictEqual(rootNode.type, "source_file");
  assert.strictEqual(rootNode.hasError, false);
});

test("ships valid queries", () => {
  for (const name of ["HIGHLIGHTS_QUERY", "INJECTIONS_QUERY", "LOCALS_QUERY", "TAGS_QUERY"]) {
    new Parser.Query(PlSql, PlSql[name]);
  }
});
