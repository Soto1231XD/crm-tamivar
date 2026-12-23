import { apiRequest } from "@/shared/apiRequest";

export interface PermisoEmpleado {
  id: number;
  empleado_id: number;
  fecha: string;
  tipo: "Personal" | "Médico" | "Familiar" | "Tardanza" | "Entrada Tarde" | "Inasistencia" | "Lactancia" | "Falta Justificada" | "Permiso para llegar tarde" | "Salida Anticipada" | "Trámites Personales";
  con_goce: boolean;
  descripcion?: string;
  hora_llegada?: string | null;
  fecha_recuperacion?: string | null;
  estatus: "Pendiente" | "Aprobado" | "Rechazado";
  motivo_rechazo?: string | null;
  creado_en: string;
  actualizado_en: string;
}

export type CreatePermisoPayload = {
  empleado_id: number;
  fecha: string;
  tipo: "Personal" | "Médico" | "Familiar" | "Tardanza" | "Entrada Tarde" | "Inasistencia" | "Lactancia" | "Falta Justificada" | "Permiso para llegar tarde" | "Salida Anticipada" | "Trámites Personales";
  con_goce: boolean;
  descripcion?: string;
  hora_llegada?: string | null;
  fecha_recuperacion?: string | null;
  estatus?: "Pendiente" | "Aprobado" | "Rechazado";
};

export type UpdatePermisoPayload = Partial<Omit<CreatePermisoPayload, "empleado_id">> & {
  motivo_rechazo?: string | null;
};

export type PermisoGlobal = PermisoEmpleado & { empleado: { id: number; nombre: string; apellido_paterno: string; apellido_materno: string } };
export const getAllPermisos = () => apiRequest<PermisoGlobal[]>("/permisos-empleado");
export const getPermisosByEmpleado = (empleadoId: number) =>
  apiRequest<PermisoEmpleado[]>(`/permisos-empleado/empleado/${empleadoId}`);

export const createPermiso = (data: CreatePermisoPayload) =>
  apiRequest<PermisoEmpleado>("/permisos-empleado", { method: "POST", data });

export const updatePermiso = (id: number, data: UpdatePermisoPayload) =>
  apiRequest<PermisoEmpleado>(`/permisos-empleado/${id}`, { method: "PATCH", data });

export const deletePermiso = (id: number) =>
  apiRequest<void>(`/permisos-empleado/${id}`, { method: "DELETE" });
