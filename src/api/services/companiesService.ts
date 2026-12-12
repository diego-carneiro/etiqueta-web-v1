import api from "../axios";

export type Company = {
  id: string;
  legalName: string;
  tradeName: string;
  taxId: string;
  email: string;
  isActive: boolean;
  approvalStatus: number;
};

export type GetCompaniesResponse = {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  verifiedCount: number;
  pendingCount: number;
  data: Company[];
};

export type CompanyDashboardSummary = {
  companyId: string;
  companyName: string;
  labelCount: number;
  lastLabelDate: string;
};

export type CompaniesDashboardResponse = {
  totalLabelsInSystem: number;
  labelsGeneratedThisMonth: number;
  totalCompanies: number;
  companySummaries: CompanyDashboardSummary[];
};

export const getCompanies = async (
  page: number,
  pageSize: number,
): Promise<GetCompaniesResponse> => {
  const response = await api.get("/companies", {
    headers: {
      page: String(page),
      pageSize: String(pageSize),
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

export type CompanyDetails = {
  id: string;
  businessName: string | null;
  legalName: string | null;
  tradeName: string | null;
  taxId: string | null;
  email: string | null;
  isActive: boolean;
  socialMedia: string | null;
  websiteUrl: string | null;
  address: CompanyAddress | null;
  phoneNumbers: CompanyPhone[] | null;
  companyProvidedServices: CompanyProvidedService[] | null;
  openingHours: CompanyOpeningHour[] | null;
  /** Data de adesão (cadastro) da loja. */
  createdAt?: string | null;
};

/**
 * Campos editáveis pela loja. O CNPJ (taxId) nunca é enviado: só a UnionX altera.
 * A API atualiza apenas os campos enviados; listas substituem as atuais.
 */
export type CompanyUpdateParams = {
  businessName?: string;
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
  return response.data;
};

export const updateCompany = async (
  companyId: string,
  data: CompanyUpdateParams,
): Promise<void> => {
  await api.put(`/companies/${companyId}`, data);
};
