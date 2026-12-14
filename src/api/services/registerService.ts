import api from "../axios";
import { MOCK_ENABLED } from "@/mock";

/** CompanyCreateDTO. */
export type CompanyRegisterParams = {
  businessName?: string;
  legalName: string;
  tradeName: string;
  taxId: string;
  email: string;
  password: string;
  socialMedia: string;
  websiteUrl: string;
  address: {
    postalCode: string;
    street: string;
    number: number;
    additionalInfo: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  phoneNumbers: {
    countryCode: number;
    nationalNumber: number;
    extension: number;
    phoneNumber: string;
  }[];
  providedServiceIds: number[];
  /** Aceite dos Termos de uso (obrigatório para avançar no cadastro). */
  termsOfUseAccepted?: boolean;
  termsOfUseFileUrl?: string | null;
  /** Nome do responsável (ainda sem campo na API; usado no MOCK TEST). */
  responsibleName?: string;
  openingHours: {
    day: number;
    start: string;
    end: string;
    description: string;
  }[];
};

export const registerCompany = async ({
  responsibleName,
  ...params
}: CompanyRegisterParams) => {
  // `responsibleName` não existe no CompanyCreateDTO: vai só para o MOCK TEST.
  const { data } = await api.post("/companies", {
    ...params,
    businessName: params.businessName ?? params.legalName,
    termsOfUseAccepted: params.termsOfUseAccepted ?? true,
    ...(MOCK_ENABLED ? { responsibleName } : {}),
  });
  return data;
};
