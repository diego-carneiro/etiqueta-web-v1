/**
 * Catálogo de serviços de manutenção, espelhando o backend.
 *
 * Nomes (Correções V2): um nome só para cada item, igual em todas as telas —
 * Óleo do motor, Filtro de óleo, Filtro de ar, Filtro de combustível, Filtro
 * de cabine, Óleo do câmbio, Arrefecimento, Fluido de freio.
 *
 * O `id` é ao mesmo tempo o ID de `GET /providedServices` (usado em
 * `providedServiceIds` no cadastro de loja) e o valor de
 * `MaintenanceItemTypeEnum` (usado em `maintenanceType` nos itens de etiqueta).
 *
 * A lista fica no front porque `GET /providedServices` exige perfil Admin e o
 * cadastro de loja é feito sem autenticação. Se o catálogo do backend mudar,
 * atualize esta lista.
 */
export type MaintenanceService = {
  id: number;
  /** Nome em inglês devolvido pelo backend (ProvidedService.name). */
  backendName: string;
  label: string;
  /** Itens de óleo: aceitam composição e viscosidade. */
  isOil: boolean;
};

export const MAINTENANCE_SERVICES: readonly MaintenanceService[] = [
  { id: 1, backendName: "Engine Oil", label: "Óleo do motor", isOil: true },
  { id: 2, backendName: "Oil Filter", label: "Filtro de óleo", isOil: false },
  { id: 3, backendName: "Gearbox Oil", label: "Óleo do câmbio", isOil: true },
  {
    id: 4,
    backendName: "Steering Fluid",
    label: "Fluido de direção",
    isOil: false,
  },
  { id: 5, backendName: "Brake Fluid", label: "Fluido de freio", isOil: false },
  {
    id: 6,
    backendName: "Coolant Liquid",
    label: "Arrefecimento",
    isOil: false,
  },
  { id: 7, backendName: "Air Filter", label: "Filtro de ar", isOil: false },
  {
    id: 8,
    backendName: "Fuel Filter",
    label: "Filtro de combustível",
    isOil: false,
  },
  {
    id: 9,
    backendName: "Cabin Filter",
    label: "Filtro de cabine",
    isOil: false,
  },
  {
    id: 10,
    backendName: "Differential Oil",
    label: "Óleo de diferencial",
    isOil: true,
  },
  {
    id: 11,
    backendName: "Transfer Case Oil",
    label: "Óleo da caixa de transferência",
    isOil: true,
  },
];

export const findMaintenanceService = (id: number | null | undefined) =>
  MAINTENANCE_SERVICES.find((s) => s.id === id);

/** Nome em português de um item aplicado, a partir do ID ou do nome do backend. */
export const maintenanceServiceLabel = (
  id: number | null | undefined,
  backendName?: string | null,
): string => {
  const byId = findMaintenanceService(id);
  if (byId) return byId.label;
  const byName = MAINTENANCE_SERVICES.find(
    (s) => s.backendName.toLowerCase() === backendName?.trim().toLowerCase(),
  );
  return byName?.label ?? backendName ?? "-";
};

/**
 * Lista de itens da tela "Nova etiqueta" (8 itens, nesta ordem e com estes
 * nomes, conforme Web Loja – Ajustes V1). O `id` continua sendo o
 * MaintenanceItemTypeEnum do backend.
 */
export const NEW_LABEL_SERVICES: readonly MaintenanceService[] = [
  { id: 1, backendName: "Engine Oil", label: "Óleo do motor", isOil: true },
  { id: 2, backendName: "Oil Filter", label: "Filtro de óleo", isOil: false },
  { id: 7, backendName: "Air Filter", label: "Filtro de ar", isOil: false },
  {
    id: 8,
    backendName: "Fuel Filter",
    label: "Filtro de combustível",
    isOil: false,
  },
  {
    id: 9,
    backendName: "Cabin Filter",
    label: "Filtro de cabine",
    isOil: false,
  },
  { id: 3, backendName: "Gearbox Oil", label: "Óleo do câmbio", isOil: true },
  {
    id: 6,
    backendName: "Coolant Liquid",
    label: "Arrefecimento",
    isOil: false,
  },
  { id: 5, backendName: "Brake Fluid", label: "Fluido de freio", isOil: false },
];
