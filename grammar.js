/**
 * @file Tree-sitter grammar for Oracle PL/SQL and the SQL around it
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  or: 1,
  and: 2,
  not: 3,
  compare: 4,
  column_default: 5,
  escape: 6,
  add: 7,
  multiply: 8,
  unary: 9,
  exponent: 10,
  postfix: 11,
};

// tree-sitter reads every word as an identifier first and turns it into `kw_<word>` only where that keyword fits.
const KEYWORDS = `
  a absent accessible add administer after agent aggregate all allow alter
  always analytic analyze and any apply array as asc ascii associate at
  attribute audit authid autonomous_transaction avg batch before begin bequeath
  between bfile binary_double binary_float binary_integer bitmap blob block
  blockchain body boolean both breadth bson bulk bulk_exceptions bulk_rowcount
  by byte c cache call cascade case cast char character charset charsetform
  charsetid check clob clone close cluster collate collation collect column
  columns comment commit committed compile compound conditional connect
  connect_by_root constant constraint constraints constructor container
  containers content context continue conversion convert count create
  credential crossedition current current_user cursor cycle data database date
  day db_role_change ddl debug dec decimal declare default deferrable deferred
  definer definition delete deleting dense_rank depth desc deterministic
  directory disable disallow disassociate distinct document domain double drop
  duality duration each editionable editioning element else elsif empty enable
  encrypt end env error errors escape evalname except exception exception_init
  exceptions exclude exec execute existing exists exit explain extend extended
  external extra extract false fetch filter final first flashback float
  following follows for forall force foreign forever format forward found from
  function generated global goto grant graph_table group grouping groups hash
  having hierarchies hour id identified identifier identity if ignore immediate
  immutable include including increment index indicator indices infinite
  initially inline insert inserting instantiable instead int integer intersect
  interval into invalidate invisible is isolation isopen java join json
  json_array json_array_t json_arrayagg json_element_t json_equal json_exists
  json_key_list json_mergepatch json_object json_object_t json_objectagg
  json_query json_scalar_t json_serialize json_table json_transform json_value
  keep key keys language last lateral lax leading length level library like
  like2 like4 likec limit listagg local lock locked log logging logoff logon
  long loop map match_recognize matched materialized max maxlen maxvalue member
  merge metadata microseconds milliseconds min minus minute minvalue mismatch
  missing mle mode model modify module month multiset multivalue mutable name
  nan national nchar nclob nested new next no noaudit nocache nocopy nocycle
  noextend noforce nokeep nologging nomaxvalue nominvalue none noneditionable
  noorder noscale not notfound novalidate nowait null nulls number numeric
  nvarchar2 object of offset oid old on only open option order ordered
  ordinality oson others out over overflow overlaps overriding package pairs
  parallel_enable parameters parent partition passing path percent persistable
  pipe pipelined pivot plan pls_integer pluggable pragma precedes preceding
  precision present preserve pretty primary prior private procedure public pure
  purge raise raise_application_error range rank raw read real record ref
  reference references referencing reject relational relies_on rely remove
  rename repeat replace reset respect restart result result_cache return
  returning reuse reverse revoke role rollback row row_number rowcount rowid
  rows salt sample save savepoint scalars scale schema scn sdo_geometry
  sdo_georaster sdo_topo_geometry search second seconds seed segment select
  self sequence serializable servererror session set sets settings shards
  sharing shutdown siblings signature simple_double simple_float simple_integer
  skip smallint some sort specification sql sql_macro start startup statement
  statement_id static statistics store strict string struct submultiset
  subpartition substitutable subtype sum suspend synonym sys table tablespace
  tdo temporary the then ties time timestamp timezone_abbr timezone_hour
  timezone_minute timezone_region to trailing transaction treat trigger trim
  true truncate type unbounded under union unique unlimited unpivot unplug
  update updating uritype urowid use using using_nls_comp validate value values
  varchar varchar2 varray varying vector versions view virtual visible wait
  when where while window with without work wrapped wrapper write xml xmlagg
  xmlattributes xmlcast xmlelement xmlexists xmlforest xmlnamespaces xmlparse
  xmlpi xmlquery xmlroot xmlserialize xmltable xmltype year zone
`.trim().split(/\s+/);

/** @param {string} word */
const keyword = word => new RegExp([...word]
  .map(c => /[a-z]/.test(c) ? `[${c}${c.toUpperCase()}]` : c)
  .join(''));

/** @param {RuleOrLiteral} rule */
const commaSep1 = rule => seq(rule, repeat(seq(',', rule)));

/** @param {RuleOrLiteral} rule */
const parens = rule => seq('(', rule, ')');

/** @param {RuleOrLiteral} rule */
const listOf = rule => parens(commaSep1(rule));

/**
 * @param {GrammarSymbols<string>} $
 * @param {RuleOrLiteral} operator
 */
const operation = ($, operator) => seq(
  field('left', $._expression),
  field('operator', operator),
  field('right', $._expression),
);

