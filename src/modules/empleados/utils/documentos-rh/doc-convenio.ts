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
import { FONT, SIZE_BODY, parseLocalDate, descargar } from "./_shared";
import type { Empleado } from "../../services/empleados.api";

export interface BienEquipo {
  bien: string;
  cantidad: number;
  valor: number;
}

export interface ConvenioData {
  salarioDiario: number;
  motivoCausa: string;
  sueldoPendienteDias: number;
  sueldoPendienteImporte: number;
  vacacionesDias: number;
  vacacionesImporte: number;
  aguinaldoDias: number;
  aguinaldoImporte: number;
  primaAntiguedadDias: number;
  primaAntiguedadImporte: number;
  porcentajeDescuento: number;
  bienes: BienEquipo[];
}

// ── Constants ──────────────────────────────────────────────────────────────
const DARK_FILL = "1F2937";
const LIGHT_FILL = "F3F4F6";
const W_PAGE = 9360;

const noB = { style: BorderStyle.NONE, size: 0, color: "auto" } as const;
const thinB = { style: BorderStyle.SINGLE, size: 4, color: "000000" } as const;

// ── Helpers ────────────────────────────────────────────────────────────────
function fmt(n: number): string {
  return `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function tx(text: string, bold = false, color?: string): TextRun {
  return new TextRun({ text, font: FONT, size: SIZE_BODY, bold, ...(color ? { color } : {}) });
}

function cell(
  text: string,
  width: number,
  opts: {
    bold?: boolean;
    align?: typeof AlignmentType[keyof typeof AlignmentType];
    fill?: string;
    color?: string;
    colSpan?: number;
  } = {},
): TableCell {
  const { bold = false, align = AlignmentType.LEFT, fill = "FFFFFF", color, colSpan } = opts;
  return new TableCell({
    ...(colSpan ? { columnSpan: colSpan } : {}),
    width: { size: width, type: WidthType.DXA },
    borders: { top: thinB, bottom: thinB, left: thinB, right: thinB },
    shading: { fill, type: ShadingType.CLEAR },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: align,
        spacing: { after: 0 },
        children: [tx(text, bold, color)],
      }),
    ],
  });
}

function para(
  children: TextRun[],
  align: typeof AlignmentType[keyof typeof AlignmentType] = AlignmentType.JUSTIFIED,
  after = 100,
): Paragraph {
  return new Paragraph({ alignment: align, spacing: { after }, children });
}

function blank(after = 120): Paragraph {
  return new Paragraph({ spacing: { after } });
}

function secTitle(text: string): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 180, after: 80 },
    children: [tx(text, true)],
  });
}

function sigCell(nameLabel: string, roleLabel: string, width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB },
    shading: { fill: "FFFFFF", type: ShadingType.CLEAR },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 680, after: 60 },
        border: { bottom: thinB },
        children: [tx(" ")],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 20 },
        children: [tx(nameLabel, true)],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0 },
        children: [tx(roleLabel)],
      }),
    ],
  });
}

function spacerCell(width: number): TableCell {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB },
    shading: { fill: "FFFFFF", type: ShadingType.CLEAR },
    children: [new Paragraph({ children: [] })],
  });
}

// ── Main generator ─────────────────────────────────────────────────────────
export async function generarConvenio(
  empleado: Empleado,
  fechaBaja: string,
  motivoBaja: string,
  data: ConvenioData,
): Promise<void> {
  const nombre =
    `${empleado.nombre} ${empleado.apellido_paterno} ${empleado.apellido_materno ?? ""}`.trim().toUpperCase();
  const fIng = parseLocalDate(empleado.fecha_ingreso.slice(0, 10));
  const fBaja = parseLocalDate(fechaBaja.slice(0, 10));

  const fmtDate = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

  // Calculations
  const primaVacacional = data.vacacionesImporte * 0.25;
  const totalFin =
    data.sueldoPendienteImporte +
    data.vacacionesImporte +
    primaVacacional +
    data.aguinaldoImporte +
    data.primaAntiguedadImporte;
  const abono = totalFin * (data.porcentajeDescuento / 100);
  const neto = totalFin - abono;
  const totalBienes = data.bienes.reduce((s, b) => s + b.valor, 0);
  const saldoDespues = totalBienes - abono;
  const pctRestante = 100 - data.porcentajeDescuento;

  // Year label for vacaciones
  const vacLabel = (() => {
    let años = fBaja.getFullYear() - fIng.getFullYear();
    if (
      fBaja.getMonth() < fIng.getMonth() ||
      (fBaja.getMonth() === fIng.getMonth() && fBaja.getDate() < fIng.getDate())
    ) {
      años--;
    }
    const añoActual = años + 1;
    return `Vacaciones proporcionales (${añoActual === 1 ? "1.er" : `${añoActual}.º`} año)`;
  })();

  // ── Column widths ──────────────────────────────────────────────────────
  const W_DATO = 3500;
  const W_INFO = W_PAGE - W_DATO;        // 5860

  const W_C3 = 4500;
  const W_D3 = 2000;
  const W_I3 = W_PAGE - W_C3 - W_D3;    // 2860

  const W_C2 = 7000;
  const W_I2 = W_PAGE - W_C2;            // 2360

  const W_BIEN = 5500;
  const W_CANT = 1200;
  const W_VAL = W_PAGE - W_BIEN - W_CANT; // 2660

  const W_SIG = 4300;
  const W_SP  = 760;

  // ── Tabla Sección I ────────────────────────────────────────────────────
  const tablaI = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell("Dato", W_DATO, { bold: true, fill: DARK_FILL, color: "FFFFFF" }),
          cell("Información", W_INFO, { bold: true, fill: DARK_FILL, color: "FFFFFF" }),
        ],
      }),
      new TableRow({ children: [cell("Nombre del trabajador", W_DATO), cell(nombre, W_INFO)] }),
      new TableRow({ children: [cell("Fecha de ingreso", W_DATO), cell(fmtDate(fIng), W_INFO)] }),
      new TableRow({ children: [cell("Fecha de baja", W_DATO), cell(fmtDate(fBaja), W_INFO)] }),
      new TableRow({ children: [cell("Puesto", W_DATO), cell((empleado.puesto ?? "").toUpperCase(), W_INFO)] }),
      new TableRow({ children: [cell("Salario diario utilizado para el cálculo", W_DATO), cell(fmt(data.salarioDiario), W_INFO)] }),
      new TableRow({ children: [cell("Motivo / causa comunicada", W_DATO), cell(motivoBaja || "_______________________________________________", W_INFO)] }),
    ],
  });

  // ── Tabla Sección II ───────────────────────────────────────────────────
  const tablaII = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell("Concepto", W_C3, { bold: true, fill: DARK_FILL, color: "FFFFFF" }),
          cell("Base / días", W_D3, { bold: true, fill: DARK_FILL, color: "FFFFFF", align: AlignmentType.CENTER }),
          cell("Importe", W_I3, { bold: true, fill: DARK_FILL, color: "FFFFFF", align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("Sueldo pendiente", W_C3),
          cell(`${data.sueldoPendienteDias} días`, W_D3, { align: AlignmentType.CENTER }),
          cell(fmt(data.sueldoPendienteImporte), W_I3, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell(vacLabel, W_C3),
          cell(`${data.vacacionesDias} días`, W_D3, { align: AlignmentType.CENTER }),
          cell(fmt(data.vacacionesImporte), W_I3, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("Prima vacacional proporcional", W_C3),
          cell("25%", W_D3, { align: AlignmentType.CENTER }),
          cell(fmt(primaVacacional), W_I3, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("Aguinaldo proporcional", W_C3),
          cell(`${data.aguinaldoDias} días`, W_D3, { align: AlignmentType.CENTER }),
          cell(fmt(data.aguinaldoImporte), W_I3, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("Prima de antigüedad", W_C3),
          cell(`${data.primaAntiguedadDias} días`, W_D3, { align: AlignmentType.CENTER }),
          cell(fmt(data.primaAntiguedadImporte), W_I3, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("TOTAL DEL FINIQUITO", W_C3 + W_D3, { bold: true, fill: LIGHT_FILL, colSpan: 2 }),
          cell(fmt(totalFin), W_I3, { bold: true, align: AlignmentType.RIGHT, fill: LIGHT_FILL }),
        ],
      }),
    ],
  });

  // ── Tabla Sección III ──────────────────────────────────────────────────
  const tablaIII = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell("Concepto", W_C2, { bold: true, fill: DARK_FILL, color: "FFFFFF" }),
          cell("Importe", W_I2, { bold: true, fill: DARK_FILL, color: "FFFFFF", align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell("Total del finiquito", W_C2),
          cell(fmt(totalFin), W_I2, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell(`Abono propuesto (${data.porcentajeDescuento}% del finiquito)`, W_C2),
          cell(fmt(abono), W_I2, { align: AlignmentType.RIGHT }),
        ],
      }),
      new TableRow({
        children: [
          cell(`Cantidad neta propuesta a entregar (${pctRestante}%)`, W_C2, { bold: true }),
          cell(fmt(neto), W_I2, { bold: true, align: AlignmentType.RIGHT }),
        ],
      }),
    ],
  });

  // ── Tabla Sección IV ───────────────────────────────────────────────────
  const bienesRows: TableRow[] =
    data.bienes.length > 0
      ? data.bienes.map(
          (b) =>
            new TableRow({
              children: [
                cell(b.bien, W_BIEN),
                cell(String(b.cantidad), W_CANT, { align: AlignmentType.CENTER }),
                cell(fmt(b.valor), W_VAL, { align: AlignmentType.RIGHT }),
              ],
            }),
        )
      : [
          new TableRow({
            children: [
              cell("_______________________________________________", W_BIEN),
              cell("1", W_CANT, { align: AlignmentType.CENTER }),
              cell("$0.00", W_VAL, { align: AlignmentType.RIGHT }),
            ],
          }),
        ];

  const tablaIV = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    rows: [
      new TableRow({
        children: [
          cell("Bien propiedad de la empresa", W_BIEN, { bold: true, fill: DARK_FILL, color: "FFFFFF" }),
          cell("Cantidad", W_CANT, { bold: true, fill: DARK_FILL, color: "FFFFFF", align: AlignmentType.CENTER }),
          cell("Valor de referencia", W_VAL, { bold: true, fill: DARK_FILL, color: "FFFFFF", align: AlignmentType.RIGHT }),
        ],
      }),
      ...bienesRows,
      new TableRow({
        children: [
          cell("TOTAL DE VALOR DE REFERENCIA", W_BIEN + W_CANT, { bold: true, fill: LIGHT_FILL, colSpan: 2 }),
          cell(fmt(totalBienes), W_VAL, { bold: true, align: AlignmentType.RIGHT, fill: LIGHT_FILL }),
        ],
      }),
    ],
  });

  // ── Firma tables ───────────────────────────────────────────────────────
  const firmas1 = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB, insideHorizontal: noB, insideVertical: noB },
    rows: [
      new TableRow({
        children: [
          sigCell(nombre, "EL TRABAJADOR", W_SIG),
          spacerCell(W_SP),
          sigCell("REPRESENTANTE LEGAL", "SOLUCIONES TAMIVAR, S.A. DE C.V.", W_PAGE - W_SIG - W_SP),
        ],
      }),
    ],
  });

  const firmas2 = new Table({
    width: { size: W_PAGE, type: WidthType.DXA },
    borders: { top: noB, bottom: noB, left: noB, right: noB, insideHorizontal: noB, insideVertical: noB },
    rows: [
      new TableRow({
        children: [
          sigCell("TESTIGO", "", W_SIG),
          spacerCell(W_SP),
          sigCell("TESTIGO", "", W_PAGE - W_SIG - W_SP),
        ],
      }),
    ],
  });

  // ── Document ───────────────────────────────────────────────────────────
  const year = new Date().getFullYear();

  const doc = new Document({
    styles: { default: { document: { run: { font: FONT, size: SIZE_BODY } } } },
    sections: [
      {
        properties: { page: { margin: { top: 1080, bottom: 1080, left: 1440, right: 1440 } } },
        children: [
          para([tx("SOLUCIONES TAMIVAR, S.A. DE C.V.", true)], AlignmentType.CENTER, 60),
          para([tx("CONVENIO DE TERMINACIÓN DE LA RELACIÓN LABORAL, FINIQUITO", true)], AlignmentType.CENTER, 20),
          para([tx("Y RECONOCIMIENTO DE ADEUDO DE EQUIPO", true)], AlignmentType.CENTER, 200),

          para(
            [
              tx(`En _____________, Quintana Roo, a ___ de __________________ de ${year}, comparecen por una parte `),
              tx("SOLUCIONES TAMIVAR, S.A. DE C.V.", true),
              tx(", representada en este acto por ____________________________________________, a quien en lo sucesivo se denominará "),
              tx('"LA EMPRESA"', true),
              tx("; y por otra parte el C. "),
              tx(nombre, true),
              tx(', a quien en lo sucesivo se denominará '),
              tx('"EL TRABAJADOR"', true),
              tx("; quienes manifiestan su voluntad de hacer constar lo siguiente:"),
            ],
            AlignmentType.JUSTIFIED,
            180,
          ),

          // I
          secTitle("I. DATOS DE LA RELACIÓN LABORAL Y TERMINACIÓN"),
          tablaI,
          blank(80),
          para(
            [tx("Las partes hacen constar la fecha de terminación indicada. La causa y, en su caso, la procedencia de la rescisión deberán encontrarse respaldadas por el aviso y las constancias correspondientes; este formato no sustituye el aviso de rescisión ni determina por sí mismo la existencia de una conducta delictiva.")],
            AlignmentType.JUSTIFIED, 160,
          ),

          // II
          secTitle("II. DESGLOSE DEL FINIQUITO"),
          para(
            [tx("Con motivo de la terminación de la relación laboral, se presenta el siguiente desglose de las cantidades calculadas a favor de EL TRABAJADOR:")],
            AlignmentType.JUSTIFIED, 100,
          ),
          tablaII,
          blank(80),
          para(
            [tx("Nota: Los conceptos e importes anteriores se incorporan conforme al cálculo proporcionado por LA EMPRESA y deberán verificarse antes de la firma, incluyendo la procedencia de cada prestación y la prima de antigüedad.")],
            AlignmentType.JUSTIFIED, 160,
          ),

          // III
          secTitle("III. APLICACIÓN CONVENIDA AL ADEUDO DE EQUIPO"),
          para(
            [
              tx("LA EMPRESA propone que, mediante acuerdo expreso de ambas partes y sujeto a la revisión y formalización que corresponda ante la autoridad conciliadora competente, se aplique el "),
              tx(`${data.porcentajeDescuento}%`, true),
              tx(" del importe total del finiquito como abono parcial al adeudo por equipo de trabajo pendiente de devolución."),
            ],
            AlignmentType.JUSTIFIED, 100,
          ),
          tablaIII,
          blank(80),
          para(
            [tx("La aplicación anterior no deberá efectuarse unilateralmente. Su procedencia, monto y forma de aplicación deberán quedar expresamente aceptados por EL TRABAJADOR y asentados en el convenio que, en su caso, se ratifique ante la autoridad competente.")],
            AlignmentType.JUSTIFIED, 160,
          ),

          // IV
          secTitle("IV. RECONOCIMIENTO DE ADEUDO Y RELACIÓN DE BIENES PENDIENTES DE DEVOLUCIÓN"),
          para(
            [tx("EL TRABAJADOR manifiesta que recibió para el desempeño de sus funciones bienes propiedad de LA EMPRESA y que, a la fecha de elaboración del presente documento, se encuentran pendientes de devolución. Las partes identifican los bienes y valores de referencia siguientes:")],
            AlignmentType.JUSTIFIED, 100,
          ),
          tablaIV,
          blank(80),
          para(
            [tx("EL TRABAJADOR reconoce, sujeto a la identificación y acreditación de propiedad, entrega y valor de los bienes, que existe una obligación pendiente respecto de su devolución o restitución. Se recomienda anexar responsivas, facturas, fotografías, números de serie y demás comprobantes de asignación y propiedad.")],
            AlignmentType.JUSTIFIED, 100,
          ),
          para(
            [
              tx("Para efectos del acuerdo económico propuesto en el apartado III, las partes identifican como saldo aritmético de referencia, después del abono de "),
              tx(fmt(abono), true),
              tx(", la cantidad de "),
              tx(fmt(saldoDespues), true),
              tx(". Este saldo no implica que LA EMPRESA renuncie a solicitar la devolución material de los bienes. La forma de cumplimiento, devolución o pago del saldo deberá precisarse y formalizarse por escrito, sin duplicar el cobro por un mismo concepto."),
            ],
            AlignmentType.JUSTIFIED, 100,
          ),
          para(
            [tx("La inclusión de esta relación no constituye por sí misma una determinación de responsabilidad penal ni sustituye las acciones legales que, en su caso, correspondan a las autoridades competentes.")],
            AlignmentType.JUSTIFIED, 160,
          ),

          // V
          secTitle("V. ENTREGA DEL FINIQUITO Y CONSTANCIA DE PAGO"),
          para(
            [tx(`Una vez que el acuerdo de aplicación señalado en el apartado III sea aceptado y formalizado conforme a derecho, LA EMPRESA entregará a EL TRABAJADOR la cantidad neta que resulte. El pago se acreditará mediante ____________________________________________, con fecha ____/____/${year}, y se agregará el comprobante correspondiente.`)],
            AlignmentType.JUSTIFIED, 100,
          ),
          para(
            [tx("La firma de este documento deberá reflejar únicamente los conceptos, cantidades y acuerdos efectivamente aceptados y pagados. No deberá utilizarse una declaración general de renuncia a derechos laborales irrenunciables.")],
            AlignmentType.JUSTIFIED, 160,
          ),

          // VI
          secTitle("VI. MANIFESTACIONES Y FIRMAS"),
          para(
            [tx("Leído que fue el presente documento y enteradas las partes de su contenido, manifiestan que los datos y cantidades deberán corresponder a la documentación soporte y que cualquier acuerdo de descuento o aplicación al finiquito quedará sujeto a la formalización y validación de la autoridad conciliadora competente. Se firma para constancia en la fecha y lugar indicados.")],
            AlignmentType.JUSTIFIED, 200,
          ),

          firmas1,
          blank(120),
          firmas2,
        ],
      },
    ],
  });

  await descargar(doc, `Convenio_Baja_${nombre.replace(/\s+/g, "_")}.docx`);
}
