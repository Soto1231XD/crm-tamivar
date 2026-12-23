import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getEmpleados, type Empleado } from "../services/empleados.api";
import { getAllFaltas, type FaltaGlobal } from "../services/faltas.api";
import { getAllVacaciones, type VacacionGlobal } from "../services/vacaciones.api";
import { getAllPermisos, type PermisoGlobal } from "../services/permisos.api";
import { getAllIncapacidades, type IncapacidadGlobal } from "../services/incapacidades.api";
import { getAllAmonestaciones, type AmonestacionGlobal } from "../services/amonestaciones.api";
import { getAllBajas, type BajaGlobal } from "../services/bajas.api";
import { getAllNominas, type NominaGlobal } from "../services/nominas.api";
import { getAllAdelantos, type AdelantoGlobal } from "../services/adelantos.api";
import { getAllApoyos, type ApoSolidarioGlobal } from "../services/apoyos-solidarios.api";
import { getAllResponsivas, type ResponsivaGlobal } from "../services/responsivas.api";
import { getAllActas, type ActaGlobal } from "../services/actas-administrativas.api";

type Tab =
  | "faltas" | "vacaciones" | "permisos" | "incapacidades" | "amonestaciones"
  | "bajas" | "nominas" | "adelantos" | "apoyos" | "responsivas" | "actas";

const TABS: { key: Tab; label: string }[] = [
  { key: "faltas",         label: "Faltas" },
  { key: "vacaciones",     label: "Vacaciones" },
  { key: "permisos",       label: "Permisos" },
  { key: "incapacidades",  label: "Incapacidades" },
  { key: "amonestaciones", label: "Amonestaciones" },
  { key: "bajas",          label: "Bajas" },
  { key: "nominas",        label: "Nómina" },
  { key: "adelantos",      label: "Adelantos" },
  { key: "apoyos",         label: "Apoyo Solidario" },
  { key: "responsivas",    label: "Responsivas" },
  { key: "actas",          label: "Actas Administrativas" },
];

type EmpSnippet = { id: number; nombre: string; apellido_paterno: string; apellido_materno: string };

function empNombre(e: EmpSnippet) {
  return `${e.nombre} ${e.apellido_paterno} ${e.apellido_materno}`.trim();
}

