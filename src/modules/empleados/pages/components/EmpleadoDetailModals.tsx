import { DeleteConfirmModal } from "@/components/ui/DeleteConfirmModal";
import { FaltaModal } from "../../components/FaltaModal";
import { VacacionModal } from "../../components/VacacionModal";
import { PermisoModal } from "../../components/PermisoModal";
import { IncapacidadModal } from "../../components/IncapacidadModal";
import { IncapacidadDocsModal } from "../../components/IncapacidadDocsModal";
import { BajaModal } from "../../components/BajaModal";
import { AmonestacionModal } from "../../components/AmonestacionModal";
import { NominaModal } from "../../components/NominaModal";
import { ApoSolidarioModal } from "../../components/ApoSolidarioModal";
import { ResponsivaModal } from "../../components/ResponsivaModal";
import { ActaAdministrativaModal } from "../../components/ActaAdministrativaModal";
import { FiniquitoModal } from "../../components/FiniquitoModal";
import { ReciboFiniquitoModal } from "../../components/ReciboFiniquitoModal";
import { ContratoModal } from "../../components/ContratoModal";
import { TerminacionContratoModal } from "../../components/TerminacionContratoModal";
import { calcularAntigüedad, calcularDerechoVacaciones } from "../../services/vacaciones.api";
import type { UseEmpleadoDetailReturn } from "../hooks/useEmpleadoDetail";

function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

type Props = UseEmpleadoDetailReturn & { empleadoId: number; canEdit: boolean };

