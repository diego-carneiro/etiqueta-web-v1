import api from "../axios";
import type { LabelsRecord } from "./labelsService";

/** VehicleCreateDTO (o dono vai no header `customerId`). */
export type VehicleParams = {
  customerId: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  isMain: boolean;
};

/** VehicleDTO do Swagger. */
export type Vehicle = {
  id: string;
  customerId?: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  /** FuelTypeEnum (1 Gasolina … 7 Híbrido). Use `fuelTypeLabel` para exibir. */
  fuelType?: number | null;
  fuelTypeDescription?: string | null;
  color?: string | null;
  currentMileage: number | null;
  isMain: boolean;
  createdAt: string;
  approvalStatus?: number;
  approvalStatusDescription?: string | null;
  approvedByEmployeeId?: string | null;
  approvalDate?: string | null;
  lastEvaluationDate?: string | null;
  lastEvaluationMileage?: number | null;
  /** Etiquetas do carro (mais recente primeiro). */
  labels?: LabelsRecord[];
};

export const createVehicle = async ({ customerId, ...params }: VehicleParams) => {
  const response = await api.post("/vehicles", params, {
    headers: { customerId },
  });
  return response.data;
};

/** VehicleLookupDTO: dados básicos do carro pela placa. */
export const lookupVehicleByPlate = async (licensePlate: string) => {
  const { data } = await api.get("/vehicles/lookup", { params: { licensePlate } });
  return data as Pick<
    Vehicle,
    "id" | "licensePlate" | "brand" | "model" | "year" | "currentMileage"
  >;
};

export const getVehicleById = async (vehicleId: string): Promise<Vehicle> => {
  const response = await api.get(`/vehicles/${vehicleId}`);
  return response.data;
};

/**
 * Carro pela placa. Toda consulta entra nas buscas recentes da loja, a não
 * ser com `trackSearch: false`: só a busca feita pelo usuário deve contar,
 * não os recarregamentos da tela do carro.
 */
export const getVehicleByPlate = async (
  licensePlate: string,
  { trackSearch = false }: { trackSearch?: boolean } = {},
): Promise<Vehicle> => {
  const response = await api.get(`/vehicles/${licensePlate}`, {
    params: { trackSearch },
  });

  return response.data;
};

/** PlateSearchDTO (GET /vehicles/recentSearches). */
export type PlateSearch = {
  id: string;
  licensePlate: string | null;
  found: boolean;
  searchedAt: string;
  vehicleId: string | null;
  vehicleBrand: string | null;
  vehicleModel: string | null;
  customerName: string | null;
  employeeId: string | null;
  employeeName: string | null;
};

/**
 * Últimas buscas de placa da loja (todas as feitas pela loja e pelos seus
 * funcionários), mais recente primeiro. `limit` vai de 1 a 50.
 */
export const getRecentSearches = async (limit = 50): Promise<PlateSearch[]> => {
  const { data } = await api.get("/vehicles/recentSearches", {
    params: { limit },
  });
  return Array.isArray(data) ? data : [];
};

/** VehicleUpdateDTO: dados do carro corrigidos pela loja. */
export type VehicleUpdateParams = {
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  isMain: boolean;
};

export const updateVehicle = async (
  vehicleId: string,
  params: VehicleUpdateParams,
): Promise<void> => {
  await api.put(`/vehicles/${vehicleId}`, params);
};

/** Marca o carro como conferido pela loja. */
export const approveVehicle = async (vehicleId: string): Promise<void> => {
  await api.post(`/vehicles/${vehicleId}/approve`);
};

/** Nomes em português de FuelTypeEnum (GET /reference-data/enums, chave fuelType). */
const FUEL_TYPE_LABELS: Record<number, string> = {
  1: "Gasolina",
  2: "Etanol",
  3: "Flex",
  4: "Diesel",
  5: "GNV",
  6: "Elétrico",
  7: "Híbrido",
};

/** Combustível para exibição; null quando não informado. */
export const fuelTypeLabel = (fuelType?: number | null): string | null =>
  fuelType ? (FUEL_TYPE_LABELS[fuelType] ?? null) : null;
