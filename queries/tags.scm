(create_package package_name: (identifier) @name) @definition.module
(create_package_body package_name: (identifier) @name) @definition.module

(create_type (plsql_type_source type_name: (identifier) @name)) @definition.class
(create_type_body type_name: (identifier) @name) @definition.class
(create_table table_name: (identifier) @name) @definition.class
(create_view view_name: (identifier) @name) @definition.class
(create_duality_view view_name: (identifier) @name) @definition.class

(type_definition_record type_rec_name: (identifier) @name) @definition.type
(type_definition_collection type_collection_name: (identifier) @name) @definition.type
(type_definition_ref_cursor ref_cursor_name: (identifier) @name) @definition.type
(type_definition_sub subtype_name: (identifier) @name) @definition.type

(create_procedure prc_name: (identifier) @name) @definition.function
(create_function fnc_name: (identifier) @name) @definition.function
(create_trigger trigger_name: (identifier) @name) @definition.function
(procedure_definition prc_name: (identifier) @name) @definition.function
(function_definition fnc_name: (identifier) @name) @definition.function
(constructor_definition_in_body name: (identifier) @name) @definition.method

(procedure_declaration prc_name: (identifier) @name) @definition.interface
(function_declaration fnc_name: (identifier) @name) @definition.interface
(element_spec_procedure_spec prc_name: (identifier) @name) @definition.interface
(element_spec_function_spec fnc_name: (identifier) @name) @definition.interface

(ref_call . (referenced_element ref_name: (identifier) @name)) @reference.call
(statement (referenced_element ref_name: (identifier) @name)) @reference.call
(new_expression [
  (referenced_element ref_name: (identifier) @name)
  (ref_call . (referenced_element ref_name: (identifier) @name))
]) @reference.class
(datatype (referenced_element ref_name: (identifier) @name)) @reference.type
