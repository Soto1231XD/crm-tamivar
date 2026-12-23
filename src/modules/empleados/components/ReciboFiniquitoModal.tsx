import { useState } from "react";
import { AppModal } from "@/components/ui/AppModal";
import type { Empleado } from "../services/empleados.api";
import type { Baja } from "../services/bajas.api";
import { generarReciboFiniquito } from "../utils/documentos-rh/doc-recibo";

const INPUT_SM =
  "w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#312C85] focus:bg-white focus:ring-1 focus:ring-[#312C85]/10";
const LABEL =
  "block text-xs font-semibold uppercase tracking-[0.16em] text-slate-500 mb-1.5";

function pn(v: string) { return parseFloat(v.replace(/,/g, "")) || 0; }
function fmtN(n: number) {
  return `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

interface Row { concepto: string; importe: string; }

const DEFAULT_ROWS: Row[] = [
  { concepto: "Sueldo pendiente", importe: "" },
  { concepto: "Aguinaldo proporcional", importe: "" },
  { concepto: "Vacaciones proporcionales", importe: "" },
  { concepto: "Prima vacacional proporcional", importe: "" },
];

interface Props {
  empleado: Empleado;
  baja: Baja;
  onClose: () => void;
}

export function ReciboFiniquitoModal({ empleado, baja, onClose }: Props) {
  const [rows, setRows] = useState<Row[]>(() => DEFAULT_ROWS.map((r) => ({ ...r })));
  const [generando, setGenerando] = useState(false);

  const total = rows.reduce((acc, r) => acc + pn(r.importe), 0);
  const nombre = `${empleado.nombre} ${empleado.apellido_paterno} ${empleado.apellido_materno ?? ""}`.trim();

  function updateRow(idx: number, field: keyof Row, value: string) {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  }

  async function handleGenerar() {
    setGenerando(true);
    try {
      await generarReciboFiniquito(empleado, baja, {
        conceptos: rows
          .filter((r) => r.concepto.trim())
          .map((r) => ({ concepto: r.concepto, importe: pn(r.importe) })),
      });
      onClose();
    } catch (e) {
      alert("Error al generar el recibo: " + (e instanceof Error ? e.message : e));
    } finally {
      setGenerando(false);
    }
  }

  return (
    <AppModal isOpen onClose={onClose} title="Generar Recibo de Finiquito" maxWidthClassName="max-w-xl">
      <div className="space-y-5">

        {/* Info */}
        <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-700 space-y-1">
          <p><span className="font-semibold">Colaborador:</span> {nombre}</p>
          <p><span className="font-semibold">Puesto:</span> {empleado.puesto}</p>
          <p><span className="font-semibold">Tipo de baja:</span> {baja.tipo}</p>
          <p><span className="font-semibold">Fecha de baja:</span> {baja.fecha_baja.slice(0, 10)}</p>
        </div>

        {/* Conceptos */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className={LABEL + " mb-0"}>Conceptos del finiquito</span>
            <button
              type="button"
              onClick={() => setRows((r) => [...r, { concepto: "", importe: "" }])}
              className="text-xs font-semibold text-[#312C85] hover:underline"
            >
              + Agregar fila
            </button>
          </div>
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="grid grid-cols-[1fr_140px_32px] bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              <span>Concepto</span>
              <span className="text-right">Importe</span>
              <span />
            </div>
            {rows.map((row, i) => (
              <div key={i} className="grid grid-cols-[1fr_140px_32px] items-center gap-2 px-3 py-1.5 border-t border-slate-100">
                <input
                  type="text"
                  className={INPUT_SM}
                  value={row.concepto}
                  onChange={(e) => updateRow(i, "concepto", e.target.value)}
                  placeholder="Concepto"
                />
                <input
                  type="text"
                  className={INPUT_SM + " text-right"}
                  value={row.importe}
                  onChange={(e) => updateRow(i, "importe", e.target.value)}
                  placeholder="0.00"
                />
                <button
                  type="button"
                  onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                  className="flex items-center justify-center text-slate-400 hover:text-red-500"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
            <div className="grid grid-cols-[1fr_140px_32px] items-center px-3 py-2 bg-slate-50 border-t border-slate-200">
              <span className="text-xs font-semibold text-slate-700 col-span-1">Total</span>
              <span className="text-sm font-bold text-slate-800 text-right">{fmtN(total)}</span>
              <span />
            </div>
          </div>
        </div>

        {/* Total en letras */}
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-1">Monto en letras</p>
          <p className="text-sm text-blue-800 font-medium">
            {total > 0
              ? `${total.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PESOS M.N.`
              : "—"}
          </p>
        </div>

        {/* Botones */}
        <div className="flex justify-center gap-3 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#FD3939] px-4 py-2 text-sm font-semibold text-white"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleGenerar}
            disabled={generando || total === 0}
            className="flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            {generando ? "Generando..." : "Generar Recibo"}
          </button>
        </div>
      </div>
    </AppModal>
  );
}
