import { useMemo, useState } from "react";
import type React from "react";

/* =========================================================================
   TIPOS — reflejan las tablas que luego crearemos en Supabase
   ------------------------------------------------------------------------
   pacientes (id, nombre, telefono, email, created_at)
   citas     (id, paciente_id → pacientes.id, tratamiento, profesional,
              fecha, hora, importe, estado, notas, created_at)
   tareas    (id, cita_id → citas.id, titulo, completada, created_at)
   ========================================================================= */

type EstadoCita = "Programada" | "Confirmada" | "Completada" | "Cancelada";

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

/* =========================================================================
   UTILIDADES
   ========================================================================= */

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

const ahora = () => new Date().toISOString();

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

/* =========================================================================
   DATOS INICIALES (en memoria, simulan las tablas de Supabase)
   ========================================================================= */

const PACIENTES_INICIALES: Paciente[] = [
  { id: "p1", nombre: "Lucía Fernández García", telefono: "612 345 678", email: "lucia.fernandez@gmail.com", created_at: "2026-09-02T10:00:00Z" },
  { id: "p2", nombre: "Carmen Álvarez Ruiz", telefono: "634 112 909", email: "carmen.alvarez@hotmail.com", created_at: "2026-10-15T09:30:00Z" },
  { id: "p3", nombre: "Sergio Martín López", telefono: "655 778 120", email: "sergio.martin@outlook.es", created_at: "2026-11-01T17:45:00Z" },
  { id: "p4", nombre: "Ana Belén Torres", telefono: "699 230 451", email: "anabelen.torres@gmail.com", created_at: "2026-11-20T12:10:00Z" },
  { id: "p5", nombre: "Marina Sánchez Vidal", telefono: "622 908 337", email: "marina.sv@yahoo.es", created_at: "2026-12-01T16:20:00Z" },
];

const CITAS_INICIALES: Cita[] = [
  { id: "c1", paciente_id: "p1", tratamiento: "Ácido hialurónico (labios)", profesional: "Dra. Laura Méndez", fecha: "2026-12-12", hora: "10:30", importe: 320, estado: "Confirmada", notas: "Segunda sesión. Busca un resultado natural, 1 ml.", created_at: "2026-12-01T10:00:00Z" },
  { id: "c2", paciente_id: "p2", tratamiento: "Toxina botulínica (tercio superior)", profesional: "Dr. Javier Ortiz", fecha: "2026-12-05", hora: "17:00", importe: 290, estado: "Completada", notas: "Frente y patas de gallo. Revisión a los 15 días.", created_at: "2026-11-20T09:00:00Z" },
  { id: "c3", paciente_id: "p3", tratamiento: "Depilación láser diodo", profesional: "Marta Ruiz (esteticista)", fecha: "2026-12-15", hora: "12:00", importe: 85, estado: "Programada", notas: "Sesión 3 de 8 (espalda). Fototipo III.", created_at: "2026-12-03T11:00:00Z" },
  { id: "c4", paciente_id: "p4", tratamiento: "Limpieza facial profunda", profesional: "Marta Ruiz (esteticista)", fecha: "2026-12-03", hora: "11:15", importe: 65, estado: "Cancelada", notas: "Canceló por enfermedad. Pendiente de reprogramar.", created_at: "2026-11-25T14:00:00Z" },
  { id: "c5", paciente_id: "p5", tratamiento: "Mesoterapia facial", profesional: "Dra. Laura Méndez", fecha: "2026-12-08", hora: "16:30", importe: 180, estado: "Completada", notas: "Piel deshidratada. Recomendado bono de 3 sesiones.", created_at: "2026-12-01T16:30:00Z" },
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
];

/* =========================================================================
   COMPONENTES PEQUEÑOS
   ========================================================================= */

