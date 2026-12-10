import api from "../axios";

/** Item de catálogo simples (`{ id, name }`) devolvido por /maintenanceItems/*. */
export type CatalogOption = { id: number; name: string };

export type NextChangePolicy = {
  providedServiceId: number;
  composition: string | null;
  currentMileage: number;
  minNextChangeInKm: number;
  maxNextChangeInKm: number;
  suggestedNextChangeInKm: number;
  /** Valores absolutos (hodômetro), no mesmo formato que `nextChangeInKm`. */
  minimumAbsoluteNextChangeInKm: number;
  maximumAbsoluteNextChangeInKm: number;
  suggestedAbsoluteNextChangeInKm: number;
  intervalMonths: number;
};

export type NextChangePolicyParams = {
  providedServiceId: number;
  currentMileage: number;
  composition?: string;
};

/** Tipos de embalagem (ex.: Embalado, Granel). */
export const getPackageTypes = async (): Promise<CatalogOption[]> => {
  const { data } = await api.get("/maintenanceItems/types");
  return data;
};

export const getCompositions = async (): Promise<CatalogOption[]> => {
  const { data } = await api.get("/maintenanceItems/compositions");
  return data;
};

export const getViscosities = async (
  compositionId: number,
): Promise<CatalogOption[]> => {
  const { data } = await api.get("/maintenanceItems/viscosities", {
    params: { compositionId },
  });
  return data;
};

export const getNextChangePolicy = async ({
  composition,
  ...params
}: NextChangePolicyParams): Promise<NextChangePolicy> => {
  const { data } = await api.get("/maintenanceItems/nextChangePolicy", {
    params: { ...params, ...(composition ? { composition } : {}) },
  });
  return data;
};
