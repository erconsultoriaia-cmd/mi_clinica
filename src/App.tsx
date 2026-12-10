import { useMemo, useState } from "react";
import type React from "react";

/* =========================================================================
   TIPOS — reflejan las tablas de Supabase
   ------------------------------------------------------------------------
   pacientes            (id, nombre, telefono, email, created_at)
   citas                (id, paciente_id → pacientes.id, tratamiento, profesional,
                         fecha, hora, importe, estado, notas, created_at)
   tareas               (id, cita_id → citas.id, titulo, completada, created_at)
   oportunidades        (id, nombre, telefono, servicio, valor, etapa, created_at)
   movimientos_pipeline (id, oportunidad_id → oportunidades.id, etapa, fecha)
   ========================================================================= */

type EstadoCita = "Programada" | "Confirmada" | "Completada" | "Cancelada";
type Etapa = "nuevo" | "cita" | "propuesta" | "cerrado";
type Vista = "panel" | "contactos" | "pipeline" | "citas-tareas";

interface Paciente {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  created_at: string;
}

interface Cita {
  id: string;
  paciente_id: string;
  tratamiento: string;
  profesional: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:MM
  importe: number;
  estado: EstadoCita;
  notas: string;
  created_at: string;
}

interface Tarea {
  id: string;
  cita_id: string;
  titulo: string;
  completada: boolean;
  created_at: string;
}

interface Oportunidad {
  id: string;
  nombre: string;
  telefono: string;
  servicio: string;
  valor: number;
  etapa: Etapa;
  created_at: string;
}

interface Movimiento {
  id: string;
  oportunidad_id: string;
  etapa: Etapa;
  fecha: string; // YYYY-MM-DD
}

/* =========================================================================
   CONSTANTES
   ========================================================================= */

const ESTADOS: EstadoCita[] = ["Programada", "Confirmada", "Completada", "Cancelada"];

const TRATAMIENTOS = [
  "Ácido hialurónico (labios)",
  "Toxina botulínica (tercio superior)",
  "Limpieza facial profunda",
  "Peeling químico",
  "Mesoterapia facial",
  "Depilación láser diodo",
  "Radiofrecuencia corporal",
  "Hilos tensores",
];

const PROFESIONALES = ["Dra. Laura Méndez", "Dr. Javier Ortiz", "Marta Ruiz (esteticista)"];

const ESTILO_ESTADO: Record<EstadoCita, string> = {
  Programada: "bg-amber-50 text-amber-700 ring-amber-200",
  Confirmada: "bg-sky-50 text-sky-700 ring-sky-200",
  Completada: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Cancelada: "bg-rose-50 text-rose-700 ring-rose-200",
};

const TAREAS_POR_DEFECTO = [
  "Confirmar cita por WhatsApp",
  "Enviar consentimiento informado",
  "Revisar historial y alergias",
];

const ETAPAS: { id: Etapa; titulo: string; borde: string; punto: string }[] = [
  { id: "nuevo", titulo: "Leads nuevos", borde: "border-t-blue-500", punto: "bg-blue-500" },
  { id: "cita", titulo: "Cita agendada", borde: "border-t-purple-500", punto: "bg-purple-500" },
  { id: "propuesta", titulo: "Propuesta enviada", borde: "border-t-yellow-400", punto: "bg-yellow-400" },
  { id: "cerrado", titulo: "Cerrados", borde: "border-t-emerald-500", punto: "bg-emerald-500" },
];

const SIGUIENTE: Record<Etapa, Etapa | null> = {
  nuevo: "cita",
  cita: "propuesta",
  propuesta: "cerrado",
  cerrado: null,
};

const MENU: { id: Vista; titulo: string; icono: string }[] = [
  { id: "panel", titulo: "Panel", icono: "▦" },
  { id: "contactos", titulo: "Contactos", icono: "☺" },
  { id: "pipeline", titulo: "Pipeline", icono: "⇶" },
  { id: "citas-tareas", titulo: "Citas y Tareas", icono: "✓" },
];

/* =========================================================================
   UTILIDADES
   ========================================================================= */

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const ahora = () => new Date().toISOString();

/** Fecha local en formato YYYY-MM-DD, desplazada `dias` respecto a hoy. */
const fechaLocal = (dias = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Días transcurridos desde una fecha YYYY-MM-DD hasta hoy (0 = hoy). */
const diasDesde = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  const f = new Date(a, m - 1, d);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.round((hoy.getTime() - f.getTime()) / 86400000);
};

