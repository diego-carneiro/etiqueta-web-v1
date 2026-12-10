import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createPayment,
  exportPaymentsCsv,
  getPaymentStatuses,
  getPaymentSummary,
  getPayments,
  payPayment,
  updatePayment,
  updatePaymentStatus,
  type PaymentFilters,
} from "../services/paymentsService";
import { mutationFeedback } from "../mutationFeedback";

export const usePayments = (
  filters: PaymentFilters,
  page: number,
  pageSize: number,
) =>
  useQuery({
    queryKey: ["payments", "list", filters, page, pageSize],
    queryFn: () => getPayments(filters, page, pageSize),
    placeholderData: keepPreviousData,
  });

export const usePaymentSummary = (companyId?: string) =>
  useQuery({
    queryKey: ["payments", "summary", companyId ?? null],
    queryFn: () => getPaymentSummary(companyId),
  });

export const usePaymentStatuses = () =>
  useQuery({
    queryKey: ["payments", "statuses"],
    queryFn: getPaymentStatuses,
    staleTime: 30 * 60 * 1000,
  });

/** Invalida lista e resumo depois de qualquer alteração. */
const usePaymentMutation = <TVariables, TData>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  success: string,
  error: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    meta: mutationFeedback({
      success: { title: success },
      error: { title: error },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });
};

export const useCreatePayment = () =>
  usePaymentMutation(
    createPayment,
    "Cobrança criada",
    "Não foi possível criar a cobrança",
  );

export const useUpdatePayment = () =>
  usePaymentMutation(
    updatePayment,
    "Cobrança atualizada",
    "Não foi possível atualizar a cobrança",
  );

export const useUpdatePaymentStatus = () =>
  usePaymentMutation(
    updatePaymentStatus,
    "Status atualizado",
    "Não foi possível alterar o status",
  );

export const usePayPayment = () =>
  usePaymentMutation(
    payPayment,
    "Baixa registrada",
    "Não foi possível dar baixa no pagamento",
  );

export const useExportPaymentsCsv = () =>
  useMutation({
    mutationFn: exportPaymentsCsv,
    meta: mutationFeedback({
      success: {
        title: "Exportação concluída",
        description: "O arquivo CSV foi baixado.",
      },
      error: { title: "Não foi possível exportar os pagamentos" },
    }),
  });
