import type { ModuleKey } from "./interfaces/rbac.interface";
import { isSalesAdvisorOnly } from "./role.utils";
import type { UserRecord } from "@/interfaces/user.interface";

export const MODULE_LABELS: Record<ModuleKey, string> = {
  dashboard: "Dashboard",
  Estadísticas: "Estadísticas",
  propiedades: "Propiedades",
  desarrollos: "Desarrollos",
  material: "Material",
  registros: "Registros visitas",
  registros_leads: "Redes sociales",
  asesor_externo: "Leads de asesores",
  blogs: "Blogs",
  usuarios: "Usuarios",
  roles: "Roles del sistema",
  movimientos: "Movimientos",
  Operaciones: "Operaciones",
  Comisiones: "Comisiones",
  CarteraClientes: "Cartera de Clientes",
  evaluacion: "Evaluación de Asesores",
  recomendaciones: "Recomendaciones",
  mapa: "Mapa",
  rh_empleados: "Empleados",
  rh_candidatos: "Candidatos",
  rh_becarios: "Becarios",
  rh_eventos: "Eventos / Convivios",
  rh_archivo: "Archivo RH",
  rh_inventario_merch: "Inventario Merch",
};

export const MODULE_PATHS: Record<ModuleKey, string> = {
  dashboard: "/dashboard",
  Estadísticas: "/modulos/Estadísticas",
  propiedades: "/modulos/propiedades",
  desarrollos: "/modulos/desarrollos",
  material: "/modulos/material",
  registros: "/modulos/registros-visitas",
  registros_leads: "/modulos/registros-leads",
  asesor_externo: "/modulos/asesor-externo",
  blogs: "/modulos/blogs",
  usuarios: "/modulos/usuarios",
  roles: "/modulos/roles",
  movimientos: "/modulos/movimientos",
  Operaciones: "/modulos/operaciones",
  Comisiones: "/modulos/comisiones",
  CarteraClientes: "/modulos/cartera-clientes",
  evaluacion: "/modulos/evaluacion",
  recomendaciones: "/modulos/recomendaciones",
  mapa: "/modulos/mapa",
  rh_empleados: "/modulos/rh/empleados",
  rh_candidatos: "/modulos/rh/candidatos",
  rh_becarios: "/modulos/rh/becarios",
  rh_eventos: "/modulos/rh/eventos",
  rh_archivo: "/modulos/rh/archivo",
  rh_inventario_merch: "/modulos/rh/inventario-merch",
};

const DASHBOARD_SOURCE_MODULES: ModuleKey[] = [
  "propiedades",
  "desarrollos",
  "registros",
  "registros_leads",
  "blogs",
  "usuarios",
  "roles",
];

const STATISTICS_ALLOWED_ROLES = [
  "super administrador",
  "administrador",
  "coordinador de ventas",
];

function normalizeRole(role: string): string {
  return role
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function hasModuleReadAccess(permissions: string[], module: ModuleKey): boolean {
  if (permissions.includes("*:*")) return true;
  if (permissions.includes(`${module}:*`)) return true;
  return (
    permissions.includes(`${module}:leer`) ||
    permissions.includes(`${module}:leer_todos`)
  );
}

export function canAccessDashboard(permissions: string[]): boolean {
  return DASHBOARD_SOURCE_MODULES.some((module) =>
    hasModuleReadAccess(permissions, module),
  );
}

export function canAccessStatistics(userRoles: string[] = [], permissions: string[] = []): boolean {
  if (hasModuleReadAccess(permissions, "Estad\u00edsticas")) return true;
  return userRoles
    .map(normalizeRole)
    .some((role) => STATISTICS_ALLOWED_ROLES.includes(role));
}

export function getAvailableModules(
  permissions: string[],
  userRoles: string[] = [],
): ModuleKey[] {
  const allModules: ModuleKey[] = [
    "dashboard",
    "Estadísticas",
    "propiedades",
    "desarrollos",
    "mapa",
    "material",
    "registros",
    "registros_leads",
    "asesor_externo",
    "blogs",
    "usuarios",
    "roles",
    "movimientos",
    "Operaciones",
    "Comisiones",
    "CarteraClientes",
    "evaluacion",
    "rh_empleados",
    "rh_candidatos",
    "rh_becarios",
    "rh_eventos",
    "rh_archivo",
    "rh_inventario_merch",
  ];

  if (permissions.includes("*:*")) return allModules;

  return allModules.filter((module) => {
    if (module === "dashboard") return canAccessDashboard(permissions);
    if (module === "Estadísticas") return canAccessStatistics(userRoles, permissions);
    if (module === "material") return true;
    if (module === "mapa") return hasModuleReadAccess(permissions, "mapa");
    // rh_archivo es accesible para quien tenga acceso a rh_empleados
    if (module === "rh_archivo") return permissions.some((p) => p.startsWith("rh_empleados:") || p.startsWith("rh_archivo:"));
    return permissions.some((permission) => permission.startsWith(`${module}:`));
  });
}

export function getDefaultDashboardPath(
  permissions: string[],
  userRoles: string[] = [],
): string {
  const availableModules = getAvailableModules(permissions, userRoles);

  if (canAccessDashboard(permissions)) return "/dashboard";

  const firstAvailable = availableModules.filter((module) => module !== "dashboard")[0];
  return firstAvailable ? MODULE_PATHS[firstAvailable] : "/login";
}

export function getModuleLabelForUser(
  module: ModuleKey,
  user: Pick<UserRecord, 'rol' | 'roles'> | null,
): string {
  if (module === 'asesor_externo' && user && isSalesAdvisorOnly(user)) {
    return 'Mis leads';
  }
  return MODULE_LABELS[module];
}