const euros = (n: number) =>
  n.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const fechaLarga = (f: string) =>
  new Date(f + "T00:00:00").toLocaleDateString("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const iniciales = (nombre: string) =>
  nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const enlaceWhatsApp = (telefono: string) => {
  const digitos = telefono.replace(/\D/g, "");
  return `https://wa.me/${digitos.length === 9 ? "34" + digitos : digitos}`;
};

/* =========================================================================
   DATOS INICIALES (en memoria; las fechas se calculan respecto a hoy
   para que la demo siempre tenga citas "de hoy")
   ========================================================================= */

const PACIENTES_INICIALES: Paciente[] = [
  { id: "p1", nombre: "Lucía Fernández García", telefono: "612 345 678", email: "lucia.fernandez@gmail.com", created_at: "2026-09-02T10:00:00Z" },
  { id: "p2", nombre: "Carmen Álvarez Ruiz", telefono: "634 112 909", email: "carmen.alvarez@hotmail.com", created_at: "2026-10-15T09:30:00Z" },
  { id: "p3", nombre: "Sergio Martín López", telefono: "655 778 120", email: "sergio.martin@outlook.es", created_at: "2026-11-01T17:45:00Z" },
  { id: "p4", nombre: "Ana Belén Torres", telefono: "699 230 451", email: "anabelen.torres@gmail.com", created_at: "2026-11-20T12:10:00Z" },
  { id: "p5", nombre: "Marina Sánchez Vidal", telefono: "622 908 337", email: "marina.sv@yahoo.es", created_at: "2026-12-01T16:20:00Z" },
];

const CITAS_INICIALES: Cita[] = [
  { id: "c1", paciente_id: "p1", tratamiento: "Ácido hialurónico (labios)", profesional: "Dra. Laura Méndez", fecha: fechaLocal(2), hora: "10:30", importe: 320, estado: "Confirmada", notas: "Segunda sesión. Busca un resultado natural, 1 ml.", created_at: ahora() },
  { id: "c2", paciente_id: "p2", tratamiento: "Toxina botulínica (tercio superior)", profesional: "Dr. Javier Ortiz", fecha: fechaLocal(-5), hora: "17:00", importe: 290, estado: "Completada", notas: "Frente y patas de gallo. Revisión a los 15 días.", created_at: ahora() },
  { id: "c3", paciente_id: "p3", tratamiento: "Depilación láser diodo", profesional: "Marta Ruiz (esteticista)", fecha: fechaLocal(5), hora: "12:00", importe: 85, estado: "Programada", notas: "Sesión 3 de 8 (espalda). Fototipo III.", created_at: ahora() },
  { id: "c4", paciente_id: "p4", tratamiento: "Limpieza facial profunda", profesional: "Marta Ruiz (esteticista)", fecha: fechaLocal(-7), hora: "11:15", importe: 65, estado: "Cancelada", notas: "Canceló por enfermedad. Pendiente de reprogramar.", created_at: ahora() },
  { id: "c5", paciente_id: "p5", tratamiento: "Mesoterapia facial", profesional: "Dra. Laura Méndez", fecha: fechaLocal(-2), hora: "16:30", importe: 180, estado: "Completada", notas: "Piel deshidratada. Recomendado bono de 3 sesiones.", created_at: ahora() },
  { id: "c6", paciente_id: "p4", tratamiento: "Peeling químico", profesional: "Dra. Laura Méndez", fecha: fechaLocal(0), hora: "11:30", importe: 95, estado: "Programada", notas: "Primera sesión. Manchas solares en pómulos.", created_at: ahora() },
  { id: "c7", paciente_id: "p3", tratamiento: "Limpieza facial profunda", profesional: "Marta Ruiz (esteticista)", fecha: fechaLocal(0), hora: "13:00", importe: 65, estado: "Programada", notas: "", created_at: ahora() },
  { id: "c8", paciente_id: "p5", tratamiento: "Radiofrecuencia corporal", profesional: "Marta Ruiz (esteticista)", fecha: fechaLocal(0), hora: "17:00", importe: 120, estado: "Confirmada", notas: "Abdomen. Sesión 1 de 6.", created_at: ahora() },
];

const TAREAS_INICIALES: Tarea[] = [
  { id: "t1", cita_id: "c1", titulo: "Confirmar cita por WhatsApp", completada: true, created_at: ahora() },
  { id: "t2", cita_id: "c1", titulo: "Enviar consentimiento informado", completada: true, created_at: ahora() },
  { id: "t3", cita_id: "c1", titulo: "Hacer fotos del antes", completada: false, created_at: ahora() },
  { id: "t4", cita_id: "c2", titulo: "Llamar para revisión a los 15 días", completada: false, created_at: ahora() },
  { id: "t5", cita_id: "c2", titulo: "Emitir factura", completada: true, created_at: ahora() },
  { id: "t6", cita_id: "c3", titulo: "Recordar no tomar el sol 48 h antes", completada: false, created_at: ahora() },
  { id: "t7", cita_id: "c3", titulo: "Confirmar cita por WhatsApp", completada: false, created_at: ahora() },
  { id: "t8", cita_id: "c4", titulo: "Reprogramar cita", completada: false, created_at: ahora() },
  { id: "t9", cita_id: "c5", titulo: "Ofrecer bono de 3 sesiones", completada: false, created_at: ahora() },
  { id: "t10", cita_id: "c5", titulo: "Emitir factura", completada: true, created_at: ahora() },
  { id: "t11", cita_id: "c6", titulo: "Recordar suspender el retinol 5 días antes", completada: false, created_at: ahora() },
  { id: "t12", cita_id: "c7", titulo: "Confirmar cita por WhatsApp", completada: false, created_at: ahora() },
  { id: "t13", cita_id: "c8", titulo: "Preparar cabina de radiofrecuencia", completada: false, created_at: ahora() },
];

const OPORTUNIDADES_INICIALES: Oportunidad[] = [
  { id: "o1", nombre: "Irene Castro Gil", telefono: "611 223 344", servicio: "Ácido hialurónico (labios)", valor: 320, etapa: "nuevo", created_at: ahora() },
  { id: "o2", nombre: "Pablo Navarro Sanz", telefono: "644 501 772", servicio: "Láser diodo (bono 8 sesiones)", valor: 640, etapa: "nuevo", created_at: ahora() },
  { id: "o3", nombre: "Nerea Etxeberria", telefono: "688 140 925", servicio: "Peeling químico", valor: 95, etapa: "nuevo", created_at: ahora() },
  { id: "o4", nombre: "Raquel Ibáñez Mora", telefono: "617 330 418", servicio: "Toxina botulínica", valor: 290, etapa: "cita", created_at: ahora() },
  { id: "o5", nombre: "Andrea Ruiz Pastor", telefono: "659 872 006", servicio: "Hilos tensores", valor: 850, etapa: "cita", created_at: ahora() },
  { id: "o6", nombre: "Beatriz Olano", telefono: "626 914 553", servicio: "Mesoterapia facial (bono 3)", valor: 480, etapa: "propuesta", created_at: ahora() },
  { id: "o7", nombre: "Jon Arrieta Uribe", telefono: "633 208 640", servicio: "Radiofrecuencia corporal (bono 6)", valor: 600, etapa: "propuesta", created_at: ahora() },
  { id: "o8", nombre: "Lucía Fernández García", telefono: "612 345 678", servicio: "Ácido hialurónico (labios)", valor: 320, etapa: "cerrado", created_at: ahora() },
  { id: "o9", nombre: "Carmen Álvarez Ruiz", telefono: "634 112 909", servicio: "Toxina botulínica", valor: 290, etapa: "cerrado", created_at: ahora() },
  { id: "o10", nombre: "Marina Sánchez Vidal", telefono: "622 908 337", servicio: "Mesoterapia facial", valor: 180, etapa: "cerrado", created_at: ahora() },
];

// Historial de cambios de etapa: [oportunidad, etapa, días desde hoy]
const HISTORIAL: [string, Etapa, number][] = [
  ["o1", "nuevo", -1],
  ["o2", "nuevo", -3],
  ["o3", "nuevo", -6],
  ["o4", "nuevo", -10], ["o4", "cita", -4],
  ["o5", "nuevo", -12], ["o5", "cita", -9],
  ["o6", "nuevo", -18], ["o6", "cita", -13], ["o6", "propuesta", -2],
  ["o7", "nuevo", -15], ["o7", "cita", -11], ["o7", "propuesta", -5],
  ["o8", "nuevo", -25], ["o8", "cita", -20], ["o8", "propuesta", -16], ["o8", "cerrado", -12],
  ["o9", "nuevo", -22], ["o9", "cita", -17], ["o9", "propuesta", -9], ["o9", "cerrado", -3],
  ["o10", "nuevo", -14], ["o10", "cita", -10], ["o10", "propuesta", -8], ["o10", "cerrado", -6],
];

const MOVIMIENTOS_INICIALES: Movimiento[] = HISTORIAL.map(([oportunidad_id, etapa, dias], i) => ({
  id: `m${i + 1}`,
  oportunidad_id,
  etapa,
  fecha: fechaLocal(dias),
}));

/* =========================================================================
   COMPONENTES PEQUEÑOS
   ========================================================================= */

function BadgeEstado({ estado }: { estado: EstadoCita }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ESTILO_ESTADO[estado]}`}>
      {estado}
    </span>
  );
}

function TarjetaKPI({ titulo, valor, detalle }: { titulo: string; valor: string; detalle: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">{titulo}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">{valor}</p>
      <p className="mt-1 text-xs text-stone-500">{detalle}</p>
    </div>
  );
}

function Titulo({ titulo, subtitulo }: { titulo: string; subtitulo: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-semibold text-stone-900">{titulo}</h2>
      <p className="text-sm text-stone-500">{subtitulo}</p>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100";

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-stone-600">{label}</span>
      {children}
    </label>
  );
}

/* =========================================================================
   MENÚ LATERAL
   ========================================================================= */

function MenuLateral({ vista, onCambiar }: { vista: Vista; onCambiar: (v: Vista) => void }) {
  return (
    <nav className="border-b border-stone-200 bg-white md:w-56 md:shrink-0 md:border-b-0 md:border-r">
      <ul className="flex gap-1 overflow-x-auto p-2 md:flex-col md:p-3">
        {MENU.map((m) => {
          const activo = vista === m.id;
          return (
            <li key={m.id} className="shrink-0">
              <button
                onClick={() => onCambiar(m.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                  activo ? "bg-rose-50 text-rose-700" : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                }`}
              >
                <span className="w-4 text-center text-base leading-none">{m.icono}</span>
                {m.titulo}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* =========================================================================
   FORMULARIO NUEVO REGISTRO (modal)
   ========================================================================= */

