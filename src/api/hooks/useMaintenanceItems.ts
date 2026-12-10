import { useQuery } from "@tanstack/react-query";
import {
  getCompositions,
  getNextChangePolicy,
  getPackageTypes,
  getViscosities,
  type NextChangePolicyParams,
} from "../services/maintenanceItemsService";

// Catálogos mudam raramente: evita refazer a busca a cada abertura da tela.
const CATALOG_STALE_TIME = 30 * 60 * 1000;

export const usePackageTypes = () =>
  useQuery({
    queryKey: ["maintenanceItems", "types"],
    queryFn: getPackageTypes,
    staleTime: CATALOG_STALE_TIME,
  });

export const useCompositions = () =>
  useQuery({
    queryKey: ["maintenanceItems", "compositions"],
    queryFn: getCompositions,
    staleTime: CATALOG_STALE_TIME,
  });

export const useViscosities = (compositionId: number | null) =>
  useQuery({
    queryKey: ["maintenanceItems", "viscosities", compositionId],
    queryFn: () => getViscosities(compositionId as number),
    enabled: compositionId !== null,
    staleTime: CATALOG_STALE_TIME,
  });

export const useNextChangePolicy = (params: NextChangePolicyParams | null) =>
  useQuery({
    queryKey: ["maintenanceItems", "nextChangePolicy", params],
    queryFn: () => getNextChangePolicy(params as NextChangePolicyParams),
    enabled: params !== null,
    staleTime: CATALOG_STALE_TIME,
  });
