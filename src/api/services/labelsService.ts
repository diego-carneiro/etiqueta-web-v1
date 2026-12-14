import api from "../axios";
import { authStorage } from "../authStorage";
import { MOCK_ENABLED } from "@/mock";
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
   * Sem campo no LabelItemCreateDTO: NÃO é enviada para a API (o backend
   * calcula `nextChangeDate` sozinho). Usada só pela versão MOCK TEST.
   */
  nextChangeDate?: string;
}

export interface AddLabelItemsParams {
  vehicleId: string;
  mileage: number;
  /** "Quem fez o serviço": funcionário ativo da loja (obrigatório na API). */
  employeeId: string;
  /** Loja que registra a etiqueta (obrigatório na API). Padrão: loja da sessão. */
  companyId?: string;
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

/** LabelDTO do Swagger. */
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

/** LabelDetailDTO: etiqueta com dados do carro e do motorista. */
export interface LabelDetail extends LabelsRecord {
  customerId: string | null;
  customerName: string | null;
  vehicleBrand: string | null;
  vehicleModel: string | null;
  vehicleYear: number;
  vehicleCurrentMileage: number | null;
}

/** LabelLookupDTO: linha resumida (motorista, carro, placa, funcionário). */
export interface LabelLookup {
  labelId: string;
  customerName: string | null;
  vehicleName: string | null;
  licensePlate: string | null;
  employeeName: string | null;
  generatedDate: string | null;
  generatedTime: string | null;
  totalLabels: number;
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
/** LabelItemCreateDTO: só os campos do Swagger. */
const toItemCreateDTO = ({
  maintenanceType,
  brand,
  specification,
  composition,
  viscosity,
  type,
  nextChangeInKm,
}: LabelItemInput) => ({
  maintenanceType,
  brand,
  specification: specification || null,
  composition: composition || null,
  viscosity: viscosity || null,
  type: type || null,
  nextChangeInKm,
});

/** Na versão MOCK TEST a data escolhida segue junto (o mock a usa). */
const itemsPayload = (items: LabelItemInput[]) =>
  MOCK_ENABLED ? items : items.map(toItemCreateDTO);

export const addLabelItems = async ({
  vehicleId,
  companyId,
  employeeId,
  mileage,
  itemsApplied,
}: AddLabelItemsParams): Promise<LabelsRecord> => {
  const response = await api.post(
    "/labels",
    {
      companyId: companyId || authStorage.getCompanyId(),
      employeeId,
      mileage,
      itemsApplied: itemsPayload(itemsApplied),
    },
    { headers: { vehicleId } },
  );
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
  const response = await api.put(`/labels/${labelId}`, {
    ...payload,
    itemsApplied: itemsPayload(payload.itemsApplied),
  });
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

/**
 * Na sessão de loja, as consultas de etiquetas sempre vão com o `companyId`
 * da loja (o admin, sem loja na sessão, vê todas).
 */
const scoped = <T extends { companyId?: string }>(params: T): T => {
  const companyId = params.companyId || authStorage.getCompanyId();
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ""),
  ) as T;
  return companyId ? { ...clean, companyId } : clean;
};

const pageHeaders = (paginationHeaders?: LabelsPaginationHeaders) => ({
  ...(paginationHeaders?.page !== undefined
    ? { page: String(paginationHeaders.page) }
    : {}),
  ...(paginationHeaders?.pageSize !== undefined
    ? { pageSize: String(paginationHeaders.pageSize) }
    : {}),
});

export const getLabels = async (
  params: LabelsParams = {},
  paginationHeaders?: LabelsPaginationHeaders,
): Promise<PaginatedResponse<LabelsRecord>> => {
  const response = await api.get("/labels", {
    params: scoped(params),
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

/** GET /labels/lookup: linhas resumidas com motorista e carro. */
export const getLabelsLookup = async (
  params: LabelsParams = {},
  paginationHeaders?: LabelsPaginationHeaders,
): Promise<PaginatedResponse<LabelLookup>> => {
  const { data } = await api.get("/labels/lookup", {
    params: scoped(params),
    headers: pageHeaders(paginationHeaders),
  });
  return data;
};

/** GET /labels/total: quantidade de etiquetas com os filtros. */
export const getLabelsTotal = async (params: LabelsParams = {}): Promise<number> => {
  const { data } = await api.get("/labels/total", { params: scoped(params) });
  if (typeof data === "number") return data;
  if (data && typeof data === "object") {
    const value = Object.values(data as Record<string, unknown>).find(
      (v) => typeof v === "number",
    );
    if (typeof value === "number") return value;
  }
  return Number(data) || 0;
};

/** GET /labels/current?customerId: etiqueta vigente do motorista. */
export const getCurrentLabel = async (customerId: string): Promise<LabelDetail> => {
  const { data } = await api.get("/labels/current", { params: { customerId } });
  return data;
};

/** GET /labels/last: última etiqueta com os filtros (ex.: placa). */
export const getLastLabel = async (params: LabelsParams = {}): Promise<LabelDetail> => {
  const { data } = await api.get("/labels/last", { params: scoped(params) });
  return data;
};
