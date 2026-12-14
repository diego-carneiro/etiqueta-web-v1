import api from "../axios";
import { clampPageSize } from "../types/paginated-response";

/** Item de GET /companies (CompanyDTO; a listagem usa só estes campos). */
export type Company = {
  id: string;
  businessName?: string | null;
  legalName: string;
  tradeName: string;
  taxId: string;
  email: string;
  isActive: boolean;
  /** ApprovalStatusEnum: 0 = aguardando, 1 = aprovada, 2 = rejeitada. */
  approvalStatus: number;
  approvalStatusDescription?: string | null;
};

/** CompanyDTOCompanyPaginatedResult. */
export type GetCompaniesResponse = {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  verifiedCount: number;
  pendingCount: number;
  rejectedCount?: number;
  data: Company[];
};

/** CompanyLabelSummaryDTO. */
export type CompanyDashboardSummary = {
  companyId: string;
  companyName: string | null;
  approvalStatus?: number;
  approvalStatusDescription?: string | null;
  createdAt?: string;
  labelCount: number;
  lastLabelDate: string | null;
};

/** CompanyDashboardDTO (GET /companies/dashboard). */
export type CompaniesDashboardResponse = {
  totalLabelsInSystem: number;
  labelsGeneratedThisMonth: number;
  totalCompanies: number;
  verifiedCompanies?: number;
  pendingCompanies?: number;
  rejectedCompanies?: number;
  companySummaries: CompanyDashboardSummary[];
};

/** CompanyLookupDTO (GET /companies/lookup?name=). */
export type CompanyLookup = {
  id: string;
  name: string | null;
  approvalStatus: number;
  approvalStatusDescription: string | null;
  createdAt: string;
};

/** CompanyStatusSummaryDTO (GET /companies/summary). */
export type CompanyStatusSummary = {
  verifiedCount: number;
  pendingCount: number;
  rejectedCount: number;
  totalCount: number;
};

export const getCompanies = async (
  page: number,
  pageSize: number,
): Promise<GetCompaniesResponse> => {
  const response = await api.get("/companies", {
    headers: {
      page: String(page),
      pageSize: String(clampPageSize(pageSize)),
    },
  });
  return response.data;
};

export const approveCompany = async (companyId: string): Promise<void> => {
  await api.post(`/companies/${companyId}/approve`);
};

export const getCompaniesDashboard =
  async (): Promise<CompaniesDashboardResponse> => {
    const response = await api.get("/companies/dashboard");
    return response.data;
  };

// ---------------- Perfil da loja (GET/PUT /companies/{companyId}) ----------------

export type CompanyAddress = {
  id?: string;
  postalCode: string | null;
  street: string | null;
  number: number;
  additionalInfo: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
};

export type CompanyPhone = {
  id?: string;
  countryCode: number;
  nationalNumber: number;
  extension: number;
  phoneNumber: string | null;
};

export type CompanyOpeningHour = {
  id?: string;
  /** DayOfWeek do .NET: 0 = domingo ... 6 = sábado. */
  day: number;
  start: string;
  end: string;
  isActive?: boolean;
};

export type CompanyProvidedService = {
  id?: string;
  providedServiceId: number;
  isActive?: boolean;
};

/** CompanyDTO (GET /companies/{companyId}). */
export type CompanyDetails = {
  id: string;
  businessName: string | null;
  legalName: string | null;
  tradeName: string | null;
  taxId: string | null;
  email: string | null;
  isActive: boolean;
  approvalStatus?: number;
  approvalStatusDescription?: string | null;
  socialMedia: string | null;
  websiteUrl: string | null;
  termsOfUseAccepted?: boolean;
  termsOfUseAcceptedAt?: string | null;
  termsOfUseFileUrl?: string | null;
  address: CompanyAddress | null;
  phoneNumbers: CompanyPhone[] | null;
  companyProvidedServices: CompanyProvidedService[] | null;
  openingHours: CompanyOpeningHour[] | null;
  /**
   * Data de adesão (cadastro) da loja (CompanyDTO.createdAt). Enquanto a API
   * não devolver, usa o aceite dos Termos de uso (feito no cadastro).
   */
  createdAt?: string | null;
};

/**
 * Campos editáveis pela loja. O CNPJ (taxId) nunca é enviado: só a UnionX altera.
 * A API atualiza apenas os campos enviados; listas substituem as atuais.
 */
export type CompanyUpdateParams = {
  businessName?: string;
  legalName?: string;
  tradeName?: string;
  email?: string;
  socialMedia?: string;
  websiteUrl?: string;
  address?: Omit<CompanyAddress, "id">;
  phoneNumbers?: Omit<CompanyPhone, "id">[];
  providedServiceIds?: number[];
  openingHours?: {
    day: number;
    start: string;
    end: string;
    isActive: boolean;
  }[];
};

export const getCompanyById = async (
  companyId: string,
): Promise<CompanyDetails> => {
  const response = await api.get(`/companies/${companyId}`);
  const company = response.data as CompanyDetails;
  return {
    ...company,
    createdAt: company.createdAt ?? company.termsOfUseAcceptedAt ?? null,
  };
};

/** Busca lojas pelo nome (id, nome, status e data de cadastro). */
export const lookupCompanies = async (name: string): Promise<CompanyLookup[]> => {
  const response = await api.get("/companies/lookup", { params: { name } });
  return Array.isArray(response.data) ? response.data : [];
};

export const getCompanyStatusSummary =
  async (): Promise<CompanyStatusSummary> => {
    const { data } = await api.get("/companies/summary");
    return data;
  };

export const updateCompany = async (
  companyId: string,
  data: CompanyUpdateParams,
): Promise<void> => {
  await api.put(`/companies/${companyId}`, data);
};
