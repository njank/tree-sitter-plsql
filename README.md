# tree-sitter-plsql

[![CI](https://github.com/njank/tree-sitter-plsql/actions/workflows/ci.yml/badge.svg)](https://github.com/njank/tree-sitter-plsql/actions/workflows/ci.yml)
[![PyPI](https://img.shields.io/pypi/v/tree-sitter-plsql)](https://pypi.org/project/tree-sitter-plsql/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](https://github.com/njank/tree-sitter-plsql/blob/main/LICENSE)

**PL/SQL grammar for [Tree-sitter](https://tree-sitter.github.io/tree-sitter/):** a fast, error-tolerant parser for Oracle PL/SQL, SQL and SQL\*Plus scripts. Use it for syntax highlighting, code navigation, linting and static analysis, from Python, Node.js or Rust or in editors such as Neovim, Helix and Zed.

![Oracle PL/SQL package body, highlighted with tree-sitter-plsql](https://raw.githubusercontent.com/njank/tree-sitter-plsql/main/docs/highlighting.svg)

## Parse PL/SQL in Python, Node.js and Rust

### Python

```sh
pip install tree-sitter-plsql tree-sitter
```

This example lists the procedures, updated tables and calls of a package:

```python
import tree_sitter_plsql
from tree_sitter import Language, Parser, Query, QueryCursor

PLSQL = Language(tree_sitter_plsql.language())

source = b"""CREATE OR REPLACE PACKAGE BODY payroll AS
  PROCEDURE raise_salaries(p_dept NUMBER, p_percent NUMBER) IS
  BEGIN
    UPDATE emp SET sal = sal * (1 + p_percent / 100) WHERE deptno = p_dept;
    audit_log.write('raised');
  END raise_salaries;
END payroll;"""

tree = Parser(PLSQL).parse(source)
query = Query(PLSQL, """
  (procedure_definition prc_name: (_) @procedure)
  (sql_statement_update (referenced_element) @table)
  (ref_call (referenced_element) @call)
""")

for _, captures in QueryCursor(query).matches(tree.root_node):
    for name, [node] in captures.items():
        print(f"{node.start_point.row + 1}: {name} {node.text.decode()}")
```

```text
2: procedure raise_salaries
4: table emp
5: call audit_log.write
```

There are wheels for Linux, macOS and Windows and Python 3.10 or later. The queries of this repository are part of the package, for example as `tree_sitter_plsql.HIGHLIGHTS_QUERY` and `tree_sitter_plsql.TAGS_QUERY`.

### Node.js

```sh
npm install tree-sitter@0.25 github:njank/tree-sitter-plsql
```

```js
const Parser = require("tree-sitter");
const PlSql = require("tree-sitter-plsql");

const parser = new Parser();
parser.setLanguage(PlSql);
const tree = parser.parse("BEGIN payroll.raise_salaries(10, 5); END;");
console.log(tree.rootNode.toString());
```

### Rust

```sh
cargo add tree-sitter
cargo add tree-sitter-plsql --git https://github.com/njank/tree-sitter-plsql
```

```rust
let mut parser = tree_sitter::Parser::new();
parser.set_language(&tree_sitter_plsql::LANGUAGE.into()).unwrap();
let tree = parser.parse("BEGIN payroll.raise_salaries(10, 5); END;", None).unwrap();
println!("{}", tree.root_node().to_sexp());
```

## PL/SQL syntax highlighting in your editor

### Neovim

With [nvim-treesitter](https://github.com/nvim-treesitter/nvim-treesitter) (branch `main`), add this to `init.lua` and run `:TSInstall plsql`:

```lua
vim.api.nvim_create_autocmd('User', { pattern = 'TSUpdate', callback = function()
  require('nvim-treesitter.parsers').plsql = {
    install_info = { url = 'https://github.com/njank/tree-sitter-plsql', queries = 'queries' },
  }
end })
vim.filetype.add({ extension = {
  pks = 'plsql', pkb = 'plsql', tps = 'plsql', tpb = 'plsql', prc = 'plsql', fnc = 'plsql', trg = 'plsql',
} })
vim.api.nvim_create_autocmd('FileType', { pattern = 'plsql', callback = function() pcall(vim.treesitter.start) end })
```

### Helix

Add the language to `languages.toml`, with the hash of the [latest commit](https://github.com/njank/tree-sitter-plsql/commits/main) as `rev`:

```toml
[[language]]
name = "plsql"
scope = "source.plsql"
file-types = ["pks", "pkb", "tps", "tpb", "prc", "fnc", "trg"]
comment-token = "--"
block-comment-tokens = { start = "/*", end = "*/" }
indent = { tab-width = 2, unit = "  " }

[[grammar]]
name = "plsql"
source = { git = "https://github.com/njank/tree-sitter-plsql", rev = "<commit>" }
```

Then run `hx --grammar fetch` and `hx --grammar build`, and copy the files of [`queries/`](https://github.com/njank/tree-sitter-plsql/tree/main/queries) to `runtime/queries/plsql` in the Helix configuration folder.

### Zed

Point the `extension.toml` of a [language extension](https://zed.dev/docs/extensions/languages) to this repository:

```toml
[grammars.plsql]
repository = "https://github.com/njank/tree-sitter-plsql"
rev = "<commit>"
```

### Other tools

The generated `src/parser.c` and `src/scanner.c` are committed, so everything that compiles Tree-sitter grammars can use this repository as it is. The parser has ABI version 15 and needs Tree-sitter 0.25 or later. `npx tree-sitter build --wasm` makes a WebAssembly build for the browser.

`queries/` contains highlights, tags for code navigation, locals, folds and injections.

## Syntax tree

```sql
BEGIN
  payroll.raise_salaries(10, p_percent => 5);
END;
```

```text
(source_file
  (plsql_block
    (kw_begin)
    (statement
      (ref_call
        (referenced_element
          ref_name_parent: (identifier)
          ref_name: (identifier))
        (parameter
          (parameter_element
            (parameter_value
              (expression
                (number))))
          (parameter_element
            (parameter_name
              (identifier))
            (parameter_value
              (expression
                (number)))))))
    (end_obj_named
      (kw_end))))
```

- Every keyword is a named node `kw_<word>`, so a query like `(invoker_rights_clause (kw_definer))` needs no text comparison.
- Expressions are nested by operator precedence, with the fields `left`, `operator` and `right`.
- `referenced_element` is a dotted name with `ref_name_parent` and `ref_name`. `ref_call` is such a name with a `parameter` list and everything chained to it: `a.b(1).c(2)`. PL/SQL does not tell calls from collection elements, and neither does the tree.
- The call of a procedure is a `referenced_element` or `ref_call` directly below `statement`. Below any other node it is a variable, a column or a function.
- Comments and `conditional_compilation` directives can turn up between any two nodes.
- The `;` or `/` after a DDL statement is a sibling of its node.

## Supported syntax

| Area | Constructs |
|---|---|
| Program units | Packages, procedures, functions, anonymous blocks, object types with inheritance and `(self AS supertype).method()`, DML, `INSTEAD OF`, compound and system triggers, SQL macros, wrapped sources, Java, C and JavaScript call specifications |
| PL/SQL statements | `FORALL`, `BULK COLLECT`, cursor variables, dynamic SQL, labels and `GOTO`, `CASE` with ranges, iterators, qualified expressions, `PIPE ROW`, pragmas |
| Queries | ANSI and `(+)` joins, `CONNECT BY`, recursive `WITH`, analytic functions, `PIVOT`, `MATCH_RECOGNIZE`, `MODEL`, flashback, row limiting, `LATERAL`, database links, inline external tables, analytic views, `GRAPH_TABLE` |
| DML | `MERGE`, multitable `INSERT`, `UPDATE ... FROM`, `RETURNING` with `OLD` and `NEW`, `LOG ERRORS`, `WAIT` and `NOWAIT` |
| JSON and XML | `JSON {...}` and `JSON [...]`, the SQL/JSON functions, `JSON_TABLE`, `NESTED`, `IS JSON VALIDATE`, `JSON_TRANSFORM`, duality views, `XMLTABLE`, `XMLELEMENT` and the other SQL/XML functions |
| DDL | Tables, views, materialized views, indexes, sequences, synonyms, domains, grants, comments, `ALTER` and `DROP`, `IF [NOT] EXISTS`, `VECTOR` and `BOOLEAN` columns |
| Scripts | SQL\*Plus commands, statements that end with a slash, `&variables`, `${placeholders}` of Liquibase and Flyway, `:name` and `?` binds |
| Lexical elements | Conditional compilation, `q'[...]'` strings with any delimiter, quoted and accented identifiers |

### Known limitations

- All branches of a conditional compilation are parsed as if they were there together. A branch that holds only a part of a construct gives an error.
- `MODEL`, `MATCH_RECOGNIZE`, `GRAPH_TABLE`, analytic views, duality views, storage and partitioning clauses are flat runs of names, literals and groups.
- `FORMAT JSON` and the other options are not supported in calls of the constructor `JSON(...)`.

## FAQ

**Can it parse SQL files without any PL/SQL?** Yes. Oracle queries, DML, DDL and SQL\*Plus commands parse on their own, and one file can mix them with program units.

**Does it work for PL/pgSQL?** No, this grammar is for Oracle Database.

**What is the difference to tree-sitter-sql?** [tree-sitter-sql](https://github.com/DerekStride/tree-sitter-sql) is a general SQL grammar for many databases. This one is made for Oracle only and covers the code around the queries as well: packages, object types, triggers and SQL\*Plus.

**What happens with incomplete or broken code?** The parser always returns a tree. Whatever it cannot make sense of ends up in an `ERROR` node, and the code around it keeps its structure.

## Contributing

Bug reports are welcome. The most helpful ones contain a short snippet that is valid in Oracle but gives an `ERROR` or a wrong tree: [open an issue](https://github.com/njank/tree-sitter-plsql/issues). [CONTRIBUTING.md](https://github.com/njank/tree-sitter-plsql/blob/main/CONTRIBUTING.md) explains how to build and test the grammar, [CHANGELOG.md](https://github.com/njank/tree-sitter-plsql/blob/main/CHANGELOG.md) what changed between the versions.

The syntax follows the [PL/SQL Language Reference](https://docs.oracle.com/en/database/oracle/oracle-database/26/lnpls/index.html) and the [SQL Language Reference](https://docs.oracle.com/en/database/oracle/oracle-database/26/sqlrf/index.html).

## License

[MIT](https://github.com/njank/tree-sitter-plsql/blob/main/LICENSE). This grammar started from [andreasmaierde/tree-sitter-plsql](https://github.com/andreasmaierde/tree-sitter-plsql). Oracle is a registered trademark of Oracle and/or its affiliates. This project is not affiliated with Oracle.
