create or replace package body hr.emp_pkg is
-- <- keyword
--     ^ keyword.operator
--                ^ keyword
--                                ^ module
  c_max constant number(3) := 10;
  -- <- constant
  --    ^ keyword
  --             ^ type.builtin
  --                    ^ number
  --                       ^ operator
  function salary(p_id in employees.id%type) return t_money is
  -- <- keyword
  --       ^ function
  --              ^ variable.parameter
  --                                    ^ type.builtin
  --                                                ^ type
  begin
    :new.id := nvl(p_id, 1) mod 2;
    -- <- punctuation.delimiter
    -- ^ variable.builtin
    --   ^ property
    --         ^ function.call
    --                      ^ keyword.operator
    update emp set doc = json {'a' : 1} returning old sal, new sal bulk collect into a, b;
    --                   ^ type.builtin
    --                        ^ punctuation.bracket
    --                                            ^ keyword
    --                                                     ^ keyword
    --                                                         ^ variable
    --                                                                  ^ keyword
    return new t_money(null, 'EUR', count => true);
    --     ^ keyword
    --         ^ constructor
    --                 ^ constant.builtin
    --                       ^ string
    --                              ^ variable.parameter
    --                                       ^ boolean
  end;
  $if $$debug $then
  -- <- keyword.directive
  $end
end;
/
set serveroutput on
-- <- keyword.directive
