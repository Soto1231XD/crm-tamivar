import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "../layout/AppShell";
import { LoginPage } from "@/app/LoginPage";
import { ProtectedRoute } from "./ProtectedRoute";

const DashboardPage = lazy(() =>
  import("@/modules/dashboard/pages/DashboardPage").then((m) => ({ default: m.DashboardPage }))
);
const PropertiesPage = lazy(() =>
  import("@/modules/properties/pages/PropertiesPage").then((m) => ({ default: m.PropertiesPage }))
);
const CreatePropertyPage = lazy(() =>
  import("@/modules/properties/pages/CreatePropertyPage").then((m) => ({ default: m.CreatePropertyPage }))
);
const EditPropertyPage = lazy(() =>
  import("@/modules/properties/pages/EditPropertyPage").then((m) => ({ default: m.EditPropertyPage }))
);
const PropertyDetailView = lazy(() =>
  import("@/modules/properties/components/PropertyDetailView").then((m) => ({ default: m.PropertyDetailView }))
);
const LeadsPage = lazy(() =>
  import("@/modules/leads/pages/LeadsPage").then((m) => ({ default: m.LeadsPage }))
);
const LeadLeadsPage = lazy(() =>
  import("@/modules/registroLeads/pages/LeadLeadsPage").then((m) => ({ default: m.LeadLeadsPage }))
);
const DevelopmentsPage = lazy(() =>
  import("@/modules/developments/pages/DevelopmentsPage").then((m) => ({ default: m.DevelopmentsPage }))
);
const CreateDevelopmentPage = lazy(() =>
  import("@/modules/developments/pages/CreateDevelopmentPage").then((m) => ({ default: m.CreateDevelopmentPage }))
);
const EditDevelopmentPage = lazy(() =>
  import("@/modules/developments/pages/EditDevelopmentPage").then((m) => ({ default: m.EditDevelopmentPage }))
);
const DevelopmentDetailView = lazy(() =>
  import("@/modules/developments/components/DevelopmentDetailView").then((m) => ({ default: m.DevelopmentDetailView }))
);
const UsersPage = lazy(() =>
  import("@/modules/users/pages/UsersPage").then((m) => ({ default: m.UsersPage }))
);
const SystemRolesPage = lazy(() =>
  import("@/modules/systemRoles/pages/SystemRolesPage").then((m) => ({ default: m.SystemRolesPage }))
);
const ContentPage = lazy(() =>
  import("@/modules/content/pages/ContentPage").then((m) => ({ default: m.ContentPage }))
);
const ContentDetailPage = lazy(() =>
  import("@/modules/content/pages/ContentDetailPage").then((m) => ({ default: m.ContentDetailPage }))
);
const MaterialPage = lazy(() =>
  import("@/modules/material/pages/MaterialPage").then((m) => ({ default: m.MaterialPage }))
);
const StatisticsPage = lazy(() =>
  import("@/modules/statistics/pages/StatisticsPage").then((m) => ({ default: m.StatisticsPage }))
);
const MovementsPage = lazy(() =>
  import("@/modules/movements/pages/MovementsPage").then((m) => ({ default: m.MovementsPage }))
);
const OperacionesPage = lazy(() =>
  import("@/modules/operaciones/pages/OperacionesPage").then((m) => ({ default: m.OperacionesPage }))
);
const CarteraClientesPage = lazy(() =>
  import("@/modules/carteraClientes/pages/CarteraClientesPage").then((m) => ({ default: m.CarteraClientesPage }))
);
const EvaluacionPage = lazy(() =>
  import("@/modules/evaluacionAsesores/pages/EvaluacionPage").then((m) => ({ default: m.EvaluacionPage }))
);
const AsesorExternoPage = lazy(() =>
  import("@/modules/asesorExterno/pages/AsesorExternoPage").then((m) => ({ default: m.AsesorExternoPage }))
);
const MapaPage = lazy(() =>
  import("@/modules/mapa/pages/MapaPage").then((m) => ({ default: m.MapaPage }))
);
const EmpleadosPage = lazy(() =>
  import("@/modules/empleados/pages/EmpleadosPage").then((m) => ({ default: m.EmpleadosPage }))
);
const EmpleadoDetailPage = lazy(() =>
  import("@/modules/empleados/pages/EmpleadoDetailPage").then((m) => ({ default: m.EmpleadoDetailPage }))
);
const CandidatosPage = lazy(() =>
  import("@/modules/candidatos/pages/CandidatosPage").then((m) => ({ default: m.CandidatosPage }))
);
const BecariosPage = lazy(() =>
  import("@/modules/becarios/pages/BecariosPage").then((m) => ({ default: m.BecariosPage }))
);
const EventosPage = lazy(() =>
  import("@/modules/eventos-rh/pages/EventosPage").then((m) => ({ default: m.EventosPage }))
);
const EventoDetailPage = lazy(() =>
  import("@/modules/eventos-rh/pages/EventoDetailPage").then((m) => ({ default: m.EventoDetailPage }))
);
const ArchivoRHPage = lazy(() =>
  import("@/modules/empleados/pages/ArchivoRHPage").then((m) => ({ default: m.ArchivoRHPage }))
);
const InventarioMerchPage = lazy(() =>
  import("@/modules/inventarioMerch/pages/InventarioMerchPage").then((m) => ({ default: m.InventarioMerchPage }))
);

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-full items-center justify-center bg-white">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-brand-700" />
        </div>
      }
    >
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>

          <Route element={<ProtectedRoute module="dashboard" />}>
            <Route path="dashboard" element={<DashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute module="Estadísticas" />}>
            <Route path="modulos/Estadísticas" element={<StatisticsPage />} />
          </Route>

          <Route element={<ProtectedRoute module="propiedades" />}>
            <Route path="modulos/propiedades" element={<PropertiesPage />} />
            <Route
              path="modulos/propiedades/nuevo"
              element={<CreatePropertyPage />}
            />
            <Route
              path="modulos/propiedades/:propertyId/editar"
              element={<EditPropertyPage />}
            />
            <Route path="modulos/propiedades/:id" element={<PropertyDetailView />} />
          </Route>
          <Route element={<ProtectedRoute module="desarrollos" />}>
            <Route path="modulos/desarrollos" element={<DevelopmentsPage />} />
            <Route
              path="modulos/desarrollos/nuevo"
              element={<CreateDevelopmentPage />}
            />
            <Route
              path="modulos/desarrollos/:id/editar"
              element={<EditDevelopmentPage />}
            />
            <Route
              path="modulos/desarrollos/:id"
              element={<DevelopmentDetailView />}
            />
          </Route>
          <Route path="modulos/material" element={<MaterialPage />} />
          <Route path="modulos/mapa" element={<MapaPage />} />
          <Route element={<ProtectedRoute module="registros" />}>
            <Route
              path="modulos/registros"
              element={<Navigate to="/modulos/registros-visitas" replace />}
            />
            <Route path="modulos/registros-visitas" element={<LeadsPage />} />
          </Route>
          <Route element={<ProtectedRoute module="registros_leads" />}>
            <Route path="modulos/registros-leads" element={<LeadLeadsPage />} />
          </Route>
          <Route element={<ProtectedRoute module="asesor_externo" />}>
            <Route path="modulos/asesor-externo" element={<AsesorExternoPage />} />
          </Route>
          <Route element={<ProtectedRoute module="usuarios" />}>
            <Route path="modulos/usuarios" element={<UsersPage />} />
          </Route>
          <Route element={<ProtectedRoute module="blogs" />}>
            <Route path="modulos/blogs" element={<ContentPage />} />
            <Route path="modulos/blogs/:id" element={<ContentDetailPage />} />
          </Route>
          <Route element={<ProtectedRoute module="roles" />}>
            <Route path="modulos/roles" element={<SystemRolesPage />} />
          </Route>
          <Route element={<ProtectedRoute module="movimientos" />}>
            <Route path="modulos/movimientos" element={<MovementsPage />} />
          </Route>
          <Route element={<ProtectedRoute module="Operaciones" />}>
            <Route path="modulos/operaciones" element={<OperacionesPage />} />
          </Route>
          <Route element={<ProtectedRoute module="CarteraClientes" />}>
            <Route path="modulos/cartera-clientes" element={<CarteraClientesPage />} />
          </Route>
          <Route element={<ProtectedRoute module="evaluacion" />}>
            <Route path="modulos/evaluacion" element={<EvaluacionPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_empleados" />}>
            <Route path="modulos/rh/empleados" element={<EmpleadosPage />} />
            <Route path="modulos/rh/empleados/:id" element={<EmpleadoDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_becarios" />}>
            <Route path="modulos/rh/becarios" element={<BecariosPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_candidatos" />}>
            <Route path="modulos/rh/candidatos" element={<CandidatosPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_eventos" />}>
            <Route path="modulos/rh/eventos" element={<EventosPage />} />
            <Route path="modulos/rh/eventos/:id" element={<EventoDetailPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_archivo" />}>
            <Route path="modulos/rh/archivo" element={<ArchivoRHPage />} />
          </Route>

          <Route element={<ProtectedRoute module="rh_inventario_merch" />}>
            <Route path="modulos/rh/inventario-merch" element={<InventarioMerchPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
