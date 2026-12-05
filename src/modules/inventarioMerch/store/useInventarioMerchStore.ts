import { create } from 'zustand';
import {
  getArticulos,
  createArticulo,
  updateArticulo,
  deleteArticulo,
  getEntregas,
  createEntrega,
  deleteEntrega,
  type ArticuloMerch,
  type EntregaMerch,
  type CreateArticuloDto,
  type UpdateArticuloDto,
  type CreateEntregaDto,
} from '../services/inventario-merch.api';
import { getReadableErrorMessage } from '@/shared/utils/errorMessages';

interface InventarioMerchState {
  articulos: ArticuloMerch[];
  entregas: Record<number, EntregaMerch[]>;
  isLoading: boolean;
  isLoadingEntregas: boolean;
  error: string | null;

  fetchArticulos: () => Promise<void>;
  addArticulo: (dto: CreateArticuloDto) => Promise<void>;
  editArticulo: (id: number, dto: UpdateArticuloDto) => Promise<void>;
  removeArticulo: (id: number) => Promise<void>;

  fetchEntregas: (articuloId: number) => Promise<void>;
  addEntrega: (articuloId: number, dto: CreateEntregaDto) => Promise<void>;
  removeEntrega: (articuloId: number, entregaId: number) => Promise<void>;
}

export const useInventarioMerchStore = create<InventarioMerchState>((set, get) => ({
  articulos: [],
  entregas: {},
  isLoading: false,
  isLoadingEntregas: false,
  error: null,

  fetchArticulos: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getArticulos();
      set({ articulos: data, isLoading: false });
    } catch (error) {
      set({
        error: getReadableErrorMessage(error, 'No se pudo cargar el inventario.'),
        isLoading: false,
      });
    }
  },

  addArticulo: async (dto) => {
    const nuevo = await createArticulo(dto);
    set((state) => ({ articulos: [...state.articulos, nuevo] }));
  },

  editArticulo: async (id, dto) => {
    const actualizado = await updateArticulo(id, dto);
    set((state) => ({
      articulos: state.articulos.map((a) => (a.id === id ? actualizado : a)),
    }));
  },

  removeArticulo: async (id) => {
    await deleteArticulo(id);
    set((state) => ({
      articulos: state.articulos.filter((a) => a.id !== id),
    }));
  },

  fetchEntregas: async (articuloId) => {
    set({ isLoadingEntregas: true });
    try {
      const data = await getEntregas(articuloId);
      set((state) => ({
        entregas: { ...state.entregas, [articuloId]: data },
        isLoadingEntregas: false,
      }));
    } catch {
      set({ isLoadingEntregas: false });
    }
  },

  addEntrega: async (articuloId, dto) => {
    const nueva = await createEntrega(articuloId, dto);
    set((state) => {
      const prevEntregas = state.entregas[articuloId] ?? [];
      return {
        entregas: { ...state.entregas, [articuloId]: [nueva, ...prevEntregas] },
        articulos: state.articulos.map((a) =>
          a.id === articuloId
            ? { ...a, stock_disponible: a.stock_disponible - dto.cantidad }
            : a,
        ),
      };
    });
  },

  removeEntrega: async (articuloId, entregaId) => {
    const entrega = get().entregas[articuloId]?.find((e) => e.id === entregaId);
    if (!entrega) return;
    await deleteEntrega(entregaId);
    set((state) => ({
      entregas: {
        ...state.entregas,
        [articuloId]: (state.entregas[articuloId] ?? []).filter((e) => e.id !== entregaId),
      },
      articulos: state.articulos.map((a) =>
        a.id === articuloId
          ? { ...a, stock_disponible: a.stock_disponible + entrega.cantidad }
          : a,
      ),
    }));
  },
}));
