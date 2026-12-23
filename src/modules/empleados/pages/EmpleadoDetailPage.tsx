import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useHasPermission } from "@/shared/auth/permissions/useHasPermission";
import { generarAuditoriaLaboral } from "../utils/documentos-rh";
import { FaltasTab } from "./tabs/FaltasTab";
import { VacacionesTab } from "./tabs/VacacionesTab";
import { PermisosTab } from "./tabs/PermisosTab";
import { IncapacidadesTab } from "./tabs/IncapacidadesTab";
import { AmonestacionesTab } from "./tabs/AmonestacionesTab";
import { HistorialTab } from "./tabs/HistorialTab";
import { DocumentosTab } from "./tabs/DocumentosTab";
import { ReporteTab } from "./tabs/ReporteTab";
import { NominaTab } from "./tabs/NominaTab";
import { ApoyosSolidariosTab } from "./tabs/ApoyosSolidariosTab";
import { ResponsivasTab } from "./tabs/ResponsivasTab";
import { useEmpleadoDetail, type Tab } from "./hooks/useEmpleadoDetail";
import { EmpleadoDetailModals } from "./components/EmpleadoDetailModals";

const TABS_EMPLEADO: { key: Tab; label: string }[] = [
  { key: "faltas",         label: "Faltas" },
  { key: "vacaciones",     label: "Vacaciones" },
  { key: "permisos",       label: "Permisos" },
  { key: "incapacidades",  label: "Incapacidades" },
  { key: "amonestaciones", label: "Amonestaciones" },
  { key: "historial",      label: "Historial" },
  { key: "documentos",     label: "Documentos" },
  { key: "nomina",         label: "Nómina" },
  { key: "apoyos",         label: "Apoyo Solidario" },
  { key: "responsivas",    label: "Responsivas" },
  { key: "reporte",        label: "Reporte Individual" },
];

const TABS_BECARIO: { key: Tab; label: string }[] = [
  { key: "faltas",         label: "Faltas" },
  { key: "permisos",       label: "Permisos" },
  { key: "incapacidades",  label: "Incapacidades" },
  { key: "amonestaciones", label: "Amonestaciones" },
  { key: "historial",      label: "Historial" },
  { key: "documentos",     label: "Documentos" },
  { key: "nomina",         label: "Apoyo económico" },
  { key: "apoyos",         label: "Apoyo Solidario" },
  { key: "responsivas",    label: "Responsivas" },
  { key: "reporte",        label: "Reporte Individual" },
];

const VALID_TABS: Tab[] = ["faltas", "vacaciones", "permisos", "incapacidades", "amonestaciones", "historial", "documentos", "reporte", "nomina", "apoyos", "responsivas"];

