import { apiRequest } from "@/shared/apiRequest";

export interface NominaEmpleado {
  id: number;
  empleado_id: number;
  folio: string | null;
  periodicidad: string | null;
  forma_pago: string;
  periodo_inicio: string;
  periodo_fin: string;
  fecha_pago: string;
  sueldo_periodo: string;
  otros_conceptos: string | null;
  otros_conceptos_motivo: string | null;
  descuentos_autorizados: string | null;
  descuentos_autorizados_motivo: string | null;
  otros_descuentos: string | null;
  otros_descuentos_motivo: string | null;
  total_pagado: string;
  observaciones: string | null;
  creado_en: string;
  actualizado_en: string;
}

export type CreateNominaPayload = {
  empleado_id: number;
  folio?: string;
  periodicidad?: string;
  forma_pago?: string;
  periodo_inicio: string;
  periodo_fin: string;
  fecha_pago: string;
  sueldo_periodo: number;
  otros_conceptos?: number;
  otros_conceptos_motivo?: string;
  descuentos_autorizados?: number;
  descuentos_autorizados_motivo?: string;
  otros_descuentos?: number;
  otros_descuentos_motivo?: string;
  total_pagado: number;
  observaciones?: string;
};

export type UpdateNominaPayload = Partial<Omit<CreateNominaPayload, "empleado_id">>;

export type NominaGlobal = NominaEmpleado & { empleado: { id: number; nombre: string; apellido_paterno: string; apellido_materno: string } };
export const getAllNominas = () => apiRequest<NominaGlobal[]>("/nominas-empleado");
export const getNominasByEmpleado = (empleadoId: number) =>
  apiRequest<NominaEmpleado[]>(`/nominas-empleado/empleado/${empleadoId}`);

export const createNomina = (data: CreateNominaPayload) =>
  apiRequest<NominaEmpleado>("/nominas-empleado", { method: "POST", data });

export const updateNomina = (id: number, data: UpdateNominaPayload) =>
  apiRequest<NominaEmpleado>(`/nominas-empleado/${id}`, { method: "PATCH", data });

export const deleteNomina = (id: number) =>
  apiRequest<void>(`/nominas-empleado/${id}`, { method: "DELETE" });
