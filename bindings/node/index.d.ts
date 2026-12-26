type BaseNode = {
  type: string;
  named: boolean;
};

type ChildNode = {
  multiple: boolean;
  required: boolean;
  types: BaseNode[];
};

type NodeInfo =
  | (BaseNode & {
      subtypes: BaseNode[];
    })
  | (BaseNode & {
      fields: { [name: string]: ChildNode };
      children: ChildNode[];
    });

/**
 * The tree-sitter language object for this grammar.
 *
 * @example
 * const Parser = require("tree-sitter");
 * const PlSql = require("tree-sitter-plsql");
 *
 * const parser = new Parser();
 * parser.setLanguage(PlSql);
 */
declare const binding: {
  name: string;

  /** The inner language object. */
  language: unknown;

  /** The content of the `node-types.json` file for this grammar. */
  nodeTypeInfo: NodeInfo[];

  readonly HIGHLIGHTS_QUERY: string;
  readonly INJECTIONS_QUERY: string;
  readonly LOCALS_QUERY: string;
  readonly TAGS_QUERY: string;
};

export = binding;
