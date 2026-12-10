# Mi Clínica Estética

Aplicación web para gestionar una clínica estética: pacientes, citas de tratamiento y tareas de seguimiento.

Hecha con React, TypeScript, Tailwind CSS y Vite. La base de datos estará en Supabase.

## Qué hace

- Botón **+ Nuevo registro** con un formulario para dar de alta paciente y cita.
- 3 KPIs calculados al momento: ingresos facturados, citas próximas y tareas pendientes.
- Tabla de citas con buscador y filtro por estado.
- Ficha lateral de cada cita con sus datos y una lista de tareas que se pueden marcar como hechas.
- Menú lateral con cuatro secciones: Panel, Contactos, Pipeline y Citas y Tareas.
- **Pipeline**: 4 tarjetas de resumen (Leads nuevos, Cita agendada, Propuesta enviada, Cerrados) con la evolución de la semana, y un tablero con una columna por etapa. Cada cliente se puede mover a la siguiente etapa o abrir su chat de WhatsApp.
- **Citas y Tareas**: a la izquierda las citas de hoy con Confirmar o Reprogramar; a la derecha las tareas pendientes, que se tachan al marcarlas.

## Estado actual

La app funciona con **datos de ejemplo en memoria** (en `src/App.tsx`). Las tablas ya existen en Supabase (`supabase/schema.sql`), pero la app todavía no lee ni guarda en ellas. Ese es el siguiente paso.

## Estructura

```
src/App.tsx           La aplicación completa
src/main.tsx          Punto de entrada
supabase/schema.sql   Tablas de la base de datos (las del pipeline aún sin aplicar)
.env.example          Plantilla para la URL y la clave de Supabase
```

## Arrancarla en tu ordenador

Necesitas Node.js 18 o superior.

```bash
npm install
npm run dev
```

Abre la dirección que aparece (normalmente http://localhost:5173).

## Importante

Nunca subas el archivo `.env` con claves reales. Ya está excluido en `.gitignore`.