module.exports = grammar({
  name: 'plsql',

  word: $ => $.identifier,

  externals: $ => [
    $._quoted_string,
    $._wrapped_source,
    $.sqlplus_command,
    $.kw_in,
    $.kw_or,
    $.kw_mod,
    $.kw_within,
    $.kw_inner,
    $.kw_outer,
    $.kw_left,
    $.kw_right,
    $.kw_full,
    $.kw_cross,
    $.kw_natural,
    $._divide,
    $._json_constructor,
    $._old_value,
    $.float, // only 5. as in 5. * 2, because 1..5 is a range
    $._error_sentinel,
  ],

  extras: $ => [
    /[\s\uFEFF\u2060\u200B]/,
    $.comment_sl,
    $.comment_ml,
    $.conditional_compilation,
  ],

  inline: $ => [
    $._insert_into_clause,
    $._table_expression,
  ],

  // Never names, except after a dot, after AS and in DDL options. Otherwise the keyword after a missing `)` or `;` would pass as one and spoil the error recovery.
  reserved: {
    global: $ => [
      $.kw_and, $.kw_as, $.kw_begin, $.kw_between, $.kw_case, $.kw_create, $.kw_cursor, $.kw_declare,
      $.kw_distinct, $.kw_else, $.kw_elsif, $.kw_end, $.kw_exception, $.kw_fetch, $.kw_for, $.kw_forall,
      $.kw_from, $.kw_function, $.kw_goto, $.kw_group, $.kw_having, $.kw_if, $.kw_into, $.kw_intersect,
      $.kw_is, $.kw_like, $.kw_loop, $.kw_minus, $.kw_not, $.kw_of, $.kw_on, $.kw_order, $.kw_procedure,
      $.kw_return, $.kw_select, $.kw_then, $.kw_union, $.kw_values, $.kw_when, $.kw_where, $.kw_while,
      $.kw_with,
    ],
    none: _ => [],
  },

  conflicts: $ => [
    [$._table_reference], // t LOG, OFFSET, WINDOW or MODEL: an alias or the next clause
  ],

  rules: {
    source_file: $ => choice(
      seq(repeat($._element), optional($._unterminated_element)),
      repeat1($._declare_section_element), // a snippet
    ),

    _element: $ => choice(
      $.plsql_block,
      alias($._script_statement, $.statement),
      $._program_unit,
      seq($._ddl_statement, choice(';', '/')),
      $.sqlplus_command,
      '/',
    ),

    // The last statement of a script may lack its terminator.
    _unterminated_element: $ => choice(
      alias($._sql_statement, $.statement),
      $._ddl_statement,
    ),

    _script_statement: $ => choice(
      seq(optional($._labels), $._statement_element, choice(';', '/')),
      seq($._labels, $.plsql_block),
      seq(choice($.kw_exec, $.kw_execute), choice(seq($._statement_element, ';'), $._call_statement)),
    ),

    // ------------------------------------------------------------------
    // Program units: they end with their own semicolon
    // ------------------------------------------------------------------

    _program_unit: $ => choice(
      $.create_package,
      $.create_package_body,
      $.create_procedure,
      $.create_function,
      $.create_trigger,
      $.create_type_body,
    ),

    create_obj: $ => seq($.kw_create, optional(seq($.kw_or, $.kw_replace))),

    _create_unit: $ => seq($.create_obj, optional($._edition_clause)),
    _edition_clause: $ => choice($.kw_editionable, $.kw_noneditionable),

    if_not_exists: $ => seq($.kw_if, $.kw_not, $.kw_exists),
    if_exists: $ => seq($.kw_if, $.kw_exists),

    _schema: $ => seq(field('schema_name', $._name), '.'),

    _package_name: $ => seq(optional($.if_not_exists), optional($._schema), field('package_name', $._name)),
    _procedure_name: $ => seq(optional($.if_not_exists), optional($._schema), field('prc_name', $._name)),
    _function_name: $ => seq(optional($.if_not_exists), optional($._schema), field('fnc_name', $._name)),
    _type_name: $ => seq(optional($.if_not_exists), optional($._schema), field('type_name', $._name)),
    _trigger_name: $ => seq(optional($.if_not_exists), optional($._schema), field('trigger_name', $._name)),
    _view_name: $ => seq(optional($.if_not_exists), optional($._schema), field('view_name', $._name)),
    _table_name: $ => seq(optional($.if_not_exists), optional($._schema), field('table_name', $._name)),
    _library_name: $ => seq(optional($.if_not_exists), optional($._schema), field('library_name', $._name)),

    _is_as: $ => choice($.kw_is, $.kw_as),

    create_package: $ => seq(
      $._create_unit, $.kw_package, $._package_name, choice($._package_specification, $._wrapped),
    ),

    _package_specification: $ => seq(
      repeat($._unit_property),
      $._is_as,
      repeat(choice(
        $._declaration,
        alias($._procedure_call_spec, $.procedure_declaration),
        alias($._function_call_spec, $.function_declaration),
      )),
      $.end_obj_named,
    ),

    create_package_body: $ => seq(
      $._create_unit, $.kw_package, $.kw_body, $._package_name, choice($._package_implementation, $._wrapped),
    ),

    _package_implementation: $ => seq(
      repeat($._unit_property),
      $._is_as,
      repeat($._declare_section_element),
      optional($._statement_section),
      $.end_obj_named,
    ),

    create_procedure: $ => seq(
      $._create_unit,
      $.kw_procedure,
      $._procedure_name,
      choice(
        seq(optional($.parameter_declaration), repeat($._unit_property), $._subprogram_implementation),
        $._wrapped,
      ),
    ),

    create_function: $ => seq(
      $._create_unit,
      $.kw_function,
      $._function_name,
      choice(
        seq($._function_signature, choice($._subprogram_implementation, ';')), // ; AGGREGATE USING type
        $._wrapped,
      ),
    ),

    create_type_body: $ => seq(
      $._create_unit, $.kw_type, $.kw_body, $._type_name, choice($._type_implementation, $._wrapped),
    ),

    _type_implementation: $ => seq(
      repeat($._unit_property),
      $._is_as,
      repeat1(choice(
        $.constructor_definition_in_body,
        alias($._method_procedure_definition, $.procedure_definition),
        alias($._method_function_definition, $.function_definition),
        $.pragma_declaration,
      )),
      $.end_obj_named,
    ),

    _wrapped: $ => seq($.kw_wrapped, alias($._wrapped_source, $.wrapped_source)),

    end_obj_named: $ => seq($.kw_end, optional(field('name', $._name)), ';'),

    _unit_property: $ => choice(
      $.sharing_clause,
      $.default_collation_clause,
      $.invoker_rights_clause,
      $.accessible_by_clause,
    ),

    _function_property: $ => choice(
      $._unit_property,
      $.kw_deterministic,
      $.kw_pipelined,
      $.kw_parallel_enable,
      $.parallel_enable_clause,
      $.result_cache_clause,
      seq($.kw_aggregate, $.kw_using, $.referenced_element),
      seq($.kw_sql_macro, optional(parens($._name))),
    ),

    sharing_clause: $ => seq(
      $.kw_sharing, '=', choice($.kw_metadata, $.kw_data, $.kw_extended, $.kw_none),
    ),
    default_collation_clause: $ => seq(
      $.kw_default, $.kw_collation, choice($.kw_using_nls_comp, $._name),
    ),
    invoker_rights_clause: $ => seq($.kw_authid, choice($.kw_current_user, $.kw_definer)),
    accessible_by_clause: $ => seq($.kw_accessible, $.kw_by, listOf($.accessor)),

    accessor: $ => seq(
      optional(choice($.kw_function, $.kw_procedure, $.kw_package, $.kw_trigger, $.kw_type)),
      $.referenced_element,
    ),

    result_cache_clause: $ => seq(
      $.kw_result_cache,
      optional(seq($.kw_relies_on, parens(optional(commaSep1($.referenced_element))))),
    ),

    parallel_enable_clause: $ => seq(
      $.kw_parallel_enable,
      parens(seq(
        $.kw_partition,
        $._name,
        $.kw_by,
        choice($.kw_any, seq(choice($.kw_hash, $.kw_range, $.kw_value), $._name_list)),
      )),
    ),

    _subprogram_implementation: $ => seq(
      $._is_as,
      choice(
        seq($.call_spec_ext, ';'),
        seq(repeat($._declare_section_element), $.body),
      ),
    ),

    body: $ => seq($._statement_section, $.end_obj_named),

    _statement_section: $ => seq($.kw_begin, repeat1($.statement), optional($.exception_block)),

    // ------------------------------------------------------------------
    // Declarations
    // ------------------------------------------------------------------

    _declare_section_element: $ => choice(
      $._declaration,
      $.function_definition,
      $.procedure_definition,
    ),

    _declaration: $ => choice(
      $.function_declaration,
      $.procedure_declaration,
      $.type_definition_sub,
      $.type_definition_ref_cursor,
      $.type_definition_record,
      $.type_definition_collection,
      $.cursor_definition,
      $.item_declaration,
      $.exception_declaration,
      $.pragma_declaration,
    ),

    _procedure_heading: $ => seq(
      $.kw_procedure,
      field('prc_name', $._name),
      optional($.parameter_declaration),
      repeat($._unit_property),
    ),

    _function_heading: $ => seq($.kw_function, field('fnc_name', $._name), $._function_signature),

    _function_signature: $ => seq(
      optional($.parameter_declaration),
      $.return_declaration,
      repeat($._function_property),
    ),

    procedure_declaration: $ => seq($._procedure_heading, ';'),
    procedure_definition: $ => seq($._procedure_heading, $._subprogram_implementation),
    function_declaration: $ => seq($._function_heading, ';'),
    function_definition: $ => seq($._function_heading, $._subprogram_implementation),

    // Allowed in a package specification: PROCEDURE x IS LANGUAGE JAVA ...;
    _procedure_call_spec: $ => seq($._procedure_heading, $._is_as, $.call_spec_ext, ';'),
    _function_call_spec: $ => seq($._function_heading, $._is_as, $.call_spec_ext, ';'),

    _method_specifiers: $ => repeat1(choice(
      $.kw_member, $.kw_static, $.kw_map, $.kw_order, $.kw_overriding, $.kw_final, $.kw_instantiable,
      $.kw_not,
    )),
    _method_procedure_definition: $ => seq(
      $._method_specifiers, $._procedure_heading, $._subprogram_implementation,
    ),
    _method_function_definition: $ => seq(
      $._method_specifiers, $._function_heading, $._subprogram_implementation,
    ),

    constructor_definition_in_body: $ => seq(
      optional($._method_specifiers), $._constructor_heading, $._subprogram_implementation,
    ),

    _constructor_heading: $ => seq(
      $.kw_constructor,
      $.kw_function,
      field('name', $._name),
      optional($.parameter_declaration),
      $.kw_return,
      $.kw_self,
      $.kw_as,
      $.kw_result,
    ),

    parameter_declaration: $ => listOf($.parameter_declaration_element),

    parameter_declaration_element: $ => seq(
      field('name', choice($._name, $.kw_self)),
      optional($._parameter_mode),
      field('type', $.datatype),
      optional($.default_expression),
    ),

    _parameter_mode: $ => choice(
      $.kw_in,
      seq(optional($.kw_in), $.kw_out, optional($.kw_nocopy)),
    ),

    return_declaration: $ => seq($.kw_return, field('type', $.datatype)),

    default_expression: $ => seq(choice($.kw_default, ':='), field('value', $.expression)),

    item_declaration: $ => seq(
      field('name', $._name),
      optional($.kw_constant),
      field('type', $.datatype),
      optional($._not_null),
      optional($.default_expression),
      ';',
    ),

    exception_declaration: $ => seq(field('name', $._name), $.kw_exception, ';'),

    pragma_declaration: $ => seq($._pragma, ';'),

    _pragma: $ => seq(
      $.kw_pragma,
      choice(
        $.kw_autonomous_transaction,
        seq($.kw_exception_init, parens(seq($._dotted_name, ',', $.expression))),
        seq(choice($.kw_inline, $._name), optional($._expressions_in_parens)),
      ),
    ),

    cursor_definition: $ => seq(
      $.kw_cursor,
      field('name', $._name),
      optional($.cursor_declaration_parameters),
      optional(seq($.kw_return, field('return_type', $.datatype))),
      optional(seq($.kw_is, $.sql_statement_select)),
      ';',
    ),

    cursor_declaration_parameters: $ => listOf($.cursor_declaration_parameter),

    cursor_declaration_parameter: $ => seq(
      field('name', $._name),
      optional($.kw_in),
      field('type', $.datatype),
      optional($.default_expression),
    ),

    type_definition_sub: $ => seq(
      $.kw_subtype,
      field('subtype_name', $._name),
      $.kw_is,
      field('type', $.datatype),
      optional($.type_range),
      optional($._not_null),
      ';',
    ),

    type_range: $ => seq($.kw_range, $._signed_number, '..', $._signed_number),

    type_definition_record: $ => seq(
      $.kw_type, field('type_rec_name', $._name), $.kw_is, $.kw_record, listOf($.field_definition), ';',
    ),

    field_definition: $ => seq(
      field('name', $._name),
      field('type', $.datatype),
      optional($._not_null),
      optional($.default_expression),
    ),

    type_definition_collection: $ => seq(
      $.kw_type,
      field('type_collection_name', $._name),
      $.kw_is,
      choice(
        $.type_definition_assoc_array,
        $.type_definition_nested_table,
        $.type_definition_varray,
      ),
      ';',
    ),

    type_definition_assoc_array: $ => seq(
      $._table_of,
      $.kw_index,
      $.kw_by,
      field('index_type', alias($.datatype, $.type_definition_assoc_array_datatypes)),
    ),

    type_definition_nested_table: $ => $._table_of,

    _table_of: $ => seq($.kw_table, $.kw_of, $._collection_element),

    type_definition_varray: $ => seq(
      choice($.kw_varray, seq(optional($.kw_varying), $.kw_array)),
      parens($._size),
      $.kw_of,
      $._collection_element,
    ),

    _collection_element: $ => seq(
      choice(
        seq(field('element_type', $.datatype), optional($._not_null)),
        parens(seq(field('element_type', $.datatype), optional($._not_null))),
      ),
      optional($._persistable),
    ),
    _persistable: $ => seq(optional($.kw_not), $.kw_persistable),

    type_definition_ref_cursor: $ => seq(
      $.kw_type,
      field('ref_cursor_name', $._name),
      $.kw_is,
      $.kw_ref,
      $.kw_cursor,
      optional($.type_definition_ref_cursor_return),
      ';',
    ),

    type_definition_ref_cursor_return: $ => seq($.kw_return, $.datatype),

    _not_null: $ => seq($.kw_not, $.kw_null),

    // ------------------------------------------------------------------
    // Datatypes
    // ------------------------------------------------------------------

    datatype: $ => choice(
      seq($.referenced_element, optional($._anchor)),
      seq($.kw_sys, repeat1(seq('.', $._name)), optional($._anchor)),
      seq($.kw_ref, $.referenced_element),
      $._builtin_datatype,
    ),

    _anchor: $ => choice($.kw_datatype_type, $.kw_datatype_rowtype),

    _builtin_datatype: $ => prec.right(choice(
      seq($._sized_datatype, optional($._type_size), optional($.character_set)),
      seq($.kw_long, optional($.kw_raw)),
      seq($.kw_double, $.kw_precision),
      seq(
        $.kw_timestamp,
        optional($._type_size),
        optional(seq($.kw_with, optional($.kw_local), $.kw_time, $.kw_zone)),
      ),
      seq($.kw_interval, $._interval_field, $.kw_to, $._interval_field),
      seq($.kw_vector, optional(listOf(choice($.number, $.kw_asterisk, $._name)))),
      $._simple_datatype,
    )),

    _sized_datatype: $ => choice(
      seq(choice($.kw_character, $.kw_char, $.kw_nchar), optional($.kw_varying)),
      seq($.kw_national, choice($.kw_character, $.kw_char), optional($.kw_varying)),
      $.kw_varchar2,
      $.kw_nvarchar2,
      $.kw_varchar,
      $.kw_string,
      $.kw_raw,
      $.kw_urowid,
      $.kw_clob,
      $.kw_number,
      $.kw_numeric,
      $.kw_decimal,
      $.kw_dec,
      $.kw_float,
      $.kw_integer,
      $.kw_int,
      $.kw_smallint,
      $.kw_pls_integer,
      $.kw_binary_integer,
    ),

    _simple_datatype: $ => choice(
      $.kw_date,
      $.kw_boolean,
      $.kw_real,
      $.kw_binary_float,
      $.kw_binary_double,
      $.kw_simple_integer,
      $.kw_simple_float,
      $.kw_simple_double,
      $.kw_blob,
      $.kw_nclob,
      $.kw_bfile,
      $.kw_rowid,
      $.kw_refcursor,
      $.kw_xmltype,
      $.kw_uritype,
      seq($.kw_json, optional(alias($._ddl_group, $.json_type_modifier))),
      $.kw_json_element_t,
      $.kw_json_object_t,
      $.kw_json_array_t,
      $.kw_json_scalar_t,
      $.kw_json_key_list,
      $.kw_sdo_geometry,
      $.kw_sdo_topo_geometry,
      $.kw_sdo_georaster,
    ),

    _type_size: $ => parens($._type_size_value),
    _type_size_value: $ => seq($._size, optional($.byte_char), optional(seq(',', $._size))),
    _size: $ => choice($._signed_number, $.kw_asterisk, $.referenced_element, $.inquiry_directive),

    byte_char: $ => choice($.kw_byte, $.kw_char),

    character_set: $ => seq(
      $.kw_character,
      $.kw_set,
      choice($._string, seq($.referenced_element, optional(seq('%', $.kw_charset)))),
    ),

    _signed_number: $ => seq(optional(choice('+', '-')), $._number),
    _number: $ => choice($.number, $.float),

    // ------------------------------------------------------------------
    // Object types
    // ------------------------------------------------------------------

    create_type: $ => seq($._create_unit, $.kw_type, $.plsql_type_source),

    plsql_type_source: $ => seq(
      $._type_name,
      optional($.kw_force),
      optional(seq($.kw_oid, $._string)),
      repeat($._unit_property),
      optional($._type_definition),
    ),

    _type_definition: $ => choice(
      seq($._is_as, choice(
        seq($.kw_object, optional($._object_attributes), repeat($.inheritance_clause)),
        $.type_definition_varray,
        $.type_definition_nested_table,
      )),
      seq(
        $.kw_under, $.referenced_element, optional($._object_attributes), repeat($.inheritance_clause),
      ),
      $._wrapped,
    ),

    _object_attributes: $ => parens(optional(commaSep1($._object_attribute))),

    _object_attribute: $ => choice(
      $.field_definition,
      $.element_spec_subprogram_spec,
      $.element_spec_map_order_function_spec,
      $.element_spec_constructor_spec,
      $._pragma,
    ),

    inheritance_clause: $ => seq(
      optional($.kw_not),
      choice($.kw_instantiable, $.kw_final, $.kw_overriding, $.kw_persistable),
    ),

    element_spec_constructor_spec: $ => seq(
      repeat($.inheritance_clause),
      $._constructor_heading,
      optional($.element_spec_is_as_call_spec),
    ),

    element_spec_map_order_function_spec: $ => seq(
      repeat($.inheritance_clause),
      choice($.kw_map, $.kw_order),
      $.kw_member,
      $.element_spec_function_spec,
    ),

    element_spec_subprogram_spec: $ => seq(
      repeat($.inheritance_clause),
      choice($.kw_member, $.kw_static),
      choice($.element_spec_procedure_spec, $.element_spec_function_spec),
    ),

    element_spec_procedure_spec: $ => seq($._procedure_heading, optional($.element_spec_is_as_call_spec)),
    element_spec_function_spec: $ => seq($._function_heading, optional($.element_spec_is_as_call_spec)),
    element_spec_is_as_call_spec: $ => seq($._is_as, $.call_spec_ext),

    // ------------------------------------------------------------------
    // Call specifications
    // ------------------------------------------------------------------

    call_spec_ext: $ => choice($.java_declaration, $.c_declaration, $.mle_declaration),

    java_declaration: $ => seq($.kw_language, $.kw_java, $.kw_name, field('name', $._string)),

    c_declaration: $ => seq(
      choice(seq($.kw_language, $.kw_c), $.kw_external),
      repeat1(choice(
        $.library_name,
        $.name_name,
        $.agent_in,
        $.with_context,
        $.external_parameters,
      )),
    ),

    mle_declaration: $ => seq(
      $.kw_mle,
      choice(
        seq(
          $.kw_module, $.referenced_element,
          optional(seq($.kw_env, $.referenced_element)),
          $.kw_signature, $._string,
        ),
        seq($.kw_language, $._name, optional($.kw_pure), choice($.mle_source, $._string)),
      ),
    ),

    mle_source: _ => token(seq('{{', /([^}]|\}[^}])*/, '}}')),

    library_name: $ => seq($.kw_library, optional($._schema), field('library', $._name)),
    name_name: $ => seq($.kw_name, choice($._name, $._string)),
    agent_in: $ => seq($.kw_agent, $.kw_in, listOf(field('argument', $._name))),
    with_context: $ => seq($.kw_with, $.kw_context),
    external_parameters: $ => seq($.kw_parameters, listOf($.external_parameter)),

    external_parameter: $ => choice(
      $.kw_context,
      seq(
        choice($.kw_self, $.kw_return, $._name),
        optional($.external_parameter_property),
        optional($.by_reference),
        optional($._name),
      ),
    ),

    external_parameter_property: $ => choice(
      $.kw_length,
      $.kw_duration,
      $.kw_maxlen,
      $.kw_charsetid,
      $.kw_charsetform,
      $.kw_tdo,
      seq($.kw_indicator, optional(choice($.kw_struct, $.kw_tdo))),
    ),

    by_reference: $ => seq($.kw_by, $.kw_reference),

    // ------------------------------------------------------------------
    // Triggers
    // ------------------------------------------------------------------

    create_trigger: $ => seq(
      $._create_unit, $.kw_trigger, $._trigger_name, choice($._trigger_definition, $._wrapped),
    ),

    _trigger_definition: $ => seq(
      repeat($._unit_property),
      choice($.kw_before, $.kw_after, $._instead_of, $.kw_for),
      $._trigger_event,
      repeat(seq($.kw_or, $._trigger_event)),
      repeat($._trigger_option),
      $._trigger_body,
    ),

    _instead_of: $ => seq($.kw_instead, $.kw_of),

    _trigger_body: $ => choice(
      $.plsql_block,
      $.compound_trigger_block,
      $.sql_statement_call,
      seq($.sql_statement_call, ';'),
    ),

    _trigger_event: $ => choice(
      $.kw_insert,
      $.kw_delete,
      $.kw_update,
      seq($.kw_update, $.kw_of, commaSep1(field('column', $._name))),
      // DDL and database events
      $.kw_alter, $.kw_analyze, $.kw_audit, $.kw_comment, $.kw_create, $.kw_ddl, $.kw_drop, $.kw_grant,
      $.kw_noaudit, $.kw_rename, $.kw_revoke, $.kw_truncate, $.kw_startup, $.kw_shutdown, $.kw_logon,
      $.kw_logoff, $.kw_servererror, $.kw_suspend, $.kw_db_role_change, $.kw_clone, $.kw_unplug,
      seq($.kw_set, $.kw_container),
      seq(choice($.kw_associate, $.kw_disassociate), $.kw_statistics),
    ),

    _trigger_option: $ => choice(
      seq($.kw_on, $._trigger_target),
      $._referencing_clause,
      seq($.kw_for, $.kw_each, $.kw_row),
      seq(optional(choice($.kw_forward, $.kw_reverse)), $.kw_crossedition),
      seq(choice($.kw_follows, $.kw_precedes), commaSep1($.referenced_element)),
      $.kw_enable,
      $.kw_disable,
      seq($.kw_when, parens($.expression)),
    ),

    _trigger_target: $ => choice(
      $.referenced_element,
      seq(optional($._schema), $.kw_schema),
      seq(optional($.kw_pluggable), $.kw_database),
      seq($.kw_nested, $.kw_table, $.referenced_element, $.kw_of, $.referenced_element),
    ),

    _referencing_clause: $ => seq(
      $.kw_referencing,
      repeat(seq(choice($.kw_old, $.kw_new, $.kw_parent), optional($.kw_as), $._name)),
    ),

    compound_trigger_block: $ => seq(
      $.kw_compound,
      $.kw_trigger,
      repeat($._declare_section_element),
      repeat1($.timing_point_section),
      $.end_obj_named,
    ),

    timing_point_section: $ => seq(
      $._timing_point, $.kw_is, $._statement_section, $.kw_end, optional($._timing_point), ';',
    ),

    _timing_point: $ => seq(
      choice($.kw_before, $.kw_after, $._instead_of),
      choice($.kw_statement, seq($.kw_each, $.kw_row)),
    ),

    // ------------------------------------------------------------------
    // Statements
    // ------------------------------------------------------------------

    statement: $ => seq(
      optional($._labels),
      choice(seq($._statement_element, ';'), $.plsql_block, $.pragma_declaration),
    ),

    _labels: $ => repeat1($.label),
    label: $ => seq('<<', field('name', $._name), '>>'),

    plsql_block: $ => seq(
      optional(seq($.kw_declare, repeat($._declare_section_element))),
      $._statement_section,
      $.end_obj_named,
    ),

    exception_block: $ => seq($.kw_exception, repeat1($.exception_handler)),

    exception_handler: $ => seq(
      $.kw_when,
      field('exception', $._exception_name),
      repeat(seq($.kw_or, field('exception', $._exception_name))),
      $.kw_then,
      repeat1($.statement),
    ),

    _exception_name: $ => choice($.kw_others, $.referenced_element),

    _statement_element: $ => choice(
      $.assignment_statement,
      $._call_statement,
      $.if_statement,
      $.case_statement,
      $.basic_loop_statement,
      $.while_loop_statement,
      $.for_loop_statement,
      $.forall_statement,
      $.continue_statement,
      $.exit_statement,
      $.goto_statement,
      $.null_statement,
      $.raise_statement,
      $.raise_application_error_statement,
      $.return_statement,
      $.pipe_row_statement,
      $.execute_immediate,
      $.open_statement,
      $.open_for_statement,
      $.fetch_statement,
      $.close_statement,
      $._sql_statement,
    ),

    // Flat on purpose: the parent of a call statement is the statement itself.
    _call_statement: $ => prec.right(choice(
      $.referenced_element,
      $.ref_call,
      $._object_cast,
      $._treat,
    )),

    assignment_statement: $ => seq(
      field('left', $._assignment_target), ':=', field('right', $.expression),
    ),

    _assignment_target: $ => choice(
      $.referenced_element,
      $.ref_call,
      $.host_variable,
      $.correlation_variable,
    ),

    if_statement: $ => seq(
      $.kw_if, field('condition', $.expression), $._then_statements,
      repeat(seq($.kw_elsif, field('condition', $.expression), $._then_statements)),
      optional($._else_statements),
      $.end_if,
    ),

    _then_statements: $ => seq($.kw_then, repeat1($.statement)),
    _else_statements: $ => seq($.kw_else, repeat1($.statement)),

    end_if: $ => seq($.kw_end, $.kw_if),

    case_statement: $ => seq(
      $.kw_case,
      optional(field('selector', $.expression)),
      repeat1(seq($.kw_when, $._when_operands, $._then_statements)),
      optional($._else_statements),
      $.kw_end,
      $.kw_case,
      optional(field('end_label', $._name)),
    ),

    _loop_body: $ => seq(
      $.kw_loop,
      repeat1($.statement),
      $.kw_end,
      $.kw_loop,
      optional(field('end_label', $._name)),
    ),

    basic_loop_statement: $ => $._loop_body,
    while_loop_statement: $ => seq($.kw_while, field('condition', $.expression), $._loop_body),
    for_loop_statement: $ => seq($.kw_for, $.iterator, $._loop_body),

    iterator: $ => seq(commaSep1($._iterand), $.kw_in, commaSep1($._iteration_control)),

    _iterand: $ => seq(
      field('name', $._name),
      optional(choice($.kw_mutable, $.kw_immutable)),
      optional(field('type', $.datatype)),
    ),

    _iteration_control: $ => seq(
      optional($.kw_reverse),
      $._iteration_range,
      repeat(seq(choice($.kw_while, $.kw_when), $.expression)),
    ),

    _iteration_range: $ => choice(
      seq($.expression, optional(seq('..', $.expression, optional(seq($.kw_by, $.expression))))),
      parens($.execute_immediate),
      seq($.kw_repeat, $.expression),
      seq(
        choice($.kw_indices, $.kw_values, $.kw_pairs),
        $.kw_of,
        choice($.expression, parens($.execute_immediate)),
      ),
    ),

    forall_statement: $ => seq(
      $.kw_forall,
      field('name', $._name),
      $.kw_in,
      $._forall_bounds,
      optional(seq($.kw_save, $.kw_exceptions)),
      choice(
        $.sql_statement_insert,
        $.sql_statement_update,
        $.sql_statement_delete,
        $.sql_statement_merge,
        $.execute_immediate,
      ),
    ),

    _forall_bounds: $ => choice(
      seq($.expression, '..', $.expression),
      seq(
        choice($.kw_indices, $.kw_values), $.kw_of, $._reference,
        optional(prec(PREC.compare, seq(
          $.kw_between, field('low', $._expression), $.kw_and, field('high', $._expression),
        ))),
      ),
    ),

    _reference: $ => prec.right(choice($.referenced_element, $.ref_call)),

    continue_statement: $ => seq(
      $.kw_continue, optional(field('label', $._name)), optional($._when_condition),
    ),
    exit_statement: $ => seq(
      $.kw_exit, optional(field('label', $._name)), optional($._when_condition),
    ),
    _when_condition: $ => seq($.kw_when, field('condition', $.expression)),

    goto_statement: $ => seq($.kw_goto, field('label', $._name)),
    null_statement: $ => $.kw_null,
    raise_statement: $ => seq($.kw_raise, optional($.referenced_element)),
    return_statement: $ => seq($.kw_return, optional($.expression)),
    pipe_row_statement: $ => seq($.kw_pipe, $.kw_row, parens($.expression)),

    raise_application_error_statement: $ => seq(
      $.kw_raise_application_error,
      listOf(choice($.expression, alias($._named_argument, $.parameter_element))),
    ),

    execute_immediate: $ => seq(
      $.kw_execute,
      $.kw_immediate,
      $.expression,
      repeat(choice(
        $._into_and_bulk_clause,
        $._using_clause,
        seq(choice($.kw_return, $.kw_returning), $._into_and_bulk_clause),
      )),
    ),

    _using_clause: $ => seq($.kw_using, commaSep1($._using_argument)),
    _using_argument: $ => seq(optional(choice($.kw_in, seq(optional($.kw_in), $.kw_out))), $.expression),

    open_statement: $ => seq(
      $.kw_open, choice(seq($.referenced_element, optional($.parameter)), $.host_variable),
    ),

    open_for_statement: $ => seq(
      $.kw_open,
      $._assignment_target,
      $.kw_for,
      choice(
        $.sql_statement_select,
        seq($.expression, optional($._using_clause)),
      ),
    ),

    fetch_statement: $ => seq($.kw_fetch, $._assignment_target, $._into_and_bulk_clause),
    close_statement: $ => seq($.kw_close, $._assignment_target),

    // ------------------------------------------------------------------
    // SQL statements
    // ------------------------------------------------------------------

    _sql_statement: $ => choice(
      $.sql_statement_select,
      $.sql_statement_insert,
      $.sql_statement_update,
      $.sql_statement_delete,
      $.sql_statement_merge,
      $.sql_statement_commit,
      $.sql_statement_rollback,
      $.sql_statement_savepoint,
      $.sql_statement_set_transaction,
      $.sql_statement_lock_table,
      $.sql_statement_call,
    ),

    sql_statement_commit: $ => seq(
      $.kw_commit,
      repeat(choice(
        $.kw_work,
        seq($.kw_comment, $._string),
        $.kw_write, $.kw_wait, $.kw_nowait, $.kw_immediate, $.kw_batch,
        seq($.kw_force, $._string, optional(seq(',', $.number))),
      )),
    ),

    sql_statement_rollback: $ => seq(
      $.kw_rollback,
      optional($.kw_work),
      optional(choice(
        seq($.kw_to, optional($.kw_savepoint), $._name),
        seq($.kw_force, $._string),
      )),
    ),

    sql_statement_savepoint: $ => seq($.kw_savepoint, $._name),

    sql_statement_set_transaction: $ => seq(
      $.kw_set,
      choice(
        seq(
          $.kw_transaction,
          repeat(choice(
            seq($.kw_read, choice($.kw_only, $.kw_write)),
            seq($.kw_isolation, $.kw_level, choice($.kw_serializable, seq($.kw_read, $.kw_committed))),
            seq($.kw_use, $.kw_rollback, $.kw_segment, $._name),
            seq($.kw_name, $._string),
          )),
        ),
        seq(
          choice($.kw_constraint, $.kw_constraints),
          choice($.kw_all, commaSep1($.referenced_element)),
          choice($.kw_immediate, $.kw_deferred),
        ),
        seq($.kw_role, $._names),
      ),
    ),

    sql_statement_lock_table: $ => seq(
      $.kw_lock,
      $.kw_table,
      commaSep1(seq($.referenced_element, optional($._partition_extension_clause))),
      $.kw_in,
      repeat1($._name),
      $.kw_mode,
      optional(choice($.kw_nowait, seq($.kw_wait, $.number))),
    ),

    sql_statement_call: $ => seq(
      $.kw_call, $._reference, optional(seq($.kw_into, $.host_variable)),
    ),

    // INSERT -----------------------------------------------------------

    sql_statement_insert: $ => seq($.kw_insert, choice($.single_table_insert, $.multi_table_insert)),

    single_table_insert: $ => seq(
      $._insert_into_clause,
      choice(
        $._query,
        seq(choice($.values_clause, $.update_set_clause), optional($._returning_clause)),
      ),
      optional($._error_logging_clause),
    ),

    _insert_into_clause: $ => seq($.kw_into, $._dml_table, optional($._insert_columns)),
    _insert_columns: $ => listOf($.insert_column),
    insert_column: $ => $._dotted_name,

    values_clause: $ => seq($.kw_values, choice(commaSep1($._values_row), $._reference)),
    _values_row: $ => listOf(choice($.expression, $.kw_default)),

    multi_table_insert: $ => seq(
      choice($.kw_all, $.kw_first),
      choice(
        repeat1($._multi_insert_into),
        seq(
          repeat1($.conditional_insert_clause),
          optional(seq($.kw_else, repeat1($._multi_insert_into))),
        ),
      ),
      $._query,
    ),

    conditional_insert_clause: $ => seq(
      $.kw_when, $.expression, $.kw_then, repeat1($._multi_insert_into),
    ),

    _multi_insert_into: $ => prec.right(seq(
      $._insert_into_clause, optional($.values_clause), optional($._error_logging_clause),
    )),

    // UPDATE, DELETE ---------------------------------------------------

    sql_statement_update: $ => seq(
      $.kw_update,
      $._dml_target,
      $.update_set_clause,
      optional(seq($.kw_from, $.table_list)),
      optional($.where_clause),
      optional($._row_lock_wait),
      optional($._returning_clause),
      optional($._error_logging_clause),
    ),

    _dml_target: $ => choice(
      $._dml_table,
      parens($._dml_table),
      seq($.kw_only, parens($._dml_table)),
    ),

    _dml_table: $ => seq(
      choice(
        seq($.referenced_element, optional($._partition_extension_clause)),
        $.table_collection_expression,
        $.inline_view,
        $._all_containers,
      ),
      optional(field('alias', $._name)),
    ),

    update_set_clause: $ => seq($.kw_set, commaSep1($.update_set_clause_elements)),

    update_set_clause_elements: $ => choice(
      seq(field('left', $.referenced_element), '=', field('right', choice($.expression, $.kw_default))),
      seq(listOf($.update_column), '=', parens($.sql_statement_select)),
      seq($.kw_value, parens($._name), '=', $.expression),
    ),

    _row_lock_wait: $ => choice($.kw_nowait, seq($.kw_wait, choice(
      $.kw_forever,
      seq($.number, optional(choice($.kw_seconds, $.kw_milliseconds, $.kw_microseconds))),
    ))),

    update_column: $ => $._dotted_name,

    sql_statement_delete: $ => seq(
      $.kw_delete,
      optional($.kw_from),
      $._dml_target,
      optional($.where_clause),
      optional($._row_lock_wait),
      optional($._returning_clause),
      optional($._error_logging_clause),
    ),

    // MERGE ------------------------------------------------------------

    sql_statement_merge: $ => seq(
      $.kw_merge,
      $.kw_into,
      $._dml_table,
      $.kw_using,
      $._table_reference,
      $.kw_on,
      parens($.expression),
      repeat1(choice($.merge_update_clause, $.merge_insert_clause)),
      optional($._error_logging_clause),
      optional($._returning_clause),
    ),

    merge_update_clause: $ => seq(
      $.kw_when, $.kw_matched, $.kw_then, $.kw_update,
      $.update_set_clause,
      optional($.where_clause),
      optional(seq($.kw_delete, $.where_clause)),
    ),

    merge_insert_clause: $ => seq(
      $.kw_when, $.kw_not, $.kw_matched, $.kw_then, $.kw_insert,
      optional($._insert_columns),
      $.values_clause,
      optional($.where_clause),
    ),

    _returning_clause: $ => seq(
      choice($.kw_return, $.kw_returning), $._expressions, $._into_and_bulk_clause,
    ),

    _error_logging_clause: $ => prec.right(seq(
      $.kw_log,
      $.kw_errors,
      optional(seq($.kw_into, $.referenced_element)),
      optional(parens($.expression)),
      optional(seq($.kw_reject, $.kw_limit, choice($.kw_unlimited, $.number))),
    )),

    _into_and_bulk_clause: $ => choice($.into_clause, $.bulk_collect_into),

    into_clause: $ => seq($.kw_into, $.referenced_element_repeat),

    bulk_collect_into: $ => seq(
      $.kw_bulk,
      $.kw_collect,
      $.kw_into,
      $.referenced_element_repeat,
      optional(seq($.kw_limit, $.expression)),
    ),

    referenced_element_repeat: $ => commaSep1($._assignment_target),

    // ------------------------------------------------------------------
    // Queries
    // ------------------------------------------------------------------

    sql_statement_select: $ => $._updatable_query,
    _updatable_query: $ => seq($._query, optional(seq($.for_update_clause, optional($.order_by_clause)))),
    scalar_subquery: $ => parens($._updatable_query),

    _query: $ => seq(
      optional($.with_clause),
      $._query_primary,
      repeat($.set_operation),
      optional($.order_by_clause),
      optional($.row_limiting_clause),
    ),

    set_operation: $ => seq(
      choice($.kw_union, $.kw_intersect, $.kw_minus, $.kw_except),
      optional($.kw_all),
      $._query_primary,
    ),

    // ((SELECT ...)): the inner parentheses belong to the query
    _query_primary: $ => choice($._query_block, prec(1, parens($._updatable_query))),

    _query_block: $ => seq(
      $.kw_select,
      optional(choice($.kw_distinct, $.kw_unique, $.kw_all)),
      $.select_list,
      optional($._into_and_bulk_clause),
      optional($._from_clause),
    ),

    _from_clause: $ => seq(
      $.kw_from,
      $.table_list,
      optional($.where_clause),
      repeat(choice(
        $.model_clause, $.hierarchical_query_clause, $.group_by_clause, $.having_clause, $.window_clause,
      )),
    ),

    window_clause: $ => seq($.kw_window, commaSep1($.window_definition)),
    window_definition: $ => seq(
      field('window_name', $._name), $.kw_as, '(', optional($._window_specification), ')',
    ),

    // A small language of its own, kept as a flat run of names and groups.
    model_clause: $ => prec.right(seq($.kw_model, repeat1(choice($._name, $._ddl_group)))),

    with_clause: $ => seq(
      $.kw_with,
      choice(
        commaSep1($.common_table_expression),
        seq(
          repeat1(choice($.function_definition, $.procedure_definition)),
          optional(commaSep1($.common_table_expression)),
        ),
      ),
    ),

    common_table_expression: $ => seq(
      field('query_name', $._name),
      choice(
        seq(
          optional($._name_list), $.kw_as, parens($._query),
          optional($.search_clause), optional($.cycle_clause),
        ),
        seq($.kw_analytic, $.kw_view, $.kw_as, $._ddl_group),
      ),
    ),

    search_clause: $ => seq(
      $.kw_search,
      choice($.kw_depth, $.kw_breadth),
      $.kw_first,
      $.kw_by,
      commaSep1($.order_by_clause_element),
      $.kw_set,
      $._name,
    ),

    cycle_clause: $ => seq(
      $.kw_cycle, $._names, $.kw_set, $._name, $.kw_to, $._cycle_mark, $.kw_default, $._cycle_mark,
    ),
    _cycle_mark: $ => choice($._string, $._number),

    select_list: $ => commaSep1($.select_list_element),

    select_list_element: $ => choice(
      $.kw_asterisk,
      seq($.referenced_element, $.qualified_asterisk),
      $._aliased_expression,
      seq(alias($._old_column, $.expression), field('alias', $._column_alias)),
    ),

    // SELECT old x: a column with an alias, not the old value of x
    _old_column: $ => prec(1, alias($._old_reference, $.referenced_element)),
    _old_reference: $ => prec(1, field('ref_name', alias($._old_value, $.identifier))),

    _aliased_expression: $ => prec.right(seq(
      $.expression,
      optional(choice(
        field('alias', $._column_alias),
        seq($.kw_as, field('alias', $._member_name)),
      )),
    )),

    _column_alias: $ => choice($._name, ...[
      $.kw_offset, $.kw_member, $.kw_mod, $.kw_at,
    ].map(word => alias(word, $.identifier))),

    table_list: $ => commaSep1($.table_list_element),

    table_list_element: $ => choice(
      $._table_reference,
      $.join_clause,
      parens($.join_clause),
    ),

    join_clause: $ => seq($._joined_table, repeat1($._join)),

    _joined_table: $ => choice($._table_reference, parens($.join_clause)),

    _join: $ => choice(
      seq(optional($._join_type), $.kw_join, $._joined_table, optional($._join_condition)),
      seq(choice($.kw_cross, $.kw_outer), $.kw_apply, $._joined_table),
    ),

    _join_type: $ => choice(
      $.kw_inner,
      $.kw_cross,
      $.outer_join_type,
      seq($.kw_natural, optional(choice($.kw_inner, $.outer_join_type))),
    ),

    outer_join_type: $ => seq(choice($.kw_full, $.kw_left, $.kw_right), optional($.kw_outer)),

    _join_condition: $ => choice(
      seq($.kw_on, field('condition', $.expression)),
      seq($.kw_using, $._name_list),
    ),

    _table_reference: $ => seq(
      $._table_expression,
      repeat(choice($.pivot_clause, $.unpivot_clause, $.match_recognize_clause)),
      optional(field('alias', $._table_alias)),
      optional(alias($._join_partition, $.partition_by_clause)),
      optional($.nested_clause),
    ),

    // FROM orders o NESTED o.doc.items[*] COLUMNS (id, name) i
    nested_clause: $ => prec.right(seq(
      $.kw_nested,
      optional($.kw_path),
      $.referenced_element,
      optional(seq(',', $._string)),
      repeat($.json_on_error_clause),
      $._json_columns,
      optional(field('alias', $._table_alias)),
    )),

    _table_alias: $ => choice($._name, ...[
      $.kw_log, $.kw_offset, $.kw_window, $.kw_model, $.kw_hierarchies, $.kw_nested, $.kw_external,
    ].map(word => alias(word, $.identifier))),

    // partitioned outer join: t PARTITION BY (a, b) RIGHT JOIN ...
    _join_partition: $ => seq($.kw_partition, $.kw_by, $.expression),

    _table_expression: $ => choice(
      seq($.referenced_element, repeat($._table_modifier)),
      $.ref_call,
      $.table_collection_expression,
      $.inline_view,
      $.xmltable_expression,
      seq($.json_table_expression, optional($.kw_as)),
      $._all_containers,
      alias($._graph_table, $.graph_table_expression),
      $.inline_analytic_view,
      $.inline_external_table,
      alias($._soft_table_name, $.referenced_element),
    ),
    inline_external_table: $ => seq($.kw_external, $._ddl_group),
    _all_containers: $ => seq(choice($.kw_containers, $.kw_shards), parens($.referenced_element)),
    inline_analytic_view: $ => seq($.kw_analytic, $.kw_view, $._ddl_group),
    _soft_table_name: $ => field('ref_name', choice(
      alias($.kw_external, $.identifier), alias($.kw_analytic, $.identifier),
    )),
    _graph_table: $ => seq($.kw_graph_table, $._ddl_group),

    _table_modifier: $ => choice(
      $._partition_extension_clause,
      $.flashback_query_clause,
      $.sample_clause,
      $.hierarchies_clause,
      $.external_modify_clause,
    ),
    external_modify_clause: $ => seq($.kw_external, $.kw_modify, $._ddl_group),
    hierarchies_clause: $ => seq($.kw_hierarchies, parens(optional(commaSep1($.referenced_element)))),

    inline_view: $ => seq(
      optional($.kw_lateral), parens(seq($._updatable_query, optional($.with_read_only_clause))),
    ),

    table_collection_expression: $ => seq(
      choice($.kw_table, $.kw_the),
      parens(choice($.expression, $._query)),
      optional($.outer_join_marker),
    ),

    _partition_extension_clause: $ => seq(
      choice($.kw_partition, $.kw_subpartition), optional($.kw_for), $._expressions_in_parens,
    ),

    flashback_query_clause: $ => choice(
      seq($.kw_as, $.kw_of, $._flashback_unit, $._expression),
      prec(PREC.compare, seq(
        $.kw_versions, $.kw_between, $._flashback_unit, $._expression, $.kw_and, $._expression,
      )),
    ),
    _flashback_unit: $ => choice($.kw_scn, $.kw_timestamp),

    sample_clause: $ => seq(
      $.kw_sample,
      optional($.kw_block),
      parens($.expression),
      optional(seq($.kw_seed, parens($.expression))),
    ),

    pivot_clause: $ => seq($.kw_pivot, optional($.kw_xml), parens($._pivot_body)),

    _pivot_body: $ => seq(
      commaSep1($._aliased_expression),
      $.kw_for,
      $._pivot_columns,
      $.kw_in,
      parens(choice(commaSep1($._aliased_expression), $._query, commaSep1($.kw_any))),
    ),

    _pivot_columns: $ => choice($._name, $._name_list),

    match_recognize_clause: $ => seq($.kw_match_recognize, $._ddl_group),

    unpivot_clause: $ => seq(
      $.kw_unpivot,
      optional(seq(choice($.kw_include, $.kw_exclude), $.kw_nulls)),
      parens(seq(
        $._pivot_columns, $.kw_for, $._pivot_columns, $.kw_in, listOf($.unpivot_column),
      )),
    ),

    unpivot_column: $ => seq(
      $._pivot_columns, optional(seq($.kw_as, choice($._literal, listOf($._literal)))),
    ),

    where_clause: $ => seq(
      $.kw_where, choice($.expression, seq($.kw_current, $.kw_of, $._name)),
    ),

    hierarchical_query_clause: $ => prec.right(repeat1(choice(
      seq($.kw_connect, $.kw_by, optional($.kw_nocycle), $.expression),
      seq($.kw_start, $.kw_with, $.expression),
    ))),

    group_by_clause: $ => seq(
      $.kw_group, $.kw_by, commaSep1(choice($.expression, $.grouping_sets_clause, $._empty_group)),
    ),
    _empty_group: _ => seq('(', ')'),

    grouping_sets_clause: $ => seq(
      $.kw_grouping, $.kw_sets, listOf(choice($.expression, $._empty_group)),
    ),

    having_clause: $ => seq($.kw_having, $.expression),

    order_by_clause: $ => seq(
      $.kw_order, optional($.kw_siblings), $.kw_by, commaSep1($.order_by_clause_element),
    ),

    order_by_clause_element: $ => seq(
      $.expression,
      optional(choice($.kw_asc, $.kw_desc)),
      optional(seq($.kw_nulls, choice($.kw_first, $.kw_last))),
    ),

    row_limiting_clause: $ => choice(
      seq($.row_limiting_clause_offset, optional($.row_limiting_clause_fetch)),
      $.row_limiting_clause_fetch,
    ),

    row_limiting_clause_offset: $ => seq($.kw_offset, $.expression, choice($.kw_row, $.kw_rows)),

    row_limiting_clause_fetch: $ => seq(
      $.kw_fetch,
      choice($.kw_first, $.kw_next),
      optional(seq($.expression, optional($.kw_percent))),
      choice($.kw_row, $.kw_rows),
      choice($.kw_only, seq($.kw_with, $.kw_ties)),
    ),

    for_update_clause: $ => seq(
      $.kw_for,
      $.kw_update,
      optional($.for_update_clause_of),
      optional($.for_update_clause_extension),
    ),

    for_update_clause_of: $ => seq($.kw_of, commaSep1($.referenced_element)),

    for_update_clause_extension: $ => choice(
      $.kw_nowait,
      seq($.kw_wait, $.expression),
      seq($.kw_skip, $.kw_locked),
    ),

    with_read_only_clause: $ => seq(
      $.kw_with,
      choice(seq($.kw_read, $.kw_only), seq($.kw_check, $.kw_option)),
      optional(seq($.kw_constraint, $._name)),
    ),

    // ------------------------------------------------------------------
    // Expressions
    // ------------------------------------------------------------------

    expression: $ => $._expression,

    _expressions: $ => commaSep1($.expression),
    _expressions_in_parens: $ => parens($._expressions),

    _expression: $ => choice(
      $._primary,
      $.binary_expression,
      $.unary_expression,
      $.between_expression,
      $.in_expression,
      $.like_expression,
      $.is_expression,
      $.member_of_expression,
      $.at_time_zone_expression,
      $.collate_expression,
    ),

    binary_expression: $ => choice(
      prec.left(PREC.or, operation($, $.kw_or)),
      prec.left(PREC.and, operation($, $.kw_and)),
      prec.left(PREC.compare, operation($, $._comparison_operator)),
      prec.left(PREC.compare, seq(
        field('left', $._expression),
        field('operator', $._comparison_operator),
        field('right', $.quantified_expression),
      )),
      prec.left(PREC.add, operation($, choice('+', '-', '||', $.multiset_operator))),
      prec.left(PREC.multiply, operation($, choice(
        alias($.kw_asterisk, '*'), alias($._divide, '/'), $.kw_mod,
      ))),
      prec.right(PREC.exponent, operation($, '**')),
    ),

    _comparison_operator: $ => choice(
      '=', '<', '>',
      alias(/<\s*=/, '<='),
      alias(/>\s*=/, '>='),
      alias(/<\s*>/, '<>'),
      alias(/!\s*=/, '!='),
      alias(/\^\s*=/, '^='),
      alias(/~\s*=/, '~='),
      $.kw_overlaps,
    ),

    multiset_operator: $ => seq(
      $.kw_multiset,
      choice($.kw_union, $.kw_intersect, $.kw_except),
      optional(choice($.kw_distinct, $.kw_all)),
    ),

    quantified_expression: $ => seq(
      choice($.kw_any, $.kw_some, $.kw_all),
      choice($.scalar_subquery, $._expressions_in_parens),
    ),

    unary_expression: $ => choice(
      prec(PREC.not, seq(field('operator', $.kw_not), field('operand', $._expression))),
      prec(PREC.unary, seq(
        field('operator', choice('+', '-', $.kw_prior, $.kw_connect_by_root)),
        field('operand', $._expression),
      )),
    ),

    between_expression: $ => prec.left(PREC.compare, seq(
      field('value', $._expression),
      optional($.kw_not),
      $.kw_between,
      field('low', $._expression),
      $.kw_and,
      field('high', $._expression),
    )),

    in_expression: $ => prec.left(PREC.compare, seq(
      field('left', $._expression),
      optional($.kw_not),
      $.kw_in,
      field('right', choice(alias($._in_list, $.expression_list), $._expression)),
    )),

    _in_list: $ => prec(1, listOf($.expression)),

    like_expression: $ => choice(
      prec.left(PREC.compare, $._like),
      prec.left(PREC.escape, seq($._like, $.kw_escape, field('escape', $._expression))),
    ),

    _like: $ => prec.left(PREC.compare, seq(
      field('left', $._expression),
      optional($.kw_not),
      field('operator', choice($.kw_like, $.kw_like2, $.kw_like4, $.kw_likec)),
      field('right', $._expression),
    )),

    is_expression: $ => prec.left(PREC.compare, seq(
      field('left', $._expression), $.kw_is, optional($.kw_not), $._is_test,
    )),

    _is_test: $ => choice(
      $.kw_null,
      $.kw_nan,
      $.kw_infinite,
      $.kw_empty,
      $.kw_present,
      $.kw_true,
      $.kw_false,
      seq($.kw_a, $.kw_set),
      seq($.kw_of, optional($.kw_type), listOf(seq(optional($.kw_only), $.referenced_element))),
      prec.right(seq($.kw_json, repeat($._is_json_option))),
    ),

    // IS JSON (OBJECT) WITH UNIQUE KEYS, IS JSON VALIDATE USING '{...}'
    // Loose words, because each state at the end of an expression exists once per context.
    _is_json_option: $ => choice(
      $.kw_format, $.kw_json, $.kw_oson, $.kw_bson, $.kw_strict, $.kw_lax,
      $.kw_allow, $.kw_disallow, $.kw_scalars, $.kw_with, $.kw_without, $.kw_unique, $.kw_keys,
      $.kw_validate, $.kw_cast, $.kw_using,
      $._string,
      $.host_variable,
      alias($._name_list, $.json_type_modifier),
    ),
    _with_or_without: $ => choice($.kw_with, $.kw_without),

    member_of_expression: $ => prec.left(PREC.compare, seq(
      field('left', $._expression),
      optional($.kw_not),
      choice($.kw_member, $.kw_submultiset),
      optional($.kw_of),
      field('right', $._expression),
    )),

    at_time_zone_expression: $ => prec.left(PREC.postfix, seq(
      $._expression,
      $.kw_at,
      choice(seq($.kw_time, $.kw_zone, $._expression), $.kw_local),
    )),

    collate_expression: $ => prec.left(PREC.postfix, seq($._expression, $.kw_collate, $._name)),

    _primary: $ => choice(
      $._literal,
      $.referenced_element,
      alias($._keyword_reference, $.referenced_element),
      $.ref_call,
      $.outer_join_column,
      $.placeholder,
      $.correlation_variable,
      $.cursor_attribute,
      $.conditional_predicate,
      $.inquiry_directive,
      $.parenthesized_expression,
      $.expression_list,
      $.scalar_subquery,
      $.exists_expression,
      $.expression_base_case_search,
      $.expression_base_case_simple,
      $.new_expression,
      alias($._object_cast, $.object_cast_expression),
      alias($._treat, $.treat_expression),
      $.cast_expression,
      $.multiset_expression,
      $.cursor_expression,
      $.aggregate_function_call,
      $.window_function,
      $.extract_expression,
      $.trim_expression,
      $.xml_function,
      $.json_function,
      $.json_constructor,
      $.old_expression,
    ),

    parenthesized_expression: $ => parens($.expression),
    expression_list: $ => parens(seq($.expression, repeat1(seq(',', $.expression)))),
    outer_join_column: $ => seq($.referenced_element, $.outer_join_marker),
    exists_expression: $ => seq($.kw_exists, $.scalar_subquery),

    expression_base_case_search: $ => seq(
      $.kw_case, repeat1(seq($.kw_when, $.expression, $._then_expression)), $._case_end,
    ),

    expression_base_case_simple: $ => seq(
      $.kw_case, $.expression, repeat1(seq($.kw_when, $._when_operands, $._then_expression)), $._case_end,
    ),

    _then_expression: $ => seq($.kw_then, $.expression),
    _case_end: $ => seq(optional(seq($.kw_else, $.expression)), $.kw_end),
    _when_operands: $ => commaSep1(choice($.expression, $.dangling_predicate)),

    // CASE x WHEN < 0 THEN ... WHEN BETWEEN 1 AND 5 THEN ...
    dangling_predicate: $ => prec(PREC.compare, choice(
      seq(field('operator', $._comparison_operator), field('right', $._expression)),
      seq(
        optional($.kw_not), $.kw_between,
        field('low', $._expression), $.kw_and, field('high', $._expression),
      ),
      seq(optional($.kw_not), $.kw_in, field('right', alias($._in_list, $.expression_list))),
      seq(
        optional($.kw_not),
        field('operator', choice($.kw_like, $.kw_like2, $.kw_like4, $.kw_likec)),
        field('right', $._expression),
        optional(seq($.kw_escape, field('escape', $._expression))),
      ),
      seq($.kw_is, optional($.kw_not), $._is_test),
      seq(
        optional($.kw_not), choice($.kw_member, $.kw_submultiset), optional($.kw_of),
        field('right', $._expression),
      ),
    )),

    new_expression: $ => seq($.kw_new, choice($.referenced_element, $.ref_call)),

    // RETURNING OLD sal, NEW sal INTO ...
    old_expression: $ => seq(
      alias($._old_value, $.kw_old), choice($.referenced_element, $.ref_call, $._number),
    ),

    cursor_attribute: $ => seq(
      choice($.kw_sql, $.referenced_element, $.host_variable), '%', $._cursor_attribute_name,
    ),

    _cursor_attribute_name: $ => choice(
      $.kw_found,
      $.kw_notfound,
      $.kw_isopen,
      $.kw_rowcount,
      seq(
        choice($.kw_bulk_rowcount, $.kw_bulk_exceptions),
        optional(parens($.expression)),
        repeat(seq('.', $._name)),
      ),
    ),

    conditional_predicate: $ => prec.right(choice(
      $.kw_inserting,
      $.kw_deleting,
      seq($.kw_updating, optional(parens($.expression))),
    )),

    // References and calls ----------------------------------------------

    referenced_element: $ => prec.right(seq(
      choice(
        field('ref_name', $._name),
        seq(
          field('ref_name_parent', $._name),
          optional($.json_subscript),
          '.',
          repeat(seq(field('ref_name_parent', $._member_name), optional($.json_subscript), '.')),
          field('ref_name', $._member_name),
        ),
      ),
      optional(choice($.json_subscript, $.database_link)),
    )),

    // t.doc.items[0].name, t.doc.items[*]
    json_subscript: _ => token(seq('[', /[^\]\r\n]*/, ']')),

    // Columns and variables that are named like a function or a literal prefix: rank, new.sid
    _keyword_reference: $ => prec.right(-1, choice(
      field('ref_name', $._soft_keyword),
      field('ref_name', alias($._old_value, $.identifier)),
      seq(
        field('ref_name_parent', $._soft_keyword),
        '.',
        repeat(seq(field('ref_name_parent', $._member_name), '.')),
        field('ref_name', $._member_name),
      ),
    )),

    _soft_keyword: $ => prec(-1, choice(...[
      $.kw_new, $.kw_sql, $.kw_date, $.kw_timestamp, $.kw_interval, $.kw_extract, $.kw_trim, $.kw_count,
      $.kw_sum, $.kw_avg, $.kw_min, $.kw_max, $.kw_listagg, $.kw_collect, $.kw_row_number, $.kw_rank,
      $.kw_dense_rank,
    ].map(word => alias(word, $.identifier)))),

    database_link: $ => seq('@', $._dotted_name),

    ref_call: $ => prec.right(seq(
      $.referenced_element, $.parameter, optional($._member_chain), optional($._analytic_clauses),
    )),

    _member_chain: $ => repeat1(choice($.parameter, seq('.', $.referenced_element))),

    parameter: $ => parens(optional($._arguments)),
    _arguments: $ => seq(optional($._set_quantifier), commaSep1($.parameter_element)),
    _set_quantifier: $ => choice($.kw_distinct, $.kw_unique, $.kw_all),

    parameter_element: $ => choice(
      $.parameter_value,
      $._named_argument,
      seq($._index_choice, repeat(seq('|', $._index_choice)), '=>', $.parameter_value),
      $._iterator_association,
    ),

    _index_choice: $ => choice($.referenced_element, seq($._literal, optional(seq('..', $._literal)))),

    // FOR i IN 1 .. 3 INDEX i * 2 => i
    _iterator_association: $ => seq(
      $.kw_for,
      $.iterator,
      optional(choice($.kw_sequence, seq($.kw_index, $.expression))),
      '=>',
      $.parameter_value,
    ),

    _named_argument: $ => seq($.parameter_name, '=>', $.parameter_value),

    parameter_name: $ => prec(1, choice($._name, $._soft_keyword)),

    parameter_value: $ => choice(
      $.kw_asterisk,
      seq($.expression, optional($._argument_modifier)),
    ),

    _argument_modifier: $ => choice(
      $.conversion_error_clause,
      $.nulls_treatment_clause,
      seq($.kw_using, $._name),
      seq($.kw_as, $.datatype),
    ),

    // (self AS supertype).method(...)
    _object_cast: $ => prec.right(seq(parens($._cast_body), optional($._member_chain))),
    _treat: $ => prec.right(seq($.kw_treat, parens($._cast_body), optional($._member_chain))),
    _cast_body: $ => seq($.expression, $.kw_as, $.datatype),

    cast_expression: $ => prec.right(seq(
      $.kw_cast,
      parens(seq($._cast_body, optional($.conversion_error_clause), repeat(seq(',', $.expression)))),
      optional($._member_chain),
    )),

    conversion_error_clause: $ => seq(
      $.kw_default, $.expression, $.kw_on, $.kw_conversion, $.kw_error,
    ),

    multiset_expression: $ => seq($.kw_multiset, $.scalar_subquery),
    cursor_expression: $ => seq($.kw_cursor, $.scalar_subquery),

    aggregate_function_call: $ => prec.right(seq(
      choice(
        $.kw_count, $.kw_sum, $.kw_avg, $.kw_min, $.kw_max, $.kw_listagg, $.kw_collect, $.kw_xmlagg,
      ),
      $.aggregate_function_argument,
      optional($._member_chain),
      optional($._analytic_clauses),
    )),

    aggregate_function_argument: $ => parens(optional(seq(
      optional($._set_quantifier),
      choice($.kw_asterisk, $._expressions),
      optional($.listagg_overflow_clause),
      optional($.order_by_clause),
    ))),

    listagg_overflow_clause: $ => seq(
      $.kw_on,
      $.kw_overflow,
      choice(
        $.kw_error,
        seq(
          $.kw_truncate,
          optional($.expression),
          optional(seq($._with_or_without, $.kw_count)),
        ),
      ),
    ),

    window_function: $ => prec.right(seq(
      choice($.kw_row_number, $.kw_rank, $.kw_dense_rank),
      choice(seq('(', ')'), $._expressions_in_parens),
      $._analytic_clauses,
    )),

    _analytic_clauses: $ => repeat1(choice(
      $.within_group_clause,
      $.keep_clause,
      $.nulls_treatment_clause,
      $.filter_clause,
      $.over_clause,
    )),

    filter_clause: $ => seq($.kw_filter, parens($.where_clause)),

    within_group_clause: $ => seq($.kw_within, $.kw_group, parens($.order_by_clause)),

    keep_clause: $ => seq(
      $.kw_keep, parens(seq($.kw_dense_rank, choice($.kw_first, $.kw_last), $.order_by_clause)),
    ),

    nulls_treatment_clause: $ => seq(choice($.kw_ignore, $.kw_respect), $.kw_nulls),

    over_clause: $ => seq(
      $.kw_over,
      choice(field('window_name', $._name), seq('(', optional($._window_specification), ')')),
    ),

    _window_specification: $ => seq(
      choice(field('window_name', $._name), $._window_part),
      repeat($._window_part),
    ),
    _window_part: $ => choice($.partition_by_clause, $.order_by_clause, $.windowing_clause),

    partition_by_clause: $ => seq($.kw_partition, $.kw_by, $._expressions),

    windowing_clause: $ => seq(
      choice($.kw_rows, $.kw_range, $.kw_groups),
      choice(
        seq($.kw_between, $._window_bound, $.kw_and, $._window_bound),
        $._window_bound,
      ),
      optional(seq(
        $.kw_exclude,
        choice(seq($.kw_current, $.kw_row), $.kw_group, $.kw_ties, seq($.kw_no, $.kw_others)),
      )),
    ),

    _window_bound: $ => choice(
      seq($.kw_current, $.kw_row),
      seq(choice($.kw_unbounded, $.expression), choice($.kw_preceding, $.kw_following)),
    ),

    extract_expression: $ => prec.right(seq(
      $.kw_extract,
      parens(choice(seq($._datetime_field, $.kw_from, $.expression), $._expressions)),
      optional($._member_chain),
    )),

    _datetime_field: $ => choice(
      $.kw_year, $.kw_month, $.kw_day, $.kw_hour, $.kw_minute, $.kw_second,
      $.kw_timezone_hour, $.kw_timezone_minute, $.kw_timezone_region, $.kw_timezone_abbr,
    ),

    trim_expression: $ => seq($.kw_trim, parens($._trim_body)),

    _trim_body: $ => seq(
      optional(choice($.kw_leading, $.kw_trailing, $.kw_both)),
      choice(
        seq($.expression, optional(seq($.kw_from, $.expression))),
        seq($.kw_from, $.expression),
      ),
    ),

    // XML ---------------------------------------------------------------

    xml_function: $ => prec.right(seq($._xml_call, optional($._member_chain))),

    _xml_call: $ => choice(
      seq(
        choice($.kw_xmlelement, $.kw_xmlforest, $.kw_xmlattributes, $.kw_xmlpi),
        parens($._xml_items),
      ),
      seq(choice($.kw_xmlserialize, $.kw_xmlparse, $.kw_xmlcast), parens($._xml_conversion)),
      seq(choice($.kw_xmlquery, $.kw_xmlexists), parens($._xml_query)),
      seq($.kw_xmlroot, parens($._xml_root)),
    ),

    _xml_items: $ => commaSep1(seq(optional(choice($.kw_name, $.kw_evalname)), $.xml_passing_item)),

    _xml_conversion: $ => seq(
      optional(choice($.kw_document, $.kw_content)),
      $.expression,
      repeat($._xml_option),
    ),

    // AS type ENCODING 'UTF-8' VERSION '1.0' INDENT SIZE = 2 WELLFORMED ...
    _xml_option: $ => choice(
      seq($.kw_as, $.datatype),
      seq($._name, optional('='), optional(choice($.literal_string, $.number))),
    ),

    _xml_query: $ => seq(
      $.expression,
      optional($._xml_passing_clause),
      optional(seq($.kw_returning, $.kw_content)),
      optional(seq($.kw_null, $.kw_on, $.kw_empty)),
    ),

    _xml_root: $ => seq(
      $.expression,
      repeat1(seq(',', $._name, choice($._string, repeat1($._name)))), // VERSION '1.0', STANDALONE NO VALUE
    ),

    xml_passing_item: $ => seq(
      $.expression,
      optional(seq($.kw_as, choice($._name, seq($.kw_evalname, $.expression)))),
    ),

    _xml_passing_clause: $ => seq(
      $.kw_passing, optional(seq($.kw_by, $.kw_value)), commaSep1($.xml_passing_item),
    ),

    xmltable_expression: $ => seq($.kw_xmltable, parens($._xmltable_body)),

    _xmltable_body: $ => seq(
      optional(seq($.xmlnamespaces_clause, ',')),
      $._expressions,
      optional($._xml_passing_clause),
      optional(seq($.kw_returning, $.kw_sequence, $.kw_by, $.kw_ref)),
      optional(seq($.kw_columns, commaSep1($.xmltable_column))),
    ),

    xmlnamespaces_clause: $ => seq(
      $.kw_xmlnamespaces,
      listOf(choice(seq($._string, $.kw_as, $._name), seq($.kw_default, $._string))),
    ),

    xmltable_column: $ => seq(
      $._name,
      choice(
        seq($.kw_for, $.kw_ordinality),
        seq(optional($.datatype), repeat(choice(
          seq($.kw_by, choice($.kw_ref, $.kw_value)),
          seq($.kw_path, $._string),
          seq($.kw_default, $.expression),
        ))),
      ),
    ),

    // JSON --------------------------------------------------------------

    json_function: $ => prec.right(seq($._json_call, optional($._analytic_clauses))),

    _json_call: $ => choice(
      seq(choice($.kw_json_object, $.kw_json_objectagg), parens(optional($._json_object_body))),
      seq(
        choice($.kw_json_array, $.kw_json_arrayagg),
        parens(optional(choice($._json_array_body, seq($._query, optional($._json_query_options))))),
      ),
      seq(
        choice(
          $.kw_json_value, $.kw_json_query, $.kw_json_exists, $.kw_json_serialize,
          $.kw_json_mergepatch, $.kw_json_equal,
        ),
        parens($._json_query_body),
      ),
      seq($.kw_json_transform, parens(seq(
        $._json_item, ',',
        commaSep1(choice($.json_transform_operation, $._json_transform_target)),
        optional($._xml_passing_clause),
        repeat($._json_option),
      ))),
    ),

    _json_query_options: $ => seq($.kw_returning, $.datatype, repeat($._json_option)),

    // SET '$.a' = 1 IGNORE ON MISSING, KEEP '$.b', '$.c'
    json_transform_operation: $ => seq(field('operation', $._name), $._json_transform_target),
    _json_transform_target: $ => prec.right(seq(
      field('path', $._string),
      optional(choice(seq('=', $._json_item), seq($.kw_with, $._string))),
      repeat($.json_on_error_clause),
    )),

    _json_object_body: $ => seq(commaSep1($.json_entry), repeat($._json_option)),

    _json_array_body: $ => seq(
      commaSep1($._json_item), optional($.order_by_clause), repeat($._json_option),
    ),

    _json_query_body: $ => seq(
      $._json_item,
      optional(seq(',', $._json_item)),
      optional($._xml_passing_clause),
      repeat($._json_option),
    ),

    _json_item: $ => choice(
      seq($.expression, optional($._format_json)),
      $.json_object,
      $.json_array,
    ),

    // JSON {'name' : ename, 'range' : [min_sal, max_sal]}
    json_constructor: $ => seq(
      alias($._json_constructor, $.kw_json), choice($.json_object, $.json_array),
    ),
    json_object: $ => seq('{', optional($._json_object_body), '}'),
    json_array: $ => seq('[', optional(choice($._json_array_body, $._query)), ']'),

    json_entry: $ => choice(
      $.kw_asterisk,
      seq($.referenced_element, $.qualified_asterisk),
      seq(
        optional($.kw_key), $.expression, optional(seq(choice($.kw_value, ':'), $._json_item)),
      ),
      seq(optional($.kw_key), alias($._json_key, $.expression), $.kw_is, $._json_item),
    ),

    // 'name' IS ename: not a condition
    _json_key: $ => prec(1, choice($._string, $.referenced_element)),

    _format_json: $ => seq($.kw_format, $.kw_json),

    _json_option: $ => choice(
      $.json_on_error_clause,
      seq($.kw_returning, $.datatype, optional($._format_json)),
      $.kw_pretty,
      $.kw_ascii,
      $.kw_ordered,
      $.kw_truncate,
      $.kw_strict,
      seq($._with_or_without, $.kw_unique, $.kw_keys),
      $._json_wrapper,
    ),

    _json_wrapper: $ => seq(
      $._with_or_without, optional($.kw_conditional), optional($.kw_array), $.kw_wrapper,
    ),

    json_on_error_clause: $ => seq(
      choice(
        $.kw_error, $.kw_null, $.kw_absent, $.kw_true, $.kw_false,
        $.kw_ignore, $.kw_create, $.kw_replace, $.kw_remove,
        seq($.kw_empty, optional(choice($.kw_array, $.kw_object))),
        seq($.kw_default, $.expression),
      ),
      $.kw_on,
      choice(
        $.kw_error, $.kw_empty, $.kw_null, $.kw_missing, $.kw_existing,
        seq($.kw_mismatch, optional(listOf($._json_mismatch))),
      ),
    ),

    _json_mismatch: $ => choice(
      seq(choice($.kw_missing, $.kw_extra), $.kw_data), seq($.kw_type, $.kw_error),
    ),

    json_table_expression: $ => seq($.kw_json_table, parens($._json_table_body)),

    _json_table_body: $ => seq(
      $._json_item,
      optional(seq(',', $.expression)),
      repeat($.json_on_error_clause),
      optional($._json_columns),
    ),

    _json_columns: $ => seq($.kw_columns, listOf($.json_table_column)),

    json_table_column: $ => choice(
      seq($._name, $.kw_for, $.kw_ordinality),
      seq($._name, repeat($._json_column_option)),
      seq($.kw_nested, optional($.kw_path), $._json_path, $._json_columns),
    ),

    _json_column_option: $ => choice(
      $.datatype,
      $._format_json,
      seq(choice($.kw_allow, $.kw_disallow), $.kw_scalars),
      $._json_wrapper,
      $.kw_exists,
      seq($.kw_path, $._json_path),
      $.json_on_error_clause,
    ),
    _json_path: $ => choice($._string, $.referenced_element), // '$.items[*]' or items[*]

    // ------------------------------------------------------------------
    // DDL
    // ------------------------------------------------------------------

    _ddl_statement: $ => choice(
      $.create_type,
      $.create_view,
      $.create_duality_view,
      $.create_materialized_view,
      $.create_materialized_view_log,
      $.create_table,
      $.create_index,
      $.create_sequence,
      $.create_synonym,
      $.create_library,
      $.create_directory,
      $.alter_table,
      $.alter_sequence,
      $.alter_type,
      $.alter_trigger,
      $.alter_package,
      $.alter_procedure,
      $.alter_function,
      $.alter_library,
      $.drop_table,
      $.drop_view,
      $.drop_index,
      $.drop_sequence,
      $.drop_synonym,
      $.drop_type,
      $.drop_type_body,
      $.drop_trigger,
      $.drop_package,
      $.drop_procedure,
      $.drop_function,
      $.drop_library,
      $.comment_statement,
      $.grant_statement,
      $.revoke_statement,
      $.truncate_statement,
      $.rename_statement,
      $.explain_plan_statement,
      $.other_ddl_statement,
    ),

    create_view: $ => seq(
      $.create_obj,
      optional($._view_options),
      $.kw_view,
      $._view_name,
      optional(choice($._view_columns, $._object_view)),
      repeat(choice(
        $.default_collation_clause,
        seq($.kw_bequeath, choice($.kw_current_user, $.kw_definer)),
      )),
      $._is_as,
      $._query,
      optional($.with_read_only_clause),
    ),

    _view_options: $ => repeat1(choice(
      $.kw_force, $.kw_noforce, seq($.kw_no, $.kw_force), $._edition_clause, $.kw_editioning,
    )),

    _view_columns: $ => listOf(choice(
      seq(field('column_name', $._name), repeat(choice($.column_constraint, $._constraint_state))),
      $.table_constraint,
    )),

    _object_view: $ => seq(
      $.kw_of,
      $.referenced_element,
      choice(
        seq($.kw_under, $.referenced_element),
        seq(
          $.kw_with, $.kw_object, choice($.kw_identifier, $.kw_id, $.kw_oid),
          choice($.kw_default, parens($._expressions)),
        ),
      ),
    ),

    // The body is SQL or GraphQL, with tags such as WITH INSERT or @insert.
    create_duality_view: $ => seq(
      $.create_obj,
      optional($._view_options),
      $.kw_json,
      optional($.kw_relational),
      $.kw_duality,
      $.kw_view,
      $._view_name,
      optional($._ddl_options),
      $.kw_as,
      alias(repeat1($._duality_token), $.ddl_options),
    ),
    _duality_token: $ => choice($._ddl_token, '@', '||', seq(optional(':'), $._duality_group)),
    _duality_group: $ => choice(
      seq('{', repeat($._duality_token), '}'), seq('[', repeat($._duality_token), ']'),
    ),

    create_materialized_view_log: $ => seq(
      $.create_obj, $.kw_materialized, $.kw_view, $.kw_log, $.kw_on, $.referenced_element,
      optional($._ddl_options),
    ),

    create_materialized_view: $ => seq(
      $.create_obj, $.kw_materialized, $.kw_view, $._view_name, optional($._ddl_options), $.kw_as, $._query,
    ),

    create_table: $ => seq(
      $.create_obj,
      repeat(choice($.kw_global, $.kw_private, $.kw_temporary, $.kw_immutable, $.kw_blockchain)),
      $.kw_table,
      $._table_name,
      optional(seq($.kw_of, $.referenced_element)),
      optional(listOf($.table_element)),
      optional($.table_properties),
      optional(seq($.kw_as, $._query)),
    ),

    table_element: $ => choice($.table_column_definition, $.table_constraint),

    table_column_definition: $ => prec.right(1, seq(
      field('column_name', $._name), optional($.datatype), repeat($._column_property),
    )),

    _column_property: $ => choice(
      $.column_default,
      $.column_constraint,
      $._constraint_state,
      $.generated_column,
      $.identity_column,
      $.kw_visible,
      $.kw_invisible,
      $.kw_sort,
      seq($.kw_collate, $._name),
      seq($.kw_domain, $.referenced_element),
      prec.right(seq(
        $.kw_encrypt,
        optional(seq($.kw_using, $._string)),
        optional(seq(optional($.kw_no), $.kw_salt)),
      )),
    ),

    // DEFAULT 0 NOT NULL: the NOT starts a constraint
    column_default: $ => seq(
      $.kw_default, optional(seq($.kw_on, $.kw_null)), alias($._default_value, $.expression),
    ),
    _default_value: $ => prec(PREC.column_default, $._expression),

    generated_column: $ => seq(
      optional(seq($.kw_generated, $.kw_always)), $.kw_as, parens($.expression), optional($.kw_virtual),
    ),

    identity_column: $ => seq(
      $.kw_generated,
      choice($.kw_always, seq($.kw_by, $.kw_default, optional(seq($.kw_on, $.kw_null)))),
      $.kw_as,
      $.kw_identity,
      optional(parens(repeat($._sequence_option))),
    ),

    column_constraint: $ => seq(
      optional($._constraint_name),
      choice(
        alias($.kw_null, $.constraint_null),
        alias($._not_null, $.constraint_not_null),
        alias($.kw_unique, $.constraint_unique),
        $.constraint_primary_key,
        $.constraint_check,
        $.constraint_references,
      ),
    ),

    _constraint_name: $ => seq($.kw_constraint, field('constraint_name', $._name)),

    constraint_primary_key: $ => seq($.kw_primary, $.kw_key),
    constraint_check: $ => seq($.kw_check, parens($.expression)),
    constraint_references: $ => seq(
      $.kw_references, $.referenced_element, optional($._name_list), optional($._on_delete),
    ),

    _on_delete: $ => seq($.kw_on, $.kw_delete, choice($.kw_cascade, seq($.kw_set, $.kw_null))),

    _constraint_state: $ => choice(
      $.kw_enable,
      $.kw_disable,
      prec.right(seq(
        $.kw_validate, optional(choice($._string, seq($.kw_using, choice($._string, $._using_index)))),
      )),
      $.kw_novalidate,
      $.kw_rely,
      seq(optional($.kw_not), $.kw_deferrable),
      seq($.kw_initially, choice($.kw_immediate, $.kw_deferred)),
      seq($.kw_using, $._using_index),
    ),
    _using_index: $ => prec.right(seq(
      $.kw_index, optional(alias($._index_options, $.ddl_options)),
    )),

    _index_options: $ => prec.right(repeat1($._ddl_value)),

    table_constraint: $ => seq(
      choice(
        $.table_constraint_primary_key,
        $.table_constraint_unique,
        $.table_constraint_foreign_key,
        $.table_constraint_check,
      ),
      repeat($._constraint_state),
    ),

    _column_names: $ => listOf(field('column_name', $._name)),

    table_constraint_primary_key: $ => seq(
      optional($._constraint_name), $.kw_primary, $.kw_key, $._column_names,
    ),
    table_constraint_unique: $ => seq(optional($._constraint_name), $.kw_unique, $._column_names),
    table_constraint_foreign_key: $ => seq(
      optional($._constraint_name),
      $.kw_foreign,
      $.kw_key,
      $._column_names,
      $.kw_references,
      field('referenced_table', $.referenced_element),
      optional(listOf(field('referenced_column', $._name))),
      optional($._on_delete),
    ),
    table_constraint_check: $ => seq(optional($._constraint_name), $.kw_check, parens($.expression)),

    table_properties: $ => repeat1(choice(
      $.table_tablespace,
      $.table_logging,
      seq(
        $.kw_on, $.kw_commit,
        choice($.kw_delete, $.kw_preserve, $.kw_drop), choice($.kw_rows, $.kw_definition),
      ),
      seq($._dotted_name, repeat(choice(
        $._number, $.byte_size, $._string, ',', '=', $._store_as, $._ddl_group,
      ))),
    )),

    table_tablespace: $ => seq($.kw_tablespace, field('tablespace_name', $._name)),
    table_logging: $ => choice($.kw_logging, $.kw_nologging),

    create_index: $ => seq(
      $.create_obj,
      optional(choice($.kw_unique, $.kw_bitmap, $.kw_multivalue)),
      $.kw_index,
      optional($.if_not_exists),
      field('index_name', $.referenced_element),
      $.kw_on,
      choice(
        seq($.kw_cluster, $.referenced_element),
        seq(
          field('table_name', $.referenced_element),
          optional(field('alias', $._name)),
          listOf($.order_by_clause_element),
        ),
      ),
      optional($._ddl_options),
    ),

    create_sequence: $ => seq(
      $.create_obj,
      $.kw_sequence,
      optional($.if_not_exists),
      $.referenced_element,
      repeat($._sequence_option),
    ),

    _sequence_option: $ => choice(
      seq($.kw_start, $.kw_with, $._signed_number),
      seq($.kw_increment, $.kw_by, $._signed_number),
      seq(choice($.kw_maxvalue, $.kw_minvalue, $.kw_cache), $._signed_number),
      $.kw_nomaxvalue,
      $.kw_nominvalue,
      $.kw_cycle,
      $.kw_nocycle,
      $.kw_nocache,
      $.kw_order,
      $.kw_noorder,
      $.kw_restart,
      $.kw_keep,
      $.kw_nokeep,
      seq($.kw_scale, optional(choice($.kw_extend, $.kw_noextend))),
      $.kw_noscale,
      $.kw_session,
      $.kw_global,
    ),

    create_synonym: $ => seq(
      $.create_obj,
      optional($._edition_clause),
      optional($.kw_public),
      $.kw_synonym,
      field('synonym_name', $.referenced_element),
      $.kw_for,
      $.referenced_element,
    ),

    create_library: $ => seq(
      $._create_unit,
      $.kw_library,
      $._library_name,
      $._is_as,
      $._string,
      optional(seq($.kw_agent, $._string)),
      optional(seq($.kw_credential, $.referenced_element)),
    ),

    create_directory: $ => seq(
      $.create_obj,
      $.kw_directory,
      optional($.if_not_exists),
      field('directory_name', $._name),
      $.kw_as,
      $._string,
    ),

    alter_table: $ => seq(
      $.kw_alter,
      $.kw_table,
      $.referenced_element,
      optional($._alter_table_action),
      optional($._ddl_options),
    ),

    _alter_table_action: $ => choice(
      seq(choice($.kw_add, $.kw_modify), choice(listOf($.table_element), $.table_element)),
      seq(choice($.kw_add, $.kw_modify), choice($.kw_partition, $.kw_subpartition)),
      seq($.kw_drop, optional(choice( // DROP PARTITION p: the rest is in the options
        seq($.kw_column, $._name),
        $._column_names,
        seq($.kw_constraint, $._name),
        seq($.kw_primary, $.kw_key),
        seq($.kw_unique, $._column_names),
      ))),
      seq($.kw_modify, $.kw_constraint, $._name, repeat1($._constraint_state)),
      seq($.kw_rename, choice(
        seq(choice($.kw_column, $.kw_constraint), $._name, $.kw_to, $._name),
        seq($.kw_to, $._name),
      )),
    ),

    alter_sequence: $ => seq(
      $.kw_alter, $.kw_sequence, $.referenced_element, repeat1($._sequence_option),
    ),

    alter_type: $ => seq(
      $.kw_alter,
      $.kw_type,
      $._type_name,
      choice(
        $._compile_clause,
        $._edition_clause,
        $.kw_reset,
        seq(optional($.kw_not), choice($.kw_instantiable, $.kw_final)),
        seq($.kw_replace, repeat($._unit_property), $.kw_as, $.kw_object, $._object_attributes),
        commaSep1($._alter_type_action),
      ),
      optional($.dependent_handling_clause),
    ),

    _alter_type_action: $ => choice(
      $.alter_method_spec_element,
      $.alter_attribute_definition_add_modify,
      $.alter_attribute_definition_drop,
      seq($.kw_modify, $.kw_limit, $.number),
      seq($.kw_modify, $.kw_element, $.kw_type, $.datatype),
    ),

    alter_method_spec_element: $ => seq(
      choice($.kw_add, $.kw_drop),
      choice(
        $.element_spec_map_order_function_spec,
        $.element_spec_subprogram_spec,
        $.element_spec_constructor_spec,
      ),
    ),

    alter_attribute_definition_add_modify: $ => seq(
      choice($.kw_add, $.kw_modify), $.kw_attribute, $.alter_attribute_definition_attribute_datatype,
    ),

    alter_attribute_definition_drop: $ => seq(
      $.kw_drop, $.kw_attribute, $.alter_attribute_definition_attribute,
    ),

    alter_attribute_definition_attribute: $ => choice($._name, $._name_list),

    alter_attribute_definition_attribute_datatype: $ => choice(
      $.alter_attribute_definition_attribute_datatype_element,
      listOf($.alter_attribute_definition_attribute_datatype_element),
    ),

    alter_attribute_definition_attribute_datatype_element: $ => seq($._name, $.datatype),

    dependent_handling_clause: $ => choice(
      $.kw_invalidate,
      seq(
        $.kw_cascade,
        optional(choice(
          seq($.kw_convert, $.kw_to, $.kw_substitutable),
          seq(optional($.kw_not), $.kw_including, $.kw_table, $.kw_data),
        )),
        optional(seq(optional($.kw_force), $.exceptions_clause)),
      ),
    ),

    exceptions_clause: $ => seq($.kw_exceptions, $.kw_into, $.referenced_element),

    alter_trigger: $ => seq(
      $.kw_alter,
      $.kw_trigger,
      $._trigger_name,
      choice(
        $._compile_clause,
        $._edition_clause,
        $.kw_enable,
        $.kw_disable,
        seq($.kw_rename, $.kw_to, $._name),
      ),
    ),

    alter_package: $ => seq($.kw_alter, $.kw_package, $._alter_unit),
    alter_procedure: $ => seq($.kw_alter, $.kw_procedure, $._alter_unit),
    alter_function: $ => seq($.kw_alter, $.kw_function, $._alter_unit),
    alter_library: $ => seq($.kw_alter, $.kw_library, $._alter_unit),

    _alter_unit: $ => seq(
      optional($._schema), field('obj_name', $._name), choice($._compile_clause, $._edition_clause),
    ),

    _compile_clause: $ => seq(
      $.kw_compile,
      optional($.kw_debug),
      optional(choice($.kw_package, $.kw_specification, $.kw_body)),
      repeat($.compiler_parameter_clause),
      optional($.reuse_settings),
    ),

    compiler_parameter_clause: $ => seq(
      field('compile_parameter_name', $._name),
      '=',
      field('compile_parameter_value', choice($._literal, $._name)),
    ),

    reuse_settings: $ => seq($.kw_reuse, $.kw_settings),

    drop_table: $ => seq(
      $.kw_drop, $.kw_table, $._dropped_object,
      optional(seq($.kw_cascade, $.kw_constraints)), optional($.kw_purge),
    ),
    drop_view: $ => seq(
      $.kw_drop, optional($.kw_materialized), $.kw_view, $._dropped_object,
      optional(seq($.kw_cascade, $.kw_constraints)),
    ),
    drop_index: $ => seq($.kw_drop, $.kw_index, $._dropped_object, optional($.kw_force)),
    drop_sequence: $ => seq($.kw_drop, $.kw_sequence, $._dropped_object),
    drop_synonym: $ => seq(
      $.kw_drop, optional($.kw_public), $.kw_synonym, $._dropped_object, optional($.kw_force),
    ),
    drop_type: $ => seq(
      $.kw_drop, $.kw_type, $._dropped_object, optional(choice($.kw_force, $.kw_validate)),
    ),
    drop_type_body: $ => seq($.kw_drop, $.kw_type, $.kw_body, $._dropped_object),
    drop_trigger: $ => seq($.kw_drop, $.kw_trigger, $._dropped_object),
    drop_package: $ => seq($.kw_drop, $.kw_package, optional($.kw_body), $._dropped_object),
    drop_procedure: $ => seq($.kw_drop, $.kw_procedure, $._dropped_object),
    drop_function: $ => seq($.kw_drop, $.kw_function, $._dropped_object),
    drop_library: $ => seq($.kw_drop, $.kw_library, $._dropped_object),

    _dropped_object: $ => seq(optional($.if_exists), $.referenced_element),

    comment_statement: $ => seq(
      $.kw_comment,
      $.kw_on,
      choice($.kw_table, $.kw_column, seq(optional($.kw_materialized), $.kw_view), $._name),
      $.referenced_element,
      $.kw_is,
      $._string,
    ),

    grant_statement: $ => seq(
      $.kw_grant,
      commaSep1($.privilege),
      optional($._privilege_target),
      $.kw_to,
      $._names,
      optional(seq($.kw_identified, $.kw_by, $._names)),
      repeat(seq($.kw_with, $._name, $.kw_option)),
    ),

    revoke_statement: $ => seq(
      $.kw_revoke,
      commaSep1($.privilege),
      optional($._privilege_target),
      $.kw_from,
      $._names,
      optional(choice($.kw_force, seq($.kw_cascade, $.kw_constraints))),
    ),

    privilege: $ => seq(repeat1($._member_name), optional($._name_list)),
    _privilege_target: $ => seq($.kw_on, optional($.kw_directory), $.referenced_element),

    truncate_statement: $ => seq(
      $.kw_truncate, choice($.kw_table, $.kw_cluster), $.referenced_element, optional($._ddl_options),
    ),

    rename_statement: $ => seq($.kw_rename, $._name, $.kw_to, $._name),

    explain_plan_statement: $ => seq(
      $.kw_explain,
      $.kw_plan,
      optional(seq($.kw_set, $.kw_statement_id, '=', $._string)),
      optional(seq($.kw_into, $.referenced_element)),
      $.kw_for,
      $._sql_statement,
    ),

    other_ddl_statement: $ => seq(
      choice(
        seq($.create_obj, optional($.kw_public)),
        $.kw_alter, $.kw_drop, $.kw_analyze, $.kw_audit, $.kw_noaudit, $.kw_purge, $.kw_flashback,
        $.kw_administer, $.kw_associate, $.kw_disassociate,
      ),
      $._ddl_words,
      optional(seq($.kw_as, $._ddl_words)), // CREATE DOMAIN d AS NUMBER
    ),

    // Storage, partitioning and other physical options are kept as a flat run of tokens.
    _ddl_options: $ => alias($._ddl_token_run, $.ddl_options),
    _ddl_words: $ => alias(repeat1($._ddl_token), $.ddl_options),
    _ddl_token_run: $ => seq($._dotted_name, repeat($._ddl_token)),
    _ddl_name: $ => prec.right(seq($._member_name, repeat(seq('.', $._member_name)))),

    _store_as: $ => seq($.kw_store, choice($.kw_as, $._ddl_value)),

    _ddl_token: $ => choice(
      $._ddl_value,
      $._store_as,
      seq('=', $._ddl_value),
      seq(':', $._ddl_value),
      ',', '%', '-', '+', $.kw_asterisk, '<', '>',
    ),

    _ddl_value: $ => choice($._ddl_name, $._number, $.byte_size, $._string, $._ddl_group),
    byte_size: _ => /\d+[kKmMgGtTpPeE]/,

    _ddl_group: $ => parens(repeat(choice(
      $._ddl_token, seq(optional(':'), choice('[', '{')), ']', '}', '/', '||', '|', '?', '^', '!',
    ))),

    // ------------------------------------------------------------------
    // Lexical elements
    // ------------------------------------------------------------------

    // Must stand before `identifier`: of two patterns with a match of the same length the first one wins.
    ...Object.fromEntries(KEYWORDS.map(word => [`kw_${word}`, _ => keyword(word)])),
    kw_refcursor: _ => /[sS][yY][sS]_[rR][eE][fF][cC][uU][rR][sS][oO][rR]/,

    _name: $ => choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
      $.substitution_variable,
    ),

    _member_name: $ => reserved('none', choice(
      $.identifier,
      alias($._quoted_identifier, $.identifier),
      $.substitution_variable,
    )),

    _names: $ => commaSep1($._name),
    _name_list: $ => parens($._names),
    _dotted_name: $ => prec.right(seq($._name, repeat(seq('.', $._member_name)))),

    identifier: _ => /[_\p{L}][\p{L}\p{N}_$#]*/u,
    _quoted_identifier: _ => /"[^"]*"/,
    // SQL*Plus: &name, &&name, &1, &prefix.name; Liquibase and Flyway: ${name}
    substitution_variable: _ => token(choice(
      /(&&?[\p{L}\p{N}_$#]+(\.[\p{L}\p{N}_$#]*)?)+/u,
      /\$\{[^{}\s]+\}/,
    )),

    _literal: $ => choice(
      $._number,
      $._string,
      $.kw_true,
      $.kw_false,
      $.kw_null,
      $.datetime_literal,
      $.interval_literal,
    ),

    datetime_literal: $ => seq(choice($.kw_date, $.kw_timestamp), $._string),

    interval_literal: $ => prec.right(seq(
      $.kw_interval, $._string, $._interval_field, optional(seq($.kw_to, $._interval_field)),
    )),
    _interval_field: $ => prec.right(seq($._datetime_field, optional($._type_size))),

    _string: $ => choice($.literal_string, alias($._quoted_string, $.literal_string)),

    literal_string: _ => /'([^']|'')*'/,

    number: _ => /\d+/,
    float: _ => token(choice(
      /\d*\.\d+([eE][+-]?\d+)?[fFdD]?/,
      /\d+\.([eE][+-]?\d+[fFdD]?|[fFdD])/,
      /\d+[eE][+-]?\d+[fFdD]?/,
      /\d+[fFdD]/,
    )),

    placeholder: $ => prec.right(seq($.host_variable, optional($.indicator_variable))),
    host_variable: $ => choice(seq(':', choice($.identifier, $.number)), /\?\d*/), // :name, :1, ?, ?1
    indicator_variable: $ => seq(':', $.identifier),

    // :new.col, and :n.col after REFERENCING NEW AS n
    correlation_variable: $ => prec.right(seq(
      ':',
      choice(
        seq(choice($.kw_new, $.kw_old, $.kw_parent), repeat(seq('.', field('field_name', $._name)))),
        seq($.identifier, repeat1(seq('.', field('field_name', $._name)))),
      ),
    )),

    kw_asterisk: _ => '*',
    qualified_asterisk: _ => token('.*'),
    outer_join_marker: _ => token(/\(\s*\+\s*\)/),
    kw_datatype_type: _ => token(/%\s*[tT][yY][pP][eE]/),
    kw_datatype_rowtype: _ => token(/%\s*[rR][oO][wW][tT][yY][pP][eE]/),
    inquiry_directive: _ => token(/\$\$[\p{L}][\p{L}\p{N}_$#]*/u),

    comment_sl: _ => token(seq('--', /[^\r\n]*/)),
    comment_ml: _ => token(seq('/*', /[^*]*\*+([^/*][^*]*\*+)*/, '/')),
    conditional_compilation: _ => token(choice(
      /\$[iI][fF]([^$]|\$\$)*\$[tT][hH][eE][nN]/,
      /\$[eE][lL][sS][iI][fF]([^$]|\$\$)*\$[tT][hH][eE][nN]/,
      /\$[eE][lL][sS][eE]/,
      /\$[eE][nN][dD]/,
      /\$[eE][rR][rR][oO][rR]([^$]|\$\$)*\$[eE][nN][dD]/,
    )),
  },
});
