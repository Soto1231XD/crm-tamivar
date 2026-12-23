import {
  Document,
  Table,
  TableRow,
  TableCell,
  Paragraph,
  TextRun,
  WidthType,
  ShadingType,
  AlignmentType,
  BorderStyle,
} from "docx";
import { FONT, SIZE_BODY, parseLocalDate, descargar, montoALetras } from "./_shared";
import type { Empleado } from "../../services/empleados.api";
import type { Baja } from "../../services/bajas.api";

export interface ReciboConcepto {
  concepto: string;
  importe: number;
}

export interface ReciboData {
  conceptos: ReciboConcepto[];
}

// ── Constants ──────────────────────────────────────────────────────────────
// Tabla con 3 columnas igual que el original
const W_TBL   = 8840; // ancho total de la tabla (DXA)
const W_CONC  = 1780; // columna Concepto
const W_CANT  = 1260; // columna Cantidad
const W_COM   = 5800; // columna Comentarios
const W_SIG   = 4300;
const W_SP    = 760;

const noB   = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
const thinB = { style: BorderStyle.SINGLE, size: 4, color: "auto" } as const;

// ── Helpers ────────────────────────────────────────────────────────────────
function fmt(n: number): string {
  return `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function tx(text: string, bold = false): TextRun {
  return new TextRun({ text, font: FONT, size: SIZE_BODY, bold });
}

function para(
  children: TextRun[],
  align: typeof AlignmentType[keyof typeof AlignmentType] = AlignmentType.JUSTIFIED,
  after = 100,
): Paragraph {
  return new Paragraph({ alignment: align, spacing: { after, line: 240, lineRule: "auto" }, children });
}

function blank(after = 120): Paragraph {
  return new Paragraph({ spacing: { after } });
}

/** Celda con bordes completos. Para col 2 y 3 (left=nil) se usa leftNil=true */
function cell(
  text: string,
  width: number,
  bold = false,
  align: typeof AlignmentType[keyof typeof AlignmentType] = AlignmentType.LEFT,
  fill = "auto",
  leftNil = false,
): TableCell {
  const leftBorder = leftNil ? noB : thinB;
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: thinB, bottom: thinB, left: leftBorder, right: thinB },
    shading: fill === "auto"
      ? { fill: "auto", type: ShadingType.CLEAR, color: "auto" }
      : { fill, type: ShadingType.CLEAR, color: "000000" },
    verticalAlign: "bottom",
    children: [
      new Paragraph({
        alignment: align,
        spacing: { after: 0, line: 240, lineRule: "auto" },
        children: [new TextRun({ text, font: FONT, size: SIZE_BODY, bold, color: fill === "BFBFBF" ? "000000" : "000000" })],
      }),
    ],
  });
}

function sigCell(nameLabel: string, roleLabel: string, width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB },
    shading: { fill: "auto", type: ShadingType.CLEAR, color: "auto" },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 800, after: 60 },
        border: { bottom: thinB },
        children: [tx(" ")],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [tx(nameLabel, true)],
      }),
      ...(roleLabel
        ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [tx(roleLabel)] })]
        : []),
    ],
  });
}

function spacerCell(width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB },
    shading: { fill: "auto", type: ShadingType.CLEAR, color: "auto" },
    children: [new Paragraph({ children: [] })],
  });
}

// ── Main generator ─────────────────────────────────────────────────────────
export async function generarReciboFiniquito(
  empleado: Empleado,
  baja: Baja,
  data: ReciboData,
): Promise<void> {
  const nombre =
    `${empleado.nombre} ${empleado.apellido_paterno} ${empleado.apellido_materno ?? ""}`.trim().toUpperCase();
  const fIng  = parseLocalDate(empleado.fecha_ingreso.slice(0, 10));
  const fBaja = parseLocalDate(baja.fecha_baja.slice(0, 10));

  const fmtDate = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

  const total = data.conceptos.reduce((s, c) => s + c.importe, 0);
  const totalLetras = montoALetras(total).toUpperCase();

  // ── Tabla de conceptos (3 columnas: Concepto | Cantidad | Comentarios) ──
  const tablaConceptos = new Table({
    width: { size: W_TBL, type: WidthType.DXA },
    indent: { size: 75, type: WidthType.DXA },
    rows: [
      // Header gris claro BFBFBF
      new TableRow({
        tableHeader: true,
        height: { value: 300, rule: "exact" },
        children: [
          cell("Concepto",    W_CONC, true, AlignmentType.LEFT,  "BFBFBF", false),
          cell("Cantidad",    W_CANT, true, AlignmentType.LEFT,  "BFBFBF", true),
          cell("Comentarios", W_COM,  true, AlignmentType.LEFT,  "BFBFBF", true),
        ],
      }),
      // Filas de conceptos
      ...data.conceptos.map(
        (c) =>
          new TableRow({
            height: { value: 300, rule: "exact" },
            children: [
              cell(c.concepto, W_CONC, false, AlignmentType.LEFT,  "auto", false),
              cell(fmt(c.importe), W_CANT, false, AlignmentType.LEFT, "auto", true),
              cell(" ",         W_COM,  false, AlignmentType.LEFT, "auto", true),
            ],
          }),
      ),
      // Fila Total — sin fondo, solo texto bold
      new TableRow({
        height: { value: 300, rule: "exact" },
        children: [
          cell("Total",      W_CONC, true,  AlignmentType.LEFT,  "auto", false),
          cell(fmt(total),   W_CANT, true,  AlignmentType.LEFT,  "auto", true),
          cell(" ",          W_COM,  true,  AlignmentType.LEFT,  "auto", true),
        ],
      }),
    ],
  });

  // ── Tabla de firmas ────────────────────────────────────────────────────
  const firmasTable = new Table({
    width: { size: W_TBL, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB, insideHorizontal: noB, insideVertical: noB },
    rows: [
      new TableRow({
        children: [
          sigCell(nombre, "EL TRABAJADOR", W_SIG),
          spacerCell(W_SP),
          sigCell("RECURSOS HUMANOS", "SOLUCIONES TAMIVAR, S.A. DE C.V.", W_TBL - W_SIG - W_SP),
        ],
      }),
    ],
  });

  // ── Document (tamaño legal, márgenes igual al original) ───────────────
  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: SIZE_BODY } } } },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 19296 },
            margin: { top: 1440, bottom: 1440, left: 1800, right: 1800 },
          },
        },
        children: [
          blank(120),

          // Título
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 240 },
            children: [new TextRun({ text: "RECIBO DE FINIQUITO", font: FONT, size: SIZE_BODY + 8, bold: true })],
          }),

          // Encabezado
          para([tx("Nombre del Trabajador: "), tx(nombre)], AlignmentType.LEFT, 80),
          para([tx("Recibí de: SOLUCIONES TAMIVAR, S.A. DE C.V.")], AlignmentType.LEFT, 80),
          para([tx("P R E S E N T E")], AlignmentType.LEFT, 200),

          // Párrafo introductorio
          para(
            [
              tx("A mi entera satisfacción y con motivo de la terminación de la prestación de mis servicios y en las condiciones de la comunicación que les hice llegar, la cantidad de $"),
              tx(total.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
              tx(" pesos ("),
              tx(totalLetras),
              tx(") conforme a los siguientes conceptos:"),
            ],
            AlignmentType.JUSTIFIED, 160,
          ),

          // Fechas en párrafos separados
          para([tx("FECHA DE INGRESO: "), tx(fmtDate(fIng))], AlignmentType.JUSTIFIED, 80),
          para([tx("FECHA DE BAJA:         "), tx(fmtDate(fBaja))], AlignmentType.JUSTIFIED, 200),

          tablaConceptos,
          blank(200),

          // Párrafo legal 1
          para(
            [
              tx("Hago constar que durante la prestación de mis servicios, me desempeñé en una jornada legal de las cuarenta y ocho horas distribuidas en seis días a la semana, disfrutando diariamente de una hora para descanso y alimentos, teniendo la libertad de salir del centro de trabajo durante este periodo si así lo deseaba, por lo que no laboré tiempo extra, que para ello requería de orden por escrito, la cual jamás me fue dada; así mismo, me fue pagado puntualmente mi salario y se me cubrieron todas y cada una de las prestaciones a que tuve derecho; así mismo, SOLUCIONES TAMIVAR, S.A. DE C.V., cumplió con todas las obligaciones derivadas de mi relación contractual de trabajo que he quedado terminada, así como las establecidas por la Ley Federal del Trabajo."),
            ],
            AlignmentType.JUSTIFIED, 200,
          ),

          // Párrafo legal 2
          para(
            [
              tx("Especialmente hago constar que no laboré tiempo extraordinario y que no sufrí accidente ni enfermedad de trabajo alguna, por lo que me doy por pagado íntegramente de todas y cada una de las prestaciones a que pudiera haber tenido derecho, no reservándome acción o derecho alguno que ejercitar en contra de persona alguna que represente sus intereses, por lo que les otorgo el más amplio finiquito que conforme a derecho proceda."),
            ],
            AlignmentType.JUSTIFIED, 200,
          ),

          // Párrafo legal 3
          para(
            [
              tx("Recibo de conformidad la cantidad antes mencionada, sin reservarme ninguna acción ni derecho para ejercitar con posterioridad en contra de ustedes."),
            ],
            AlignmentType.JUSTIFIED, 280,
          ),

          firmasTable,
        ],
      },
    ],
  });

  await descargar(doc, `Recibo_Finiquito_${nombre.replace(/\s+/g, "_")}.docx`);
}
