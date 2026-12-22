import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getVehicleByPlate } from "@/api/services/carsService";
import { feedback } from "@/lib/feedback";
import { recentSearches } from "@/lib/localStore";
import { carName } from "@/lib/labelInsights";

/** Carro de cliente ainda não aprovado (ApprovalStatusEnum 0 = pendente). */
export const isPendingVehicle = (vehicle?: { approvalStatus?: number } | null) =>
  !!vehicle && (vehicle.approvalStatus ?? 1) !== 1;

export const PLATE_REGEX = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/;

export const cleanPlate = (value: string) =>
  value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

/** Endereço da tela do carro. */
export const carPath = (plate: string) =>
  `/app/customer-infos?placa=${encodeURIComponent(plate)}`;

/**
 * Busca de placa: valida, consulta o carro, guarda em "Buscas recentes" e
 * abre a tela do carro. Devolve a mensagem de erro de validação (ou "").
 */
export function usePlateSearch() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isSearching, setIsSearching] = useState(false);

  const validate = (plate: string) => {
    if (!plate) return "Digite a placa do carro.";
    if (!PLATE_REGEX.test(plate)) {
      return "Placa incompleta ou inválida. Use 3 letras e 4 caracteres, como ABC1D23.";
    }
    return "";
  };

  const search = async (rawPlate: string): Promise<string> => {
    const plate = cleanPlate(rawPlate);
    const error = validate(plate);
    if (error) return error;

    const notFoundMessage = `Nenhum carro encontrado com a placa ${plate}. Confira a placa e tente novamente.`;
    setIsSearching(true);
    try {
      const vehicle = await queryClient.fetchQuery({
        queryKey: ["vehicleByPlate", plate],
        queryFn: () => getVehicleByPlate(plate),
      });
      if (!vehicle) {
        feedback.error({ title: "Carro não encontrado", message: notFoundMessage });
        return "";
      }
      recentSearches.add({
        plate: vehicle.licensePlate,
        vehicleId: vehicle.id,
        car: carName(vehicle),
        pending: isPendingVehicle(vehicle),
      });
      navigate(carPath(vehicle.licensePlate));
    } catch (err) {
      feedback.error({
        error: err,
        title: "Não foi possível buscar o carro",
        byStatus: {
          404: { title: "Carro não encontrado", message: notFoundMessage },
        },
        onRetry: () => void search(plate),
      });
    } finally {
      setIsSearching(false);
    }
    return "";
  };

  return { search, isSearching };
}