export function EmpleadoDetailModals({ empleadoId, canEdit, ...h }: Props) {
  const { empleado } = h;
  if (!empleado) return null;

  const ant = calcularAntigüedad(empleado.fecha_ingreso);
  const der = calcularDerechoVacaciones(ant);
  const derProximo = calcularDerechoVacaciones(ant + 1);
  const ocup = h.vacaciones
    .filter((v) => (v.estatus === "Aprobada" || v.estatus === "Pendiente") && v.id !== h.vacModal.item?.id)
    .reduce((s, v) => s + v.dias, 0);

  return (
    <>
      {/* Faltas */}
      {h.faltaModal.open && (
        <FaltaModal empleadoId={empleadoId} initial={h.faltaModal.item} onSave={h.handleSaveFalta} onClose={() => h.setFaltaModal({ open: false, item: null })} />
      )}
      {h.deleteFaltaModal.open && h.deleteFaltaModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar falta" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteFaltaModal.item.id} entityLabel={`Falta del ${formatDate(h.deleteFaltaModal.item.fecha)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta falta"
          onConfirm={h.handleDeleteFalta} onClose={() => h.setDeleteFaltaModal({ open: false, item: null })} />
      )}

      {/* Vacaciones */}
      {h.vacModal.open && (
        <VacacionModal
          empleadoId={empleadoId}
          fechaIngreso={empleado.fecha_ingreso}
          sueldoMensual={parseFloat(empleado.sueldo)}
          diasCorresponden={der}
          diasDisponibles={Math.max(0, der - ocup)}
          diasDisponiblesAnticipado={Math.max(0, derProximo - ocup)}
          initial={h.vacModal.item}
          onSave={h.handleSaveVacacion}
          onClose={() => h.setVacModal({ open: false, item: null })}
        />
      )}
      {h.rechazoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-1 text-base font-bold text-slate-800">Motivo de rechazo</h3>
            <p className="mb-4 text-sm text-slate-500">Indica la razón por la que se rechazan las vacaciones (opcional).</p>
            <textarea
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-2 focus:ring-[#312C85]/10 resize-none"
              rows={3} placeholder="Ej. No hay cobertura en esas fechas..."
              value={h.rechazoMotivo} onChange={(e) => h.setRechazoMotivo(e.target.value)} autoFocus
            />
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" onClick={() => h.setRechazoModal(null)} className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200">Cancelar</button>
              <button type="button" onClick={h.handleConfirmarRechazo} disabled={h.updatingEstatusVacId !== null} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {h.updatingEstatusVacId !== null ? "Guardando..." : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      )}
      {h.deleteVacModal.open && h.deleteVacModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar vacación" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteVacModal.item.id} entityLabel={`Vacación del ${formatDate(h.deleteVacModal.item.fecha_inicio)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta vacación"
          onConfirm={h.handleDeleteVacacion} onClose={() => h.setDeleteVacModal({ open: false, item: null })} />
      )}

      {/* Permisos */}
      {h.permisoModal.open && (
        <PermisoModal empleadoId={empleadoId} initial={h.permisoModal.item} onSave={h.handleSavePermiso} onClose={() => h.setPermisoModal({ open: false, item: null })} />
      )}
      {h.rechazoPermisoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-1 text-base font-bold text-slate-800">Motivo de rechazo</h3>
            <p className="mb-4 text-sm text-slate-500">Indica la razón por la que se rechaza el permiso (opcional).</p>
            <textarea
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-2 focus:ring-[#312C85]/10 resize-none"
              rows={3} placeholder="Ej. No hay personal suficiente ese día..."
              value={h.rechazoPermisoMotivo} onChange={(e) => h.setRechazoPermisoMotivo(e.target.value)} autoFocus
            />
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" onClick={() => h.setRechazoPermisoModal(null)} className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200">Cancelar</button>
              <button type="button" onClick={h.handleConfirmarRechazoPermiso} disabled={h.updatingEstatusPermisoId !== null} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {h.updatingEstatusPermisoId !== null ? "Guardando..." : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      )}
      {h.deletePermisoModal.open && h.deletePermisoModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar permiso" subtitle="Esta acción no se puede deshacer."
          entityId={h.deletePermisoModal.item.id} entityLabel={`Permiso del ${formatDate(h.deletePermisoModal.item.fecha)}`}
          descriptionPrefix="Estás a punto de eliminar el" fallbackLabel="este permiso"
          onConfirm={h.handleDeletePermiso} onClose={() => h.setDeletePermisoModal({ open: false, item: null })} />
      )}

      {/* Incapacidades */}
      {h.incModal.open && (
        <IncapacidadModal empleadoId={empleadoId} initial={h.incModal.item} onSave={h.handleSaveIncapacidad} onClose={() => h.setIncModal({ open: false, item: null })} />
      )}
      {h.rechazoIncapacidadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-1 text-base font-bold text-slate-800">Motivo de rechazo</h3>
            <p className="mb-4 text-sm text-slate-500">Indica la razón por la que se rechaza la incapacidad (opcional).</p>
            <textarea
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-2 focus:ring-[#312C85]/10 resize-none"
              rows={3} placeholder="Ej. Documentación incompleta..."
              value={h.rechazoIncapacidadMotivo} onChange={(e) => h.setRechazoIncapacidadMotivo(e.target.value)} autoFocus
            />
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" onClick={() => h.setRechazoIncapacidadModal(null)} className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200">Cancelar</button>
              <button type="button" onClick={h.handleConfirmarRechazoIncapacidad} disabled={h.updatingEstatusIncId !== null} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {h.updatingEstatusIncId !== null ? "Guardando..." : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      )}
      {h.incDocsModal.open && h.incDocsModal.item && (
        <IncapacidadDocsModal incapacidad={h.incDocsModal.item} empleadoId={empleadoId} canEdit={canEdit} onClose={() => h.setIncDocsModal({ open: false, item: null })} />
      )}
      {h.deleteIncModal.open && h.deleteIncModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar incapacidad" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteIncModal.item.id} entityLabel={`Incapacidad del ${formatDate(h.deleteIncModal.item.fecha_inicio)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta incapacidad"
          onConfirm={h.handleDeleteIncapacidad} onClose={() => h.setDeleteIncModal({ open: false, item: null })} />
      )}

      {/* Amonestaciones */}
      {h.amonestacionModal.open && (
        <AmonestacionModal empleadoId={empleadoId} initial={h.amonestacionModal.item} onSave={h.handleSaveAmonestacion} onClose={() => h.setAmonestacionModal({ open: false, item: null })} />
      )}
      {h.deleteAmonestacionModal.open && h.deleteAmonestacionModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar amonestación" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteAmonestacionModal.item.id} entityLabel={`Amonestación del ${formatDate(h.deleteAmonestacionModal.item.fecha)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta amonestación"
          onConfirm={h.handleDeleteAmonestacion} onClose={() => h.setDeleteAmonestacionModal({ open: false, item: null })} />
      )}

      {/* Bajas */}
      {h.bajaModal.open && (
        <BajaModal empleadoId={empleadoId} empleado={empleado} initial={h.bajaModal.item} onSave={h.handleSaveBaja} onClose={() => h.setBajaModal({ open: false, item: null })} />
      )}
      {h.deleteBajaModal.open && h.deleteBajaModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar baja" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteBajaModal.item.id} entityLabel={`Baja del ${formatDate(h.deleteBajaModal.item.fecha_baja)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta baja"
          onConfirm={h.handleDeleteBaja} onClose={() => h.setDeleteBajaModal({ open: false, item: null })} />
      )}

      {/* Reactivar empleado */}
      {h.reactivarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="mb-1 text-base font-semibold text-[var(--crm-text)]">Reactivar empleado</h2>
            <p className="mb-4 text-sm text-[var(--crm-text-muted)]">Ingresa la fecha de reingreso del empleado.</p>
            <label className="mb-1 block text-xs font-medium text-[var(--crm-text-muted)]">Fecha de reingreso</label>
            <input type="date" value={h.fechaReingreso} onChange={(e) => h.setFechaReingreso(e.target.value)}
              className="w-full rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] px-3 py-2 text-sm text-[var(--crm-text)] focus:outline-none focus:ring-2 focus:ring-emerald-500" />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => h.setReactivarModal(false)} className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--crm-text-muted)] hover:bg-[var(--crm-hover)]">Cancelar</button>
              <button type="button" onClick={h.handleReactivar} disabled={!h.fechaReingreso || h.reactivando}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50">
                {h.reactivando ? "Reactivando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adelantos — rechazo */}
      {h.rechazoAdelantoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="mb-1 text-base font-bold text-slate-800">Motivo de rechazo</h3>
            <p className="mb-4 text-sm text-slate-500">Indica la razón por la que se rechaza el adelanto (opcional).</p>
            <textarea
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-2 focus:ring-[#312C85]/10 resize-none"
              rows={3} placeholder="Ej. No hay liquidez disponible este mes..."
              value={h.rechazoAdelantoMotivo} onChange={(e) => h.setRechazoAdelantoMotivo(e.target.value)} autoFocus
            />
            <div className="mt-4 flex justify-center gap-3">
              <button type="button" onClick={() => h.setRechazoAdelantoModal(null)} className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200">Cancelar</button>
              <button type="button" onClick={h.handleConfirmarRechazoAdelanto} disabled={h.updatingEstatusAdelantoId !== null} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
                {h.updatingEstatusAdelantoId !== null ? "Guardando..." : "Confirmar rechazo"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nómina */}
      {h.nominaModal.open && (
        <NominaModal
          empleadoId={empleadoId}
          sueldoMensual={parseFloat(empleado.sueldo)}
          periodicidad={empleado.periodicidad_sueldo ?? "Quincenal"}
          initial={h.nominaModal.item}
          adelantosPendientes={h.adelantos.filter((a) => a.estatus !== "Liquidado" && a.estatus !== "Rechazado")}
          onSave={h.handleSaveNomina}
          onApplyAdelantos={h.handleApplyAdelantos}
          onClose={() => h.setNominaModal({ open: false, item: null })}
        />
      )}
      {h.deleteNominaModal.open && h.deleteNominaModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar pago de nómina" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteNominaModal.item.id} entityLabel={`Pago del ${formatDate(h.deleteNominaModal.item.fecha_pago)}`}
          descriptionPrefix="Estás a punto de eliminar el" fallbackLabel="este pago"
          onConfirm={h.handleDeleteNomina} onClose={() => h.setDeleteNominaModal({ open: false, item: null })} />
      )}
      {/* Apoyos solidarios */}
      {h.apoyoModal.open && (
        <ApoSolidarioModal empleadoId={empleadoId} initial={h.apoyoModal.item} onSave={h.handleSaveApoyo} onClose={() => h.setApoyoModal({ open: false, item: null })} />
      )}
      {h.deleteApoyoModal.open && h.deleteApoyoModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar apoyo solidario" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteApoyoModal.item.id} entityLabel={`Apoyo del ${formatDate(h.deleteApoyoModal.item.fecha_incidente)}`}
          descriptionPrefix="Estás a punto de eliminar el" fallbackLabel="este apoyo"
          onConfirm={h.handleDeleteApoyo} onClose={() => h.setDeleteApoyoModal({ open: false, item: null })} />
      )}

      {/* Responsivas */}
      {h.responsivaModal.open && (
        <ResponsivaModal empleado={empleado} item={h.responsivaModal.item} onSave={h.handleSaveResponsiva} onClose={() => h.setResponsivaModal({ open: false, item: null })} />
      )}
      {h.deleteResponsivaModal.open && h.deleteResponsivaModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar responsiva" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteResponsivaModal.item.id} entityLabel={`Responsiva de ${h.deleteResponsivaModal.item.tipo}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta responsiva"
          onConfirm={h.handleDeleteResponsiva} onClose={() => h.setDeleteResponsivaModal({ open: false, item: null })} />
      )}

      {/* Actas administrativas */}
      {h.actaModal.open && (
        <ActaAdministrativaModal empleadoId={empleadoId} initial={h.actaModal.item} onSave={h.handleSaveActa} onClose={() => h.setActaModal({ open: false, item: null })} />
      )}
      {h.deleteActaModal.open && h.deleteActaModal.item && (
        <DeleteConfirmModal isOpen title="Eliminar acta administrativa" subtitle="Esta acción no se puede deshacer."
          entityId={h.deleteActaModal.item.id} entityLabel={`Acta del ${formatDate(h.deleteActaModal.item.fecha_acta)}`}
          descriptionPrefix="Estás a punto de eliminar la" fallbackLabel="esta acta"
          onConfirm={h.handleDeleteActa} onClose={() => h.setDeleteActaModal({ open: false, item: null })} />
      )}

      {/* Finiquito */}
      {h.finiquitoModal.open && h.finiquitoModal.baja && (
        <FiniquitoModal empleado={empleado} baja={h.finiquitoModal.baja} onClose={() => h.setFiniquitoModal({ open: false, baja: null })} />
      )}

      {/* Recibo de Finiquito */}
      {h.reciboModal.open && h.reciboModal.baja && (
        <ReciboFiniquitoModal empleado={empleado} baja={h.reciboModal.baja} onClose={() => h.setReciboModal({ open: false, baja: null })} />
      )}

      {/* Contrato */}
      {h.contratoModal && <ContratoModal empleado={empleado} onClose={() => h.setContratoModal(false)} />}
      {h.terminacionModal && <TerminacionContratoModal empleado={empleado} onClose={() => h.setTerminacionModal(false)} />}
    </>
  );
}
