import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { previewEnvioNomina, enviarNominas, type MatchResult, type EnvioResult } from "../services/envio-nomina.api";

type Step = "upload" | "preview" | "done";

const STATUS_CFG = {
  ready:       { label: "Listo",           bg: "bg-emerald-100", text: "text-emerald-700" },
  no_email:    { label: "Sin correo",       bg: "bg-amber-100",   text: "text-amber-700" },
  no_employee: { label: "RFC no encontrado",bg: "bg-red-100",     text: "text-red-700" },
  missing_pdf: { label: "Sin PDF",          bg: "bg-orange-100",  text: "text-orange-700" },
};

export function EnvioMasivoNominaPage() {
  const navigate = useNavigate();
  const dropRef = useRef<HTMLDivElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState<Step>("upload");
  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [asunto, setAsunto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [result, setResult] = useState<EnvioResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const arr = Array.from(incoming).filter(
      (f) => f.name.toLowerCase().endsWith(".xml") || f.name.toLowerCase().endsWith(".pdf")
    );
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name));
      return [...prev, ...arr.filter((f) => !existing.has(f.name))];
    });
  }, []);

  const removeFile = (name: string) => setFiles((p) => p.filter((f) => f.name !== name));

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const handleAnalizar = async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await previewEnvioNomina(files);
      setMatches(data);
      setStep("preview");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al analizar archivos");
    } finally {
      setLoading(false);
    }
  };

  const handleEnviar = async () => {
    if (!asunto.trim() || !mensaje.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const data = await enviarNominas(files, asunto.trim(), mensaje.trim());
      setResult(data);
      setStep("done");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error al enviar correos");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setMatches([]);
    setAsunto("");
    setMensaje("");
    setResult(null);
    setError(null);
    setStep("upload");
  };

  const readyCount   = matches.filter((m) => m.status === "ready").length;
  const xmlCount     = files.filter((f) => f.name.toLowerCase().endsWith(".xml")).length;
  const pdfCount     = files.filter((f) => f.name.toLowerCase().endsWith(".pdf")).length;

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" onClick={() => navigate("/modulos/rh/vista-global")}
            className="mb-2 text-xs text-[var(--crm-text-muted)] hover:text-[var(--crm-text)] flex items-center gap-1 transition">
            ← Vista Global RH
          </button>
          <h1 className="text-2xl font-bold text-[var(--crm-text)]">Envío masivo de nóminas</h1>
          <p className="text-sm text-[var(--crm-text-muted)]">Envía recibos de nómina (PDF + XML) a cada empleado por correo</p>
        </div>
        {/* Steps indicator */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          {(["upload", "preview", "done"] as Step[]).map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span className={[
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                step === s ? "bg-[#312C85] text-white" : i < ["upload","preview","done"].indexOf(step) ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
              ].join(" ")}>{i + 1}</span>
              <span className={step === s ? "text-[#312C85]" : "text-slate-400"}>
                {s === "upload" ? "Archivos" : s === "preview" ? "Revisar" : "Resultado"}
              </span>
              {i < 2 && <span className="text-slate-300">→</span>}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ── STEP 1: Upload ── */}
      {step === "upload" && (
        <div className="flex flex-col gap-4">
          {/* Dropzone */}
          <div
            ref={dropRef}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={[
              "rounded-2xl border-2 border-dashed p-10 flex flex-col items-center justify-center gap-3 transition cursor-pointer",
              dragging ? "border-[#312C85] bg-[#312C85]/5" : "border-slate-300 bg-slate-50 hover:border-[#312C85]/40",
            ].join(" ")}
            onClick={() => document.getElementById("file-input")?.click()}
          >
            <svg className="h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <div className="text-center">
              <p className="text-sm font-semibold text-slate-700">Arrastra tus archivos aquí o haz clic para seleccionar</p>
              <p className="text-xs text-slate-500 mt-1">Acepta archivos XML y PDF — puedes subir todos a la vez</p>
            </div>
            <input
              id="file-input"
              type="file"
              multiple
              accept=".xml,.pdf"
              className="hidden"
              onChange={(e) => e.target.files && addFiles(e.target.files)}
            />
          </div>

          {/* File list */}
          {files.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-sm font-semibold text-slate-700">
                  {files.length} archivos · {xmlCount} XML · {pdfCount} PDF
                </span>
                <button type="button" onClick={() => setFiles([])}
                  className="text-xs text-red-500 hover:text-red-700 font-medium transition">
                  Quitar todos
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                {files.map((f) => (
                  <div key={f.name} className="flex items-center justify-between px-4 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={[
                        "flex-shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase",
                        f.name.toLowerCase().endsWith(".xml")
                          ? "bg-blue-100 text-blue-700"
                          : "bg-rose-100 text-rose-700"
                      ].join(" ")}>
                        {f.name.toLowerCase().endsWith(".xml") ? "XML" : "PDF"}
                      </span>
                      <span className="text-xs text-slate-700 truncate">{f.name}</span>
                    </div>
                    <button type="button" onClick={() => removeFile(f.name)}
                      className="ml-3 flex-shrink-0 text-slate-400 hover:text-red-500 transition">
                      <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button type="button"
              onClick={() => void handleAnalizar()}
              disabled={xmlCount === 0 || loading}
              className="rounded-xl bg-[#312C85] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338ca] disabled:opacity-50"
            >
              {loading ? "Analizando..." : "Analizar archivos →"}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 2: Preview ── */}
      {step === "preview" && (
        <div className="flex flex-col gap-4">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">Listos</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{readyCount}</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">Sin correo</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{matches.filter(m => m.status === "no_email").length}</p>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-red-600">RFC no encontrado</p>
              <p className="mt-1 text-2xl font-bold text-red-700">{matches.filter(m => m.status === "no_employee").length}</p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600">Sin PDF</p>
              <p className="mt-1 text-2xl font-bold text-orange-700">{matches.filter(m => m.status === "missing_pdf").length}</p>
            </div>
          </div>

          {/* Asunto + Mensaje */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Asunto del correo <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Ej: Recibo de nómina – 1ra Quincena Diciembre 2026"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#312C85]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Mensaje del correo <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Ej: Te enviamos tu recibo de nómina correspondiente a la 1ra quincena de Diciembre 2026. Cualquier duda, contáctanos."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#312C85]/30 resize-none"
              />
              <p className="mt-1 text-xs text-slate-400">Puedes usar saltos de línea para separar párrafos.</p>
            </div>
          </div>

          {/* Matches table */}
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500">Empleado</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500">RFC</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500">Correo</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500">PDF</th>
                  <th className="px-4 py-3 text-left text-[11px] font-bold uppercase tracking-widest text-slate-500">Estado</th>
                </tr>
              </thead>
              <tbody>
                {matches.map((m) => {
                  const cfg = STATUS_CFG[m.status];
                  return (
                    <tr key={m.uuid} className="border-b border-slate-50 last:border-0">
                      <td className="px-4 py-3 font-medium text-slate-800">{m.nombreEmpleado ?? <span className="text-slate-400 italic">No identificado</span>}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.rfc}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.correo ?? <span className="text-slate-400">—</span>}</td>
                      <td className="px-4 py-3 text-xs">
                        {m.pdfName
                          ? <span className="text-emerald-600 font-medium">✓ Encontrado</span>
                          : <span className="text-red-500">✗ No encontrado</span>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${cfg.bg} ${cfg.text}`}>
                          {cfg.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={reset}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
              ← Volver
            </button>
            <button type="button"
              onClick={() => void handleEnviar()}
              disabled={readyCount === 0 || !asunto.trim() || !mensaje.trim() || loading}
              className="rounded-xl bg-[#312C85] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338ca] disabled:opacity-50"
            >
              {loading ? "Enviando..." : `Enviar ${readyCount} recibo${readyCount !== 1 ? "s" : ""} →`}
            </button>
          </div>
        </div>
      )}

      {/* ── STEP 3: Done ── */}
      {step === "done" && result && (
        <div className="flex flex-col gap-4">
          {/* Result banner */}
          <div className={[
            "rounded-2xl border p-6 flex flex-col items-center text-center gap-2",
            result.fallidos === 0 ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"
          ].join(" ")}>
            <div className={[
              "w-14 h-14 rounded-full flex items-center justify-center text-2xl",
              result.fallidos === 0 ? "bg-emerald-100" : "bg-amber-100"
            ].join(" ")}>
              {result.fallidos === 0 ? "✓" : "⚠"}
            </div>
            <h2 className="text-lg font-bold text-slate-800">
              {result.fallidos === 0 ? "¡Envío completado!" : "Envío completado con errores"}
            </h2>
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-emerald-700">{result.enviados} enviados</span>
              {result.fallidos > 0 && <> · <span className="font-semibold text-red-600">{result.fallidos} fallidos</span></>}
              {result.sinCorreo > 0 && <> · <span className="font-semibold text-amber-600">{result.sinCorreo} sin correo (omitidos)</span></>}
            </p>
          </div>

          {/* Detail list */}
          {result.detalles.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100">
                <span className="text-sm font-semibold text-slate-700">Detalle de envíos</span>
              </div>
              <div className="divide-y divide-slate-50">
                {result.detalles.map((d, i) => (
                  <div key={i} className="flex items-center justify-between px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{d.nombre}</p>
                      <p className="text-xs text-slate-500">{d.correo}</p>
                      {!d.ok && d.error && <p className="text-xs text-red-500 mt-0.5">{d.error}</p>}
                    </div>
                    <span className={d.ok ? "text-emerald-600 text-lg" : "text-red-500 text-lg"}>
                      {d.ok ? "✓" : "✗"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-center">
            <button type="button" onClick={reset}
              className="rounded-xl bg-[#312C85] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338ca]">
              Nuevo envío
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
