import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getEmpleado, convertirAEmpleado, type Empleado } from "../../services/empleados.api";
import { getFaltasByEmpleado, createFalta, updateFalta, deleteFalta, type Falta, type CreateFaltaPayload, type UpdateFaltaPayload } from "../../services/faltas.api";
import { getVacacionesByEmpleado, createVacacion, updateVacacion, deleteVacacion, type Vacacion, type CreateVacacionPayload, type UpdateVacacionPayload } from "../../services/vacaciones.api";
import { getPermisosByEmpleado, createPermiso, updatePermiso, deletePermiso, type PermisoEmpleado, type CreatePermisoPayload, type UpdatePermisoPayload } from "../../services/permisos.api";
import { getIncapacidadesByEmpleado, createIncapacidad, updateIncapacidad, deleteIncapacidad, type Incapacidad, type CreateIncapacidadPayload, type UpdateIncapacidadPayload } from "../../services/incapacidades.api";
import { getBajasByEmpleado, createBaja, updateBaja, deleteBaja, type Baja, type CreateBajaPayload, type UpdateBajaPayload } from "../../services/bajas.api";
import { getDocumentosByEmpleado, uploadDocumento, deleteDocumento, type DocumentoEmpleado } from "../../services/documentos.api";
import { getHistorialIngresos, reactivarEmpleado, type HistorialIngreso } from "../../services/historial-ingreso.api";
import { getAmonestacionesByEmpleado, createAmonestacion, updateAmonestacion, deleteAmonestacion, type Amonestacion, type CreateAmonestacionPayload, type UpdateAmonestacionPayload } from "../../services/amonestaciones.api";
import { getNominasByEmpleado, createNomina, updateNomina, deleteNomina, type NominaEmpleado, type CreateNominaPayload, type UpdateNominaPayload } from "../../services/nominas.api";
import { getAdelantosByEmpleado, createAdelanto, updateAdelanto, deleteAdelanto, type AdelantoEmpleado, type CreateAdelantoPayload, type UpdateAdelantoPayload } from "../../services/adelantos.api";
import { getApoyosByEmpleado, createApoSolidario, updateApoSolidario, deleteApoSolidario, type ApoSolidario, type CreateApoSolidarioPayload, type UpdateApoSolidarioPayload } from "../../services/apoyos-solidarios.api";
import { getResponsivasByEmpleado, createResponsiva, updateResponsiva, deleteResponsiva, type ResponsivaEmpleado } from "../../services/responsivas.api";
import { getActasByEmpleado, createActa, updateActa, deleteActa, type ActaAdministrativa, type CreateActaPayload, type UpdateActaPayload } from "../../services/actas-administrativas.api";
import { generarSolicitudVacaciones, generarActaEntregaPuesto } from "../../utils/documentos-rh";

export type Tab = "faltas" | "vacaciones" | "permisos" | "incapacidades" | "amonestaciones" | "historial" | "documentos" | "reporte" | "nomina" | "apoyos" | "responsivas";

type ModalState<T> = { open: boolean; item: T | null };
function modal<T>(item: T | null = null): ModalState<T> { return { open: item !== null, item }; }
function closedModal<T>(): ModalState<T> { return { open: false, item: null }; }
function openModal<T>(item: T | null = null): ModalState<T> { return { open: true, item }; }

