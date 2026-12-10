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

-- =========================================================================
-- Pipeline (nuevo). PENDIENTE de aplicar en Supabase.
-- =========================================================================

create table oportunidades (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  telefono text,
  servicio text not null,
  valor numeric(10,2) not null default 0,
  etapa text not null default 'nuevo'
    check (etapa in ('nuevo','cita','propuesta','cerrado')),
  created_at timestamptz default now()
);

-- Historial de cambios de etapa (para comparar esta semana con la anterior)
create table movimientos_pipeline (
  id uuid primary key default gen_random_uuid(),
  oportunidad_id uuid not null references oportunidades(id) on delete cascade,
  etapa text not null check (etapa in ('nuevo','cita','propuesta','cerrado')),
  fecha date not null default current_date
);

alter table oportunidades enable row level security;
alter table movimientos_pipeline enable row level security;
create policy "acceso_pruebas" on oportunidades for all using (true) with check (true);
create policy "acceso_pruebas" on movimientos_pipeline for all using (true) with check (true);
