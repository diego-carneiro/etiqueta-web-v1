import api from "../axios";
import {
  clampPageSize,
  type PaginatedResponse,
} from "../types/paginated-response";

/** PaymentMethodEnum do backend. */
export const PAYMENT_METHODS: Record<number, string> = {
  1: "Pix",
  2: "Boleto",
  3: "Cartão de crédito",
  4: "Cartão de débito",
  5: "Transferência bancária",
};

/** PaymentStatusEnum do backend. */
export const PAYMENT_STATUSES: Record<number, string> = {
  1: "Pendente",
  2: "Pago",
  3: "Vencido",
};

export type Payment = {
  id: string;
  companyId: string;
  companyName: string | null;
  paymentDate: string | null;
  /** Vencimento da fatura (PaymentDTO.dueDate). */
  dueDate?: string | null;
  paymentMethod: number;
  status: number;
  amount: number;
  /** Início do mês de referência da fatura. */
  createdAt: string;
};

export type PaymentSummary = {
  paidPaymentsCount: number;
  pendingPaymentsCount: number;
  overduePaymentsCount: number;
};

export type PaymentStatusOption = { id: number; name: string | null };

export type PaymentFilters = {
  companyId?: string;
  status?: number;
  month?: number;
  year?: number;
};

export type PaymentCreateParams = {
  companyId: string;
  paymentDate: string | null;
  paymentMethod: number;
  amount: number;
};

export type PaymentUpdateParams = Omit<PaymentCreateParams, "companyId">;

const filterParams = ({ companyId, status, month, year }: PaymentFilters) => ({
  ...(companyId ? { CompanyId: companyId } : {}),
  ...(status ? { Status: String(status) } : {}),
  ...(month ? { Month: month } : {}),
  ...(year ? { Year: year } : {}),
});

/** Admin vê todos; loja vê apenas os próprios (escopo aplicado pelo backend). */
export const getPayments = async (
  filters: PaymentFilters,
  page: number,
  pageSize: number,
): Promise<PaginatedResponse<Payment>> => {
  const { data } = await api.get("/payments", {
    params: filterParams(filters),
    // Paginação vai nos headers, como nas demais listagens.
    headers: { page: String(page), pageSize: String(clampPageSize(pageSize)) },
  });
  return data;
};

export const getPaymentSummary = async (
  companyId?: string,
): Promise<PaymentSummary> => {
  const { data } = await api.get("/payments/summary", {
    params: companyId ? { companyId } : {},
  });
  return data;
};

export const getPaymentStatuses = async (): Promise<PaymentStatusOption[]> => {
  const { data } = await api.get("/payments/statuses");
  return data;
};

/** Baixa o CSV de boletos (`payments_bankslip_export.csv`) com os filtros atuais. */
export const exportPaymentsCsv = async (
  filters: PaymentFilters,
): Promise<void> => {
  const response = await api.get("/payments/export/bankslip", {
    params: filterParams(filters),
    responseType: "blob",
  });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "payments_bankslip_export.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const createPayment = async (
  params: PaymentCreateParams,
): Promise<Payment> => {
  const { data } = await api.post("/payments", params);
  return data;
};

export const updatePayment = async ({
  paymentId,
  ...params
}: PaymentUpdateParams & { paymentId: string }): Promise<void> => {
  await api.put(`/payments/${paymentId}`, params);
};

export const updatePaymentStatus = async ({
  paymentId,
  status,
}: {
  paymentId: string;
  status: number;
}): Promise<void> => {
  await api.patch(`/payments/${paymentId}/status`, { status });
};

/** Dá baixa (marca como pago). */
export const payPayment = async (paymentId: string): Promise<void> => {
  await api.post(`/payments/${paymentId}/pay`);
};
