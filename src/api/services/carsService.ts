import api from "../axios";
import type { LabelsRecord } from "./labelsService";

export type VehicleParams = {
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  currentMileage: number;
  isMain: boolean;
};

export type Vehicle = {
  id: string;
  customerId?: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  /** Combustível e cor: ainda sem campo na API (só no MOCK TEST). */
  fuel?: string | null;
  color?: string | null;
  currentMileage: number;
  isMain: boolean;
  createdAt: string;
  approvalStatus?: number;
  approvalStatusDescription?: string;
  /** Etiquetas do carro (mais recente primeiro). */
  labels?: LabelsRecord[];
};

export const createVehicle = async (params: VehicleParams) => {
  const response = await api.post("/vehicles", params);
  return response.data;
};

export const getVehicleById = async (vehicleId: string): Promise<Vehicle> => {
  const response = await api.get(`/vehicles/${vehicleId}`);
  return response.data;
};

export const getVehicleByPlate = async (
  licensePlate: string,
): Promise<Vehicle> => {
  const response = await api.get(`/vehicles/${licensePlate}`);

  return response.data;
};