interface FormData {
  nombre: string;
  telefono: string;
  email: string;
  tratamiento: string;
  profesional: string;
  fecha: string;
  hora: string;
  importe: string;
  estado: EstadoCita;
  notas: string;
}

function ModalNuevoRegistro({ onCerrar, onGuardar }: { onCerrar: () => void; onGuardar: (d: FormData) => void }) {
  const [form, setForm] = useState<FormData>({
    nombre: "",
    telefono: "",
    email: "",
    tratamiento: TRATAMIENTOS[0],
    profesional: PROFESIONALES[0],
    fecha: fechaLocal(0),
    hora: "10:00",
    importe: "",
    estado: "Programada",
    notas: "",
  });
  const [error, setError] = useState("");

  const set = <K extends keyof FormData>(k: K, v: FormData[K]) => setForm((f) => ({ ...f, [k]: v }));

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return setError("El nombre del paciente es obligatorio.");
    if (!form.fecha || !form.hora) return setError("Indica fecha y hora de la cita.");
    const importe = Number(form.importe);
    if (form.importe === "" || isNaN(importe) || importe < 0) return setError("Introduce un importe válido.");
    onGuardar(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4" onClick={onCerrar}>
      <form onSubmit={enviar} onClick={(e) => e.stopPropagation()} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">Nuevo registro</h2>
            <p className="text-sm text-stone-500">Paciente y cita de tratamiento</p>
          </div>
          <button type="button" onClick={onCerrar} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Cerrar">
            ✕
          </button>
        </div>

        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-rose-500">Paciente</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Campo label="Nombre completo *">
              <input className={inputCls} value={form.nombre} onChange={(e) => set("nombre", e.target.value)} placeholder="Ej. Elena Gómez Prieto" />
            </Campo>
          </div>
          <Campo label="Teléfono">
            <input className={inputCls} value={form.telefono} onChange={(e) => set("telefono", e.target.value)} placeholder="600 000 000" />
          </Campo>
          <Campo label="Email">
            <input type="email" className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="correo@ejemplo.com" />
          </Campo>
        </div>

        <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-rose-500">Cita</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo label="Tratamiento">
            <select className={inputCls} value={form.tratamiento} onChange={(e) => set("tratamiento", e.target.value)}>
              {TRATAMIENTOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Profesional">
            <select className={inputCls} value={form.profesional} onChange={(e) => set("profesional", e.target.value)}>
              {PROFESIONALES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </Campo>
          <Campo label="Fecha *">
            <input type="date" className={inputCls} value={form.fecha} onChange={(e) => set("fecha", e.target.value)} />
          </Campo>
          <Campo label="Hora *">
            <input type="time" className={inputCls} value={form.hora} onChange={(e) => set("hora", e.target.value)} />
          </Campo>
          <Campo label="Importe (€) *">
            <input type="number" min="0" step="1" className={inputCls} value={form.importe} onChange={(e) => set("importe", e.target.value)} placeholder="0" />
          </Campo>
          <Campo label="Estado">
            <select className={inputCls} value={form.estado} onChange={(e) => set("estado", e.target.value as EstadoCita)}>
              {ESTADOS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Campo>
          <div className="sm:col-span-2">
            <Campo label="Notas">
              <textarea rows={3} className={inputCls} value={form.notas} onChange={(e) => set("notas", e.target.value)} placeholder="Alergias, objetivos, observaciones…" />
            </Campo>
          </div>
        </div>

        <p className="mt-4 text-xs text-stone-500">Se crearán automáticamente 3 tareas iniciales: {TAREAS_POR_DEFECTO.join(", ").toLowerCase()}.</p>

        {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">
            Cancelar
          </button>
          <button type="submit" className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white hover:bg-rose-600">
            Guardar registro
          </button>
        </div>
      </form>
    </div>
  );
}

/* =========================================================================
   PANEL LATERAL (ficha de cita)
   ========================================================================= */

function PanelFicha({
  cita,
  paciente,
  tareas,
  onCerrar,
  onToggleTarea,
  onAgregarTarea,
  onEliminarTarea,
  onCambiarEstado,
}: {
  cita: Cita;
  paciente: Paciente | undefined;
  tareas: Tarea[];
  onCerrar: () => void;
  onToggleTarea: (id: string) => void;
  onAgregarTarea: (titulo: string) => void;
  onEliminarTarea: (id: string) => void;
  onCambiarEstado: (estado: EstadoCita) => void;
}) {
  const [nueva, setNueva] = useState("");
  const hechas = tareas.filter((t) => t.completada).length;
  const progreso = tareas.length ? Math.round((hechas / tareas.length) * 100) : 0;

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nueva.trim()) return;
    onAgregarTarea(nueva.trim());
    setNueva("");
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-stone-900/20" onClick={onCerrar} />
      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-stone-200 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-base font-semibold text-rose-600">{iniciales(paciente?.nombre ?? "?")}</div>
            <div>
              <h2 className="text-lg font-semibold text-stone-900">{paciente?.nombre ?? "Paciente desconocido"}</h2>
              <p className="text-sm text-stone-500">{cita.tratamiento}</p>
            </div>
          </div>
          <button onClick={onCerrar} className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700" aria-label="Cerrar ficha">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Estado</p>
            <div className="flex flex-wrap gap-2">
              {ESTADOS.map((s) => (
                <button
                  key={s}
                  onClick={() => onCambiarEstado(s)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${
                    cita.estado === s ? ESTILO_ESTADO[s] : "bg-white text-stone-500 ring-stone-200 hover:bg-stone-50"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl bg-stone-50 p-4 text-sm">
            <div>
              <dt className="text-xs text-stone-500">Fecha</dt>
              <dd className="font-medium capitalize text-stone-900">{fechaLarga(cita.fecha)}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Hora</dt>
              <dd className="font-medium text-stone-900">{cita.hora} h</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Profesional</dt>
              <dd className="font-medium text-stone-900">{cita.profesional}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Importe</dt>
              <dd className="font-medium text-stone-900">{euros(cita.importe)}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Teléfono</dt>
              <dd className="font-medium text-stone-900">{paciente?.telefono || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-stone-500">Email</dt>
              <dd className="truncate font-medium text-stone-900">{paciente?.email || "—"}</dd>
            </div>
            {cita.notas && (
              <div className="col-span-2">
                <dt className="text-xs text-stone-500">Notas</dt>
                <dd className="text-stone-800">{cita.notas}</dd>
              </div>
            )}
          </dl>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Tareas relacionadas</p>
              <p className="text-xs text-stone-500">
                {hechas}/{tareas.length} completadas
              </p>
            </div>
            <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progreso}%` }} />
            </div>

            <ul className="space-y-1">
              {tareas.length === 0 && <li className="py-3 text-sm text-stone-400">No hay tareas para este registro.</li>}
              {tareas.map((t) => (
                <li key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-stone-50">
                  <input type="checkbox" checked={t.completada} onChange={() => onToggleTarea(t.id)} className="h-4 w-4 cursor-pointer rounded border-stone-300 accent-emerald-600" />
                  <span className={`flex-1 text-sm ${t.completada ? "text-stone-400 line-through" : "text-stone-800"}`}>{t.titulo}</span>
                  <button onClick={() => onEliminarTarea(t.id)} className="text-xs text-stone-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100" aria-label="Eliminar tarea">
                    ✕
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={agregar} className="mt-3 flex gap-2">
              <input className={inputCls} value={nueva} onChange={(e) => setNueva(e.target.value)} placeholder="Añadir tarea…" />
              <button type="submit" className="shrink-0 rounded-lg bg-stone-900 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700">
                Añadir
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}

/* =========================================================================
   VISTA: PANEL (KPIs + tabla de citas)
   ========================================================================= */

function VistaPanel({
  citas,
  tareas,
  pacientePorId,
  seleccionadaId,
  onSeleccionar,
}: {
  citas: Cita[];
  tareas: Tarea[];
  pacientePorId: Map<string, Paciente>;
  seleccionadaId: string | null;
  onSeleccionar: (id: string) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"Todos" | EstadoCita>("Todos");

  const kpis = useMemo(() => {
    const completadas = citas.filter((c) => c.estado === "Completada");
    const ingresos = completadas.reduce((s, c) => s + c.importe, 0);
    const proximas = citas.filter((c) => c.estado === "Programada" || c.estado === "Confirmada");
    const previsto = proximas.reduce((s, c) => s + c.importe, 0);
    const pendientes = tareas.filter((t) => !t.completada).length;
    const cerradas = citas.filter((c) => c.estado === "Completada" || c.estado === "Cancelada").length;
    const tasaCancelacion = cerradas ? Math.round((citas.filter((c) => c.estado === "Cancelada").length / cerradas) * 100) : 0;
    return { ingresos, nCompletadas: completadas.length, nProximas: proximas.length, previsto, pendientes, tasaCancelacion };
  }, [citas, tareas]);

  const citasFiltradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return citas
      .filter((c) => filtroEstado === "Todos" || c.estado === filtroEstado)
      .filter((c) => {
        if (!q) return true;
        const p = pacientePorId.get(c.paciente_id);
        return [p?.nombre, p?.telefono, p?.email, c.tratamiento, c.profesional, c.notas]
          .filter(Boolean)
          .some((v) => v!.toLowerCase().includes(q));
      })
      .sort((a, b) => (a.fecha + a.hora < b.fecha + b.hora ? 1 : -1));
  }, [citas, busqueda, filtroEstado, pacientePorId]);

  return (
    <>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TarjetaKPI
          titulo="Ingresos facturados"
          valor={euros(kpis.ingresos)}
          detalle={`${kpis.nCompletadas} tratamiento${kpis.nCompletadas === 1 ? "" : "s"} completado${kpis.nCompletadas === 1 ? "" : "s"}`}
        />
        <TarjetaKPI titulo="Citas próximas" valor={String(kpis.nProximas)} detalle={`${euros(kpis.previsto)} previstos · ${kpis.tasaCancelacion}% cancelación`} />
        <TarjetaKPI titulo="Tareas pendientes" valor={String(kpis.pendientes)} detalle={`de ${tareas.length} tareas de seguimiento`} />
      </section>

      <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">⌕</span>
          <input className={`${inputCls} pl-8`} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por paciente, tratamiento, profesional, teléfono…" />
        </div>
        <select className={`${inputCls} sm:w-48`} value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value as "Todos" | EstadoCita)}>
          <option value="Todos">Todos los estados</option>
          {ESTADOS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </section>

      <section className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-4 py-3 font-medium">Paciente</th>
                <th className="px-4 py-3 font-medium">Tratamiento</th>
                <th className="hidden px-4 py-3 font-medium lg:table-cell">Profesional</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 text-right font-medium">Importe</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Tareas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {citasFiltradas.map((c) => {
                const p = pacientePorId.get(c.paciente_id);
                const ts = tareas.filter((t) => t.cita_id === c.id);
                const hechas = ts.filter((t) => t.completada).length;
                return (
                  <tr key={c.id} onClick={() => onSeleccionar(c.id)} className={`cursor-pointer transition hover:bg-rose-50/50 ${seleccionadaId === c.id ? "bg-rose-50/70" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">{iniciales(p?.nombre ?? "?")}</div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-stone-900">{p?.nombre ?? "—"}</p>
                          <p className="truncate text-xs text-stone-500">{p?.telefono}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-700">{c.tratamiento}</td>
                    <td className="hidden px-4 py-3 text-stone-700 lg:table-cell">{c.profesional}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-stone-700">
                      <span className="capitalize">{fechaLarga(c.fecha)}</span>
                      <span className="block text-xs text-stone-500">{c.hora} h</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">{euros(c.importe)}</td>
                    <td className="px-4 py-3">
                      <BadgeEstado estado={c.estado} />
                    </td>
                    <td className="hidden px-4 py-3 text-xs text-stone-500 sm:table-cell">
                      {hechas}/{ts.length}
                    </td>
                  </tr>
                );
              })}
              {citasFiltradas.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-sm text-stone-400">
                    No hay registros que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-stone-100 px-4 py-2 text-xs text-stone-500">
          Mostrando {citasFiltradas.length} de {citas.length} registros
        </div>
      </section>
    </>
  );
}

/* =========================================================================
   VISTA: CONTACTOS
   ========================================================================= */

function VistaContactos({ pacientes, citas }: { pacientes: Paciente[]; citas: Cita[] }) {
  const [busqueda, setBusqueda] = useState("");
  const q = busqueda.trim().toLowerCase();
  const lista = pacientes
    .filter((p) => !q || [p.nombre, p.telefono, p.email].some((v) => v.toLowerCase().includes(q)))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  return (
    <>
      <Titulo titulo="Contactos" subtitulo={`${pacientes.length} pacientes registrados`} />
      <div className="relative mb-4">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">⌕</span>
        <input className={`${inputCls} pl-8`} value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar por nombre, teléfono o email…" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {lista.map((p) => {
          const suyas = citas.filter((c) => c.paciente_id === p.id);
          const gastado = suyas.filter((c) => c.estado === "Completada").reduce((s, c) => s + c.importe, 0);
          return (
            <div key={p.id} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-sm font-semibold text-rose-600">{iniciales(p.nombre)}</div>
                <div className="min-w-0">
                  <p className="truncate font-medium text-stone-900">{p.nombre}</p>
                  <p className="truncate text-xs text-stone-500">{p.email || "Sin email"}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                <span>
                  {suyas.length} cita{suyas.length === 1 ? "" : "s"} · {euros(gastado)} facturados
                </span>
                {p.telefono && (
                  <a href={enlaceWhatsApp(p.telefono)} target="_blank" rel="noreferrer" className="rounded-md px-2 py-1 font-medium text-emerald-700 hover:bg-emerald-50">
                    Chat
                  </a>
                )}
              </div>
            </div>
          );
        })}
        {lista.length === 0 && <p className="py-8 text-sm text-stone-400">No hay contactos que coincidan.</p>}
      </div>
    </>
  );
}

/* =========================================================================
   VISTA: PIPELINE
   ========================================================================= */

function VistaPipeline({
  oportunidades,
  movimientos,
  onMover,
}: {
  oportunidades: Oportunidad[];
  movimientos: Movimiento[];
  onMover: (id: string) => void;
}) {
  // Entradas en cada etapa esta semana (últimos 7 días) frente a la semana anterior
  const resumen = useMemo(
    () =>
      ETAPAS.map((e) => {
        const total = oportunidades.filter((o) => o.etapa === e.id).length;
        const deEtapa = movimientos.filter((m) => m.etapa === e.id);
        const estaSemana = deEtapa.filter((m) => diasDesde(m.fecha) <= 6).length;
        const anterior = deEtapa.filter((m) => {
          const d = diasDesde(m.fecha);
          return d >= 7 && d <= 13;
        }).length;
        return { ...e, total, estaSemana, anterior, diferencia: estaSemana - anterior };
      }),
    [oportunidades, movimientos]
  );

  return (
    <>
      <Titulo titulo="Pipeline" subtitulo="En qué etapa está cada cliente, de un vistazo" />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {resumen.map((r) => {
          const etiqueta =
            r.diferencia > 0
              ? { texto: `▲ +${r.diferencia} esta semana`, cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" }
              : r.diferencia < 0
              ? { texto: `▼ ${r.diferencia} esta semana`, cls: "bg-orange-50 text-orange-700 ring-orange-200" }
              : { texto: "= igual que la semana pasada", cls: "bg-stone-50 text-stone-600 ring-stone-200" };
          return (
            <div key={r.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-medium text-stone-500">
                <span className={`h-2 w-2 rounded-full ${r.punto}`} />
                {r.titulo}
              </p>
              <p className="mt-2 text-4xl font-bold tracking-tight text-stone-900">{r.total}</p>
              <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${etiqueta.cls}`}>{etiqueta.texto}</span>
              <p className="mt-1 text-xs text-stone-400">
                {r.estaSemana} entradas · {r.anterior} la semana pasada
              </p>
            </div>
          );
        })}
      </section>

      <section className="mt-6 flex gap-4 overflow-x-auto pb-2">
        {ETAPAS.map((e) => {
          const tarjetas = oportunidades.filter((o) => o.etapa === e.id);
          const valor = tarjetas.reduce((s, o) => s + o.valor, 0);
          const siguiente = SIGUIENTE[e.id];
          const tituloSiguiente = ETAPAS.find((x) => x.id === siguiente)?.titulo;
          return (
            <div key={e.id} className={`flex w-72 shrink-0 flex-col rounded-2xl border border-t-4 border-stone-200 bg-stone-100/60 ${e.borde}`}>
              <div className="flex items-center justify-between px-4 pb-2 pt-3">
                <p className="text-sm font-semibold text-stone-800">
                  {e.titulo} <span className="font-normal text-stone-400">· {tarjetas.length}</span>
                </p>
                <p className="text-xs font-medium tabular-nums text-stone-500">{euros(valor)}</p>
              </div>
              <div className="flex flex-1 flex-col gap-2 px-3 pb-3">
                {tarjetas.length === 0 && <p className="rounded-xl border border-dashed border-stone-300 py-6 text-center text-xs text-stone-400">Sin clientes en esta etapa</p>}
                {tarjetas.map((o) => (
                  <div key={o.id} className="rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
                    <p className="font-medium text-stone-900">{o.nombre}</p>
                    <p className="text-xs text-stone-500">{o.servicio}</p>
                    <p className="mt-2 text-lg font-semibold tabular-nums text-stone-900">{euros(o.valor)}</p>
                    <div className="mt-2 flex gap-2">
                      {siguiente ? (
                        <button
                          onClick={() => onMover(o.id)}
                          title={`Mover a ${tituloSiguiente}`}
                          className="flex-1 rounded-lg bg-stone-900 px-2 py-1.5 text-xs font-medium text-white hover:bg-stone-700"
                        >
                          Mover a {tituloSiguiente} →
                        </button>
                      ) : (
                        <span className="flex-1 rounded-lg bg-emerald-50 px-2 py-1.5 text-center text-xs font-medium text-emerald-700">Cerrado ✓</span>
                      )}
                      <a
                        href={enlaceWhatsApp(o.telefono)}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        Chat
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}

/* =========================================================================
   VISTA: CITAS Y TAREAS
   ========================================================================= */

function VistaCitasTareas({
  citas,
  tareas,
  pacientePorId,
  onConfirmar,
  onReprogramar,
  onToggleTarea,
  onAbrirCita,
}: {
  citas: Cita[];
  tareas: Tarea[];
  pacientePorId: Map<string, Paciente>;
  onConfirmar: (id: string) => void;
  onReprogramar: (id: string, fecha: string, hora: string) => void;
  onToggleTarea: (id: string) => void;
  onAbrirCita: (id: string) => void;
}) {
  const hoy = fechaLocal(0);
  const [editando, setEditando] = useState<string | null>(null);
  const [nuevaFecha, setNuevaFecha] = useState(fechaLocal(1));
  const [nuevaHora, setNuevaHora] = useState("10:00");
  // Tareas marcadas en esta visita: se quedan visibles (tachadas) hasta salir de la sección
  const [recienHechas, setRecienHechas] = useState<Set<string>>(new Set());

  const citasHoy = citas.filter((c) => c.fecha === hoy && c.estado !== "Cancelada").sort((a, b) => a.hora.localeCompare(b.hora));
  const citaPorId = new Map(citas.map((c) => [c.id, c]));
  const visibles = tareas.filter((t) => !t.completada || recienHechas.has(t.id));
  const pendientes = tareas.filter((t) => !t.completada).length;

  const marcar = (t: Tarea) => {
    setRecienHechas((s) => {
      const n = new Set(s);
      if (!t.completada) n.add(t.id);
      return n;
    });
    onToggleTarea(t.id);
  };

  const abrirReprogramar = (c: Cita) => {
    setEditando(c.id);
    setNuevaFecha(fechaLocal(1));
    setNuevaHora(c.hora);
  };

  return (
    <>
      <Titulo titulo="Citas y Tareas" subtitulo={new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Izquierda: citas de hoy */}
        <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h3 className="font-semibold text-stone-900">Citas de hoy</h3>
            <span className="text-xs text-stone-500">{citasHoy.length} citas</span>
          </div>
          <ul className="divide-y divide-stone-100">
            {citasHoy.length === 0 && <li className="px-5 py-10 text-center text-sm text-stone-400">No hay citas para hoy.</li>}
            {citasHoy.map((c) => {
              const p = pacientePorId.get(c.paciente_id);
              const confirmada = c.estado === "Confirmada" || c.estado === "Completada";
              return (
                <li key={c.id} className="px-5 py-4">
                  <div className="flex gap-4">
                    <p className="w-14 shrink-0 text-lg font-semibold tabular-nums text-stone-900">{c.hora}</p>
                    <div className="min-w-0 flex-1">
                      <button onClick={() => onAbrirCita(c.id)} className="truncate text-left font-medium text-stone-900 hover:text-rose-600">
                        {p?.nombre ?? "—"}
                      </button>
                      <p className="truncate text-sm text-stone-500">
                        {c.tratamiento} · {c.profesional}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <BadgeEstado estado={c.estado} />
                        <button
                          onClick={() => onConfirmar(c.id)}
                          disabled={confirmada}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:cursor-default disabled:bg-stone-200 disabled:text-stone-500"
                        >
                          {confirmada ? "Confirmada" : "Confirmar"}
                        </button>
                        <button onClick={() => abrirReprogramar(c)} className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50">
                          Reprogramar
                        </button>
                      </div>
                      {editando === c.id && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!nuevaFecha || !nuevaHora) return;
                            onReprogramar(c.id, nuevaFecha, nuevaHora);
                            setEditando(null);
                          }}
                          className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-stone-50 p-3"
                        >
                          <Campo label="Nueva fecha">
                            <input type="date" className={inputCls} value={nuevaFecha} onChange={(e) => setNuevaFecha(e.target.value)} />
                          </Campo>
                          <Campo label="Hora">
                            <input type="time" className={inputCls} value={nuevaHora} onChange={(e) => setNuevaHora(e.target.value)} />
                          </Campo>
                          <button type="submit" className="rounded-lg bg-rose-500 px-3 py-2 text-xs font-medium text-white hover:bg-rose-600">
                            Guardar
                          </button>
                          <button type="button" onClick={() => setEditando(null)} className="rounded-lg px-3 py-2 text-xs font-medium text-stone-600 hover:bg-stone-100">
                            Cancelar
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Derecha: tareas pendientes */}
        <section className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h3 className="font-semibold text-stone-900">Tareas pendientes</h3>
            <span className="text-xs text-stone-500">{pendientes} por hacer</span>
          </div>
          <ul className="divide-y divide-stone-100">
            {visibles.length === 0 && <li className="px-5 py-10 text-center text-sm text-stone-400">¡Todo hecho! No quedan tareas pendientes.</li>}
            {visibles.map((t) => {
              const c = citaPorId.get(t.cita_id);
              const p = c ? pacientePorId.get(c.paciente_id) : undefined;
              return (
                <li key={t.id}>
                  <label className="flex cursor-pointer items-start gap-3 px-5 py-3 hover:bg-stone-50">
                    <input type="checkbox" checked={t.completada} onChange={() => marcar(t)} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-emerald-600" />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm transition ${t.completada ? "text-stone-400 line-through" : "text-stone-800"}`}>{t.titulo}</span>
                      <span className="block truncate text-xs text-stone-400">
                        {p?.nombre ?? "—"} · {c?.tratamiento}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </>
  );
}

/* =========================================================================
   APP PRINCIPAL
   ========================================================================= */

export default function App() {
  // "Tablas" en memoria → sustituir por consultas a Supabase más adelante
  const [pacientes, setPacientes] = useState<Paciente[]>(PACIENTES_INICIALES);
  const [citas, setCitas] = useState<Cita[]>(CITAS_INICIALES);
  const [tareas, setTareas] = useState<Tarea[]>(TAREAS_INICIALES);
  const [oportunidades, setOportunidades] = useState<Oportunidad[]>(OPORTUNIDADES_INICIALES);
  const [movimientos, setMovimientos] = useState<Movimiento[]>(MOVIMIENTOS_INICIALES);

  const [vista, setVista] = useState<Vista>("panel");
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const pacientePorId = useMemo(() => new Map(pacientes.map((p) => [p.id, p])), [pacientes]);
  const citaSeleccionada = citas.find((c) => c.id === seleccionadaId) ?? null;

  /* ---------- Acciones (futuros insert/update/delete en Supabase) ---------- */
  const crearRegistro = (d: FormData) => {
    const existente = pacientes.find((p) => p.nombre.trim().toLowerCase() === d.nombre.trim().toLowerCase());
    const paciente: Paciente = existente ?? { id: uid(), nombre: d.nombre.trim(), telefono: d.telefono.trim(), email: d.email.trim(), created_at: ahora() };
    if (!existente) setPacientes((ps) => [...ps, paciente]);

    const cita: Cita = {
      id: uid(),
      paciente_id: paciente.id,
      tratamiento: d.tratamiento,
      profesional: d.profesional,
      fecha: d.fecha,
      hora: d.hora,
      importe: Number(d.importe),
      estado: d.estado,
      notas: d.notas.trim(),
      created_at: ahora(),
    };
    setCitas((cs) => [cita, ...cs]);
    setTareas((ts) => [...ts, ...TAREAS_POR_DEFECTO.map((titulo) => ({ id: uid(), cita_id: cita.id, titulo, completada: false, created_at: ahora() }))]);
    setModalAbierto(false);
    setSeleccionadaId(cita.id);
  };

  const toggleTarea = (id: string) => setTareas((ts) => ts.map((t) => (t.id === id ? { ...t, completada: !t.completada } : t)));
  const agregarTarea = (citaId: string, titulo: string) => setTareas((ts) => [...ts, { id: uid(), cita_id: citaId, titulo, completada: false, created_at: ahora() }]);
  const eliminarTarea = (id: string) => setTareas((ts) => ts.filter((t) => t.id !== id));
  const cambiarEstado = (citaId: string, estado: EstadoCita) => setCitas((cs) => cs.map((c) => (c.id === citaId ? { ...c, estado } : c)));
  const reprogramar = (citaId: string, fecha: string, hora: string) =>
    setCitas((cs) => cs.map((c) => (c.id === citaId ? { ...c, fecha, hora, estado: "Programada" } : c)));

  const moverOportunidad = (id: string) => {
    const o = oportunidades.find((x) => x.id === id);
    const siguiente = o ? SIGUIENTE[o.etapa] : null;
    if (!o || !siguiente) return;
    setOportunidades((os) => os.map((x) => (x.id === id ? { ...x, etapa: siguiente } : x)));
    setMovimientos((ms) => [...ms, { id: uid(), oportunidad_id: id, etapa: siguiente, fecha: fechaLocal(0) }]);
  };

  /* ---------- Render ---------- */
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900">
      <header className="border-b border-stone-200 bg-white">
        <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500 text-lg font-semibold text-white">✦</div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">Mi Clínica Estética</h1>
              <p className="text-xs text-stone-500">Gestión de pacientes, citas y seguimiento</p>
            </div>
          </div>
          <button onClick={() => setModalAbierto(true)} className="shrink-0 rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-rose-600">
            + Nuevo registro
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col md:flex-row">
        <MenuLateral vista={vista} onCambiar={setVista} />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6">
          {vista === "panel" && (
            <VistaPanel citas={citas} tareas={tareas} pacientePorId={pacientePorId} seleccionadaId={seleccionadaId} onSeleccionar={setSeleccionadaId} />
          )}
          {vista === "contactos" && <VistaContactos pacientes={pacientes} citas={citas} />}
          {vista === "pipeline" && <VistaPipeline oportunidades={oportunidades} movimientos={movimientos} onMover={moverOportunidad} />}
          {vista === "citas-tareas" && (
            <VistaCitasTareas
              citas={citas}
              tareas={tareas}
              pacientePorId={pacientePorId}
              onConfirmar={(id) => cambiarEstado(id, "Confirmada")}
              onReprogramar={reprogramar}
              onToggleTarea={toggleTarea}
              onAbrirCita={setSeleccionadaId}
            />
          )}
        </main>
      </div>

      {modalAbierto && <ModalNuevoRegistro onCerrar={() => setModalAbierto(false)} onGuardar={crearRegistro} />}

      {citaSeleccionada && (
        <PanelFicha
          cita={citaSeleccionada}
          paciente={pacientePorId.get(citaSeleccionada.paciente_id)}
          tareas={tareas.filter((t) => t.cita_id === citaSeleccionada.id)}
          onCerrar={() => setSeleccionadaId(null)}
          onToggleTarea={toggleTarea}
          onAgregarTarea={(titulo) => agregarTarea(citaSeleccionada.id, titulo)}
          onEliminarTarea={eliminarTarea}
          onCambiarEstado={(estado) => cambiarEstado(citaSeleccionada.id, estado)}
        />
      )}
    </div>
  );
}
