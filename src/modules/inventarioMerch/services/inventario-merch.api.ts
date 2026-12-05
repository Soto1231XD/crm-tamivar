import { apiRequest } from '@/shared/apiRequest';

const BASE = '/rh/inventario-merch';

export interface ArticuloMerch {
  id: number;
  nombre: string;
  stock_total: number;
  stock_disponible: number;
  costo_unitario: string | null;
  notas: string | null;
  creado_en: string;
  actualizado_en: string;
  _count?: { entregas: number };
}

export interface EntregaMerch {
  id: number;
  articulo_id: number;
  cantidad: number;
  fecha: string;
  propiedad_destino: string | null;
  notas: string | null;
  creado_en: string;
}

export interface CreateArticuloDto {
  nombre: string;
  stock_total: number;
  stock_disponible: number;
  costo_unitario?: number;
  notas?: string;
}

export interface UpdateArticuloDto {
  nombre?: string;
  stock_total?: number;
  stock_disponible?: number;
  costo_unitario?: number;
  notas?: string;
}

export interface CreateEntregaDto {
  cantidad: number;
  fecha: string;
  propiedad_destino?: string;
  notas?: string;
}

export function getArticulos(): Promise<ArticuloMerch[]> {
  return apiRequest<ArticuloMerch[]>(`${BASE}`, { method: 'GET' });
}

export function createArticulo(dto: CreateArticuloDto): Promise<ArticuloMerch> {
  return apiRequest<ArticuloMerch>(`${BASE}`, {
    method: 'POST',
    data: dto,
  });
}

export function updateArticulo(id: number, dto: UpdateArticuloDto): Promise<ArticuloMerch> {
  return apiRequest<ArticuloMerch>(`${BASE}/${id}`, {
    method: 'PATCH',
    data: dto,
  });
}

export function deleteArticulo(id: number): Promise<void> {
  return apiRequest<void>(`${BASE}/${id}`, { method: 'DELETE' });
}

export function getEntregas(articuloId: number): Promise<EntregaMerch[]> {
  return apiRequest<EntregaMerch[]>(`${BASE}/${articuloId}/entregas`, { method: 'GET' });
}

export function createEntrega(articuloId: number, dto: CreateEntregaDto): Promise<EntregaMerch> {
  return apiRequest<EntregaMerch>(`${BASE}/${articuloId}/entregas`, {
    method: 'POST',
    data: dto,
  });
}

export function deleteEntrega(entregaId: number): Promise<void> {
  return apiRequest<void>(`${BASE}/entregas/${entregaId}`, { method: 'DELETE' });
}
