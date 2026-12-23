import { useState, useMemo } from "react";
import { BaseTable } from "@/components/ui/BaseTable";
import { BadgeSelect } from "@/components/ui/BadgeSelect";
import agregarIcon from "@/assets/images/Agregar.png";
import type { Empleado } from "../../services/empleados.api";
import type { PermisoEmpleado } from "../../services/permisos.api";
import { generarAvisoTardanza, generarPermisoEntradaTarde, generarPermisoLlegarTarde } from "../../utils/documentos-rh/doc-tardanzas";
import { generarConstanciaInasistencia, generarPermisoLactancia, generarConstanciaFaltaJustificada } from "../../utils/documentos-rh/doc-permisos-faltas";
import { generarPermisoSalidaAnticipada } from "../../utils/documentos-rh/doc-permiso-salida";
import { generarPermisoTramitesPersonales } from "../../utils/documentos-rh/doc-tramites-personales";
import { DocPreviewModal } from "../../components/DocPreviewModal";

function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

interface Props {
  permisos: PermisoEmpleado[];
  loading: boolean;
  empleado: Empleado;
  canEdit: boolean;
  updatingEstatusPermisoId: number | null;
  onAdd: () => void;
  onEdit: (p: PermisoEmpleado) => void;
  onDelete: (p: PermisoEmpleado) => void;
  onEstatusChange: (id: number, estatus: string) => void;
}

const TIPOS = ["Personal", "Médico", "Familiar", "Tardanza", "Entrada Tarde", "Inasistencia", "Lactancia", "Falta Justificada", "Permiso para llegar tarde", "Salida Anticipada", "Trámites Personales"] as const;

