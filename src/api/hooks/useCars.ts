import { useMutation, useQuery } from "@tanstack/react-query";
import {
  createVehicle,
  getVehicleById,
  getVehicleByPlate,
  getRecentSearches,
  type VehicleParams,
} from "../services/carsService";
import { mutationFeedback } from "../mutationFeedback";

export const useCreateVehicle = () =>
  useMutation({
    mutationFn: (params: VehicleParams) => createVehicle(params),
    meta: mutationFeedback<unknown, VehicleParams>({
      success: {
        title: "Veículo cadastrado",
        description: (_data, vehicle) =>
          `O veículo de placa ${vehicle.licensePlate} foi cadastrado.`,
      },
      error: { title: "Não foi possível cadastrar o veículo" },
    }),
  });

export const useVehicleById = (vehicleId: string) =>
  useQuery({
    queryKey: ["vehicle", vehicleId],
    queryFn: () => getVehicleById(vehicleId),
    enabled: !!vehicleId,
  });

export const useVehicleByPlate = (
  licensePlate: string,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: ["vehicleByPlate", licensePlate],
    queryFn: () => getVehicleByPlate(licensePlate),
    enabled: options?.enabled ?? !!licensePlate,
  });

/** Buscas de placa da loja (GET /vehicles/recentSearches). */
export const useRecentSearches = () =>
  useQuery({
    queryKey: ["vehicles", "recentSearches"],
    queryFn: () => getRecentSearches(),
  });
