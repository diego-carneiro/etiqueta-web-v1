import api from "../axios";
import {
  clampPageSize,
  type PaginatedResponse,
} from "../types/paginated-response";

export interface CreateEmployeeDTO {
  name: string;
  email: string;
  password: string;
  /** CPF: opcional na API (o cadastro da Web Loja não pede). */
  taxId?: string;
  companyId: string;
}

/** PATCH /employees/{id}: só os campos enviados são alterados. */
export interface PatchEmployeeDTO {
  name?: string;
  email?: string;
  password?: string;
}

/** EmployeeDTO do Swagger. A função (Gerente/Trocador) não existe na API. */
export interface Employee {
  id: string;
  companyId?: string;
  companyName?: string | null;
  name: string;
  email: string;
  isActive: boolean;
  hasProfilePhoto?: boolean;
}

export type PaginatedEmployeeResponse = PaginatedResponse<Employee>;

export interface GetEmployeesPaginationHeaders {
  page: number;
  pageSize: number;
}

/** Filtros de GET /employees, conforme o Swagger. */
export interface GetEmployeesParams {
  name?: string;
  taxId?: string;
  companyId?: string;
  isActive?: boolean;
  /** Loja: true traz ativos e desativados (sem ele, só ativos). */
  includeInactive?: boolean;
}

export interface ListEmployeesParams {
  name?: string;
  /** Lojas (ids) para filtrar; vazio = todas. */
  companyIds?: string[];
}

export const createEmployee = async (
  employee: CreateEmployeeDTO,
): Promise<void> => {
  await api.post("/employees", employee);
};

export const getEmployees = async (
  params: GetEmployeesParams = {},
  paginationHeaders?: GetEmployeesPaginationHeaders,
): Promise<PaginatedEmployeeResponse> => {
  const response = await api.get("/employees", {
    params: Object.fromEntries(
      Object.entries(params).filter(
        ([, value]) => value !== undefined && value !== "",
      ),
    ),
    headers: {
      ...(paginationHeaders?.page !== undefined
        ? { page: String(paginationHeaders.page) }
        : {}),
      ...(paginationHeaders?.pageSize !== undefined
        ? { pageSize: String(clampPageSize(paginationHeaders.pageSize)) }
        : {}),
    },
  });

  return response.data;
};

/**
 * Busca de funcionários com dados completos (nome, e-mail e loja).
 * `GET /employees/list` devolve só `{ id, name }` (EmployeeListResultDTO), por
 * isso a busca usa a listagem paginada com filtros.
 */
export const listEmployees = async ({
  name,
  companyIds,
}: ListEmployeesParams): Promise<Employee[]> => {
  const pageHeaders = { page: 1, pageSize: 100 };
  if (companyIds && companyIds.length > 0) {
    const pages = await Promise.all(
      companyIds.map((companyId) =>
        getEmployees({ name, companyId }, pageHeaders),
      ),
    );
    return pages.flatMap((p) => p.data ?? []);
  }
  const page = await getEmployees({ name }, pageHeaders);
  return page.data ?? [];
};

export const updateEmployee = async (
  employeeId: string,
  data: Partial<CreateEmployeeDTO>,
): Promise<void> => {
  await api.put(`/employees/${employeeId}`, data);
};

export const deleteEmployee = async (employeeId: string): Promise<void> => {
  await api.delete(`/employees/${employeeId}`);
};

export const patchEmployee = async (
  employeeId: string,
  data: PatchEmployeeDTO,
): Promise<void> => {
  await api.patch(`/employees/${employeeId}`, data);
};
