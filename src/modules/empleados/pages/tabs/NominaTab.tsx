import { useState, useMemo } from "react";
import { BaseTable } from "@/components/ui/BaseTable";
import type { ColumnDef } from "@/components/ui/BaseTable";
import { BadgeSelect } from "@/components/ui/BadgeSelect";
import { DeleteConfirmModal } from "@/components/ui/DeleteConfirmModal";
import agregarIcon from "@/assets/images/Agregar.png";
import type { Empleado } from "../../services/empleados.api";
import type { NominaEmpleado } from "../../services/nominas.api";
import type { AdelantoEmpleado, CreateAdelantoPayload, UpdateAdelantoPayload } from "../../services/adelantos.api";
import { generarReciboNomina, generarSolicitudAdelanto } from "../../utils/documentos-rh/doc-nominas";
import { AdelantoNominaModal } from "../../components/AdelantoNominaModal";
import { DocPreviewModal } from "../../components/DocPreviewModal";

type NominaRow =
  | { id: string; kind: "pago"; data: NominaEmpleado }
  | { id: string; kind: "adelanto"; data: AdelantoEmpleado };

function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });
}

function fmtMXN(val: string | number) {
  return (typeof val === "string" ? parseFloat(val) : val)
    .toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function formaLabel(a: AdelantoEmpleado) {
  if (a.forma_descuento === "proxima")       return "Próxima nómina";
  if (a.forma_descuento === "parcialidades") return `${a.parcialidades ?? "?"} parcialidades`;
  return a.otro_descripcion ?? "Otro";
}

interface Props {
  nominas: NominaEmpleado[];
  loadingNominas: boolean;
  adelantos: AdelantoEmpleado[];
  loadingAdelantos: boolean;
  empleado: Empleado;
  canEdit: boolean;
  updatingEstatusAdelantoId: number | null;
  onAdd: () => void;
  onEdit: (n: NominaEmpleado) => void;
  onDelete: (n: NominaEmpleado) => void;
  onSaveAdelanto: (data: CreateAdelantoPayload) => Promise<void>;
  onUpdateAdelanto: (id: number, data: UpdateAdelantoPayload) => Promise<void>;
  onDeleteAdelanto: (id: number) => Promise<string | null>;
  onAdelantoEstatusChange: (id: number, estatus: string) => void;
}

export function NominaTab({
  nominas, loadingNominas, adelantos, loadingAdelantos,
  empleado, canEdit, updatingEstatusAdelantoId, onAdd, onEdit, onDelete,
  onSaveAdelanto, onUpdateAdelanto, onDeleteAdelanto, onAdelantoEstatusChange,
}: Props) {
  const now = new Date();
  const nominasMesActual = nominas.filter(n => {
    const d = new Date(n.fecha_pago);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  });

  const [adelantoModal, setAdelantoModal] = useState<{ open: boolean; item: AdelantoEmpleado | null }>({ open: false, item: null });
  const [deleteAdelantoModal, setDeleteAdelantoModal] = useState<{ open: boolean; item: AdelantoEmpleado | null }>({ open: false, item: null });
  const [preview, setPreview] = useState<{ blob: Blob; filename: string } | null>(null);
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroFecha, setFiltroFecha] = useState("");
  const [filtroEstatus, setFiltroEstatus] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const handleVer = async (row: NominaRow) => {
    try {
      let blob: Blob;
      let filename: string;
      const nombre = `${empleado.nombre} ${empleado.apellido_paterno}`.trim().replace(/ /g, "_");
      if (row.kind === "pago") {
        blob = await generarReciboNomina(empleado, row.data, { onlyBlob: true });
        filename = `Nomina_${nombre}_${row.data.fecha_pago.slice(0, 10)}.docx`;
      } else {
        blob = await generarSolicitudAdelanto(empleado, {
          monto: parseFloat(row.data.monto),
          formaDescuento: row.data.forma_descuento as "proxima" | "parcialidades" | "otro",
          parcialidades: row.data.parcialidades ?? undefined,
          otro: row.data.otro_descripcion ?? undefined,
        }, { onlyBlob: true });
        filename = `Adelanto_Nomina_${nombre}_${row.data.fecha_solicitud.slice(0, 10)}.docx`;
      }
      setPreview({ blob, filename });
    } catch (e: unknown) {
      alert("Error al previsualizar: " + (e instanceof Error ? e.message : String(e)));
    }
  };

  const handleSaveAdelanto = async (data: CreateAdelantoPayload) => {
    await onSaveAdelanto(data);
    generarSolicitudAdelanto(empleado, {
      monto: data.monto,
      formaDescuento: data.forma_descuento as "proxima" | "parcialidades" | "otro",
      parcialidades: data.parcialidades,
      otro: data.otro_descripcion,
    }).catch(() => {});
  };

  // Unificar y ordenar por fecha desc
  const allRows: NominaRow[] = [
    ...nominas.map((n): NominaRow => ({ id: `pago-${n.id}`, kind: "pago", data: n })),
    ...adelantos.map((a): NominaRow => ({ id: `adelanto-${a.id}`, kind: "adelanto", data: a })),
  ].sort((a, b) => {
    const dA = a.kind === "pago" ? a.data.fecha_pago : a.data.fecha_solicitud;
    const dB = b.kind === "pago" ? b.data.fecha_pago : b.data.fecha_solicitud;
    return dB.localeCompare(dA);
  });

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      if (filtroTipo === "pago"     && row.kind !== "pago")     return false;
      if (filtroTipo === "adelanto" && row.kind !== "adelanto") return false;
      if (filtroFecha) {
        const fecha = row.kind === "pago" ? row.data.fecha_pago : row.data.fecha_solicitud;
        if (fecha.slice(0, 10) !== filtroFecha) return false;
      }
      if (filtroEstatus && row.kind === "adelanto") {
        if (row.data.estatus !== filtroEstatus) return false;
      }
      return true;
    });
  }, [allRows, filtroTipo, filtroFecha, filtroEstatus]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const rows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hayFiltros = filtroTipo || filtroFecha || filtroEstatus;

  const handleFiltroTipo    = (v: string) => { setFiltroTipo(v);    setPage(1); };
  const handleFiltroFecha   = (v: string) => { setFiltroFecha(v);   setPage(1); };
  const handleFiltroEstatus = (v: string) => { setFiltroEstatus(v); setPage(1); };
  const selectClass = "rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] px-3 py-2 text-sm text-[var(--crm-text)] focus:outline-none focus:ring-2 focus:ring-[#312C85]/30";

  const columns: ColumnDef<NominaRow>[] = [
    {
      header: "Fecha",
      render: (row) =>
        row.kind === "pago"
          ? formatDate(row.data.fecha_pago)
          : formatDate(row.data.fecha_solicitud),
    },
    {
      header: "Tipo",
      render: (row) =>
        row.kind === "pago" ? (
          <div className="flex flex-col items-start gap-1">
            <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              {row.data.periodicidad ?? empleado.periodicidad_sueldo}
            </span>
            <span className={[
              "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold",
              row.data.forma_pago === "Transferencia"
                ? "bg-indigo-100 text-indigo-700"
                : "bg-slate-100 text-slate-500",
            ].join(" ")}>
              {row.data.forma_pago ?? "Efectivo"}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-1">
            <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
              Adelanto
            </span>
          </div>
        ),
    },
    {
      header: "Monto",
      render: (row) =>
        row.kind === "pago" ? (
          <span className="font-bold text-emerald-700">{fmtMXN(row.data.total_pagado)}</span>
        ) : (
          <span className="font-bold text-amber-700">{fmtMXN(row.data.monto)}</span>
        ),
    },
    {
      header: "Detalle",
      render: (row) =>
        row.kind === "pago" ? (
          <div className="flex flex-col items-center gap-1.5 w-full">
            <div className="text-xs text-slate-500 text-center">
              {formatDate(row.data.periodo_inicio)} – {formatDate(row.data.periodo_fin)}
              {row.data.folio && (
                <span className="ml-2 font-mono text-slate-400">{row.data.folio}</span>
              )}
            </div>
            {/* Chips de ajustes — solo aparecen si hubo alguno */}
            {(
              (row.data.otros_conceptos && parseFloat(row.data.otros_conceptos) > 0) ||
              (row.data.descuentos_autorizados && parseFloat(row.data.descuentos_autorizados) > 0) ||
              (row.data.otros_descuentos && parseFloat(row.data.otros_descuentos) > 0)
            ) && (
              <div className="flex flex-wrap gap-1">
                {row.data.otros_conceptos && parseFloat(row.data.otros_conceptos) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] text-emerald-700">
                    <span className="font-semibold">+{fmtMXN(row.data.otros_conceptos)}</span>
                    {row.data.otros_conceptos_motivo && (
                      <span className="opacity-75 max-w-[120px] truncate" title={row.data.otros_conceptos_motivo}>
                        · {row.data.otros_conceptos_motivo}
                      </span>
                    )}
                  </span>
                )}
                {row.data.descuentos_autorizados && parseFloat(row.data.descuentos_autorizados) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] text-blue-700">
                    <span className="font-semibold">−{fmtMXN(row.data.descuentos_autorizados)}</span>
                    {row.data.descuentos_autorizados_motivo && (
                      <span className="opacity-75 max-w-[120px] truncate" title={row.data.descuentos_autorizados_motivo}>
                        · {row.data.descuentos_autorizados_motivo}
                      </span>
                    )}
                  </span>
                )}
                {row.data.otros_descuentos && parseFloat(row.data.otros_descuentos) > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2 py-0.5 text-[11px] text-orange-700">
                    <span className="font-semibold">−{fmtMXN(row.data.otros_descuentos)}</span>
                    {row.data.otros_descuentos_motivo && (
                      <span className="opacity-75 max-w-[120px] truncate" title={row.data.otros_descuentos_motivo}>
                        · {row.data.otros_descuentos_motivo}
                      </span>
                    )}
                  </span>
                )}
              </div>
            )}
          </div>
        ) : (() => {
          const a = row.data;
          const montoNum     = parseFloat(a.monto);
          const recuperado   = parseFloat(a.monto_recuperado);
          const saldo        = montoNum - recuperado;
          const cuota        = a.forma_descuento === "parcialidades" && a.parcialidades
            ? montoNum / a.parcialidades
            : null;
          return (
            <div className="flex flex-col items-center gap-1.5 w-full">
              {/* Monto + recuperado */}
              <div className="text-xs text-slate-500 text-center">
                {fmtMXN(a.monto)} solicitado
                {recuperado > 0 && (
                  <span className="text-emerald-600"> · Recuperado: {fmtMXN(a.monto_recuperado)}</span>
                )}
              </div>
              {/* Chips: método + estatus */}
              <div className="flex flex-wrap justify-center gap-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                  {formaLabel(a)}
                  {cuota && (
                    <span className="opacity-70">· {fmtMXN(cuota)}/cuota</span>
                  )}
                </span>
                <div className="flex items-center gap-1">
                  <BadgeSelect
                    value={a.estatus}
                    options={["En recuperación", "Liquidado", "Rechazado"]}
                    onChange={(val) => onAdelantoEstatusChange(a.id, val)}
                    disabled={updatingEstatusAdelantoId === a.id}
                    canEdit={canEdit}
                    getStyles={(v) =>
                      v === "En recuperación" ? { backgroundColor: "#ffedd5", color: "#c2410c", borderColor: "#fdba74" }
                      : v === "Liquidado"     ? { backgroundColor: "#dcfce7", color: "#15803d", borderColor: "#86efac" }
                      : v === "Rechazado"     ? { backgroundColor: "#fee2e2", color: "#b91c1c", borderColor: "#fca5a5" }
                      :                        { backgroundColor: "#f1f5f9", color: "#475569", borderColor: "#cbd5e1" }
                    }
                  />
                  {a.estatus === "Rechazado" && a.motivo_rechazo && (
                    <div className="group relative flex shrink-0 items-center">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 cursor-pointer text-red-400 hover:text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
                      </svg>
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-52 -translate-x-1/2 scale-95 rounded-xl bg-slate-800 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-all group-hover:scale-100 group-hover:opacity-100">
                        <p className="mb-0.5 font-semibold text-slate-300">Motivo de rechazo</p>
                        <p className="leading-relaxed">{a.motivo_rechazo}</p>
                        <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-slate-800" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
              {/* Saldo pendiente cuando hay recuperaciones parciales */}
              {recuperado > 0 && saldo > 0 && (
                <span className="text-[11px] font-semibold text-orange-600">
                  Saldo pendiente: {fmtMXN(saldo)}
                </span>
              )}
            </div>
          );
        })(),
    },
  ];

  const handleEditRow = (row: NominaRow) => {
    if (row.kind === "pago") onEdit(row.data);
    else setAdelantoModal({ open: true, item: row.data });
  };

  const handleDeleteRow = (row: NominaRow) => {
    if (row.kind === "pago") onDelete(row.data);
    else setDeleteAdelantoModal({ open: true, item: row.data });
  };

  const isLoading = loadingNominas || loadingAdelantos;

  return (
    <div className="flex flex-col gap-6">
      {/* ── Resumen ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pagos este mes</p>
          <p className="mt-1 text-xl font-bold text-slate-700">{nominasMesActual.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total este mes</p>
          <p className="mt-1 text-xl font-bold text-emerald-600">
            {nominasMesActual.reduce((s, n) => s + parseFloat(n.total_pagado), 0)
              .toLocaleString("es-MX", { style: "currency", currency: "MXN" })}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Último pago</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {nominas.length > 0 ? formatDate(nominas[0].fecha_pago) : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sueldo mensual</p>
          <p className="mt-1 text-xl font-bold text-slate-700">
            {fmtMXN(empleado.sueldo)}
          </p>
        </div>
      </div>

      {/* ── Filtros ── */}
      <div className="flex flex-wrap items-center gap-2">
        <select value={filtroTipo} onChange={(e) => handleFiltroTipo(e.target.value)} className={selectClass}>
          <option value="">Todos los tipos</option>
          <option value="pago">Pago</option>
          <option value="adelanto">Adelanto</option>
        </select>

        <input
          type="date"
          value={filtroFecha}
          onChange={(e) => handleFiltroFecha(e.target.value)}
          title="Período"
          placeholder="Período"
          className={selectClass}
        />

        {filtroTipo !== "pago" && (
          <select value={filtroEstatus} onChange={(e) => handleFiltroEstatus(e.target.value)} className={selectClass}>
            <option value="">Todos los estatus</option>
            <option value="En recuperación">En recuperación</option>
            <option value="Liquidado">Liquidado</option>
            <option value="Rechazado">Rechazado</option>
          </select>
        )}

        {hayFiltros && (
          <button
            type="button"
            onClick={() => { setFiltroTipo(""); setFiltroFecha(""); setFiltroEstatus(""); setPage(1); }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-50"
          >
            Limpiar filtros
          </button>
        )}

        {hayFiltros && (
          <span className="ml-auto text-sm text-[var(--crm-text-muted)]">
            {filteredRows.length} de {allRows.length} movimientos
          </span>
        )}
      </div>

      {/* ── Tabla unificada ── */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--crm-text)]">Movimientos de nómina</h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAdelantoModal({ open: true, item: null })}
              className="rounded-xl border border-[#312C85] px-4 py-2 text-sm font-semibold text-[#312C85] transition hover:bg-[#312C85]/5"
            >
              Solicitud de adelanto
            </button>
            {canEdit && (
              <button
                type="button"
                onClick={onAdd}
                className="flex items-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e293b]"
              >
                <img src={agregarIcon} alt="" className="h-4 w-4" />
                Registrar pago
              </button>
            )}
          </div>
        </div>
        <BaseTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          emptyMessage={hayFiltros ? "Sin movimientos con esos filtros" : "No hay movimientos de nómina registrados"}
          onEdit={canEdit ? handleEditRow : undefined}
          onDelete={canEdit ? handleDeleteRow : undefined}
          canEdit={canEdit}
          canDelete={canEdit}
          customActions={(row) => {
            const esTransferencia = row.kind === "pago" && row.data.forma_pago === "Transferencia";
            return (
              <div className="flex items-center gap-1">
                {!esTransferencia && (
                  <button type="button" onClick={() => void handleVer(row)} title="Ver documento"
                    className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  </button>
                )}
                {!esTransferencia && (
                  <button type="button"
                    title="Descargar documento"
                    onClick={() => {
                      if (row.kind === "pago") {
                        void generarReciboNomina(empleado, row.data);
                      } else {
                        void generarSolicitudAdelanto(empleado, {
                          monto: parseFloat(row.data.monto),
                          formaDescuento: row.data.forma_descuento as "proxima" | "parcialidades" | "otro",
                          parcialidades: row.data.parcialidades ?? undefined,
                          otro: row.data.otro_descripcion ?? undefined,
                        });
                      }
                    }}
                    className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </button>
                )}
              </div>
            );
          }}
        />

        {/* Paginación */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-[var(--crm-text-muted)]">
              {((page - 1) * PAGE_SIZE) + 1}–{Math.min(page * PAGE_SIZE, filteredRows.length)} de {filteredRows.length} movimientos
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-xl border border-[var(--crm-border)] px-3 py-1.5 text-sm font-medium text-[var(--crm-text-muted)] transition hover:bg-[var(--crm-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Anterior
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={[
                    "rounded-xl px-3 py-1.5 text-sm font-semibold transition",
                    p === page
                      ? "bg-[#312C85] text-white"
                      : "border border-[var(--crm-border)] text-[var(--crm-text-muted)] hover:bg-[var(--crm-hover)]",
                  ].join(" ")}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-xl border border-[var(--crm-border)] px-3 py-1.5 text-sm font-medium text-[var(--crm-text-muted)] transition hover:bg-[var(--crm-hover)] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Siguiente →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modales */}
      {adelantoModal.open && (
        <AdelantoNominaModal
          empleadoId={empleado.id}
          item={adelantoModal.item ?? undefined}
          onSave={handleSaveAdelanto}
          onUpdate={onUpdateAdelanto}
          onClose={() => setAdelantoModal({ open: false, item: null })}
        />
      )}
      {deleteAdelantoModal.open && deleteAdelantoModal.item && (
        <DeleteConfirmModal
          isOpen
          title="Eliminar adelanto"
          subtitle="Esta acción no se puede deshacer."
          entityId={deleteAdelantoModal.item.id}
          entityLabel={`Adelanto de ${fmtMXN(deleteAdelantoModal.item.monto)}`}
          descriptionPrefix="Estás a punto de eliminar el"
          fallbackLabel="este adelanto"
          onConfirm={onDeleteAdelanto}
          onClose={() => setDeleteAdelantoModal({ open: false, item: null })}
        />
      )}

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