function fmt(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtMXN(val: string | number) {
  const n = typeof val === "string" ? parseFloat(val) : val;
  if (isNaN(n)) return "—";
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function EmpBadge({ e, onClick }: { e: EmpSnippet; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full bg-[#EEEDff] px-2.5 py-0.5 text-xs font-semibold text-[#312C85] hover:bg-[#dddcff] transition whitespace-nowrap">
      {empNombre(e)} →
    </button>
  );
}

const TH = "px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500 bg-slate-50 border-b border-slate-200";
const TD = "px-3 py-2.5 text-sm text-slate-700 border-b border-slate-100";

function LoadingRows() {
  return (
    <tr><td colSpan={99} className="py-16 text-center text-sm text-slate-400">Cargando...</td></tr>
  );
}

function EmptyRow({ filtrado }: { filtrado: boolean }) {
  return (
    <tr><td colSpan={99} className="py-16 text-center text-sm text-slate-400">
      {filtrado ? "Sin registros para este empleado" : "Sin registros"}
    </td></tr>
  );
}

function StatusPill({ value, map }: { value: string; map: Record<string, string> }) {
  const color = map[value] ?? "bg-slate-100 text-slate-600";
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${color}`}>{value}</span>;
}

const ESTATUS_VAC: Record<string, string> = {
  Aprobada: "bg-green-100 text-green-700",
  Pendiente: "bg-yellow-100 text-yellow-700",
  Rechazada: "bg-red-100 text-red-700",
};
const ESTATUS_INC = ESTATUS_VAC;
const ESTATUS_APO: Record<string, string> = {
  Autorizado: "bg-green-100 text-green-700",
  Pendiente:  "bg-yellow-100 text-yellow-700",
  Cancelado:  "bg-red-100 text-red-700",
};

export function VistaGlobalRHPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("faltas");
  const [empleadoFiltro, setEmpleadoFiltro] = useState<number | "">("");
  const [empleados, setEmpleados] = useState<Empleado[]>([]);

  const [faltas,         setFaltas]         = useState<FaltaGlobal[]>([]);
  const [vacaciones,     setVacaciones]     = useState<VacacionGlobal[]>([]);
  const [permisos,       setPermisos]       = useState<PermisoGlobal[]>([]);
  const [incapacidades,  setIncapacidades]  = useState<IncapacidadGlobal[]>([]);
  const [amonestaciones, setAmonestaciones] = useState<AmonestacionGlobal[]>([]);
  const [bajas,          setBajas]          = useState<BajaGlobal[]>([]);
  const [nominas,        setNominas]        = useState<NominaGlobal[]>([]);
  const [adelantos,      setAdelantos]      = useState<AdelantoGlobal[]>([]);
  const [apoyos,         setApoyos]         = useState<ApoSolidarioGlobal[]>([]);
  const [responsivas,    setResponsivas]    = useState<ResponsivaGlobal[]>([]);
  const [actas,          setActas]          = useState<ActaGlobal[]>([]);
  const [loading,        setLoading]        = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getEmpleados().then(setEmpleados),
      getAllFaltas().then(setFaltas),
      getAllVacaciones().then(setVacaciones),
      getAllPermisos().then(setPermisos),
      getAllIncapacidades().then(setIncapacidades),
      getAllAmonestaciones().then(setAmonestaciones),
      getAllBajas().then(setBajas),
      getAllNominas().then(setNominas),
      getAllAdelantos().then(setAdelantos),
      getAllApoyos().then(setApoyos),
      getAllResponsivas().then(setResponsivas),
      getAllActas().then(setActas),
    ]).finally(() => setLoading(false));
  }, []);

  const filtrado = empleadoFiltro !== "";

  function f<T extends { empleado: EmpSnippet }>(list: T[]): T[] {
    if (!filtrado) return list;
    return list.filter((r) => r.empleado.id === empleadoFiltro);
  }

  const goDetalle = (empleadoId: number, tabKey: string) =>
    navigate(`/modulos/rh/empleados/${empleadoId}?tab=${tabKey}`);

  const totalPorTab = useMemo(() => ({
    faltas:         f(faltas).length,
    vacaciones:     f(vacaciones).length,
    permisos:       f(permisos).length,
    incapacidades:  f(incapacidades).length,
    amonestaciones: f(amonestaciones).length,
    bajas:          f(bajas).length,
    nominas:        f(nominas).length,
    adelantos:      f(adelantos).length,
    apoyos:         f(apoyos).length,
    responsivas:    f(responsivas).length,
    actas:          f(actas).length,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [empleadoFiltro, faltas, vacaciones, permisos, incapacidades, amonestaciones, bajas, nominas, adelantos, apoyos, responsivas, actas]);

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--crm-text)]">Vista Global RH</h1>
          <p className="text-sm text-[var(--crm-text-muted)]">Todos los registros de todos los empleados</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button"
            onClick={() => navigate("/modulos/rh/envio-nomina")}
            className="rounded-xl border border-[#312C85] px-4 py-2 text-sm font-semibold text-[#312C85] transition hover:bg-[#312C85]/5">
            Envío masivo de nóminas
          </button>
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Filtrar por empleado</label>
          <select
            value={empleadoFiltro}
            onChange={(e) => setEmpleadoFiltro(e.target.value === "" ? "" : Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-[#312C85] focus:ring-2 focus:ring-[#312C85]/10 min-w-[220px]"
          >
            <option value="">— Todos los empleados —</option>
            {empleados.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre} {e.apellido_paterno} {e.apellido_materno}
              </option>
            ))}
          </select>
          {filtrado && (
            <button type="button" onClick={() => setEmpleadoFiltro("")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition">
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <nav className="-mb-px flex gap-1 min-w-max">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)}
              className={["px-4 py-2.5 text-sm font-semibold transition border-b-2 flex items-center gap-1.5",
                tab === t.key ? "border-[#312C85] text-[#312C85]" : "border-transparent text-slate-500 hover:text-slate-700"].join(" ")}>
              {t.label}
              <span className={["rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                tab === t.key ? "bg-[#312C85] text-white" : "bg-slate-100 text-slate-500"].join(" ")}>
                {totalPorTab[t.key]}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tabla */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] border-collapse">
          <tbody>
            {tab === "faltas" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Descripción</th>
                </tr>
                {loading ? <LoadingRows /> : f(faltas).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(faltas).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "faltas")} /></td>
                      <td className={TD}>{fmt(r.fecha)}</td>
                      <td className={TD}><span className={`text-xs font-semibold rounded-full px-2 py-0.5 ${r.tipo === "Injustificada" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{r.tipo}</span></td>
                      <td className={TD + " text-slate-400"}>{r.descripcion ?? "—"}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "vacaciones" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Inicio</th>
                  <th className={TH}>Fin</th>
                  <th className={TH}>Días</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Estatus</th>
                </tr>
                {loading ? <LoadingRows /> : f(vacaciones).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(vacaciones).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "vacaciones")} /></td>
                      <td className={TD}>{fmt(r.fecha_inicio)}</td>
                      <td className={TD}>{fmt(r.fecha_fin)}</td>
                      <td className={TD}>{r.dias}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD}><StatusPill value={r.estatus} map={ESTATUS_VAC} /></td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "permisos" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Con goce</th>
                  <th className={TH}>Estatus</th>
                  <th className={TH}>Descripción</th>
                </tr>
                {loading ? <LoadingRows /> : f(permisos).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(permisos).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "permisos")} /></td>
                      <td className={TD}>{fmt(r.fecha)}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD}>{r.con_goce ? "Sí" : "No"}</td>
                      <td className={TD}><StatusPill value={r.estatus} map={ESTATUS_VAC} /></td>
                      <td className={TD + " text-slate-400"}>{r.descripcion ?? "—"}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "incapacidades" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Inicio</th>
                  <th className={TH}>Fin</th>
                  <th className={TH}>Días</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Estatus</th>
                </tr>
                {loading ? <LoadingRows /> : f(incapacidades).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(incapacidades).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "incapacidades")} /></td>
                      <td className={TD}>{fmt(r.fecha_inicio)}</td>
                      <td className={TD}>{fmt(r.fecha_fin)}</td>
                      <td className={TD}>{r.dias}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD}><StatusPill value={r.estatus} map={ESTATUS_INC} /></td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "amonestaciones" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Descripción</th>
                </tr>
                {loading ? <LoadingRows /> : f(amonestaciones).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(amonestaciones).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "amonestaciones")} /></td>
                      <td className={TD}>{fmt(r.fecha)}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD + " text-slate-400"}>{r.descripcion ?? "—"}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "bajas" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha de baja</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Descripción</th>
                </tr>
                {loading ? <LoadingRows /> : f(bajas).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(bajas).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "historial")} /></td>
                      <td className={TD}>{fmt(r.fecha_baja)}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD + " text-slate-400"}>{r.descripcion ?? "—"}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "nominas" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Periodo inicio</th>
                  <th className={TH}>Periodo fin</th>
                  <th className={TH}>Fecha pago</th>
                  <th className={TH}>Total pagado</th>
                </tr>
                {loading ? <LoadingRows /> : f(nominas).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(nominas).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "nomina")} /></td>
                      <td className={TD}>{fmt(r.periodo_inicio)}</td>
                      <td className={TD}>{fmt(r.periodo_fin)}</td>
                      <td className={TD}>{fmt(r.fecha_pago)}</td>
                      <td className={TD + " font-semibold text-emerald-700"}>{fmtMXN(r.total_pagado)}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "adelantos" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha solicitud</th>
                  <th className={TH}>Monto</th>
                  <th className={TH}>Monto recuperado</th>
                  <th className={TH}>Forma descuento</th>
                  <th className={TH}>Estatus</th>
                </tr>
                {loading ? <LoadingRows /> : f(adelantos).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(adelantos).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "nomina")} /></td>
                      <td className={TD}>{fmt(r.fecha_solicitud)}</td>
                      <td className={TD}>{fmtMXN(r.monto)}</td>
                      <td className={TD}>{fmtMXN(r.monto_recuperado)}</td>
                      <td className={TD}>{r.forma_descuento}</td>
                      <td className={TD}>{r.estatus}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "apoyos" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha incidente</th>
                  <th className={TH}>Monto</th>
                  <th className={TH}>Estatus</th>
                  <th className={TH}>Descripción</th>
                </tr>
                {loading ? <LoadingRows /> : f(apoyos).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(apoyos).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "apoyos")} /></td>
                      <td className={TD}>{fmt(r.fecha_incidente)}</td>
                      <td className={TD}>{fmtMXN(r.monto)}</td>
                      <td className={TD}><StatusPill value={r.estatus} map={ESTATUS_APO} /></td>
                      <td className={TD + " text-slate-400 max-w-xs truncate"}>{r.descripcion}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "responsivas" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha</th>
                  <th className={TH}>Tipo</th>
                </tr>
                {loading ? <LoadingRows /> : f(responsivas).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(responsivas).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "responsivas")} /></td>
                      <td className={TD}>{fmt(r.fecha)}</td>
                      <td className={TD}>{r.tipo}</td>
                    </tr>
                  ))}
              </>
            )}

            {tab === "actas" && (
              <>
                <tr>
                  <th className={TH}>Empleado</th>
                  <th className={TH}>Fecha acta</th>
                  <th className={TH}>Tipo</th>
                  <th className={TH}>Hora inicio</th>
                  <th className={TH}>Plan mejora</th>
                </tr>
                {loading ? <LoadingRows /> : f(actas).length === 0 ? <EmptyRow filtrado={filtrado} /> :
                  f(actas).map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/60 transition">
                      <td className={TD}><EmpBadge e={r.empleado} onClick={() => goDetalle(r.empleado.id, "amonestaciones")} /></td>
                      <td className={TD}>{fmt(r.fecha_acta)}</td>
                      <td className={TD}>{r.tipo}</td>
                      <td className={TD}>{r.hora_inicio}</td>
                      <td className={TD}>{r.plan_mejora ? <span className="text-xs font-semibold text-emerald-700">Sí</span> : <span className="text-slate-400">No</span>}</td>
                    </tr>
                  ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
