import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  approveCompany,
  getCompanies,
  getCompaniesDashboard,
  getCompanyById,
  updateCompany,
  type CompanyUpdateParams,
} from "../services/companiesService";
import { mutationFeedback } from "../mutationFeedback";

export const useCompanies = (page = 1, pageSize = 10, enabled = true) =>
  useQuery({
    queryKey: ["companies", page, pageSize],
    queryFn: () => getCompanies(page, pageSize),
    enabled,
  });

export const useApproveCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (companyId: string) => approveCompany(companyId),
    meta: mutationFeedback({
      success: {
        title: "Loja aprovada",
        description: "A loja já pode acessar o painel da Etiqueta Digital.",
      },
      error: { title: "Não foi possível aprovar a loja" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  });
};

export const useCompaniesDashboard = () =>
  useQuery({
    queryKey: ["companies", "dashboard"],
    queryFn: getCompaniesDashboard,
  });

/** Loja da sessão atual (companyId salvo no login). */
export const getSessionCompanyId = () => localStorage.getItem("companyId") ?? "";

export const useMyCompany = () => {
  const companyId = getSessionCompanyId();
  return useQuery({
    queryKey: ["company", companyId],
    queryFn: () => getCompanyById(companyId),
    enabled: !!companyId,
    staleTime: 5 * 60 * 1000,
  });
};

export const useUpdateMyCompany = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CompanyUpdateParams) =>
      updateCompany(getSessionCompanyId(), data),
    meta: mutationFeedback({
      success: { title: "Dados da loja salvos." },
      error: { title: "Não foi possível salvar os dados da loja" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["company"] });
    },
  });
};
