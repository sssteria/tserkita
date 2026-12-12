-- Migration 20261212002626_facet_department (exported from the live "tserkita" project)

insert into public.departments (name)
values ('Faculty of Computing, Engineering, and Technology')
on conflict (name) do nothing;

update public.programs
   set department_id = (select id from public.departments where name = 'Faculty of Computing, Engineering, and Technology')
 where department_id is null;
