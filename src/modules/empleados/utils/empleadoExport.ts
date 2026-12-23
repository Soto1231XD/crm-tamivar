import { downloadTableAsExcel } from "@/components/ui/excelExport";
import type { Empleado } from "../services/empleados.api";

function fmt(val: string | null | undefined, fallback = "—"): string {
  return val?.trim() || fallback;
}

function fmtSueldo(val: string): string {
  const n = parseFloat(val);
  if (isNaN(n)) return "—";
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-MX", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

export function downloadEmpleadosAsExcel(empleados: Empleado[], tipo: "Empleado" | "Becario" = "Empleado") {
  const isEmpleado = tipo === "Empleado";

  const headers = [
    "Nombre completo",
    "Tipo",
    "Área",
    "Puesto",
    "Fecha de ingreso",
    "Periodicidad de pago",
    isEmpleado ? "Sueldo" : "Apoyo económico",
    "Teléfono",
    "Correo",
    "CURP",
    "RFC",
    "NSS",
    "IDMEX",
    "Estado civil",
    "Género",
    "Tipo de sangre",
    "Dirección",
    "Contacto emergencia",
    "Tel. emergencia",
    "Estatus",
  ];

  const rows = empleados.map((e) => [
    `${e.nombre} ${e.apellido_paterno} ${e.apellido_materno}`.trim(),
    fmt(e.tipo),
    fmt(e.area),
    fmt(e.puesto),
    fmtDate(e.fecha_ingreso),
    fmt(e.periodicidad_sueldo),
    fmtSueldo(e.sueldo),
    fmt(e.telefono),
    fmt(e.correo),
    fmt(e.curp),
    fmt(e.rfc),
    fmt(e.nss),
    fmt(e.idmex),
    fmt(e.estado_civil),
    fmt(e.genero),
    fmt(e.tipo_sangre),
    fmt(e.direccion),
    fmt(e.contacto_emergencia_nombre),
    fmt(e.contacto_emergencia_telefono),
    e.estatus,
  ]);

  const label = isEmpleado ? "Empleados" : "Becarios";
  downloadTableAsExcel({
    title: `Lista de ${label} · Tamivar`,
    sheetName: label,
    fileName: `${label.toLowerCase()}-tamivar.xlsx`,
    headers,
    rows,
  });
}
