/* eslint-disable @typescript-eslint/no-explicit-any */

/** Estado levado da tela do carro para a "Nova etiqueta". */
export function buildNewLabelState(vehicle: any) {
  // Última troca registrada: a etiqueta mais recente do carro.
  const lastLabel = [...(vehicle?.labels ?? [])].sort(
    (a: any, b: any) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  )[0];

  return {
    vehicleId: vehicle.id,
    currentMileage: vehicle.currentMileage,
    lastChangeMileage: lastLabel?.mileage ?? null,
    lastChangeDate: lastLabel?.createdAt ?? null,
    licensePlate: vehicle.licensePlate,
    vehicleName: [vehicle.brand, vehicle.model].filter(Boolean).join(" "),
  };
}
