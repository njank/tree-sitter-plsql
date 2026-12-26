; Literals

(literal_string) @string
[(number) (float) (byte_size)] @number
[(kw_true) (kw_false)] @boolean
(kw_null) @constant.builtin

; Comments, conditional compilation and SQL*Plus

[(comment_sl) (comment_ml)] @comment
[(conditional_compilation) (sqlplus_command)] @keyword.directive
(wrapped_source) @string.special

; Names

(create_package package_name: (_) @module)
(create_package_body package_name: (_) @module)

(create_type (plsql_type_source type_name: (_) @type))
(create_type_body type_name: (_) @type)
(type_definition_record type_rec_name: (_) @type)
(type_definition_collection type_collection_name: (_) @type)
(type_definition_ref_cursor ref_cursor_name: (_) @type)
(type_definition_sub subtype_name: (_) @type)
(datatype (referenced_element ref_name: (_) @type))

(create_procedure prc_name: (_) @function)
(create_function fnc_name: (_) @function)
(create_trigger trigger_name: (_) @function)
(procedure_declaration prc_name: (_) @function)
(procedure_definition prc_name: (_) @function)
(function_declaration fnc_name: (_) @function)
(function_definition fnc_name: (_) @function)
(element_spec_procedure_spec prc_name: (_) @function)
(element_spec_function_spec fnc_name: (_) @function)
(element_spec_constructor_spec name: (_) @constructor)
(constructor_definition_in_body name: (_) @constructor)

(ref_call . (referenced_element ref_name: (identifier) @function.call))
(new_expression [
  (referenced_element ref_name: (identifier) @constructor)
  (ref_call . (referenced_element ref_name: (identifier) @constructor))
])

; RETURNING NEW sal is a column
(_ (kw_returning) (expression (new_expression (referenced_element ref_name: (identifier) @variable))))

(parameter_declaration_element name: (identifier) @variable.parameter)
(cursor_declaration_parameter name: (_) @variable.parameter)
(parameter_name (_) @variable.parameter)
(item_declaration name: (_) @constant (kw_constant))
(field_definition name: (_) @property)
(correlation_variable field_name: (_) @property)

(label name: (_) @label)
(_ label: (_) @label)
(_ end_label: (_) @label)

(kw_self) @variable.builtin
(correlation_variable [(kw_new) (kw_old) (kw_parent)] @variable.builtin)
[(host_variable) (indicator_variable) (substitution_variable)] @variable.special
(inquiry_directive) @constant.macro