export function PermisosTab({ permisos, loading, empleado, canEdit, updatingEstatusPermisoId, onAdd, onEdit, onDelete, onEstatusChange }: Props) {
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroEstatus, setFiltroEstatus] = useState("");
  const [filtroGoce, setFiltroGoce] = useState("");
  const [preview, setPreview] = useState<{ blob: Blob; filename: string } | null>(null);

  const handleVer = async (p: PermisoEmpleado) => {
    const nombre = `${empleado.nombre} ${empleado.apellido_paterno}`.trim().replace(/ /g, "_");
    let gen: Promise<Blob> | null = null;
    let filename = "documento.docx";
    if (p.tipo === "Tardanza") {
      gen = generarAvisoTardanza(empleado, p, { onlyBlob: true });
      filename = `Aviso_Tardanza_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Entrada Tarde") {
      gen = generarPermisoEntradaTarde(empleado, p, { onlyBlob: true });
      filename = `Permiso_Entrada_Tarde_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Inasistencia") {
      gen = generarConstanciaInasistencia(empleado, p, { onlyBlob: true });
      filename = `Constancia_Inasistencia_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Lactancia") {
      gen = generarPermisoLactancia(empleado, p, { onlyBlob: true });
      filename = `Permiso_Lactancia_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Falta Justificada") {
      gen = generarConstanciaFaltaJustificada(empleado, p, { onlyBlob: true });
      filename = `Falta_Justificada_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Permiso para llegar tarde") {
      gen = generarPermisoLlegarTarde(empleado, p, { onlyBlob: true });
      filename = `Permiso_Llegar_Tarde_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Salida Anticipada") {
      gen = generarPermisoSalidaAnticipada(empleado, p, { onlyBlob: true });
      filename = `Permiso_Salida_Anticipada_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    } else if (p.tipo === "Trámites Personales") {
      gen = generarPermisoTramitesPersonales(empleado, p, { onlyBlob: true, horasUsadasPrevias: getHorasPrevias(p) });
      filename = `Permiso_Tramites_Personales_${nombre}_${p.fecha.slice(0, 10)}.docx`;
    }
    if (!gen) return;
    try {
      setPreview({ blob: await gen, filename });
    } catch (e: unknown) {
      alert("Error al previsualizar: " + (e instanceof Error ? e.message : String(e)));
    }
  };

  // ── Contador de horas de Trámites Personales (mes actual) ───────────────────
  const now = new Date();
  const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };

  const calcHorasTP = (p: PermisoEmpleado): number => {
    const partes = (p.hora_llegada ?? "").split("|");
    const entrada = partes[0] ?? "";
    const salida  = partes[1] ?? "";
    if (entrada && salida) return Math.max(0, (toMin(salida) - toMin(entrada)) / 60);
    if (entrada)           return Math.max(0, (toMin(entrada) - toMin("09:00")) / 60);
    if (salida)            return Math.max(0, (toMin("18:00") - toMin(salida)) / 60);
    return 0;
  };

  const getHorasPrevias = (permiso: PermisoEmpleado): number => {
    const fechaP = new Date(permiso.fecha.slice(0, 10) + "T00:00:00");
    return permisos
      .filter(prev =>
        prev.tipo === "Trámites Personales" &&
        prev.id !== permiso.id &&
        new Date(prev.fecha.slice(0, 10) + "T00:00:00").getFullYear() === fechaP.getFullYear() &&
        new Date(prev.fecha.slice(0, 10) + "T00:00:00").getMonth() === fechaP.getMonth()
      )
      .reduce((sum, prev) => sum + calcHorasTP(prev), 0);
  };
  const horasUsadasMes = useMemo(() => {
    return permisos
      .filter(p => {
        if (p.tipo !== "Trámites Personales") return false;
        const d = new Date(p.fecha.slice(0, 10) + "T00:00:00");
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      })
      .reduce((sum, p) => {
        const partes = (p.hora_llegada ?? "").split("|");
        const entrada = partes[0] ?? "";
        const salida  = partes[1] ?? "";
        let mins = 0;
        if (entrada && salida)      mins = toMin(salida) - toMin(entrada);
        else if (entrada)           mins = toMin(entrada) - toMin("09:00");
        else if (salida)            mins = toMin("18:00") - toMin(salida);
        return sum + Math.max(0, mins / 60);
      }, 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permisos]);
  const horasDisponibles = Math.max(0, 3 - horasUsadasMes);
  const pctUsado = Math.min(100, (horasUsadasMes / 3) * 100);

  const permisosFiltrados = useMemo(() => {
    return permisos.filter((p) => {
      if (filtroTipo    && p.tipo    !== filtroTipo)                                 return false;
      if (filtroEstatus && p.estatus !== filtroEstatus)                               return false;
      if (filtroGoce === "con"  && !p.con_goce)                                       return false;
      if (filtroGoce === "sin"  && p.con_goce)                                        return false;
      return true;
    });
  }, [permisos, filtroTipo, filtroEstatus, filtroGoce]);

  const hayFiltros = filtroTipo || filtroEstatus || filtroGoce;

  const columns = [
    { header: "Fecha", render: (p: PermisoEmpleado) => formatDate(p.fecha) },
    {
      header: "Tipo",
      render: (p: PermisoEmpleado) => (
        <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
          {p.tipo}
        </span>
      ),
    },
    {
      header: "Goce",
      render: (p: PermisoEmpleado) => (
        <span className={[
          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
          p.con_goce ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600",
        ].join(" ")}>
          {p.con_goce ? "Con goce" : "Sin goce"}
        </span>
      ),
    },
    {
      header: "Estatus",
      render: (p: PermisoEmpleado) => (
        <div className="flex items-center justify-center gap-1.5">
          <BadgeSelect
            value={p.estatus}
            options={["Pendiente", "Aprobado", "Rechazado"]}
            onChange={(val) => onEstatusChange(p.id, val)}
            disabled={updatingEstatusPermisoId === p.id}
            canEdit={canEdit}
            getStyles={(v) => v === "Aprobado"  ? { backgroundColor: "#dcfce7", color: "#15803d", borderColor: "#86efac" }
                           : v === "Rechazado" ? { backgroundColor: "#fee2e2", color: "#b91c1c", borderColor: "#fca5a5" }
                           :                     { backgroundColor: "#fef3c7", color: "#b45309", borderColor: "#fcd34d" }}
          />
          {p.estatus === "Rechazado" && p.motivo_rechazo && (
            <div className="group relative flex shrink-0 items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 cursor-pointer text-red-400 hover:text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
              </svg>
              <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-52 -translate-x-1/2 scale-95 rounded-xl bg-slate-800 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-all group-hover:scale-100 group-hover:opacity-100">
                <p className="mb-0.5 font-semibold text-slate-300">Motivo de rechazo</p>
                <p className="leading-relaxed">{p.motivo_rechazo}</p>
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
              </div>
            </div>
          )}
        </div>
      ),
    },
    { header: "Descripción", render: (p: PermisoEmpleado) => p.descripcion ?? <span className="text-slate-300">—</span> },
  ];

  const selectClass = "rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] px-3 py-2 text-sm text-[var(--crm-text)] focus:outline-none focus:ring-2 focus:ring-[#312C85]/30";

  return (
    <div className="flex flex-col gap-4">
      {/* ── Card trámites personales (3 hrs mensuales) ── */}
      <div className="rounded-2xl border-2 border-[#312C85] bg-white p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-sm font-bold text-[#312C85] uppercase tracking-wide">Trámites Personales — Saldo mensual</p>
            <p className="text-xs text-slate-500 mt-0.5">3 horas con goce de sueldo por mes · No acumulativas</p>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-2xl font-black text-slate-800">{horasUsadasMes.toFixed(1)}h</p>
              <p className="text-xs font-semibold text-slate-500">Usadas</p>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div className="text-center">
              <p className="text-2xl font-black text-slate-800">3.0h</p>
              <p className="text-xs font-semibold text-slate-500">Otorgadas</p>
            </div>
            <div className="w-px h-10 bg-slate-200" />
            <div className="text-center">
              <p className={["text-2xl font-black", horasDisponibles <= 0 ? "text-red-600" : horasDisponibles < 1 ? "text-amber-500" : "text-emerald-600"].join(" ")}>
                {horasDisponibles.toFixed(1)}h
              </p>
              <p className="text-xs font-semibold text-slate-500">Disponibles</p>
            </div>
          </div>
        </div>
        {/* Barra de progreso */}
        <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={["h-full rounded-full transition-all", pctUsado >= 100 ? "bg-red-500" : pctUsado >= 70 ? "bg-amber-400" : "bg-[#312C85]"].join(" ")}
            style={{ width: `${pctUsado}%` }}
          />
        </div>
      </div>

      {/* Encabezado */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-[var(--crm-text-muted)]">
          {hayFiltros
            ? `${permisosFiltrados.length} de ${permisos.length} permisos`
            : `${permisos.length} ${permisos.length === 1 ? "permiso registrado" : "permisos registrados"}`}
        </p>
        {canEdit && (
          <button
            type="button"
            onClick={onAdd}
            className="flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e293b]"
          >
            <img src={agregarIcon} alt="" className="h-4 w-4" />
            Registrar permiso
          </button>
        )}
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} className={selectClass}>
          <option value="">Todos los tipos</option>
          {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>

        <select value={filtroEstatus} onChange={(e) => setFiltroEstatus(e.target.value)} className={selectClass}>
          <option value="">Todos los estatus</option>
          <option value="Pendiente">Pendiente</option>
          <option value="Aprobado">Aprobado</option>
          <option value="Rechazado">Rechazado</option>
        </select>

        <select value={filtroGoce} onChange={(e) => setFiltroGoce(e.target.value)} className={selectClass}>
          <option value="">Con y sin goce</option>
          <option value="con">Con goce</option>
          <option value="sin">Sin goce</option>
        </select>

        {hayFiltros && (
          <button
            type="button"
            onClick={() => { setFiltroTipo(""); setFiltroEstatus(""); setFiltroGoce(""); }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-50"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      <BaseTable
        data={permisosFiltrados}
        columns={columns}
        isLoading={loading}
        emptyMessage={hayFiltros ? "Sin permisos con esos filtros" : "No hay permisos registrados"}
        onEdit={canEdit ? onEdit : undefined}
        onDelete={canEdit ? onDelete : undefined}
        canEdit={canEdit}
        canDelete={canEdit}
        customActions={(p) => {
          const hasDoc = ["Tardanza","Entrada Tarde","Inasistencia","Lactancia","Falta Justificada","Permiso para llegar tarde","Salida Anticipada","Trámites Personales"].includes(p.tipo);
          if (!hasDoc) return null;
          const handleDownload = () => {
            if (p.tipo === "Tardanza")                      void generarAvisoTardanza(empleado, p);
            else if (p.tipo === "Entrada Tarde")            void generarPermisoEntradaTarde(empleado, p);
            else if (p.tipo === "Inasistencia")             void generarConstanciaInasistencia(empleado, p);
            else if (p.tipo === "Lactancia")                void generarPermisoLactancia(empleado, p);
            else if (p.tipo === "Falta Justificada")        void generarConstanciaFaltaJustificada(empleado, p);
            else if (p.tipo === "Permiso para llegar tarde") void generarPermisoLlegarTarde(empleado, p);
            else if (p.tipo === "Salida Anticipada")        void generarPermisoSalidaAnticipada(empleado, p);
            else if (p.tipo === "Trámites Personales")      void generarPermisoTramitesPersonales(empleado, p, { horasUsadasPrevias: getHorasPrevias(p) });
          };
          return (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => void handleVer(p)} title="Ver documento"
                className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              </button>
              <button type="button" onClick={handleDownload} title="Descargar documento"
                className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </button>
            </div>
          );
        }}
      />

      {preview && (
        <DocPreviewModal
          blob={preview.blob}
          filename={preview.filename}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
