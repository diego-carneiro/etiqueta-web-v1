import api from "../axios";
import type { PaginatedResponse } from "../types/paginated-response";

export interface Label {
  id: string;
  vehicleId: string;
  name: string;
  type: string;
  brand: string;
  specification: string;
  lastChangeDate?: string;
  nextChangeDate?: string;
  nextChangeInKm?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLabelParams {
  vehicleId: string;
  name: string;
  type: string;
  brand: string;
  specification: string;
  lastChangeDate?: string;
  nextChangeDate?: string;
  nextChangeInKm?: number;
}

/**
 * Item aplicado informado na tela "Adicionar Novo Item" (LabelItemCreateDTO).
 *
 * - `maintenanceType`: serviço (MaintenanceItemTypeEnum, ver src/lib/maintenanceServices.ts).
 * - `type`: tipo de embalagem, texto livre (ex.: "Embalado", "Granel").
 * - `nextChangeInKm`: km ABSOLUTO do hodômetro, não um intervalo.
 * - Não existe `nextChangeDate`: o backend calcula a próxima data sozinho.
 */
export interface LabelItemInput {
  maintenanceType: number;
  brand: string;
  specification?: string;
  composition?: string;
  viscosity?: string;
  type?: string;
  nextChangeInKm: number;
  /**
   * Data da próxima troca escolhida na Nova etiqueta ("ou em 6/12 meses").
   * Ainda sem campo na API real (lá o backend calcula a data).
   */
  nextChangeDate?: string;
}

export interface AddLabelItemsParams {
  vehicleId: string;
  mileage: number;
  /** "Quem fez o serviço": funcionário ativo da loja. */
  employeeId?: string;
  itemsApplied: LabelItemInput[];
}

export interface ItemApplied {
  id: string;
  labelId: string;
  providedServiceId: number;
  maintenanceTypeName?: string | null;
  lastChangeDate: string;
  lastChangeInKm: number;
  nextChangeDate: string;
  nextChangeInKm: number;
  brand: string;
  specification: string;
  viscosity: string | null;
  composition: string | null;
  packageType: string | null;
  isExpired?: boolean;
  status?: string | null;
}

export interface LabelsRecord {
  id: string;
  vehicleId: string;
  employeeId: string;
  companyId: string;
  vehicleLicensePlate: string;
  employeeName: string;
  companyName: string;
  createdAt: string;
  mileage: number;
  itemsApplied: ItemApplied[];
}

/** Filtros de GET /labels, conforme o Swagger (a paginação vai nos headers). */
export interface LabelsParams {
  employeeName?: string;
  employeeId?: string;
  companyId?: string;
  vehicleId?: string;
  licensePlate?: string;
  dateFrom?: string;
  dateTo?: string;
  month?: number;
  year?: number;
}

export interface LabelsPaginationHeaders {
  page?: number;
  pageSize?: number;
}

export const createLabel = async (
  params: CreateLabelParams,
): Promise<Label> => {
  const response = await api.post("/labels", params);
  return response.data;
};

/** Registra itens aplicados em um veículo (o id do veículo vai no header). */
export const addLabelItems = async ({
  vehicleId,
  ...payload
}: AddLabelItemsParams): Promise<LabelsRecord> => {
  const response = await api.post("/labels", payload, {
    headers: { vehicleId },
  });
  return response.data;
};

export interface UpdateLabelParams {
  labelId: string;
  mileage?: number;
  /** Lista completa de itens da etiqueta após a edição. */
  itemsApplied: LabelItemInput[];
}

/** Edita uma etiqueta (permitido apenas nas primeiras 24h). */
export const updateLabel = async ({
  labelId,
  ...payload
}: UpdateLabelParams): Promise<LabelsRecord> => {
  const response = await api.put(`/labels/${labelId}`, payload);
  return response.data;
};

/**
 * Indica se a etiqueta ainda pode ser editada (janela de 24h).
 * O Swagger não documenta o formato da resposta: aceita `true/false`
 * ou um objeto com `canEdit`.
 */
export const getLabelCanEdit = async (labelId: string): Promise<boolean> => {
  const { data } = await api.get(`/labels/${labelId}/canEdit`);
  if (typeof data === "boolean") return data;
  if (data && typeof data === "object") {
    const value = (data as Record<string, unknown>).canEdit;
    if (typeof value === "boolean") return value;
  }
  return Boolean(data);
};

export const getLabelsByVehicleId = async (
  vehicleId: string,
): Promise<Label[]> => {
  const response = await api.get(`/labels/${vehicleId}`);
  return response.data;
};

export const getLabelsByEmployeeId = async (
  employeeId: string,
): Promise<LabelsRecord[]> => {
  // `/labels/{id}` é a busca por veículo; o histórico do funcionário fica em /history.
  const response = await api.get(`/labels/history/${employeeId}`);
  return response.data;
};

export const getLabels = async (
  params: LabelsParams = {},
  paginationHeaders?: LabelsPaginationHeaders,
): Promise<PaginatedResponse<LabelsRecord>> => {
  const response = await api.get("/labels", {
    params,
    headers: {
      ...(paginationHeaders?.page !== undefined
        ? { page: String(paginationHeaders.page) }
        : {}),
      ...(paginationHeaders?.pageSize !== undefined
        ? { pageSize: String(paginationHeaders.pageSize) }
        : {}),
    },
  });

  return response.data;
};
