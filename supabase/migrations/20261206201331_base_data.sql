-- Migration 20261206201331_base_data (exported from the live "tserkita" project)

insert into public.system_settings (id) values (true);

with b as (
  insert into public.buildings (name) values ('IT Building') returning id
),
f as (
  insert into public.floors (building_id, level, name)
  select b.id, v.level, v.name from b, (values (1, 'First Floor'), (2, 'Second Floor')) v(level, name)
  returning id, level
)
insert into public.rooms (floor_id, name, code, sort_order)
select f.id, v.name, v.code, v.sort_order
from f
join (values
  (1, 'Room 101', '101', 1), (1, 'Room 102', '102', 2), (1, 'Room 103', '103', 3), (1, 'Room 104', '104', 4),
  (2, 'Room 201', '201', 1), (2, 'Room 202', '202', 2), (2, 'Room 203', '203', 3), (2, 'Room 204', '204', 4),
  (2, 'Room 205', '205', 5)
) v(level, name, code, sort_order) on v.level = f.level;

insert into public.programs (code, name) values
  ('BSIT',  'Bachelor of Science in Information Technology'),
  ('BITM',  'Bachelor in Industrial Technology Management'),
  ('BSM',   'Bachelor of Science in Mathematics'),
  ('BSMRS', 'Bachelor of Science in Mathematics with Research Statistics'),
  ('BSCE',  'Bachelor of Science in Civil Engineering');

delete from public.activity_logs;
