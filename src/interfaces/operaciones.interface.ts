export interface OperacionProceso {
  id: number;
  propietario: string;
  cliente: string;
  propiedad: string;
  fecha_inicio: string | null;
  estatus: string | null;
  etapa_expediente: string | null;
  etapa_documentos: string | null;
  etapa_avaluo: string | null;
  etapa_inscripcion: string | null;
  etapa_notaria: string | null;
  etapa_constancia: string | null;
  etapa_firma: string | null;
  etapa_recordatorios?: Record<string, { fecha: string; nota?: string }> | null;
  telefono_propietario: string | null;
  telefono_cliente: string | null;
  cumpleanos_propietario: string | null;
  cumpleanos_cliente: string | null;
  creado_en: string;
  actualizado_en: string;
}

export interface OperacionFiniquitada {
  id: number;
  folio: string | null;
  propietario: string;
  cliente: string;
  propiedad: string;
  telefono: string | null;
  fecha_firma: string | null;
  monto_operacion: string | null;
  estatus_pago: string | null;
  entrega_casa: boolean;
  estado_whatsapp: string;
  whatsapp_enviado_en: string | null;
  wa_propietario_estado: string;
  wa_propietario_en: string | null;
  wa_cliente_estado: string;
  wa_cliente_en: string | null;
  creado_en: string;
  actualizado_en: string;
  comision?: Comision | null;
}

export interface Comision {
  id: number;
  finiquitada_id: number | null;
  fecha: string | null;
  propiedad: string | null;
  comision_total: string | null;
  comision_tamivar: string | null;
  comision_extra: string | null;
  vendedor: string | null;
  contacto_vendedor: string | null;
  comprador: string | null;
  contacto_comprador: string | null;
  referido: string | null;
  contacto_referido: string | null;
  asesor_tamivar: string | null;
  monto_operacion: string | null;
  ganancias_mensuales: string | null;
  ganancias_anuales: string | null;
  creado_en: string;
  actualizado_en: string;
  finiquitada?: Pick<OperacionFiniquitada, "id" | "propietario" | "cliente" | "fecha_firma">;
}
