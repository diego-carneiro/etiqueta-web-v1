import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addLabelItems,
  createLabel,
  getLabelsByVehicleId,
  getLabelsByEmployeeId,
  getLabels,
  getLabelCanEdit,
  getLabelsTotal,
  updateLabel,
  type AddLabelItemsParams,
  type UpdateLabelParams,
  type CreateLabelParams,
  type LabelsPaginationHeaders,
  type LabelsParams,
} from "../services/labelsService";
import { mutationFeedback } from "../mutationFeedback";

export const useCreateLabel = () =>
  useMutation({
    mutationFn: (params: CreateLabelParams) => createLabel(params),
    meta: mutationFeedback({
      success: {
        title: "Etiqueta criada",
        description: "A etiqueta foi registrada no veículo.",
      },
      error: { title: "Não foi possível criar a etiqueta" },
    }),
  });

export const useAddLabelItems = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: AddLabelItemsParams) => addLabelItems(params),
    meta: mutationFeedback({
      success: {
        title: "Etiqueta salva",
        description: "Ela já aparece no app do motorista.",
      },
      error: { title: "Não foi possível salvar o item" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labels"] });
    },
  });
};

export const useLabelsByVehicleId = (vehicleId: string) =>
  useQuery({
    queryKey: ["labels", vehicleId],
    queryFn: () => getLabelsByVehicleId(vehicleId),
    enabled: !!vehicleId,
  });

export const useLabelsByEmployeeId = (employeeId: string) =>
  useQuery({
    queryKey: ["labels", "employee", employeeId],
    queryFn: () => getLabelsByEmployeeId(employeeId),
    enabled: !!employeeId,
  });

export interface UseLabelsParams {
  params?: LabelsParams;
  paginationHeaders?: LabelsPaginationHeaders;
}

export const useLabels = (options?: UseLabelsParams) =>
  useQuery({
    queryKey: ["labels", options?.params, options?.paginationHeaders],
    queryFn: () => getLabels(options?.params, options?.paginationHeaders),
  });

export const useLabelCanEdit = (labelId: string | null) =>
  useQuery({
    queryKey: ["labels", "canEdit", labelId],
    queryFn: () => getLabelCanEdit(labelId as string),
    enabled: !!labelId,
    // A janela de 24h muda com o tempo: sempre consulta de novo.
    staleTime: 0,
  });

export const useUpdateLabel = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: UpdateLabelParams) => updateLabel(params),
    meta: mutationFeedback({
      success: { title: "Etiqueta atualizada" },
      error: { title: "Não foi possível atualizar a etiqueta" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["labels"] });
    },
  });
};

/** Quantidade de etiquetas com os filtros (GET /labels/total), sem paginar. */
export const labelsTotalQuery = (params: LabelsParams = {}) => ({
  queryKey: ["labels", "total", params],
  queryFn: () => getLabelsTotal(params),
});

export const useLabelsTotal = (params: LabelsParams = {}, enabled = true) =>
  useQuery({ ...labelsTotalQuery(params), enabled });
