import { useQueries } from "@tanstack/react-query";
import type { ItemApplied, LabelsRecord } from "@/api/services/labelsService";
import { getVehicleById, type Vehicle } from "@/api/services/carsService";
import { getCustomerById } from "@/api/services/customerService";
import { maintenanceServiceLabel } from "@/lib/maintenanceServices";

/** Dados derivados das etiquetas, usados no Painel, Histórico e tela do carro. */

export const DAY_MS = 24 * 60 * 60 * 1000;
export const EDIT_WINDOW_MS = DAY_MS;

export const formatKm = (value: number | null | undefined) =>
  value === null || value === undefined || !Number.isFinite(value)
    ? "—"
    : Math.trunc(value).toLocaleString("pt-BR");

export const formatDate = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleDateString("pt-BR") : "—";

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });

export const formatMoney = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "dezembro" */
export const monthName = (date: Date) =>
  date.toLocaleDateString("pt-BR", { month: "long" });

export const capitalize = (text: string) =>
  text ? text[0].toUpperCase() + text.slice(1) : text;

export const firstName = (name: string | null | undefined) =>
  (name ?? "").trim().split(/\s+/)[0] ?? "";

export const isSameMonth = (iso: string, ref = new Date()) => {
  const d = new Date(iso);
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
};

export const isToday = (iso: string) => {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
};

export const isOpenForCorrection = (createdAt: string) =>
  Date.now() - new Date(createdAt).getTime() < EDIT_WINDOW_MS;

/** Item principal da etiqueta: óleo do motor, se houver. */
export const mainItem = (label: LabelsRecord): ItemApplied | undefined =>
  label.itemsApplied?.find((i) => i.providedServiceId === 1) ??
  label.itemsApplied?.[0];

const itemName = (item: ItemApplied) =>
  maintenanceServiceLabel(item.providedServiceId, item.maintenanceTypeName);

const oilText = (item: ItemApplied, withBrand = false) =>
  [
    "Óleo",
    withBrand ? item.brand : null,
    item.viscosity,
    item.composition?.toLowerCase(),
  ]
    .filter(Boolean)
    .join(" ");

/** Resumo do serviço: "Óleo 5W-30 sintético + filtro de óleo, filtro de ar". */
export function describeService(label: LabelsRecord): string {
  const items = label.itemsApplied ?? [];
  const engineOil = items.find((i) => i.providedServiceId === 1);
  const others = items
    .filter((i) => i !== engineOil)
    .map((i) => itemName(i).toLowerCase());
  if (engineOil) {
    return others.length
      ? `${oilText(engineOil)} + ${others.join(", ")}`
      : oilText(engineOil);
  }
  const text = others.join(", ");
  return text ? text[0].toUpperCase() + text.slice(1) : "—";
}

/** Texto de cada item na lista "Etiquetas deste carro". */
export const itemChipText = (item: ItemApplied) =>
  item.providedServiceId === 1 ? oilText(item, true) : itemName(item);

/** Dias até a data (negativo = já passou). */
export const daysUntil = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS);

/** Nome do carro: "Fiat Argo 2023". */
export const carName = (vehicle?: Pick<Vehicle, "brand" | "model" | "year">) =>
  vehicle
    ? [vehicle.brand, vehicle.model, vehicle.year].filter(Boolean).join(" ")
    : "";

/** Busca carros e donos de uma lista de ids (para listas do Painel e Histórico). */
export function useVehiclesInfo(vehicleIds: string[]) {
  const ids = [...new Set(vehicleIds.filter(Boolean))];
  const vehicleQueries = useQueries({
    queries: ids.map((id) => ({
      queryKey: ["vehicle", id],
      queryFn: () => getVehicleById(id),
      staleTime: 5 * 60 * 1000,
    })),
  });
  const vehicles = new Map<string, Vehicle>();
  vehicleQueries.forEach((q, i) => {
    if (q.data) vehicles.set(ids[i], q.data);
  });

  const customerIds = [
    ...new Set(
      [...vehicles.values()]
        .map((v) => v.customerId)
        .filter((id): id is string => !!id),
    ),
  ];
  const customerQueries = useQueries({
    queries: customerIds.map((id) => ({
      queryKey: ["customer", id],
      queryFn: () => getCustomerById(id),
      staleTime: 5 * 60 * 1000,
    })),
  });
  const owners = new Map<string, string>();
  customerQueries.forEach((q, i) => {
    if (q.data) owners.set(customerIds[i], q.data.name);
  });

  return {
    vehicle: (id: string) => vehicles.get(id),
    owner: (vehicleId: string) => {
      const customerId = vehicles.get(vehicleId)?.customerId;
      return customerId ? owners.get(customerId) : undefined;
    },
  };
}
