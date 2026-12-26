# Changelog

## 0.1.1

The parser is a rewrite: 6,900 instead of 46,000 parse states, `parser.c` with 11 instead of 42 MB, wheels of half the size. The names of definitions, statements and clauses are the same, but queries for expressions need an update.

### Added

- Expressions as nested nodes by operator precedence: `binary_expression`, `unary_expression`, `parenthesized_expression`, `expression_list`, `between_expression`, `in_expression`, `like_expression`, `is_expression`, `member_of_expression`, `cast_expression`, `treat_expression`, `object_cast_expression`, `new_expression`, `cursor_attribute` and more.
- Nodes for clauses that were flat or unsupported, among them `common_table_expression`, `set_operation`, `inline_view`, `over_clause`, `keep_clause`, `within_group_clause`, `json_function`, `xml_function`, `compound_trigger_block`, `wrapped_source`, `sqlplus_command` and the DDL statements.
- Oracle 21c, 23ai and 26ai: `JSON {...}` constructors, `RETURNING OLD` and `NEW`, `JSON_TRANSFORM`, `IS JSON VALIDATE`, duality views, qualified expressions, `CASE` with ranges, named windows, `IF [NOT] EXISTS`, `VECTOR`, SQL macros, `WAIT` and `NOWAIT` in DML.
- Fields: `name` and `type` of declarations, `left` and `right` of assignments, `condition`, `label`, `alias` in select lists.
- Queries for highlights, tags, locals, folds and injections.
- Working bindings for Node.js and Rust.

### Changed

- `expression` has one child instead of a flat list of operands and operators.
- `hierachical_query_clause` is now `hierarchical_query_clause`.
- `sys_refcursor` is one node, `kw_refcursor`.
- The `/` after a program unit is no longer a part of it.

### Removed

- The nodes `external_parameter_param`, `external_parameter_self`, `identifier_list_repeat`, `literal_list_repeat_min` and `referenced_element_point_method_call`, and the field `schema_name` of `referenced_element`.
- The keywords `kw_access`, `kw_anydata`, `kw_anydataset`, `kw_anytype`, `kw_badfile`, `kw_charsetfrom`, `kw_commtted`, `kw_discardfile`, `kw_dup_val_on_index`, `kw_fact`, `kw_location`, `kw_logfile`, `kw_measure` and `kw_measures`. Queries that name one of them do not compile.

## 0.1.0

First release on [PyPI](https://pypi.org/project/tree-sitter-plsql/0.1.0/).
