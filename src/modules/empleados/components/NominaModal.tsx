import { useState, useEffect } from "react";
import type { NominaEmpleado, CreateNominaPayload, UpdateNominaPayload } from "../services/nominas.api";
import type { AdelantoEmpleado } from "../services/adelantos.api";

interface AdelantoDeduccion {
  id: number;
  monto: number;
}

interface Props {
  empleadoId: number;
  sueldoMensual: number;
  periodicidad: string;
  initial: NominaEmpleado | null;
  adelantosPendientes: AdelantoEmpleado[];
  onSave: (data: CreateNominaPayload | UpdateNominaPayload) => Promise<void>;
  onApplyAdelantos: (deductions: AdelantoDeduccion[]) => Promise<void>;
  onClose: () => void;
}

const inputClass = "w-full rounded-xl border border-[var(--crm-border)] bg-[var(--crm-surface)] px-3 py-2 text-sm text-[var(--crm-text)] focus:outline-none focus:ring-2 focus:ring-[#312C85]/30";
const labelClass = "mb-1 block text-xs font-medium text-[var(--crm-text-muted)]";

function fmtMXN(n: number) {
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function sugeridaPorAdelanto(a: AdelantoEmpleado): number {
  const monto     = parseFloat(a.monto);
  const recuperado = parseFloat(a.monto_recuperado);
  const saldo     = monto - recuperado;
  if (a.forma_descuento === "parcialidades" && a.parcialidades) {
    const cuota = monto / a.parcialidades;
    return parseFloat(Math.min(cuota, saldo).toFixed(2));
  }
  return parseFloat(saldo.toFixed(2));
}

export function NominaModal({
  empleadoId, sueldoMensual, periodicidad, initial, adelantosPendientes,
  onSave, onApplyAdelantos, onClose,
}: Props) {
  const sueldoPeriodoPor = periodicidad === "Quincenal"
    ? (sueldoMensual / 2).toFixed(2)
    : sueldoMensual.toFixed(2);

  const [periodicidadLocal, setPeriodicidadLocal] = useState(periodicidad);
  const [formaPago, setFormaPago] = useState<"Efectivo" | "Transferencia">(
    (initial?.forma_pago as "Efectivo" | "Transferencia") ?? "Efectivo"
  );
  const [periodoInicio, setPeriodoInicio] = useState("");
  const [periodoFin, setPeriodoFin]       = useState("");
  const [fechaPago, setFechaPago]         = useState("");
  const [sueldoPeriodo, setSueldoPeriodo] = useState(sueldoPeriodoPor);

  // Concepto adicional
  const [tieneConcepto, setTieneConcepto]     = useState(false);
  const [otrosConceptos, setOtrosConceptos]   = useState("");
  const [conceptoMotivo, setConceptoMotivo]   = useState("");

  // Descuento autorizado
  const [tieneDescAut, setTieneDescAut]           = useState(false);
  const [descuentosAutorizados, setDescuentosAutorizados] = useState("");
  const [descAutMotivo, setDescAutMotivo]           = useState("");

  // Otros descuentos
  const [tieneOtrosDesc, setTieneOtrosDesc]     = useState(false);
  const [otrosDescuentos, setOtrosDescuentos]   = useState("");
  const [otrosDescMotivo, setOtrosDescMotivo]   = useState("");

  const [observaciones, setObservaciones] = useState("");
  const [saving, setSaving]               = useState(false);

  // Adelantos
  const [adelantoChecks, setAdelantoChecks] = useState<Record<number, boolean>>({});
  const [adelantoMontos, setAdelantoMontos] = useState<Record<number, string>>({});

  useEffect(() => {
    if (initial) {
      if (initial.periodicidad) setPeriodicidadLocal(initial.periodicidad);
      if (initial.forma_pago) setFormaPago(initial.forma_pago as "Efectivo" | "Transferencia");
      setPeriodoInicio(initial.periodo_inicio.slice(0, 10));
      setPeriodoFin(initial.periodo_fin.slice(0, 10));
      setFechaPago(initial.fecha_pago.slice(0, 10));
      setSueldoPeriodo(initial.sueldo_periodo);
      setObservaciones(initial.observaciones ?? "");

      if (initial.otros_conceptos && parseFloat(initial.otros_conceptos) > 0) {
        setTieneConcepto(true);
        setOtrosConceptos(initial.otros_conceptos);
        setConceptoMotivo(initial.otros_conceptos_motivo ?? "");
      }
      if (initial.descuentos_autorizados && parseFloat(initial.descuentos_autorizados) > 0) {
        setTieneDescAut(true);
        setDescuentosAutorizados(initial.descuentos_autorizados);
        setDescAutMotivo(initial.descuentos_autorizados_motivo ?? "");
      }
      if (initial.otros_descuentos && parseFloat(initial.otros_descuentos) > 0) {
        setTieneOtrosDesc(true);
        setOtrosDescuentos(initial.otros_descuentos);
        setOtrosDescMotivo(initial.otros_descuentos_motivo ?? "");
      }
    }
  }, [initial]);

  useEffect(() => {
    if (initial) return;
    const checks: Record<number, boolean> = {};
    const montos: Record<number, string>  = {};
    for (const a of adelantosPendientes) {
      checks[a.id] = true;
      montos[a.id] = String(sugeridaPorAdelanto(a));
    }
    setAdelantoChecks(checks);
    setAdelantoMontos(montos);
  }, [adelantosPendientes, initial]);

  const adelantoTotal = adelantosPendientes
    .filter(a => adelantoChecks[a.id])
    .reduce((sum, a) => sum + (parseFloat(adelantoMontos[a.id] || "0") || 0), 0);

  const totalCalculado = (
    (parseFloat(sueldoPeriodo) || 0) +
    (tieneConcepto ? (parseFloat(otrosConceptos) || 0) : 0) -
    (tieneDescAut ? (parseFloat(descuentosAutorizados) || 0) : 0) -
    (tieneOtrosDesc ? (parseFloat(otrosDescuentos) || 0) : 0) -
    adelantoTotal
  ).toFixed(2);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        empleado_id:            empleadoId,
        periodicidad:           periodicidadLocal,
        forma_pago:             formaPago,
        periodo_inicio:         periodoInicio,
        periodo_fin:            periodoFin,
        fecha_pago:             fechaPago,
        sueldo_periodo:         parseFloat(sueldoPeriodo) || 0,
        otros_conceptos:        tieneConcepto ? (parseFloat(otrosConceptos) || undefined) : undefined,
        otros_conceptos_motivo: tieneConcepto ? (conceptoMotivo.trim() || undefined) : undefined,
        descuentos_autorizados: tieneDescAut ? (parseFloat(descuentosAutorizados) || undefined) : undefined,
        descuentos_autorizados_motivo: tieneDescAut ? (descAutMotivo.trim() || undefined) : undefined,
        otros_descuentos:       (tieneOtrosDesc ? (parseFloat(otrosDescuentos) || 0) : 0) + adelantoTotal || undefined,
        otros_descuentos_motivo: tieneOtrosDesc ? (otrosDescMotivo.trim() || undefined) : undefined,
        total_pagado:           parseFloat(totalCalculado),
        observaciones:          observaciones.trim() || undefined,
      };
      await onSave(initial ? { ...payload } : payload as CreateNominaPayload);

      const aplicados = adelantosPendientes
        .filter(a => adelantoChecks[a.id] && parseFloat(adelantoMontos[a.id] || "0") > 0)
        .map(a => ({ id: a.id, monto: parseFloat(adelantoMontos[a.id]) }));

      if (aplicados.length > 0) await onApplyAdelantos(aplicados);

      onClose();
    } finally {
      setSaving(false);
    }
  };

  const canSave = periodoInicio && periodoFin && fechaPago && parseFloat(sueldoPeriodo) > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="border-b border-slate-100 px-6 py-4">
          <div className="flex items-start justify-between">
            <h2 className="text-base font-semibold text-[var(--crm-text)]">
              {initial ? "Editar recibo de nómina" : "Registrar pago de nómina"}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="ml-2 -mt-1 flex-shrink-0 rounded-lg p-1 hover:bg-slate-100 transition"
            >
              <img src="/src/assets/images/Cerrar.png" alt="Cerrar" className="w-5 h-5 object-contain" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {/* Forma de pago */}
            <div className="flex rounded-xl border border-[var(--crm-border)] overflow-hidden text-xs font-semibold">
              <button
                type="button"
                onClick={() => setFormaPago("Efectivo")}
                className={[
                  "px-3 py-1.5 transition",
                  formaPago === "Efectivo"
                    ? "bg-[#312C85] text-white"
                    : "bg-[var(--crm-surface)] text-[var(--crm-text-muted)] hover:bg-[var(--crm-hover)]",
                ].join(" ")}
              >
                💵 Efectivo
              </button>
              <button
                type="button"
                onClick={() => setFormaPago("Transferencia")}
                className={[
                  "px-3 py-1.5 transition border-l border-[var(--crm-border)]",
                  formaPago === "Transferencia"
                    ? "bg-indigo-600 text-white"
                    : "bg-[var(--crm-surface)] text-[var(--crm-text-muted)] hover:bg-[var(--crm-hover)]",
                ].join(" ")}
              >
                🏦 Transferencia
              </button>
            </div>
            {/* Periodicidad */}
            <select
              value={periodicidadLocal}
              onChange={(e) => setPeriodicidadLocal(e.target.value)}
              className="rounded-lg border border-[var(--crm-border)] bg-[var(--crm-surface)] px-2 py-1.5 text-sm font-semibold text-[var(--crm-text)] focus:outline-none focus:ring-2 focus:ring-[#312C85]/30"
            >
              <option value="Quincenal">Quincenal</option>
              <option value="Mensual">Mensual</option>
              <option value="Semanal">Semanal</option>
            </select>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">

          {/* ── Adelantos pendientes ── */}
          {adelantosPendientes.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Adelantos pendientes de recuperar
              </p>
              {adelantosPendientes.map(a => {
                const saldo = parseFloat(a.monto) - parseFloat(a.monto_recuperado);
                return (
                  <div key={a.id} className="flex flex-col gap-1.5">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={adelantoChecks[a.id] ?? false}
                        onChange={e => setAdelantoChecks(prev => ({ ...prev, [a.id]: e.target.checked }))}
                        className="mt-0.5 accent-amber-600"
                      />
                      <span className="text-xs text-amber-800">
                        <span className="font-semibold">Saldo pendiente: {fmtMXN(saldo)}</span>
                        {a.forma_descuento === "parcialidades" && a.parcialidades && (
                          <span className="ml-1 text-amber-600">
                            · Cuota sugerida: {fmtMXN(parseFloat(a.monto) / a.parcialidades)}
                          </span>
                        )}
                      </span>
                    </label>
                    {adelantoChecks[a.id] && (
                      <div className="ml-6">
                        <label className="mb-1 block text-xs font-medium text-amber-700">Descontar en este pago</label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-amber-500">$</span>
                          <input
                            type="number" min="0.01" step="0.01" max={saldo}
                            value={adelantoMontos[a.id] ?? ""}
                            onChange={e => setAdelantoMontos(prev => ({ ...prev, [a.id]: e.target.value }))}
                            className="w-40 rounded-lg border border-amber-300 bg-white px-3 py-1.5 pl-6 text-sm text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-400/40"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Periodo ── */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Periodo de pago</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Inicio del periodo <span className="text-red-500">*</span></label>
                <input type="date" value={periodoInicio} onChange={(e) => setPeriodoInicio(e.target.value)} className={inputClass} required />
              </div>
              <div>
                <label className={labelClass}>Fin del periodo <span className="text-red-500">*</span></label>
                <input type="date" value={periodoFin} onChange={(e) => setPeriodoFin(e.target.value)} className={inputClass} required />
              </div>
            </div>
            <div>
              <label className={labelClass}>Fecha de pago <span className="text-red-500">*</span></label>
              <input type="date" value={fechaPago} onChange={(e) => setFechaPago(e.target.value)} className={inputClass} required />
            </div>
          </div>

          {/* ── Sueldo base ── */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Sueldo del periodo</p>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">$</span>
              <input
                type="number" min="0" step="0.01" value={sueldoPeriodo}
                onChange={(e) => setSueldoPeriodo(e.target.value)}
                className={`${inputClass} pl-6`} required
              />
            </div>
          </div>

          {/* ── Concepto adicional (toggle) ── */}
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={tieneConcepto}
                onChange={(e) => { setTieneConcepto(e.target.checked); if (!e.target.checked) { setOtrosConceptos(""); setConceptoMotivo(""); } }}
                className="accent-emerald-600 w-4 h-4"
              />
              <span className="text-sm font-medium text-slate-700">¿Hay un concepto adicional? <span className="text-xs text-slate-400 font-normal">(bonificación, comisión, etc.)</span></span>
            </label>
            {tieneConcepto && (
              <div className="ml-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-emerald-700">Monto adicional</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-emerald-500">$</span>
                    <input
                      type="number" min="0.01" step="0.01" value={otrosConceptos}
                      onChange={(e) => setOtrosConceptos(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 pl-6 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-emerald-700">Motivo / Concepto <span className="text-red-400">*</span></label>
                  <input
                    type="text" value={conceptoMotivo}
                    onChange={(e) => setConceptoMotivo(e.target.value)}
                    placeholder="Ej: Comisión de ventas, bono de puntualidad..."
                    className="w-full rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
                    required={tieneConcepto}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Descuento autorizado (toggle) ── */}
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={tieneDescAut}
                onChange={(e) => { setTieneDescAut(e.target.checked); if (!e.target.checked) { setDescuentosAutorizados(""); setDescAutMotivo(""); } }}
                className="accent-[#312C85] w-4 h-4"
              />
              <span className="text-sm font-medium text-slate-700">¿Hay un descuento autorizado? <span className="text-xs text-slate-400 font-normal">(IMSS, préstamo, etc.)</span></span>
            </label>
            {tieneDescAut && (
              <div className="ml-6 rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-blue-700">Monto del descuento</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-blue-400">$</span>
                    <input
                      type="number" min="0.01" step="0.01" value={descuentosAutorizados}
                      onChange={(e) => setDescuentosAutorizados(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-blue-300 bg-white px-3 py-2 pl-6 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-blue-700">Motivo del descuento <span className="text-red-400">*</span></label>
                  <input
                    type="text" value={descAutMotivo}
                    onChange={(e) => setDescAutMotivo(e.target.value)}
                    placeholder="Ej: Cuota IMSS, préstamo empresarial..."
                    className="w-full rounded-xl border border-blue-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400/30"
                    required={tieneDescAut}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Otro descuento (toggle) ── */}
          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={tieneOtrosDesc}
                onChange={(e) => { setTieneOtrosDesc(e.target.checked); if (!e.target.checked) { setOtrosDescuentos(""); setOtrosDescMotivo(""); } }}
                className="accent-orange-500 w-4 h-4"
              />
              <span className="text-sm font-medium text-slate-700">¿Hay otro descuento? <span className="text-xs text-slate-400 font-normal">(falta, tardanza, daño, etc.)</span></span>
            </label>
            {tieneOtrosDesc && (
              <div className="ml-6 rounded-xl border border-orange-200 bg-orange-50 p-4 flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-orange-700">Monto del descuento</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-orange-400">$</span>
                    <input
                      type="number" min="0.01" step="0.01" value={otrosDescuentos}
                      onChange={(e) => setOtrosDescuentos(e.target.value)}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-orange-300 bg-white px-3 py-2 pl-6 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-orange-700">Motivo del descuento <span className="text-red-400">*</span></label>
                  <input
                    type="text" value={otrosDescMotivo}
                    onChange={(e) => setOtrosDescMotivo(e.target.value)}
                    placeholder="Ej: Descuento por falta, daño a equipo..."
                    className="w-full rounded-xl border border-orange-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                    required={tieneOtrosDesc}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Total ── */}
          <div className="flex items-center justify-between rounded-xl bg-[#312C85]/5 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Total a pagar</span>
            <div className="text-right">
              <span className="text-lg font-bold text-[#312C85]">
                {parseFloat(totalCalculado).toLocaleString("es-MX", { style: "currency", currency: "MXN" })}
              </span>
              {adelantoTotal > 0 && (
                <p className="text-xs text-amber-600 mt-0.5">Incluye descuento de adelanto: {fmtMXN(adelantoTotal)}</p>
              )}
            </div>
          </div>

          {/* ── Observaciones ── */}
          <div>
            <label className={labelClass}>Observaciones</label>
            <textarea
              rows={2} value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Notas adicionales..."
              className={`${inputClass} resize-none`}
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[var(--crm-text-muted)] hover:bg-[var(--crm-hover)]">
              Cancelar
            </button>
            <button type="submit" disabled={!canSave || saving}
              className="rounded-xl bg-[#312C85] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#4338ca] disabled:opacity-50">
              {saving ? "Guardando..." : initial ? "Guardar cambios" : "Registrar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
