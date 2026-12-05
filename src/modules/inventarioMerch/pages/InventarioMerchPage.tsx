import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import editarIcon from "@/assets/images/Editar.png";
import borrarIcon from "@/assets/images/Borrar.png";
import { useInventarioMerchStore } from "../store/useInventarioMerchStore";
import { useHasPermission } from "@/shared/auth/permissions/useHasPermission";
import { getReadableErrorMessage } from "@/shared/utils/errorMessages";
import type {
  ArticuloMerch,
  EntregaMerch,
  CreateArticuloDto,
  CreateEntregaDto,
} from "../services/inventario-merch.api";

/* ── helpers ── */

function formatPeso(value: string | null): string {
  if (!value) return "—";
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(Number(value));
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/* ── ArticuloFormModal ── */

interface ArticuloFormModalProps {
  initial?: ArticuloMerch | null;
  onSave: (dto: CreateArticuloDto) => Promise<void>;
  onClose: () => void;
}

function ArticuloFormModal({ initial, onSave, onClose }: ArticuloFormModalProps) {
  const [nombre, setNombre] = useState(initial?.nombre ?? "");
  const [stockTotal, setStockTotal] = useState(String(initial?.stock_total ?? ""));
  const [stockDisp, setStockDisp] = useState(String(initial?.stock_disponible ?? ""));
  const [costo, setCosto] = useState(initial?.costo_unitario ?? "");
  const [notas, setNotas] = useState(initial?.notas ?? "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return;
    setLoading(true);
    try {
      await onSave({
        nombre: nombre.trim(),
        stock_total: Number(stockTotal) || 0,
        stock_disponible: Number(stockDisp) || 0,
        costo_unitario: costo ? Number(costo) : undefined,
        notas: notas.trim() || undefined,
      });
      onClose();
    } catch (err) {
      toast.error(getReadableErrorMessage(err, "No se pudo guardar el artículo."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-900">
          {initial ? "Editar artículo" : "Nuevo artículo"}
        </h3>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Nombre</label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              maxLength={150}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Stock total</label>
              <input
                type="number"
                min="0"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
                value={stockTotal}
                onChange={(e) => setStockTotal(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Stock disponible</label>
              <input
                type="number"
                min="0"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
                value={stockDisp}
                onChange={(e) => setStockDisp(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Costo por unidad (opcional)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
              value={costo}
              onChange={(e) => setCosto(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Notas (opcional)</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#312C85] px-4 py-2 text-sm font-semibold text-white hover:bg-[#27226f] disabled:opacity-60"
            >
              {loading ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── EntregaModal ── */

interface EntregaModalProps {
  articulo: ArticuloMerch;
  onSave: (dto: CreateEntregaDto) => Promise<void>;
  onClose: () => void;
}

function EntregaModal({ articulo, onSave, onClose }: EntregaModalProps) {
  const [cantidad, setCantidad] = useState("1");
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));
  const [propiedad, setPropiedad] = useState("");
  const [notas, setNotas] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const qty = Number(cantidad);
    if (!qty || qty < 1) return;
    setLoading(true);
    try {
      await onSave({
        cantidad: qty,
        fecha,
        propiedad_destino: propiedad.trim() || undefined,
        notas: notas.trim() || undefined,
      });
      onClose();
    } catch (err) {
      toast.error(getReadableErrorMessage(err, "No se pudo registrar la entrega."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-900">Registrar entrega</h3>
        <p className="mt-1 text-sm text-slate-500">
          <span className="font-semibold text-slate-700">{articulo.nombre}</span>
          {" · "}Disponible: <span className="font-semibold text-emerald-600">{articulo.stock_disponible}</span>
        </p>
        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Cantidad</label>
              <input
                type="number"
                min="1"
                max={articulo.stock_disponible}
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">Fecha</label>
              <input
                type="date"
                required
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Propiedad destino (opcional)</label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
              value={propiedad}
              onChange={(e) => setPropiedad(e.target.value)}
              maxLength={200}
              placeholder="Ej. CASA REAL VALENCIA"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Notas (opcional)</label>
            <textarea
              rows={2}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              maxLength={500}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Cancelar
            </button>
            <button type="submit" disabled={loading} className="rounded-lg bg-[#312C85] px-4 py-2 text-sm font-semibold text-white hover:bg-[#27226f] disabled:opacity-60">
              {loading ? "Registrando..." : "Registrar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── HistorialModal ── */

interface HistorialModalProps {
  articulo: ArticuloMerch;
  entregas: EntregaMerch[];
  isLoading: boolean;
  canDelete: boolean;
  onDelete: (id: number) => Promise<void>;
  onClose: () => void;
}

function HistorialModal({ articulo, entregas, isLoading, canDelete, onDelete, onClose }: HistorialModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Historial de entregas</h3>
            <p className="mt-0.5 text-sm text-slate-500">{articulo.nombre}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-4 max-h-80 overflow-y-auto">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-slate-400">Cargando...</p>
          ) : entregas.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Sin entregas registradas</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="pb-2 text-left">Fecha</th>
                  <th className="pb-2 text-center">Cant.</th>
                  <th className="pb-2 text-left">Propiedad / Destino</th>
                  {canDelete && <th />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {entregas.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50/50">
                    <td className="py-2 pr-3 text-slate-600 whitespace-nowrap">{formatDate(e.fecha)}</td>
                    <td className="py-2 pr-3 text-center font-semibold text-slate-800">{e.cantidad}</td>
                    <td className="py-2 pr-3 text-slate-600">{e.propiedad_destino || <span className="text-slate-300">—</span>}</td>
                    {canDelete && (
                      <td className="py-2 text-right">
                        <button
                          onClick={() => onDelete(e.id)}
                          className="rounded px-2 py-1 text-xs text-red-500 hover:bg-red-50"
                        >
                          Cancelar
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── DeleteConfirmModal ── */

interface DeleteConfirmModalProps {
  nombre: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

function DeleteConfirmModal({ nombre, onConfirm, onClose }: DeleteConfirmModalProps) {
  const [loading, setLoading] = useState(false);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-900">Eliminar artículo</h3>
        <p className="mt-2 text-sm text-slate-600">
          ¿Eliminar <span className="font-semibold">"{nombre}"</span> y todo su historial de entregas?
          Esta acción no se puede deshacer.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Cancelar
          </button>
          <button
            disabled={loading}
            onClick={async () => {
              setLoading(true);
              await onConfirm();
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {loading ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── InventarioMerchPage ── */

export function InventarioMerchPage() {
  const { can } = useHasPermission();
  const {
    articulos,
    entregas,
    isLoading,
    isLoadingEntregas,
    fetchArticulos,
    addArticulo,
    editArticulo,
    removeArticulo,
    fetchEntregas,
    addEntrega,
    removeEntrega,
  } = useInventarioMerchStore();

  const canCreate = can("rh_inventario_merch", "crear");
  const canEdit = can("rh_inventario_merch", "actualizar");
  const canDelete = can("rh_inventario_merch", "eliminar");

  const [showNewModal, setShowNewModal] = useState(false);
  const [editingArticulo, setEditingArticulo] = useState<ArticuloMerch | null>(null);
  const [entregaArticulo, setEntregaArticulo] = useState<ArticuloMerch | null>(null);
  const [historialArticulo, setHistorialArticulo] = useState<ArticuloMerch | null>(null);
  const [deletingArticulo, setDeletingArticulo] = useState<ArticuloMerch | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    void fetchArticulos();
  }, [fetchArticulos]);

  async function handleOpenHistorial(articulo: ArticuloMerch) {
    setHistorialArticulo(articulo);
    if (!entregas[articulo.id]) {
      await fetchEntregas(articulo.id);
    }
  }

  const filtered = articulos.filter((a) =>
    a.nombre.toLowerCase().includes(search.toLowerCase()),
  );

  const totalPiezas = articulos.reduce((s, a) => s + a.stock_total, 0);
  const totalDisponible = articulos.reduce((s, a) => s + a.stock_disponible, 0);
  const totalEntregado = totalPiezas - totalDisponible;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-5 shadow-sm">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Recursos Humanos
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900 sm:text-[2rem]">
            Inventario Merch
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Controla el stock de artículos promocionales y registra las entregas a propiedades.
          </p>
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#312C85] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#27226f]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Nuevo artículo
          </button>
        )}
      </header>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Artículos", value: articulos.length, color: "text-slate-800" },
          { label: "Piezas disponibles", value: totalDisponible, color: "text-emerald-600" },
          { label: "Piezas entregadas", value: totalEntregado, color: "text-amber-600" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{stat.label}</p>
            <p className={`mt-1 text-3xl font-bold tabular-nums ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Buscador */}
      <div className="relative">
        <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1 0 6.5 6.5a7.5 7.5 0 0 0 10.6 10.6z" />
        </svg>
        <input
          type="text"
          placeholder="Buscar artículo..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm shadow-sm focus:border-[#312C85] focus:outline-none focus:ring-1 focus:ring-[#312C85]"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Tabla */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#312C85]" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-slate-400">
            {search ? "Sin resultados para esa búsqueda." : "No hay artículos registrados."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 bg-slate-50">
                <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 text-left">Artículo</th>
                  <th className="px-5 py-3 text-center">Stock total</th>
                  <th className="px-5 py-3 text-center">Disponible</th>
                  <th className="px-5 py-3 text-center">Entregado</th>
                  <th className="px-5 py-3 text-right">Costo unit.</th>
                  <th className="px-5 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((articulo) => {
                  const entregado = articulo.stock_total - articulo.stock_disponible;
                  const pctDisp = articulo.stock_total > 0
                    ? Math.round((articulo.stock_disponible / articulo.stock_total) * 100)
                    : 100;
                  const isLow = pctDisp <= 25 && articulo.stock_total > 0;

                  return (
                    <tr key={articulo.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="font-medium text-slate-800">{articulo.nombre}</div>
                        {articulo.notas && (
                          <div className="mt-0.5 text-xs text-slate-400 line-clamp-1">{articulo.notas}</div>
                        )}
                      </td>
                      <td className="px-5 py-3 text-center font-semibold tabular-nums text-slate-700">
                        {articulo.stock_total}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className={[
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                          isLow
                            ? "bg-red-50 text-red-700"
                            : articulo.stock_disponible === 0
                              ? "bg-slate-100 text-slate-500"
                              : "bg-emerald-50 text-emerald-700",
                        ].join(" ")}>
                          {articulo.stock_disponible}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center tabular-nums text-slate-500">
                        {entregado > 0 ? entregado : <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-slate-600">
                        {formatPeso(articulo.costo_unitario)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canCreate && (
                            <button
                              onClick={() => setEntregaArticulo(articulo)}
                              disabled={articulo.stock_disponible === 0}
                              title="Registrar entrega"
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#312C85] hover:bg-[#312C85]/10 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Entregar
                            </button>
                          )}
                          <button
                            onClick={() => handleOpenHistorial(articulo)}
                            title="Ver historial"
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            Historial
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => setEditingArticulo(articulo)}
                              title="Editar"
                              className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]"
                            >
                              <img src={editarIcon} alt="Editar" className="h-5 w-5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => setDeletingArticulo(articulo)}
                              title="Eliminar"
                              className="rounded-md border border-[var(--crm-border-strong)] p-1.5 text-[var(--crm-text)] transition-colors hover:bg-[var(--crm-muted)]"
                            >
                              <img src={borrarIcon} alt="Eliminar" className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {showNewModal && (
        <ArticuloFormModal
          onSave={async (dto) => {
            await addArticulo(dto);
            toast.success("Artículo creado.");
          }}
          onClose={() => setShowNewModal(false)}
        />
      )}

      {editingArticulo && (
        <ArticuloFormModal
          initial={editingArticulo}
          onSave={async (dto) => {
            await editArticulo(editingArticulo.id, dto);
            toast.success("Artículo actualizado.");
          }}
          onClose={() => setEditingArticulo(null)}
        />
      )}

      {entregaArticulo && (
        <EntregaModal
          articulo={entregaArticulo}
          onSave={async (dto) => {
            await addEntrega(entregaArticulo.id, dto);
            toast.success("Entrega registrada.");
          }}
          onClose={() => setEntregaArticulo(null)}
        />
      )}

      {historialArticulo && (
        <HistorialModal
          articulo={historialArticulo}
          entregas={entregas[historialArticulo.id] ?? []}
          isLoading={isLoadingEntregas}
          canDelete={canDelete}
          onDelete={async (entregaId) => {
            await removeEntrega(historialArticulo.id, entregaId);
            toast.success("Entrega cancelada.");
          }}
          onClose={() => setHistorialArticulo(null)}
        />
      )}

      {deletingArticulo && (
        <DeleteConfirmModal
          nombre={deletingArticulo.nombre}
          onConfirm={async () => {
            await removeArticulo(deletingArticulo.id);
            toast.success("Artículo eliminado.");
            setDeletingArticulo(null);
          }}
          onClose={() => setDeletingArticulo(null)}
        />
      )}
    </div>
  );
}