((identifier) @function.builtin
  (#match? @function.builtin "^([sS][qQ][lL][cC][oO][dD][eE]|[sS][qQ][lL][eE][rR][rR][mM]|[sS][yY][sS][dD][aA][tT][eE]|[sS][yY][sS][tT][iI][mM][eE][sS][tT][aA][mM][pP]|[rR][oO][wW][nN][uU][mM]|[lL][eE][vV][eE][lL])$"))

; Keywords

(new_expression (kw_new) @keyword)
(old_expression (kw_old) @keyword)
(bulk_collect_into (kw_collect) @keyword)
(aggregate_function_call (kw_collect) @function.builtin)
(create_duality_view (ddl_options (identifier) @keyword)
  (#match? @keyword "^([sS][eE][lL][eE][cC][tT]|[fF][rR][oO][mM]|[wW][hH][eE][rR][eE]|[wW][iI][tT][hH]|[iI][nN][sS][eE][rR][tT]|[uU][pP][dD][aA][tT][eE]|[dD][eE][lL][eE][tT][eE]|[cC][hH][eE][cC][kK]|[eE][tT][aA][gG]|[nN][oO][iI][nN][sS][eE][rR][tT]|[nN][oO][uU][pP][dD][aA][tT][eE]|[nN][oO][dD][eE][lL][eE][tT][eE]|[nN][oO][cC][hH][eE][cC][kK]|[uU][nN][nN][eE][sS][tT]|[aA][sS]|[fF][lL][eE][xX]|[cC][oO][lL][uU][mM][nN]|[hH][iI][dD][dD][eE][nN]|[gG][eE][nN][eE][rR][aA][tT][eE][dD]|[aA][lL][wW][aA][yY][sS]|[pP][aA][tT][hH]|[jJ][sS][oO][nN]|[aA][nN][dD]|[oO][rR]|[nN][oO][tT])$"))
(create_trigger [(kw_new) (kw_old) (kw_parent)] @keyword)

[
  (kw_and) (kw_between) (kw_connect_by_root) (kw_exists) (kw_in) (kw_is) (kw_like) (kw_like2)
  (kw_like4) (kw_likec) (kw_member) (kw_mod) (kw_multiset) (kw_not) (kw_or) (kw_overlaps)
  (kw_prior) (kw_submultiset)
] @keyword.operator

[
  (kw_bfile) (kw_binary_double) (kw_binary_float) (kw_binary_integer) (kw_blob) (kw_boolean)
  (kw_char) (kw_character) (kw_clob) (kw_date) (kw_datatype_rowtype) (kw_datatype_type) (kw_dec)
  (kw_decimal) (kw_double) (kw_float) (kw_int) (kw_integer) (kw_interval) (kw_json)
  (kw_json_array_t) (kw_json_element_t) (kw_json_key_list) (kw_json_object_t) (kw_json_scalar_t)
  (kw_long) (kw_national) (kw_nchar) (kw_nclob) (kw_number) (kw_numeric) (kw_nvarchar2)
  (kw_pls_integer) (kw_precision) (kw_raw) (kw_real) (kw_refcursor) (kw_rowid) (kw_sdo_geometry)
  (kw_sdo_georaster) (kw_sdo_topo_geometry) (kw_simple_double) (kw_simple_float)
  (kw_simple_integer) (kw_smallint) (kw_string) (kw_timestamp) (kw_uritype) (kw_urowid)
  (kw_varchar) (kw_varchar2) (kw_varying) (kw_vector) (kw_xmltype)
] @type.builtin

[
  (kw_avg) (kw_cast) (kw_count) (kw_dense_rank) (kw_extract) (kw_json_array) (kw_json_arrayagg)
  (kw_json_equal) (kw_json_exists) (kw_json_mergepatch) (kw_json_object) (kw_json_objectagg)
  (kw_json_query) (kw_json_serialize) (kw_json_transform) (kw_json_value) (kw_listagg) (kw_max)
  (kw_min) (kw_raise_application_error) (kw_rank) (kw_row_number) (kw_sum) (kw_treat) (kw_trim)
  (kw_xmlagg) (kw_xmlattributes) (kw_xmlcast) (kw_xmlelement) (kw_xmlexists) (kw_xmlforest)
  (kw_xmlparse) (kw_xmlpi) (kw_xmlquery) (kw_xmlroot) (kw_xmlserialize)
] @function.builtin

[
  (kw_a) (kw_absent) (kw_accessible) (kw_add) (kw_administer) (kw_after) (kw_agent) (kw_aggregate)
  (kw_all) (kw_allow) (kw_alter) (kw_always) (kw_analytic) (kw_analyze) (kw_any) (kw_apply)
  (kw_array) (kw_as) (kw_asc) (kw_ascii) (kw_associate) (kw_at) (kw_attribute) (kw_audit)
  (kw_authid) (kw_autonomous_transaction) (kw_batch) (kw_before) (kw_begin) (kw_bequeath)
  (kw_bitmap) (kw_block) (kw_blockchain) (kw_body) (kw_both) (kw_breadth) (kw_bson) (kw_bulk)
  (kw_bulk_exceptions) (kw_bulk_rowcount) (kw_by) (kw_byte) (kw_c) (kw_cache) (kw_call)
  (kw_cascade) (kw_case) (kw_charset) (kw_charsetform) (kw_charsetid) (kw_check) (kw_clone)
  (kw_close) (kw_cluster) (kw_collate) (kw_collation) (kw_column) (kw_columns) (kw_comment)
  (kw_commit) (kw_committed) (kw_compile) (kw_compound) (kw_conditional) (kw_connect)
  (kw_constant) (kw_constraint) (kw_constraints) (kw_constructor) (kw_container) (kw_containers)
  (kw_content) (kw_context) (kw_continue) (kw_conversion) (kw_convert) (kw_create) (kw_credential)
  (kw_cross) (kw_crossedition) (kw_current) (kw_current_user) (kw_cursor) (kw_cycle) (kw_data)
  (kw_database) (kw_day) (kw_db_role_change) (kw_ddl) (kw_debug) (kw_declare) (kw_default)
  (kw_deferrable) (kw_deferred) (kw_definer) (kw_definition) (kw_delete) (kw_deleting) (kw_depth)
  (kw_desc) (kw_deterministic) (kw_directory) (kw_disable) (kw_disallow) (kw_disassociate)
  (kw_distinct) (kw_document) (kw_domain) (kw_drop) (kw_duality) (kw_duration) (kw_each)
  (kw_editionable) (kw_editioning) (kw_element) (kw_else) (kw_elsif) (kw_empty) (kw_enable)
  (kw_encrypt) (kw_end) (kw_env) (kw_error) (kw_errors) (kw_escape) (kw_evalname) (kw_except)
  (kw_exception) (kw_exception_init) (kw_exceptions) (kw_exclude) (kw_exec) (kw_execute)
  (kw_existing) (kw_exit) (kw_explain) (kw_extend) (kw_extended) (kw_external) (kw_extra)
  (kw_fetch) (kw_filter) (kw_final) (kw_first) (kw_flashback) (kw_following) (kw_follows) (kw_for)
  (kw_forall) (kw_force) (kw_foreign) (kw_forever) (kw_format) (kw_forward) (kw_found) (kw_from)
  (kw_full) (kw_function) (kw_generated) (kw_global) (kw_goto) (kw_grant) (kw_graph_table)
  (kw_group) (kw_grouping) (kw_groups) (kw_hash) (kw_having) (kw_hierarchies) (kw_hour) (kw_id)
  (kw_identified) (kw_identifier) (kw_identity) (kw_if) (kw_ignore) (kw_immediate) (kw_immutable)
  (kw_include) (kw_including) (kw_increment) (kw_index) (kw_indicator) (kw_indices) (kw_infinite)
  (kw_initially) (kw_inline) (kw_inner) (kw_insert) (kw_inserting) (kw_instantiable) (kw_instead)
  (kw_intersect) (kw_into) (kw_invalidate) (kw_invisible) (kw_isolation) (kw_isopen) (kw_java)
  (kw_join) (kw_json_table) (kw_keep) (kw_key) (kw_keys) (kw_language) (kw_last) (kw_lateral)
  (kw_lax) (kw_leading) (kw_left) (kw_length) (kw_level) (kw_library) (kw_limit) (kw_local)
  (kw_lock) (kw_locked) (kw_log) (kw_logging) (kw_logoff) (kw_logon) (kw_loop) (kw_map)
  (kw_match_recognize) (kw_matched) (kw_materialized) (kw_maxlen) (kw_maxvalue) (kw_merge)
  (kw_metadata) (kw_microseconds) (kw_milliseconds) (kw_minus) (kw_minute) (kw_minvalue)
  (kw_mismatch) (kw_missing) (kw_mle) (kw_mode) (kw_model) (kw_modify) (kw_module) (kw_month)
  (kw_multivalue) (kw_mutable) (kw_name) (kw_nan) (kw_natural) (kw_nested) (kw_next) (kw_no)
  (kw_noaudit) (kw_nocache) (kw_nocopy) (kw_nocycle) (kw_noextend) (kw_noforce) (kw_nokeep)
  (kw_nologging) (kw_nomaxvalue) (kw_nominvalue) (kw_none) (kw_noneditionable) (kw_noorder)
  (kw_noscale) (kw_notfound) (kw_novalidate) (kw_nowait) (kw_nulls) (kw_object) (kw_of)
  (kw_offset) (kw_oid) (kw_on) (kw_only) (kw_open) (kw_option) (kw_order) (kw_ordered)
  (kw_ordinality) (kw_oson) (kw_others) (kw_out) (kw_outer) (kw_over) (kw_overflow)
  (kw_overriding) (kw_package) (kw_pairs) (kw_parallel_enable) (kw_parameters) (kw_partition)
  (kw_passing) (kw_path) (kw_percent) (kw_persistable) (kw_pipe) (kw_pipelined) (kw_pivot)
  (kw_plan) (kw_pluggable) (kw_pragma) (kw_precedes) (kw_preceding) (kw_present) (kw_preserve)
  (kw_pretty) (kw_primary) (kw_private) (kw_procedure) (kw_public) (kw_pure) (kw_purge) (kw_raise)
  (kw_range) (kw_read) (kw_record) (kw_ref) (kw_reference) (kw_references) (kw_referencing)
  (kw_reject) (kw_relational) (kw_relies_on) (kw_rely) (kw_remove) (kw_rename) (kw_repeat)
  (kw_replace) (kw_reset) (kw_respect) (kw_restart) (kw_result) (kw_result_cache) (kw_return)
  (kw_returning) (kw_reuse) (kw_reverse) (kw_revoke) (kw_right) (kw_role) (kw_rollback) (kw_row)
  (kw_rowcount) (kw_rows) (kw_salt) (kw_sample) (kw_save) (kw_savepoint) (kw_scalars) (kw_scale)
  (kw_schema) (kw_scn) (kw_search) (kw_second) (kw_seconds) (kw_seed) (kw_segment) (kw_select)
  (kw_sequence) (kw_serializable) (kw_servererror) (kw_session) (kw_set) (kw_sets) (kw_settings)
  (kw_shards) (kw_sharing) (kw_shutdown) (kw_siblings) (kw_signature) (kw_skip) (kw_some)
  (kw_sort) (kw_specification) (kw_sql) (kw_sql_macro) (kw_start) (kw_startup) (kw_statement)
  (kw_statement_id) (kw_static) (kw_statistics) (kw_store) (kw_strict) (kw_struct)
  (kw_subpartition) (kw_substitutable) (kw_subtype) (kw_suspend) (kw_synonym) (kw_table)
  (kw_tablespace) (kw_tdo) (kw_temporary) (kw_the) (kw_then) (kw_ties) (kw_time)
  (kw_timezone_abbr) (kw_timezone_hour) (kw_timezone_minute) (kw_timezone_region) (kw_to)
  (kw_trailing) (kw_transaction) (kw_trigger) (kw_truncate) (kw_type) (kw_unbounded) (kw_under)
  (kw_union) (kw_unique) (kw_unlimited) (kw_unpivot) (kw_unplug) (kw_update) (kw_updating)
  (kw_use) (kw_using) (kw_using_nls_comp) (kw_validate) (kw_value) (kw_values) (kw_varray)
  (kw_versions) (kw_view) (kw_virtual) (kw_visible) (kw_wait) (kw_when) (kw_where) (kw_while)
  (kw_window) (kw_with) (kw_within) (kw_without) (kw_work) (kw_wrapped) (kw_wrapper) (kw_write)
  (kw_xml) (kw_xmlnamespaces) (kw_xmltable) (kw_year) (kw_zone)
] @keyword

; Operators and punctuation

[
  ":=" "=>" "=" "<" "<=" ">" ">=" "<>" "!=" "^=" "~=" "+" "-" "*" "/" "**" "||" ".." "@" "%"
  (kw_asterisk) (qualified_asterisk) (outer_join_marker)
] @operator

["(" ")" "[" "]" "{" "}" "<<" ">>"] @punctuation.bracket
["," ";" "." ":"] @punctuation.delimiter