function BadgeEstado({ estado }: { estado: EstadoCita }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${ESTILO_ESTADO[estado]}`}>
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

const FORM_VACIO: FormData = {
  nombre: "",
  telefono: "",
  email: "",
  tratamiento: TRATAMIENTOS[0],
  profesional: PROFESIONALES[0],
  fecha: new Date().toISOString().slice(0, 10),
  hora: "10:00",
  importe: "",
  estado: "Programada",
  notas: "",
};

function ModalNuevoRegistro({
  onCerrar,
  onGuardar,
}: {
  onCerrar: () => void;
  onGuardar: (d: FormData) => void;
}) {
  const [form, setForm] = useState<FormData>(FORM_VACIO);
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
      <form
        onSubmit={enviar}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      >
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
   PANEL LATERAL (ficha)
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
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-base font-semibold text-rose-600">
              {iniciales(paciente?.nombre ?? "?")}
            </div>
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
          {/* Estado */}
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

          {/* Detalles */}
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

          {/* Tareas */}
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
                  <input
                    type="checkbox"
                    checked={t.completada}
                    onChange={() => onToggleTarea(t.id)}
                    className="h-4 w-4 cursor-pointer rounded border-stone-300 accent-emerald-600"
                  />
                  <span className={`flex-1 text-sm ${t.completada ? "text-stone-400 line-through" : "text-stone-800"}`}>{t.titulo}</span>
                  <button
                    onClick={() => onEliminarTarea(t.id)}
                    className="text-xs text-stone-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                    aria-label="Eliminar tarea"
                  >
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
   APP PRINCIPAL
   ========================================================================= */

export default function App() {
  // "Tablas" en memoria → sustituir por consultas a Supabase más adelante
  const [pacientes, setPacientes] = useState<Paciente[]>(PACIENTES_INICIALES);
  const [citas, setCitas] = useState<Cita[]>(CITAS_INICIALES);
  const [tareas, setTareas] = useState<Tarea[]>(TAREAS_INICIALES);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<"Todos" | EstadoCita>("Todos");
  const [seleccionadaId, setSeleccionadaId] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);

  const pacientePorId = useMemo(() => new Map(pacientes.map((p) => [p.id, p])), [pacientes]);

  /* ---------- KPIs calculados automáticamente ---------- */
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

  /* ---------- Listado filtrado ---------- */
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

  const citaSeleccionada = citas.find((c) => c.id === seleccionadaId) ?? null;

  /* ---------- Acciones (futuros insert/update/delete en Supabase) ---------- */
  const crearRegistro = (d: FormData) => {
    const existente = pacientes.find((p) => p.nombre.trim().toLowerCase() === d.nombre.trim().toLowerCase());
    const paciente: Paciente =
      existente ?? { id: uid(), nombre: d.nombre.trim(), telefono: d.telefono.trim(), email: d.email.trim(), created_at: ahora() };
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
    setTareas((ts) => [
      ...ts,
      ...TAREAS_POR_DEFECTO.map((titulo) => ({ id: uid(), cita_id: cita.id, titulo, completada: false, created_at: ahora() })),
    ]);
    setModalAbierto(false);
    setSeleccionadaId(cita.id);
  };

  const toggleTarea = (id: string) => setTareas((ts) => ts.map((t) => (t.id === id ? { ...t, completada: !t.completada } : t)));

  const agregarTarea = (citaId: string, titulo: string) =>
    setTareas((ts) => [...ts, { id: uid(), cita_id: citaId, titulo, completada: false, created_at: ahora() }]);

  const eliminarTarea = (id: string) => setTareas((ts) => ts.filter((t) => t.id !== id));

  const cambiarEstado = (citaId: string, estado: EstadoCita) =>
    setCitas((cs) => cs.map((c) => (c.id === citaId ? { ...c, estado } : c)));

  /* ---------- Render ---------- */
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      {/* Encabezado */}
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500 text-lg font-semibold text-white">✦</div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">Mi Clínica Estética</h1>
              <p className="text-xs text-stone-500">Gestión de pacientes, citas y seguimiento</p>
            </div>
          </div>
          <button
            onClick={() => setModalAbierto(true)}
            className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-rose-600"
          >
            + Nuevo registro
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {/* KPIs */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TarjetaKPI
            titulo="Ingresos facturados"
            valor={euros(kpis.ingresos)}
            detalle={`${kpis.nCompletadas} tratamiento${kpis.nCompletadas === 1 ? "" : "s"} completado${kpis.nCompletadas === 1 ? "" : "s"}`}
          />
          <TarjetaKPI
            titulo="Citas próximas"
            valor={String(kpis.nProximas)}
            detalle={`${euros(kpis.previsto)} previstos · ${kpis.tasaCancelacion}% cancelación`}
          />
          <TarjetaKPI titulo="Tareas pendientes" valor={String(kpis.pendientes)} detalle={`de ${tareas.length} tareas de seguimiento`} />
        </section>

        {/* Buscador y filtro */}
        <section className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400">⌕</span>
            <input
              className={`${inputCls} pl-8`}
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por paciente, tratamiento, profesional, teléfono…"
            />
          </div>
          <select
            className={`${inputCls} sm:w-48`}
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value as "Todos" | EstadoCita)}
          >
            <option value="Todos">Todos los estados</option>
            {ESTADOS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </section>

        {/* Tabla */}
        <section className="mt-4 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Paciente</th>
                  <th className="px-4 py-3 font-medium">Tratamiento</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Profesional</th>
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
                    <tr
                      key={c.id}
                      onClick={() => setSeleccionadaId(c.id)}
                      className={`cursor-pointer transition hover:bg-rose-50/50 ${seleccionadaId === c.id ? "bg-rose-50/70" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                            {iniciales(p?.nombre ?? "?")}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-stone-900">{p?.nombre ?? "—"}</p>
                            <p className="truncate text-xs text-stone-500">{p?.telefono}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-stone-700">{c.tratamiento}</td>
                      <td className="hidden px-4 py-3 text-stone-700 md:table-cell">{c.profesional}</td>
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
      </main>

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
