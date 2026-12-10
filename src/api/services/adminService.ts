import api from "../axios";

export type AdminPanelCompanySummary = {
  companyId: string;
  companyName: string | null;
  /** ApprovalStatusEnum: 0 = aguardando, 1 = aprovada, 2 = rejeitada. */
  approvalStatus: number;
  approvalStatusDescription: string | null;
  createdAt: string;
  labelCount: number;
  lastLabelDate: string | null;
};

export type AdminPanel = {
  totalLabelsInSystem: number;
  labelsGeneratedThisMonth: number;
  totalCompanies: number;
  verifiedCompanies: number;
  pendingCompanies: number;
  rejectedCompanies: number;
  companySummaries: AdminPanelCompanySummary[] | null;
};

export type AdminPanelFilters = {
  dateFrom?: string;
  dateTo?: string;
};

/** Indicadores do painel administrativo (AdminOnly). */
export const getAdminPanel = async (
  filters: AdminPanelFilters = {},
): Promise<AdminPanel> => {
  const { data } = await api.get("/admins/panel", {
    params: {
      ...(filters.dateFrom ? { DateFrom: filters.dateFrom } : {}),
      ...(filters.dateTo ? { DateTo: filters.dateTo } : {}),
      // SortBy não é enviado: o Swagger não documenta os valores aceitos.
    },
  });
  return data;
};
