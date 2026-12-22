# Reglas de Supabase antes del 21 de diciembre de 2026

Tablas sin protección (RLS apagado): coaches, classes, weekly_schedules, schedule_items.
Con RLS y sin reglas: media, memories.

Reglas de storage.objects, todas para `public` y con condición `true`:
delete 1ps738_0 (DELETE), delete 1ps738_1 (SELECT), update 1ps738_0 (UPDATE), update 1ps738_1 (SELECT),
insert 1ps738_0 (INSERT), select 1ps738_0 (SELECT), Allow public read 1dzgw0k_0 (SELECT), allow updates 1dzgw0k_0 (INSERT).