export function useEmpleadoDetail(empleadoId: number, initialTab: Tab) {
  const navigate = useNavigate();

  const [empleado, setEmpleado] = useState<Empleado | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [convirtiendo, setConvirtiendo] = useState(false);
  const [contratoModal, setContratoModal] = useState(false);
  const [terminacionModal, setTerminacionModal] = useState(false);

  // Faltas
  const [faltas, setFaltas] = useState<Falta[]>([]);
  const [loadingFaltas, setLoadingFaltas] = useState(true);
  const [faltaModal, setFaltaModal] = useState<ModalState<Falta>>(closedModal());
  const [deleteFaltaModal, setDeleteFaltaModal] = useState<ModalState<Falta>>(closedModal());

  // Vacaciones
  const [vacaciones, setVacaciones] = useState<Vacacion[]>([]);
  const [loadingVac, setLoadingVac] = useState(true);
  const [vacModal, setVacModal] = useState<ModalState<Vacacion>>(closedModal());
  const [deleteVacModal, setDeleteVacModal] = useState<ModalState<Vacacion>>(closedModal());
  const [updatingEstatusVacId, setUpdatingEstatusVacId] = useState<number | null>(null);
  const [rechazoModal, setRechazoModal] = useState<{ vacId: number } | null>(null);
  const [rechazoMotivo, setRechazoMotivo] = useState("");

  // Permisos
  const [permisos, setPermisos] = useState<PermisoEmpleado[]>([]);
  const [loadingPermisos, setLoadingPermisos] = useState(true);
  const [permisoModal, setPermisoModal] = useState<ModalState<PermisoEmpleado>>(closedModal());
  const [deletePermisoModal, setDeletePermisoModal] = useState<ModalState<PermisoEmpleado>>(closedModal());
  const [updatingEstatusPermisoId, setUpdatingEstatusPermisoId] = useState<number | null>(null);
  const [rechazoPermisoModal, setRechazoPermisoModal] = useState<{ permisoId: number } | null>(null);
  const [rechazoPermisoMotivo, setRechazoPermisoMotivo] = useState("");

  // Incapacidades
  const [incapacidades, setIncapacidades] = useState<Incapacidad[]>([]);
  const [loadingInc, setLoadingInc] = useState(true);
  const [incModal, setIncModal] = useState<ModalState<Incapacidad>>(closedModal());
  const [deleteIncModal, setDeleteIncModal] = useState<ModalState<Incapacidad>>(closedModal());
  const [incDocsModal, setIncDocsModal] = useState<ModalState<Incapacidad>>(closedModal());
  const [updatingEstatusIncId, setUpdatingEstatusIncId] = useState<number | null>(null);
  const [rechazoIncapacidadModal, setRechazoIncapacidadModal] = useState<{ incId: number } | null>(null);
  const [rechazoIncapacidadMotivo, setRechazoIncapacidadMotivo] = useState("");

  // Amonestaciones
  const [amonestaciones, setAmonestaciones] = useState<Amonestacion[]>([]);
  const [loadingAmonestaciones, setLoadingAmonestaciones] = useState(true);
  const [amonestacionModal, setAmonestacionModal] = useState<ModalState<Amonestacion>>(closedModal());
  const [deleteAmonestacionModal, setDeleteAmonestacionModal] = useState<ModalState<Amonestacion>>(closedModal());

  // Historial / Bajas
  const [historialIngresos, setHistorialIngresos] = useState<HistorialIngreso[]>([]);
  const [loadingHistorial, setLoadingHistorial] = useState(true);
  const [bajas, setBajas] = useState<Baja[]>([]);
  const [loadingBajas, setLoadingBajas] = useState(true);
  const [bajaModal, setBajaModal] = useState<ModalState<Baja>>(closedModal());
  const [deleteBajaModal, setDeleteBajaModal] = useState<ModalState<Baja>>(closedModal());
  const [reactivando, setReactivando] = useState(false);
  const [reactivarModal, setReactivarModal] = useState(false);
  const [fechaReingreso, setFechaReingreso] = useState("");

  // Documentos
  const [documentos, setDocumentos] = useState<DocumentoEmpleado[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [uploadingTipo, setUploadingTipo] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<number | null>(null);

  // Nóminas
  const [nominas, setNominas] = useState<NominaEmpleado[]>([]);
  const [loadingNominas, setLoadingNominas] = useState(true);
  const [nominaModal, setNominaModal] = useState<ModalState<NominaEmpleado>>(closedModal());
  const [deleteNominaModal, setDeleteNominaModal] = useState<ModalState<NominaEmpleado>>(closedModal());

  // Adelantos
  const [adelantos, setAdelantos] = useState<AdelantoEmpleado[]>([]);
  const [loadingAdelantos, setLoadingAdelantos] = useState(true);
  const [updatingEstatusAdelantoId, setUpdatingEstatusAdelantoId] = useState<number | null>(null);
  const [rechazoAdelantoModal, setRechazoAdelantoModal] = useState<{ adelantoId: number } | null>(null);
  const [rechazoAdelantoMotivo, setRechazoAdelantoMotivo] = useState("");

  // Apoyos solidarios
  const [apoyos, setApoyos] = useState<ApoSolidario[]>([]);
  const [loadingApoyos, setLoadingApoyos] = useState(true);
  const [apoyoModal, setApoyoModal] = useState<ModalState<ApoSolidario>>(closedModal());
  const [deleteApoyoModal, setDeleteApoyoModal] = useState<ModalState<ApoSolidario>>(closedModal());
  const [updatingEstatusApoyoId, setUpdatingEstatusApoyoId] = useState<number | null>(null);

  // Responsivas
  const [responsivas, setResponsivas] = useState<ResponsivaEmpleado[]>([]);
  const [loadingResponsivas, setLoadingResponsivas] = useState(true);
  const [responsivaModal, setResponsivaModal] = useState<ModalState<ResponsivaEmpleado>>(closedModal());
  const [deleteResponsivaModal, setDeleteResponsivaModal] = useState<ModalState<ResponsivaEmpleado>>(closedModal());

  // Actas administrativas
  const [actas, setActas] = useState<ActaAdministrativa[]>([]);
  const [loadingActas, setLoadingActas] = useState(true);
  const [actaModal, setActaModal] = useState<ModalState<ActaAdministrativa>>(closedModal());
  const [deleteActaModal, setDeleteActaModal] = useState<ModalState<ActaAdministrativa>>(closedModal());

  // Finiquito
  const [finiquitoModal, setFiniquitoModal] = useState<{ open: boolean; baja: Baja | null }>({ open: false, baja: null });
  const [reciboModal, setReciboModal] = useState<{ open: boolean; baja: Baja | null }>({ open: false, baja: null });

  // ── Loaders ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!empleadoId) return;
    getEmpleado(empleadoId)
      .then(setEmpleado)
      .catch(() => navigate("/modulos/rh/empleados", { replace: true }));
  }, [empleadoId, navigate]);

  const loadFaltas = async () => { setLoadingFaltas(true); try { setFaltas(await getFaltasByEmpleado(empleadoId)); } finally { setLoadingFaltas(false); } };
  const loadVacaciones = async () => { setLoadingVac(true); try { setVacaciones(await getVacacionesByEmpleado(empleadoId)); } finally { setLoadingVac(false); } };
  const loadPermisos = async () => { setLoadingPermisos(true); try { setPermisos(await getPermisosByEmpleado(empleadoId)); } finally { setLoadingPermisos(false); } };
  const loadIncapacidades = async () => { setLoadingInc(true); try { setIncapacidades(await getIncapacidadesByEmpleado(empleadoId)); } finally { setLoadingInc(false); } };
  const loadAmonestaciones = async () => { setLoadingAmonestaciones(true); try { setAmonestaciones(await getAmonestacionesByEmpleado(empleadoId)); } finally { setLoadingAmonestaciones(false); } };
  const loadBajas = async () => { setLoadingBajas(true); try { setBajas(await getBajasByEmpleado(empleadoId)); } finally { setLoadingBajas(false); } };
  const loadHistorial = async () => { setLoadingHistorial(true); try { setHistorialIngresos(await getHistorialIngresos(empleadoId)); } finally { setLoadingHistorial(false); } };
  const loadDocumentos = async () => { setLoadingDocs(true); try { setDocumentos(await getDocumentosByEmpleado(empleadoId)); } finally { setLoadingDocs(false); } };
  const loadNominas = async () => { setLoadingNominas(true); try { setNominas(await getNominasByEmpleado(empleadoId)); } finally { setLoadingNominas(false); } };
  const loadAdelantos = async () => { setLoadingAdelantos(true); try { setAdelantos(await getAdelantosByEmpleado(empleadoId)); } finally { setLoadingAdelantos(false); } };
  const loadApoyos = async () => { setLoadingApoyos(true); try { setApoyos(await getApoyosByEmpleado(empleadoId)); } finally { setLoadingApoyos(false); } };
  const loadResponsivas = async () => { setLoadingResponsivas(true); try { setResponsivas(await getResponsivasByEmpleado(empleadoId)); } finally { setLoadingResponsivas(false); } };
  const loadActas = async () => { setLoadingActas(true); try { setActas(await getActasByEmpleado(empleadoId)); } finally { setLoadingActas(false); } };

  useEffect(() => { if (empleadoId) void loadFaltas(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadVacaciones(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadPermisos(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadIncapacidades(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadAmonestaciones(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) { void loadBajas(); void loadHistorial(); } }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadDocumentos(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadNominas(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadAdelantos(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadApoyos(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadResponsivas(); }, [empleadoId]);
  useEffect(() => { if (empleadoId) void loadActas(); }, [empleadoId]);

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleConvertir = async (nombreCompleto: string) => {
    if (!confirm(`¿Convertir a ${nombreCompleto} de Becario a Empleado? Esta acción no se puede deshacer.`)) return;
    setConvirtiendo(true);
    try { const updated = await convertirAEmpleado(empleadoId); setEmpleado(updated); toast.success("Becario convertido a empleado exitosamente"); }
    catch { toast.error("No se pudo realizar la conversión"); }
    finally { setConvirtiendo(false); }
  };

  const handleSaveFalta = async (data: CreateFaltaPayload | UpdateFaltaPayload) => {
    if (faltaModal.item) { await updateFalta(faltaModal.item.id, data as UpdateFaltaPayload); toast.success("Falta actualizada"); }
    else { await createFalta(data as CreateFaltaPayload); toast.success("Falta registrada"); }
    await loadFaltas();
  };
  const handleDeleteFalta = async (id: number): Promise<string | null> => {
    try { await deleteFalta(id); await loadFaltas(); toast.success("Falta eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleSaveVacacion = async (data: CreateVacacionPayload | UpdateVacacionPayload): Promise<Vacacion> => {
    let saved: Vacacion;
    if (vacModal.item) { saved = await updateVacacion(vacModal.item.id, data as UpdateVacacionPayload); toast.success("Vacación actualizada"); }
    else { saved = await createVacacion(data as CreateVacacionPayload); toast.success("Vacación registrada"); }
    const todasParaDoc = vacModal.item ? vacaciones.map((v) => (v.id === saved.id ? saved : v)) : [...vacaciones, saved];
    if (empleado) generarSolicitudVacaciones(empleado, saved, todasParaDoc, saved.tipo === "Adelanto").catch(() => {});
    await loadVacaciones();
    return saved;
  };
  const handleDeleteVacacion = async (id: number): Promise<string | null> => {
    try { await deleteVacacion(id); await loadVacaciones(); toast.success("Vacación eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };
  const handleVacacionEstatusChange = async (vacId: number, estatus: string) => {
    if (estatus === "Rechazada") { setRechazoMotivo(""); setRechazoModal({ vacId }); return; }
    setUpdatingEstatusVacId(vacId);
    try { await updateVacacion(vacId, { estatus: estatus as "Pendiente" | "Aprobada" | "Rechazada", motivo_rechazo: null }); await loadVacaciones(); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusVacId(null); }
  };
  const handleConfirmarRechazo = async () => {
    if (!rechazoModal) return;
    setUpdatingEstatusVacId(rechazoModal.vacId);
    try { await updateVacacion(rechazoModal.vacId, { estatus: "Rechazada", motivo_rechazo: rechazoMotivo.trim() || null, prima_vacacional: null }); await loadVacaciones(); setRechazoModal(null); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusVacId(null); }
  };

  const handleSavePermiso = async (data: CreatePermisoPayload | UpdatePermisoPayload) => {
    if (permisoModal.item) { await updatePermiso(permisoModal.item.id, data as UpdatePermisoPayload); toast.success("Permiso actualizado"); }
    else { await createPermiso(data as CreatePermisoPayload); toast.success("Permiso registrado"); }
    await loadPermisos();
  };
  const handleDeletePermiso = async (id: number): Promise<string | null> => {
    try { await deletePermiso(id); await loadPermisos(); toast.success("Permiso eliminado"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };
  const handlePermisoEstatusChange = async (permisoId: number, estatus: string) => {
    if (estatus === "Rechazado") { setRechazoPermisoMotivo(""); setRechazoPermisoModal({ permisoId }); return; }
    setUpdatingEstatusPermisoId(permisoId);
    try { await updatePermiso(permisoId, { estatus: estatus as "Pendiente" | "Aprobado" | "Rechazado", motivo_rechazo: null }); await loadPermisos(); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusPermisoId(null); }
  };
  const handleConfirmarRechazoPermiso = async () => {
    if (!rechazoPermisoModal) return;
    setUpdatingEstatusPermisoId(rechazoPermisoModal.permisoId);
    try {
      await updatePermiso(rechazoPermisoModal.permisoId, { estatus: "Rechazado", motivo_rechazo: rechazoPermisoMotivo.trim() || null });
      await loadPermisos();
      setRechazoPermisoModal(null);
    }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusPermisoId(null); }
  };

  const handleSaveIncapacidad = async (data: CreateIncapacidadPayload | UpdateIncapacidadPayload) => {
    if (incModal.item) { const u = await updateIncapacidad(incModal.item.id, data as UpdateIncapacidadPayload); toast.success("Incapacidad actualizada"); await loadIncapacidades(); return u; }
    else { const c = await createIncapacidad(data as CreateIncapacidadPayload); toast.success("Incapacidad registrada"); await loadIncapacidades(); return c; }
  };
  const handleDeleteIncapacidad = async (id: number): Promise<string | null> => {
    try { await deleteIncapacidad(id); await loadIncapacidades(); toast.success("Incapacidad eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };
  const handleIncapacidadEstatusChange = async (incId: number, estatus: string) => {
    if (estatus === "Rechazada") { setRechazoIncapacidadMotivo(""); setRechazoIncapacidadModal({ incId }); return; }
    setUpdatingEstatusIncId(incId);
    try { await updateIncapacidad(incId, { estatus: estatus as "Pendiente" | "Aprobada" | "Rechazada", motivo_rechazo: null }); await loadIncapacidades(); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusIncId(null); }
  };
  const handleConfirmarRechazoIncapacidad = async () => {
    if (!rechazoIncapacidadModal) return;
    setUpdatingEstatusIncId(rechazoIncapacidadModal.incId);
    try {
      await updateIncapacidad(rechazoIncapacidadModal.incId, { estatus: "Rechazada", motivo_rechazo: rechazoIncapacidadMotivo.trim() || null });
      await loadIncapacidades();
      setRechazoIncapacidadModal(null);
    }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusIncId(null); }
  };

  const handleSaveAmonestacion = async (data: CreateAmonestacionPayload | UpdateAmonestacionPayload) => {
    if (amonestacionModal.item) { await updateAmonestacion(amonestacionModal.item.id, data as UpdateAmonestacionPayload); toast.success("Amonestación actualizada"); }
    else { await createAmonestacion(data as CreateAmonestacionPayload); toast.success("Amonestación registrada"); }
    await loadAmonestaciones();
  };
  const handleDeleteAmonestacion = async (id: number): Promise<string | null> => {
    try { await deleteAmonestacion(id); await loadAmonestaciones(); toast.success("Amonestación eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleSaveBaja = async (data: CreateBajaPayload | UpdateBajaPayload) => {
    if (bajaModal.item) { await updateBaja(bajaModal.item.id, data as UpdateBajaPayload); toast.success("Baja actualizada"); }
    else {
      await createBaja(data as CreateBajaPayload);
      toast.success("Baja registrada");
      getEmpleado(empleadoId).then(setEmpleado).catch(() => null);
      if (empleado) generarActaEntregaPuesto(empleado, data as CreateBajaPayload).catch(() => null);
    }
    await loadBajas();
  };
  const handleDeleteBaja = async (id: number): Promise<string | null> => {
    try { await deleteBaja(id); await loadBajas(); toast.success("Baja eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };
  const handleReactivar = async () => {
    if (!fechaReingreso) return;
    setReactivando(true);
    try { await reactivarEmpleado(empleadoId, fechaReingreso); toast.success("Empleado reactivado"); setReactivarModal(false); setFechaReingreso(""); getEmpleado(empleadoId).then(setEmpleado).catch(() => null); await loadHistorial(); }
    catch (err) { toast.error(err instanceof Error ? err.message : "No se pudo reactivar."); }
    finally { setReactivando(false); }
  };

  const handleSaveNomina = async (data: CreateNominaPayload | UpdateNominaPayload) => {
    if (nominaModal.item) { await updateNomina(nominaModal.item.id, data as UpdateNominaPayload); toast.success("Nómina actualizada"); }
    else { await createNomina(data as CreateNominaPayload); toast.success("Pago registrado"); }
    await loadNominas();
  };
  const handleDeleteNomina = async (id: number): Promise<string | null> => {
    try { await deleteNomina(id); await loadNominas(); toast.success("Pago eliminado"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleSaveAdelanto = async (data: CreateAdelantoPayload) => { await createAdelanto(data); toast.success("Adelanto registrado"); await loadAdelantos(); };
  const handleUpdateAdelanto = async (id: number, data: UpdateAdelantoPayload) => { await updateAdelanto(id, data); toast.success("Adelanto actualizado"); await loadAdelantos(); };
  const handleAdelantoEstatusChange = async (adelantoId: number, estatus: string) => {
    if (estatus === "Rechazado") { setRechazoAdelantoMotivo(""); setRechazoAdelantoModal({ adelantoId }); return; }
    setUpdatingEstatusAdelantoId(adelantoId);
    try { await updateAdelanto(adelantoId, { estatus, motivo_rechazo: null }); await loadAdelantos(); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusAdelantoId(null); }
  };
  const handleConfirmarRechazoAdelanto = async () => {
    if (!rechazoAdelantoModal) return;
    setUpdatingEstatusAdelantoId(rechazoAdelantoModal.adelantoId);
    try {
      await updateAdelanto(rechazoAdelantoModal.adelantoId, { estatus: "Rechazado", motivo_rechazo: rechazoAdelantoMotivo.trim() || null });
      await loadAdelantos();
      setRechazoAdelantoModal(null);
    }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusAdelantoId(null); }
  };
  const handleApplyAdelantos = async (deductions: { id: number; monto: number }[]) => {
    for (const d of deductions) {
      const a = adelantos.find((x) => x.id === d.id);
      if (!a) continue;
      await updateAdelanto(d.id, { monto_recuperado: parseFloat(a.monto_recuperado) + d.monto });
    }
    await loadAdelantos();
  };
  const handleDeleteAdelanto = async (id: number): Promise<string | null> => {
    try { await deleteAdelanto(id); await loadAdelantos(); toast.success("Adelanto eliminado"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleSaveApoyo = async (data: CreateApoSolidarioPayload | UpdateApoSolidarioPayload) => {
    if (apoyoModal.item) { await updateApoSolidario(apoyoModal.item.id, data as UpdateApoSolidarioPayload); toast.success("Apoyo actualizado"); }
    else { await createApoSolidario(data as CreateApoSolidarioPayload); toast.success("Apoyo registrado"); }
    await loadApoyos();
  };
  const handleDeleteApoyo = async (id: number): Promise<string | null> => {
    try { await deleteApoSolidario(id); await loadApoyos(); toast.success("Apoyo eliminado"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };
  const handleApoyoEstatusChange = async (id: number, estatus: string) => {
    setUpdatingEstatusApoyoId(id);
    try { await updateApoSolidario(id, { estatus: estatus as "Pendiente" | "Autorizado" | "Cancelado" }); await loadApoyos(); }
    catch { toast.error("No se pudo actualizar el estatus"); }
    finally { setUpdatingEstatusApoyoId(null); }
  };

  const handleSaveResponsiva = async (payload: { tipo: "Vehículo" | "Materiales" | "Herramientas"; fecha: string; datos: string }) => {
    if (responsivaModal.item) { await updateResponsiva(responsivaModal.item.id, payload); toast.success("Responsiva actualizada"); }
    else { await createResponsiva({ empleado_id: empleadoId, ...payload }); toast.success("Responsiva registrada"); }
    await loadResponsivas();
  };
  const handleDeleteResponsiva = async (id: number): Promise<string | null> => {
    try { await deleteResponsiva(id); await loadResponsivas(); toast.success("Responsiva eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleSaveActa = async (data: CreateActaPayload | UpdateActaPayload) => {
    if (actaModal.item) { await updateActa(actaModal.item.id, data as UpdateActaPayload); toast.success("Acta actualizada"); }
    else { await createActa(data as CreateActaPayload); toast.success("Acta registrada"); }
    await loadActas();
  };
  const handleDeleteActa = async (id: number): Promise<string | null> => {
    try { await deleteActa(id); await loadActas(); toast.success("Acta eliminada"); return null; }
    catch (err) { return err instanceof Error ? err.message : "No se pudo eliminar."; }
  };

  const handleUploadDocumento = async (tipo: string, file: File, descripcion?: string) => {
    setUploadingTipo(tipo);
    try { await uploadDocumento(empleadoId, tipo, file, { descripcion }); await loadDocumentos(); toast.success("Documento subido"); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error al subir documento"); }
    finally { setUploadingTipo(null); }
  };
  const handleDeleteDocumento = async (docId: number) => {
    setDeletingDocId(docId);
    try { await deleteDocumento(docId); await loadDocumentos(); toast.success("Documento eliminado"); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Error al eliminar"); }
    finally { setDeletingDocId(null); }
  };

  return {
    // Empleado
    empleado, setEmpleado, tab, setTab, convirtiendo, contratoModal, setContratoModal, terminacionModal, setTerminacionModal, handleConvertir,
    // Faltas
    faltas, loadingFaltas, faltaModal, setFaltaModal, deleteFaltaModal, setDeleteFaltaModal, handleSaveFalta, handleDeleteFalta,
    // Vacaciones
    vacaciones, loadingVac, vacModal, setVacModal, deleteVacModal, setDeleteVacModal, updatingEstatusVacId, rechazoModal, setRechazoModal, rechazoMotivo, setRechazoMotivo, handleSaveVacacion, handleDeleteVacacion, handleVacacionEstatusChange, handleConfirmarRechazo,
    // Permisos
    permisos, loadingPermisos, permisoModal, setPermisoModal, deletePermisoModal, setDeletePermisoModal, updatingEstatusPermisoId, rechazoPermisoModal, setRechazoPermisoModal, rechazoPermisoMotivo, setRechazoPermisoMotivo, handleSavePermiso, handleDeletePermiso, handlePermisoEstatusChange, handleConfirmarRechazoPermiso,
    // Incapacidades
    incapacidades, loadingInc, incModal, setIncModal, deleteIncModal, setDeleteIncModal, incDocsModal, setIncDocsModal, updatingEstatusIncId, rechazoIncapacidadModal, setRechazoIncapacidadModal, rechazoIncapacidadMotivo, setRechazoIncapacidadMotivo, handleSaveIncapacidad, handleDeleteIncapacidad, handleIncapacidadEstatusChange, handleConfirmarRechazoIncapacidad,
    // Amonestaciones
    amonestaciones, loadingAmonestaciones, amonestacionModal, setAmonestacionModal, deleteAmonestacionModal, setDeleteAmonestacionModal, handleSaveAmonestacion, handleDeleteAmonestacion,
    // Historial / Bajas
    historialIngresos, loadingHistorial, bajas, loadingBajas, bajaModal, setBajaModal, deleteBajaModal, setDeleteBajaModal, reactivando, reactivarModal, setReactivarModal, fechaReingreso, setFechaReingreso, handleSaveBaja, handleDeleteBaja, handleReactivar,
    // Documentos
    documentos, loadingDocs, uploadingTipo, deletingDocId, handleUploadDocumento, handleDeleteDocumento,
    // Nóminas
    nominas, loadingNominas, nominaModal, setNominaModal, deleteNominaModal, setDeleteNominaModal, handleSaveNomina, handleDeleteNomina,
    // Adelantos
    adelantos, loadingAdelantos, updatingEstatusAdelantoId, rechazoAdelantoModal, setRechazoAdelantoModal, rechazoAdelantoMotivo, setRechazoAdelantoMotivo, handleSaveAdelanto, handleUpdateAdelanto, handleApplyAdelantos, handleDeleteAdelanto, handleAdelantoEstatusChange, handleConfirmarRechazoAdelanto,
    // Apoyos
    apoyos, loadingApoyos, apoyoModal, setApoyoModal, deleteApoyoModal, setDeleteApoyoModal, updatingEstatusApoyoId, handleSaveApoyo, handleDeleteApoyo, handleApoyoEstatusChange,
    // Responsivas
    responsivas, loadingResponsivas, responsivaModal, setResponsivaModal, deleteResponsivaModal, setDeleteResponsivaModal, handleSaveResponsiva, handleDeleteResponsiva,
    // Actas
    actas, loadingActas, actaModal, setActaModal, deleteActaModal, setDeleteActaModal, handleSaveActa, handleDeleteActa,
    // Finiquito / Recibo
    finiquitoModal, setFiniquitoModal,
    reciboModal, setReciboModal,
  };
}

export type UseEmpleadoDetailReturn = ReturnType<typeof useEmpleadoDetail>;
