import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, ShadingType, AlignmentType,
  FONT, MESES_UP,
  descargar, parseLocalDate,
} from "./_shared";
import { BorderStyle } from "docx";
import type { Empleado, PermisoEmpleado } from "./_shared";

// ── SOLICITUD Y CONTROL DE PERMISO CON GOCE DE SUELDO — TRÁMITES PERSONALES ──

const TW = 10080; // ancho total del contenido (letter 12240 − 2×1080 márgenes)

// Colores
const NAVY       = "1B365D";
const LIGHT_BG   = "F2F5F9";
const BORDER_C   = "B8C4D4";
const GRAY       = "666666";
const WHITE      = "FFFFFF";

// Tamaños (half-points)
const SZ19 = 19;
const SZ18 = 18;
const SZ17 = 17;
const SZ20 = 20;
const SZ22 = 22;
const SZ24 = 24;

const ENTRADA_NORMAL = "09:00";
const SALIDA_NORMAL  = "18:00";

function toMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}

function minsToLabel(mins: number): string {
  if (mins <= 0) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}:${String(m).padStart(2, "0")}` : `${h}`;
}

// Bordes de tabla (B8C4D4)
const TABLE_BORDERS = {
  top:     { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  bottom:  { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  left:    { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  right:   { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  insideH: { style: BorderStyle.SINGLE, size: 4, color: BORDER_C },
  insideV: { style: BorderStyle.SINGLE, size: 4, color: BORDER_C },
};

const NO_BORDERS = {
  top:     { style: BorderStyle.NONE, size: 0, color: "auto" },
  bottom:  { style: BorderStyle.NONE, size: 0, color: "auto" },
  left:    { style: BorderStyle.NONE, size: 0, color: "auto" },
  right:   { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideH: { style: BorderStyle.NONE, size: 0, color: "auto" },
  insideV: { style: BorderStyle.NONE, size: 0, color: "auto" },
};

const CELL_BORDERS_OUTER = {
  top:    { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  left:   { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
  right:  { style: BorderStyle.SINGLE, size: 6, color: BORDER_C },
};

// Párrafo espaciador
function spacer(before = 80, after = 80): Paragraph {
  return new Paragraph({ spacing: { before, after } });
}

// Tabla encabezado de sección (fondo azul navy)
function sectionHeader(text: string): Table {
  return new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [TW],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: TW, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: NAVY },
            margins: { top: 90, bottom: 90, left: 140, right: 140 },
            borders: NO_BORDERS,
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({ text, bold: true, color: WHITE, font: FONT }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

// Celda de datos con etiqueta (bold navy) y valor
function dataCell(label: string, value: string, width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: { top: 110, bottom: 110, left: 130, right: 130 },
    children: [
      new Paragraph({
        spacing: { after: 0 },
        children: [
          new TextRun({ text: label, bold: true, color: NAVY, font: FONT, size: SZ19 }),
          new TextRun({ text: value, font: FONT, size: SZ20, break: 1 }),
        ],
      }),
    ],
  });
}

export async function generarPermisoTramitesPersonales(
  empleado: Empleado,
  permiso: PermisoEmpleado,
  opts?: { onlyBlob?: boolean; horasUsadasPrevias?: number },
): Promise<Blob> {
  const nombre = `${empleado.nombre} ${empleado.apellido_paterno} ${empleado.apellido_materno ?? ""}`.trim().toUpperCase();

  const fechaUso       = parseLocalDate(permiso.fecha.slice(0, 10));
  const fechaSolicitud = parseLocalDate((permiso.creado_en ?? permiso.fecha).slice(0, 10));

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const fmtFecha = (d: Date) =>
    `${pad2(d.getDate())} / ${MESES_UP[d.getMonth()]} / ${d.getFullYear()}`;

  // hora_llegada stored as "entrar_tarde_time|salida_anticipada_time"
  const partes             = (permiso.hora_llegada ?? "").split("|");
  const tpEntradaTarde     = partes[0] ?? "";
  const tpSalidaAnticipada = partes[1] ?? "";

  let docDesde: string;
  let docHasta: string;
  let totalMins: number;

  if (tpEntradaTarde && tpSalidaAnticipada) {
    docDesde  = tpEntradaTarde;
    docHasta  = tpSalidaAnticipada;
    totalMins = toMin(tpSalidaAnticipada) - toMin(tpEntradaTarde);
  } else if (tpEntradaTarde) {
    docDesde  = ENTRADA_NORMAL;
    docHasta  = tpEntradaTarde;
    totalMins = toMin(tpEntradaTarde) - toMin(ENTRADA_NORMAL);
  } else if (tpSalidaAnticipada) {
    docDesde  = tpSalidaAnticipada;
    docHasta  = SALIDA_NORMAL;
    totalMins = toMin(SALIDA_NORMAL) - toMin(tpSalidaAnticipada);
  } else {
    docDesde  = "____:____";
    docHasta  = "____:____";
    totalMins = 0;
  }

  const totalHoras = totalMins > 0 ? minsToLabel(totalMins) : "______";
  const totalHorasNum = totalMins / 60;
  const horasPrevias = opts?.horasUsadasPrevias ?? 0;
  const saldoRestante = Math.max(0, 3 - horasPrevias - totalHorasNum);
  const folio = `RH-TP-${pad2(fechaSolicitud.getDate())}${pad2(fechaSolicitud.getMonth() + 1)}${fechaSolicitud.getFullYear()}-${permiso.id}`;
  const motivo = permiso.descripcion?.trim() ?? "";

  // ── Tabla header (título + caja fecha/folio) ───────────────────────────────
  const headerTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [6912, 3168],
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          // Celda izquierda: logo de texto + título
          new TableCell({
            width: { size: 6912, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: "center",
            children: [
              new Paragraph({
                spacing: { after: 40 },
                children: [
                  new TextRun({ text: "SOLUCIONES INMOBILIARIAS TAMIVAR", bold: true, color: NAVY, font: FONT, size: SZ24 }),
                  new TextRun({ text: "SOLICITUD Y CONTROL DE PERMISO CON GOCE DE SUELDO", bold: true, font: FONT, size: SZ22, break: 1 }),
                  new TextRun({ text: "Prestación Superior a la Ley – Trámites Personales (3 Horas Mensuales)", italics: true, color: GRAY, font: FONT, size: SZ19, break: 1 }),
                ],
              }),
            ],
          }),
          // Celda derecha: fecha + folio
          new TableCell({
            width: { size: 3168, type: WidthType.DXA },
            borders: CELL_BORDERS_OUTER,
            shading: { type: ShadingType.CLEAR, fill: LIGHT_BG },
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
            verticalAlign: "center",
            children: [
              new Paragraph({
                spacing: { after: 80 },
                children: [
                  new TextRun({ text: "Fecha de solicitud:", bold: true, color: NAVY, font: FONT, size: SZ19 }),
                  new TextRun({ text: fmtFecha(fechaSolicitud), font: FONT, size: SZ20, break: 1 }),
                  new TextRun({ text: "", font: FONT, size: SZ20, break: 1 }),
                  new TextRun({ text: "Folio RH: ", bold: true, color: NAVY, font: FONT, size: SZ19, break: 1 }),
                  new TextRun({ text: folio, font: FONT, size: SZ20 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // ── Tabla datos colaborador (sección 1) ────────────────────────────────────
  const colabTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [5040, 5040],
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          dataCell("Nombre completo: ", nombre, 5040),
          dataCell("Puesto: ", empleado.puesto?.toUpperCase() ?? "—", 5040),
        ],
      }),
      new TableRow({
        children: [
          dataCell("Departamento / Área: ", empleado.area?.toUpperCase() ?? "—", 5040),
          dataCell("Jefe directo: ", "____________________________", 5040),
        ],
      }),
    ],
  });

  // ── Tabla detalle permiso (sección 2) ─────────────────────────────────────
  const horario = `De ${docDesde} hrs. a ${docHasta} hrs.`;
  const detalleTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [3312, 3744, 3024],
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          dataCell("Fecha de uso del permiso:", fmtFecha(fechaUso), 3312),
          dataCell("Horario solicitado:", horario, 3744),
          dataCell("Total de horas solicitadas:", `${totalHoras} hora(s)`, 3024),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            width: { size: TW, type: WidthType.DXA },
            columnSpan: 3,
            margins: { top: 110, bottom: 110, left: 130, right: 130 },
            children: [
              new Paragraph({
                spacing: { after: 0 },
                children: [
                  new TextRun({ text: "Motivo general del trámite (opcional): ", bold: true, color: NAVY, font: FONT, size: SZ19 }),
                  new TextRun({ text: motivo || "", font: FONT, size: SZ20, break: 1 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // ── Tabla control de saldo (sección 3) ────────────────────────────────────
  const COL4 = TW / 4; // 2520 DXA cada columna
  const saldoTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [COL4, COL4, COL4, COL4],
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        children: (["Saldo mensual otorgado", "Horas usadas previamente", "Horas en esta solicitud", "Saldo restante del mes"] as string[]).map(
          (txt) => new TableCell({
            width: { size: COL4, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: LIGHT_BG },
            margins: { top: 90, bottom: 90, left: 100, right: 100 },
            children: [new Paragraph({
              spacing: { after: 0 },
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: txt, bold: true, color: NAVY, font: FONT, size: SZ18 })],
            })],
          })
        ),
      }),
      new TableRow({
        children: ([
          "3.0 horas",
          `${horasPrevias.toFixed(1)} hora(s)`,
          `${totalHoras} hora(s)`,
          `${saldoRestante.toFixed(1)} hora(s)`,
        ] as string[]).map(
          (txt) => new TableCell({
            width: { size: COL4, type: WidthType.DXA },
            margins: { top: 110, bottom: 110, left: 100, right: 100 },
            children: [new Paragraph({
              spacing: { after: 0 },
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: txt, font: FONT, size: SZ20 })],
            })],
          })
        ),
      }),
    ],
  });

  // ── Tabla de firmas ────────────────────────────────────────────────────────
  const COL3A = 3355;
  const COL3B = 3355;
  const COL3C = 3370;
  const labels = ["SOLICITA", "VO. BO. JEFE DIRECTO", "AUTORIZA (RECURSOS HUMANOS)"];
  const subLabels = ["Nombre y Firma del Colaborador", "Nombre y Firma", "Nombre y Firma"];
  const colWidths = [COL3A, COL3B, COL3C];

  const firmasTable = new Table({
    width: { size: TW, type: WidthType.DXA },
    columnWidths: [COL3A, COL3B, COL3C],
    borders: NO_BORDERS,
    rows: [
      // Fila etiquetas (fondo LIGHT_BG)
      new TableRow({
        children: labels.map((lbl, i) => new TableCell({
          width: { size: colWidths[i], type: WidthType.DXA },
          shading: { type: ShadingType.CLEAR, fill: LIGHT_BG },
          margins: { top: 80, bottom: 80, left: 80, right: 80 },
          borders: NO_BORDERS,
          children: [new Paragraph({
            spacing: { after: 0 },
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text: lbl, bold: true, color: NAVY, font: FONT, size: SZ17 })],
          })],
        })),
      }),
      // Fila líneas de firma
      new TableRow({
        children: subLabels.map((sub, i) => new TableCell({
          width: { size: colWidths[i], type: WidthType.DXA },
          margins: { top: 420, bottom: 80, left: 80, right: 80 },
          borders: NO_BORDERS,
          children: [new Paragraph({
            spacing: { after: 0 },
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "___________________________", font: FONT, size: SZ19 }),
              new TextRun({ text: sub, bold: true, color: GRAY, font: FONT, size: SZ17, break: 1 }),
            ],
          })],
        })),
      }),
    ],
  });

  // ── Documento ──────────────────────────────────────────────────────────────
  const doc = new Document({
    sections: [{
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 936, right: 1080, bottom: 936, left: 1080 },
        },
      },
      children: [
        headerTable,
        spacer(160, 160),

        sectionHeader("1. DATOS DEL COLABORADOR"),
        spacer(0, 100),
        colabTable,
        spacer(160, 160),

        sectionHeader("2. DETALLE DEL PERMISO SOLICITADO"),
        spacer(0, 100),
        // Párrafo introductorio
        new Paragraph({
          spacing: { after: 160 },
          indent: { left: 72 },
          children: [
            new TextRun({ text: "De conformidad con las prestaciones superiores a la ley otorgadas por ", font: FONT, size: SZ19 }),
            new TextRun({ text: "Soluciones Inmobiliarias Tamivar", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: ", cada colaborador cuenta con ", font: FONT, size: SZ19 }),
            new TextRun({ text: "3 (tres) horas mensuales con goce de sueldo", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: " para la realización de trámites personales.", font: FONT, size: SZ19 }),
          ],
        }),
        detalleTable,
        spacer(160, 160),

        sectionHeader("3. CONTROL DE SALDO MENSUAL (USO EXCLUSIVO DE RECURSOS HUMANOS)"),
        spacer(0, 100),
        saldoTable,
        spacer(0, 100),

        // Reglas numeradas
        new Paragraph({
          spacing: { before: 60, after: 100 },
          indent: { left: 288, hanging: 216 },
          children: [
            new TextRun({ text: "1. ", bold: true, color: NAVY, font: FONT, size: SZ19 }),
            new TextRun({ text: "No acumulable: ", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: "Este beneficio otorga hasta 3 horas al mes con goce de sueldo y no es acumulable para meses posteriores en caso de no utilizarse.", font: FONT, size: SZ19 }),
          ],
        }),
        new Paragraph({
          spacing: { before: 60, after: 100 },
          indent: { left: 288, hanging: 216 },
          children: [
            new TextRun({ text: "2. ", bold: true, color: NAVY, font: FONT, size: SZ19 }),
            new TextRun({ text: "Modalidad de uso: ", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: "Puede utilizarse en una sola exhibición (3 horas continuas) o fraccionarse durante el mismo mes calendario hasta agotar el saldo disponible.", font: FONT, size: SZ19 }),
          ],
        }),
        new Paragraph({
          spacing: { before: 60, after: 100 },
          indent: { left: 288, hanging: 216 },
          children: [
            new TextRun({ text: "3. ", bold: true, color: NAVY, font: FONT, size: SZ19 }),
            new TextRun({ text: "Anticipación: ", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: "La solicitud debe presentarse con al menos 24 horas de anticipación para asegurar la continuidad operativa del área, salvo casos de fuerza mayor debidamente justificados.", font: FONT, size: SZ19 }),
          ],
        }),
        new Paragraph({
          spacing: { before: 60, after: 100 },
          indent: { left: 288, hanging: 216 },
          children: [
            new TextRun({ text: "4. ", bold: true, color: NAVY, font: FONT, size: SZ19 }),
            new TextRun({ text: "Registro de asistencia: ", bold: true, font: FONT, size: SZ19 }),
            new TextRun({ text: "El colaborador deberá registrar su salida y/o entrada conforme al control de asistencia habitual de la empresa.", font: FONT, size: SZ19 }),
          ],
        }),
        new Paragraph({ spacing: { before: 140, after: 100 } }),

        firmasTable,
      ],
    }],
  });

  return descargar(
    doc,
    `Permiso_Tramites_Personales_${nombre.replace(/ /g, "_")}_${permiso.fecha.slice(0, 10)}.docx`,
    opts?.onlyBlob,
  );
}
