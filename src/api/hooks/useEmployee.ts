import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  patchEmployee,
  type CreateEmployeeDTO,
  type PatchEmployeeDTO,
  type GetEmployeesPaginationHeaders,
  type GetEmployeesParams,
  type PaginatedEmployeeResponse,
} from "../services/employeeService";
import { mutationFeedback } from "../mutationFeedback";

export interface UseEmployeesParams {
  params?: GetEmployeesParams;
  paginationHeaders: GetEmployeesPaginationHeaders;
  enabled?: boolean;
}

export const useEmployees = ({
  params,
  paginationHeaders,
  enabled = true,
}: UseEmployeesParams) =>
  useQuery<PaginatedEmployeeResponse>({
    queryKey: ["employees", params, paginationHeaders],
    queryFn: () => getEmployees(params, paginationHeaders),
    enabled,
  });

export const useCreateEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateEmployeeDTO) => createEmployee(data),
    meta: mutationFeedback<void, CreateEmployeeDTO>({
      success: {
        title: "Funcionário cadastrado",
        description: (_data, employee) =>
          `${employee.name} já pode entrar no App Parceiro.`,
      },
      error: { title: "Não foi possível cadastrar o funcionário" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
};

export const useUpdateEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: Partial<CreateEmployeeDTO>;
    }) => updateEmployee(id, data),
    meta: mutationFeedback<
      void,
      { id: string; data: Partial<CreateEmployeeDTO> }
    >({
      success: {
        title: (_data, { data }) =>
          data.password ? "Senha atualizada" : "E-mail atualizado",
        description: "Os dados do funcionário foram salvos.",
      },
      error: { title: "Não foi possível atualizar o funcionário" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
};

export const usePatchEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PatchEmployeeDTO }) =>
      patchEmployee(id, data),
    meta: mutationFeedback<void, { id: string; data: PatchEmployeeDTO }>({
      success: {
        title: (_data, { data }) =>
          data.password && !data.name && !data.email
            ? "Senha redefinida"
            : "Funcionário atualizado",
        description: (_data, { data }) =>
          data.password
            ? "A nova senha já vale para entrar no App Parceiro."
            : "Os dados do funcionário foram salvos.",
      },
      error: { title: "Não foi possível atualizar o funcionário" },
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
};

export const useDeleteEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (employeeId: string) => deleteEmployee(employeeId),
    meta: mutationFeedback({
      success: {
        title: "Funcionário desativado",
        description:
          "O acesso ao App Parceiro foi encerrado. As etiquetas dele continuam salvas.",
      },
      error: { title: "Não foi possível desativar o funcionário" },
    }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
};