export function EmpleadoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const empleadoId = Number(id);
  const { can } = useHasPermission();
  const canEdit = can("rh_empleados", "actualizar");

  const initialTab = (() => {
    const t = searchParams.get("tab") as Tab | null;
    return t && VALID_TABS.includes(t) ? t : "faltas";
  })();

  const h = useEmpleadoDetail(empleadoId, initialTab);
  const { empleado, tab, setTab } = h;

  if (!empleado) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#312C85]" />
      </div>
    );
  }

  const nombreCompleto = `${empleado.nombre} ${empleado.apellido_paterno} ${empleado.apellido_materno}`;
  const esBecario = empleado.tipo === "Becario";
  const TABS = esBecario ? TABS_BECARIO : TABS_EMPLEADO;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => navigate(esBecario ? "/modulos/rh/becarios" : "/modulos/rh/empleados")}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
          ← Volver
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[var(--crm-text)]">{nombreCompleto}</h1>
            {esBecario && <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-bold text-purple-700">BECARIO</span>}
          </div>
          <p className="text-sm text-[var(--crm-text-muted)]">{empleado.puesto} · {empleado.area}</p>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          {!esBecario && (
            <button type="button" onClick={() => generarAuditoriaLaboral(empleado)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
              Auditoría laboral
            </button>
          )}
          {!esBecario && (
            <button type="button" onClick={() => h.setContratoModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Generar contrato
            </button>
          )}
          {!esBecario && (
            <button type="button" onClick={() => h.setTerminacionModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
              Terminar contrato
            </button>
          )}
          {esBecario && canEdit && (
            <button type="button" onClick={() => h.handleConvertir(nombreCompleto)} disabled={h.convirtiendo}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              {h.convirtiendo ? "Convirtiendo..." : "Convertir a empleado"}
            </button>
          )}
          <span className={["inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold", empleado.estatus === "Activo" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"].join(" ")}>
            {empleado.estatus}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        <nav className="-mb-px flex gap-1 min-w-max">
          {TABS.map((t) => (
            <button key={t.key} type="button" onClick={() => setTab(t.key)}
              className={["px-5 py-2.5 text-sm font-semibold transition border-b-2", tab === t.key ? "border-[#312C85] text-[#312C85]" : "border-transparent text-slate-500 hover:text-slate-700"].join(" ")}>
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === "faltas" && (
        <FaltasTab faltas={h.faltas} loading={h.loadingFaltas} canEdit={canEdit}
          onAdd={() => h.setFaltaModal({ open: true, item: null })}
          onEdit={(f) => h.setFaltaModal({ open: true, item: f })}
          onDelete={(f) => h.setDeleteFaltaModal({ open: true, item: f })} />
      )}
      {tab === "vacaciones" && (
        <VacacionesTab vacaciones={h.vacaciones} loading={h.loadingVac} empleado={empleado} canEdit={canEdit}
          updatingEstatusVacId={h.updatingEstatusVacId}
          onAdd={() => h.setVacModal({ open: true, item: null })}
          onEdit={(v) => h.setVacModal({ open: true, item: v })}
          onDelete={(v) => h.setDeleteVacModal({ open: true, item: v })}
          onEstatusChange={h.handleVacacionEstatusChange} />
      )}
      {tab === "permisos" && (
        <PermisosTab permisos={h.permisos} loading={h.loadingPermisos} empleado={empleado} canEdit={canEdit}
          updatingEstatusPermisoId={h.updatingEstatusPermisoId}
          onAdd={() => h.setPermisoModal({ open: true, item: null })}
          onEdit={(p) => h.setPermisoModal({ open: true, item: p })}
          onDelete={(p) => h.setDeletePermisoModal({ open: true, item: p })}
          onEstatusChange={h.handlePermisoEstatusChange} />
      )}
      {tab === "incapacidades" && (
        <IncapacidadesTab incapacidades={h.incapacidades} loading={h.loadingInc} empleado={empleado} canEdit={canEdit}
          updatingEstatusIncId={h.updatingEstatusIncId}
          onAdd={() => h.setIncModal({ open: true, item: null })}
          onEdit={(i) => h.setIncModal({ open: true, item: i })}
          onDelete={(i) => h.setDeleteIncModal({ open: true, item: i })}
          onViewDocs={(i) => h.setIncDocsModal({ open: true, item: i })}
          onEstatusChange={h.handleIncapacidadEstatusChange} />
      )}
      {tab === "amonestaciones" && (
        <AmonestacionesTab amonestaciones={h.amonestaciones} loading={h.loadingAmonestaciones} canEdit={canEdit}
          onAdd={() => h.setAmonestacionModal({ open: true, item: null })}
          onEdit={(a) => h.setAmonestacionModal({ open: true, item: a })}
          onDelete={(a) => h.setDeleteAmonestacionModal({ open: true, item: a })}
          actas={h.actas} loadingActas={h.loadingActas} empleado={empleado}
          onAddActa={() => h.setActaModal({ open: true, item: null })}
          onEditActa={(a) => h.setActaModal({ open: true, item: a })}
          onDeleteActa={(a) => h.setDeleteActaModal({ open: true, item: a })} />
      )}
      {tab === "historial" && (
        <HistorialTab historialIngresos={h.historialIngresos} bajas={h.bajas} loadingHistorial={h.loadingHistorial}
          loadingBajas={h.loadingBajas} empleado={empleado} canEdit={canEdit}
          onAddBaja={() => h.setBajaModal({ open: true, item: null })}
          onEditBaja={(b) => h.setBajaModal({ open: true, item: b })}
          onDeleteBaja={(b) => h.setDeleteBajaModal({ open: true, item: b })}
          onReactivar={() => { h.setFechaReingreso(""); h.setReactivarModal(true); }}
          onFiniquito={(b) => h.setFiniquitoModal({ open: true, baja: b })}
          onRecibo={(b) => h.setReciboModal({ open: true, baja: b })} />
      )}
      {tab === "documentos" && (
        <DocumentosTab documentos={h.documentos} loading={h.loadingDocs} empleado={empleado} canEdit={canEdit}
          uploadingTipo={h.uploadingTipo} deletingDocId={h.deletingDocId}
          onUpload={h.handleUploadDocumento} onDelete={h.handleDeleteDocumento} />
      )}
      {tab === "nomina" && (
        <NominaTab nominas={h.nominas} loadingNominas={h.loadingNominas} adelantos={h.adelantos}
          loadingAdelantos={h.loadingAdelantos} empleado={empleado} canEdit={canEdit}
          updatingEstatusAdelantoId={h.updatingEstatusAdelantoId}
          onAdd={() => h.setNominaModal({ open: true, item: null })}
          onEdit={(n) => h.setNominaModal({ open: true, item: n })}
          onDelete={(n) => h.setDeleteNominaModal({ open: true, item: n })}
          onSaveAdelanto={h.handleSaveAdelanto}
          onUpdateAdelanto={h.handleUpdateAdelanto}
          onDeleteAdelanto={h.handleDeleteAdelanto}
          onAdelantoEstatusChange={h.handleAdelantoEstatusChange} />
      )}
      {tab === "apoyos" && (
        <ApoyosSolidariosTab apoyos={h.apoyos} loading={h.loadingApoyos} empleado={empleado} canEdit={canEdit}
          updatingEstatusId={h.updatingEstatusApoyoId}
          onAdd={() => h.setApoyoModal({ open: true, item: null })}
          onEdit={(a) => h.setApoyoModal({ open: true, item: a })}
          onDelete={(a) => h.setDeleteApoyoModal({ open: true, item: a })}
          onEstatusChange={h.handleApoyoEstatusChange} />
      )}
      {tab === "responsivas" && (
        <ResponsivasTab responsivas={h.responsivas} loading={h.loadingResponsivas} empleado={empleado} canEdit={canEdit}
          onAdd={() => h.setResponsivaModal({ open: true, item: null })}
          onEdit={(r) => h.setResponsivaModal({ open: true, item: r })}
          onDelete={(r) => h.setDeleteResponsivaModal({ open: true, item: r })} />
      )}
      {tab === "reporte" && (
        <ReporteTab empleado={empleado} faltas={h.faltas} vacaciones={h.vacaciones} permisos={h.permisos}
          incapacidades={h.incapacidades} bajas={h.bajas} amonestaciones={h.amonestaciones}
          responsivas={h.responsivas} actas={h.actas} />
      )}

      <EmpleadoDetailModals {...h} empleadoId={empleadoId} canEdit={canEdit} />
    </div>
  );
}
