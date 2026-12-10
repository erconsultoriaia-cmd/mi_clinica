-- Esquema de la base de datos de Mi Clínica Estética (Supabase / Postgres)
-- Ya aplicado en el proyecto mi_clinica. Sirve como copia y para recrearlo.

create table pacientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  email text,
  created_at timestamptz default now()
);

create table citas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references pacientes(id) on delete cascade,
  tratamiento text not null,
  profesional text not null,
  fecha date not null,
  hora time not null,
  importe numeric(10,2) not null default 0,
  estado text not null default 'Programada'
    check (estado in ('Programada','Confirmada','Completada','Cancelada')),
  notas text,
  created_at timestamptz default now()
);

create table tareas (
  id uuid primary key default gen_random_uuid(),
  cita_id uuid not null references citas(id) on delete cascade,
  titulo text not null,
  completada boolean not null default false,
  created_at timestamptz default now()
);

-- Seguridad: acceso abierto SOLO para pruebas (cerrar al añadir login)
alter table pacientes enable row level security;
alter table citas enable row level security;
alter table tareas enable row level security;
create policy "acceso_pruebas" on pacientes for all using (true) with check (true);
create policy "acceso_pruebas" on citas for all using (true) with check (true);
create policy "acceso_pruebas" on tareas for all using (true) with check (true);
