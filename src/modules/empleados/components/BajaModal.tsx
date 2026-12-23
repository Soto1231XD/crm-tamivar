import { useEffect, useState } from "react";
import { AppModal } from "@/components/ui/AppModal";
import type { Baja, CreateBajaPayload, UpdateBajaPayload } from "../services/bajas.api";
import type { Empleado } from "../services/empleados.api";
import { generarConvenio } from "../utils/documentos-rh/doc-convenio";

const INPUT =
  "w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-2 focus:ring-[#312C85]/10";
const INPUT_SM =
  "w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-1 focus:ring-[#312C85]/10";
const LABEL =
  "block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 mb-1.5";
const SEC_H =
  "text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-5 mb-2 pb-1 border-b border-slate-200";

function pn(v: string) { return parseFloat(v.replace(/,/g, "")) || 0; }
function fmtN(n: number) {
  return `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface BienRow { bien: string; cantidad: string; valor: string; }

interface Props {
  empleadoId: number;
  empleado?: Empleado;
  initial?: Baja | null;
  onSave: (data: CreateBajaPayload | UpdateBajaPayload) => Promise<void>;
  onClose: () => void;
}

export function BajaModal({ empleadoId, empleado, initial, onSave, onClose }: Props) {
  const isEdit = Boolean(initial);

  // Core
  const [fechaBaja, setFechaBaja] = useState("");
  const [tipo, setTipo] = useState<"Renuncia" | "Despido" | "Fin de contrato">("Renuncia");
  const [descripcion, setDescripcion] = useState("");

  // Equipo toggle
  const [tieneEquipo, setTieneEquipo] = useState(false);

  // Sec I
  const [salarioDiario, setSalarioDiario] = useState("");

  // Sec II
  const [sPendDias, setSPendDias]     = useState("1");
  const [sPendImp, setSPendImp]       = useState("");
  const [vacDias, setVacDias]         = useState("");
  const [vacImp, setVacImp]           = useState("");
  const [aguiDias, setAguiDias]       = useState("");
  const [aguiImp, setAguiImp]         = useState("");
  const [paoDias, setPaoDias]         = useState("");
  const [paoImp, setPaoImp]           = useState("");

  // Sec III
  const [porcentaje, setPorcentaje] = useState("30");

  // Sec IV
  const [bienes, setBienes] = useState<BienRow[]>([{ bien: "", cantidad: "1", valor: "" }]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initial) {
      setFechaBaja(initial.fecha_baja.slice(0, 10));
      setTipo(initial.tipo);
      setDescripcion(initial.descripcion ?? "");
    }
  }, [initial]);

  // Calculations
  const primaVac  = pn(vacImp) * 0.25;
  const totalFin  = pn(sPendImp) + pn(vacImp) + primaVac + pn(aguiImp) + pn(paoImp);
  const pct       = pn(porcentaje);
  const abono     = totalFin * (pct / 100);
  const neto      = totalFin - abono;
  const totalBienes = bienes.reduce((acc, b) => acc + pn(b.valor), 0);
  const saldo     = totalBienes - abono;

  function updateBien(idx: number, field: keyof BienRow, value: string) {
    setBienes((prev) => prev.map((b, i) => (i === idx ? { ...b, [field]: value } : b)));
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fechaBaja) { setError("La fecha de baja es obligatoria."); return; }
    if (tieneEquipo && !isEdit && !salarioDiario) {
      setError("El salario diario es obligatorio para generar el convenio.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = isEdit
        ? ({ fecha_baja: fechaBaja, tipo, descripcion: descripcion || undefined } as UpdateBajaPayload)
        : ({ empleado_id: empleadoId, fecha_baja: fechaBaja, tipo, descripcion: descripcion || undefined } as CreateBajaPayload);
      await onSave(payload);

      if (tieneEquipo && !isEdit && empleado) {
        await generarConvenio(empleado, fechaBaja, descripcion, {
          salarioDiario: pn(salarioDiario),
          motivoCausa: descripcion,
          sueldoPendienteDias: pn(sPendDias),
          sueldoPendienteImporte: pn(sPendImp),
          vacacionesDias: pn(vacDias),
          vacacionesImporte: pn(vacImp),
          aguinaldoDias: pn(aguiDias),
          aguinaldoImporte: pn(aguiImp),
          primaAntiguedadDias: pn(paoDias),
          primaAntiguedadImporte: pn(paoImp),
          porcentajeDescuento: pct || 30,
          bienes: bienes
            .filter((b) => b.bien.trim())
            .map((b) => ({ bien: b.bien, cantidad: pn(b.cantidad) || 1, valor: pn(b.valor) })),
        });
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppModal
      isOpen
      onClose={onClose}
      title={isEdit ? "Editar baja" : "Registrar baja"}
      maxWidthClassName={tieneEquipo && !isEdit ? "max-w-2xl" : "max-w-md"}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Core fields */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL}>Fecha de baja <span className="text-red-500">*</span></label>
            <input type="date" className={INPUT} value={fechaBaja} onChange={(e) => setFechaBaja(e.target.value)} />
          </div>
          <div>
            <label className={LABEL}>Tipo <span className="text-red-500">*</span></label>
            <select className={INPUT} value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
              <option value="Renuncia">Renuncia</option>
              <option value="Despido">Despido</option>
              <option value="Fin de contrato">Fin de contrato</option>
            </select>
          </div>
        </div>

        <div>
          <label className={LABEL}>Motivo / Descripción</label>
          <textarea rows={3} className={`${INPUT} resize-none`} value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)} placeholder="Motivo de la baja..." />
        </div>

        {/* Equipo toggle — solo en creación */}
        {!isEdit && (
          <div className="border-t border-slate-200 pt-4">
            <p className={LABEL + " mb-2"}>¿Hay equipo pendiente de devolución?</p>
            <div className="flex gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="equipo" checked={!tieneEquipo}
                  onChange={() => setTieneEquipo(false)} className="accent-[#312C85]" />
                <span className="text-sm text-slate-700">No</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="equipo" checked={tieneEquipo}
                  onChange={() => setTieneEquipo(true)} className="accent-[#312C85]" />
                <span className="text-sm text-slate-700">Sí — generar convenio</span>
              </label>
            </div>

            {tieneEquipo && (
              <div className="mt-4 space-y-1 max-h-[55vh] overflow-y-auto pr-1">

                {/* Sec I */}
                <p className={SEC_H}>Sección I — Datos adicionales</p>
                <div>
                  <label className={LABEL}>Salario diario <span className="text-red-500">*</span></label>
                  <input type="number" step="0.01" className={INPUT} value={salarioDiario}
                    onChange={(e) => setSalarioDiario(e.target.value)} placeholder="Ej. 315.04" />
                </div>

                {/* Sec II */}
                <p className={SEC_H}>Sección II — Desglose del Finiquito</p>
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <div className="grid grid-cols-[1fr_72px_116px] bg-slate-800 px-3 py-2 text-[10px] font-bold text-white uppercase tracking-wide gap-2">
                    <span>Concepto</span>
                    <span className="text-center">Días/Base</span>
                    <span className="text-right">Importe</span>
                  </div>

                  {/* Sueldo pendiente */}
                  <div className="grid grid-cols-[1fr_72px_116px] items-center gap-2 px-3 py-1.5 border-t border-slate-100">
                    <span className="text-xs text-slate-600">Sueldo pendiente</span>
                    <input type="number" step="0.01" className={INPUT_SM + " text-center"} value={sPendDias} onChange={(e) => setSPendDias(e.target.value)} placeholder="1" />
                    <input type="number" step="0.01" className={INPUT_SM + " text-right"} value={sPendImp} onChange={(e) => setSPendImp(e.target.value)} placeholder="0.00" />
                  </div>

                  {/* Vacaciones */}
                  <div className="grid grid-cols-[1fr_72px_116px] items-center gap-2 px-3 py-1.5 border-t border-slate-100">
                    <span className="text-xs text-slate-600">Vacaciones proporcionales</span>
                    <input type="number" step="0.01" className={INPUT_SM + " text-center"} value={vacDias} onChange={(e) => setVacDias(e.target.value)} placeholder="0.0" />
                    <input type="number" step="0.01" className={INPUT_SM + " text-right"} value={vacImp} onChange={(e) => setVacImp(e.target.value)} placeholder="0.00" />
                  </div>

                  {/* Prima vacacional — auto */}
                  <div className="grid grid-cols-[1fr_72px_116px] items-center gap-2 px-3 py-1.5 border-t border-slate-100 bg-slate-50">
                    <span className="text-xs text-slate-400 italic">Prima vacacional (25% auto)</span>
                    <span className="text-[11px] text-center text-slate-400">25%</span>
                    <span className="text-xs font-semibold text-slate-700 text-right">{fmtN(primaVac)}</span>
                  </div>

                  {/* Aguinaldo */}
                  <div className="grid grid-cols-[1fr_72px_116px] items-center gap-2 px-3 py-1.5 border-t border-slate-100">
                    <span className="text-xs text-slate-600">Aguinaldo proporcional</span>
                    <input type="number" step="0.01" className={INPUT_SM + " text-center"} value={aguiDias} onChange={(e) => setAguiDias(e.target.value)} placeholder="0.0" />
                    <input type="number" step="0.01" className={INPUT_SM + " text-right"} value={aguiImp} onChange={(e) => setAguiImp(e.target.value)} placeholder="0.00" />
                  </div>

                  {/* Prima antigüedad */}
                  <div className="grid grid-cols-[1fr_72px_116px] items-center gap-2 px-3 py-1.5 border-t border-slate-100">
                    <span className="text-xs text-slate-600">Prima de antigüedad</span>
                    <input type="number" step="0.01" className={INPUT_SM + " text-center"} value={paoDias} onChange={(e) => setPaoDias(e.target.value)} placeholder="0.0" />
                    <input type="number" step="0.01" className={INPUT_SM + " text-right"} value={paoImp} onChange={(e) => setPaoImp(e.target.value)} placeholder="0.00" />
                  </div>

                  {/* Total */}
                  <div className="grid grid-cols-[1fr_116px] items-center px-3 py-2 bg-slate-100 border-t border-slate-200">
                    <span className="text-xs font-bold text-slate-800">TOTAL DEL FINIQUITO</span>
                    <span className="text-sm font-bold text-slate-800 text-right">{fmtN(totalFin)}</span>
                  </div>
                </div>

                {/* Sec III */}
                <p className={SEC_H}>Sección III — Aplicación al adeudo de equipo</p>
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white divide-y divide-slate-100">
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-xs text-slate-500">Total del finiquito</span>
                    <span className="text-sm font-semibold text-slate-700">{fmtN(totalFin)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="text-xs text-slate-600 shrink-0">Porcentaje de descuento</span>
                    <div className="flex items-center gap-1">
                      <input type="number" min="0" max="100" step="1"
                        className="w-16 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-sm text-right outline-none focus:border-[#312C85] focus:ring-1 focus:ring-[#312C85]/20"
                        value={porcentaje} onChange={(e) => setPorcentaje(e.target.value)} />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2">
                    <span className="text-xs text-slate-500">Abono propuesto ({pct}%)</span>
                    <span className="text-sm font-semibold text-slate-700">{fmtN(abono)}</span>
                  </div>
                  <div className="flex items-center justify-between px-3 py-2 bg-emerald-50">
                    <span className="text-xs font-bold text-emerald-800">Cantidad neta a entregar ({100 - pct}%)</span>
                    <span className="text-sm font-bold text-emerald-700">{fmtN(neto)}</span>
                  </div>
                </div>

                {/* Sec IV */}
                <p className={SEC_H}>Sección IV — Bienes pendientes de devolución</p>
                <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
                  <div className="grid grid-cols-[1fr_56px_96px_28px] bg-slate-800 px-3 py-2 text-[10px] font-bold text-white uppercase tracking-wide gap-1.5">
                    <span>Bien</span>
                    <span className="text-center">Cant.</span>
                    <span className="text-right">Valor $</span>
                    <span />
                  </div>
                  {bienes.map((b, i) => (
                    <div key={i} className="grid grid-cols-[1fr_56px_96px_28px] items-center gap-1.5 px-2 py-1.5 border-t border-slate-100">
                      <input type="text" className={INPUT_SM} value={b.bien}
                        onChange={(e) => updateBien(i, "bien", e.target.value)} placeholder="Nombre del bien..." />
                      <input type="number" min="1" className={INPUT_SM + " text-center"} value={b.cantidad}
                        onChange={(e) => updateBien(i, "cantidad", e.target.value)} />
                      <input type="number" step="0.01" className={INPUT_SM + " text-right"} value={b.valor}
                        onChange={(e) => updateBien(i, "valor", e.target.value)} placeholder="0.00" />
                      <button type="button" onClick={() => setBienes((prev) => prev.filter((_, j) => j !== i))}
                        className="flex items-center justify-center text-slate-400 hover:text-red-500">
                        <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between px-3 py-2 bg-slate-50 border-t border-slate-200">
                    <button type="button"
                      onClick={() => setBienes((prev) => [...prev, { bien: "", cantidad: "1", valor: "" }])}
                      className="text-xs font-semibold text-[#312C85] hover:underline">
                      + Agregar bien
                    </button>
                    <div className="text-right space-y-0.5">
                      <div className="text-xs font-bold text-slate-800">Total bienes: {fmtN(totalBienes)}</div>
                      <div className="text-[11px] text-slate-500">Saldo tras abono: {fmtN(saldo)}</div>
                    </div>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

        {error && <p className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-center gap-3 border-t border-slate-200 pt-4">
          <button type="button" onClick={onClose}
            className="rounded-lg bg-[#FD3939] px-4 py-2 text-sm font-semibold text-white">
            Cancelar
          </button>
          <button type="submit" disabled={saving}
            className="rounded-lg bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
            {saving
              ? "Guardando..."
              : isEdit
              ? "Guardar cambios"
              : tieneEquipo
              ? "Registrar y generar convenio"
              : "Registrar"}
          </button>
        </div>
      </form>
    </AppModal>
  );
}
