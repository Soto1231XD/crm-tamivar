import { apiRequest } from "@/shared/apiRequest";

export interface MatchResult {
  uuid: string;
  rfc: string;
  empleadoId: number | null;
  nombreEmpleado: string | null;
  correo: string | null;
  xmlName: string;
  pdfName: string | null;
  status: "ready" | "no_email" | "no_employee" | "missing_pdf";
}

export interface EnvioResult {
  enviados: number;
  fallidos: number;
  sinCorreo: number;
  detalles: { nombre: string; correo: string; ok: boolean; error?: string }[];
}

function buildFormData(files: File[]): FormData {
  const fd = new FormData();
  for (const f of files) fd.append("files", f);
  return fd;
}

export function previewEnvioNomina(files: File[]) {
  return apiRequest<MatchResult[]>("/envio-nomina/preview", {
    method: "POST",
    data: buildFormData(files),
  });
}

export function enviarNominas(files: File[], asunto: string, mensaje: string) {
  const fd = buildFormData(files);
  fd.append("asunto", asunto);
  fd.append("mensaje", mensaje);
  return apiRequest<EnvioResult>("/envio-nomina/enviar", {
    method: "POST",
    data: fd,
  });
}
