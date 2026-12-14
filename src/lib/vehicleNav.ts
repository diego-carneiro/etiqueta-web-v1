import type { Vehicle } from "@/api/services/carsService";

/** Estado levado da tela do carro para a "Nova etiqueta". */
export function buildNewLabelState(vehicle: Vehicle) {
  // Última troca registrada: a etiqueta mais recente do carro.
  const lastLabel = [...(vehicle?.labels ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return {
    vehicleId: vehicle.id,
    currentMileage: vehicle.currentMileage,
    lastChangeMileage: lastLabel?.mileage ?? null,
    lastChangeDate: lastLabel?.createdAt ?? null,
    licensePlate: vehicle.licensePlate,
    vehicleName: [vehicle.brand, vehicle.model].filter(Boolean).join(" "),
    /** Só carro aprovado abre a Nova etiqueta (passo 1 = Aprovar cliente). */
    approvalStatus: vehicle.approvalStatus ?? 1,
  };
}

export type NewLabelState = ReturnType<typeof buildNewLabelState>;
