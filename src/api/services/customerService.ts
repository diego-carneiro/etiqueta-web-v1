import api from "../axios";
import {
  clampPageSize,
  type PaginatedResponse,
} from "../types/paginated-response";

/** VehicleDTO do Swagger (sem as etiquetas). */
export interface CustomerVehicle {
  id: string;
  customerId: string;
  licensePlate: string;
  brand: string;
  model: string;
  year: number;
  /** FuelTypeEnum (ver `fuelTypeLabel` em carsService). */
  fuelType?: number | null;
  fuelTypeDescription?: string | null;
  color?: string | null;
  currentMileage: number | null;
  approvalStatus: number;
  approvalStatusDescription: string | null;
  approvedByEmployeeId: string | null;
  approvalDate: string | null;
  createdAt: string;
  lastEvaluationDate: string | null;
  lastEvaluationMileage: number | null;
  isMain: boolean;
}

export interface CustomerAddress {
  id?: string;
  postalCode: string | null;
  street: string | null;
  number: number;
  additionalInfo: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
}

/** CustomerDTO do Swagger. */
export interface Customer {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  isActive: boolean;
  approvalStatus: number;
  approvalStatusDescription: string;
  /**
   * CPF do motorista (Customer.taxId): só 11 dígitos; CNPJ é rejeitado. O
   * backend não valida o dígito verificador.
   */
  taxId?: string | null;
  hasProfilePhoto?: boolean;
  /** Última loja que atendeu o motorista. */
  lastCompany?: { id: string; name: string | null } | null;
  vehicles: CustomerVehicle[];
  address?: CustomerAddress | null;
}

/** CustomerVehicleLookupDTO (GET /customers/lookup?licensePlate=). */
export interface CustomerVehicleLookup {
  customerId: string;
  name: string | null;
  email: string | null;
  phoneNumber: string | null;
  totalVehicles: number;
  approvalStatus: number;
  approvalStatusDescription: string | null;
  mainVehicle: {
    id: string;
    licensePlate: string | null;
    brand: string | null;
    model: string | null;
    year: number;
  } | null;
  serviceHistory: {
    date: string;
    mileage: number;
    companyName: string | null;
    vehicleBrand: string | null;
    vehicleModel: string | null;
    licensePlate: string | null;
    employeeName: string | null;
  }[];
}

export interface CustomersResponse extends PaginatedResponse<Customer> {
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

export interface GetCustomersParams {
  page: number;
  pageSize: number;
  /** Filtros de GET /customers (Swagger). */
  name?: string;
  taxId?: string;
  licensePlate?: string;
}

export interface ListCustomersParams {
  query: string;
}

export const getCustomerData = async ({
  page,
  pageSize,
  name,
  taxId,
  licensePlate,
}: GetCustomersParams): Promise<CustomersResponse> => {
  // O backend lê a paginação dos headers, não da query string.
  const response = await api.get("/customers", {
    params: {
      ...(name ? { Name: name } : {}),
      ...(taxId ? { TaxId: taxId } : {}),
      ...(licensePlate ? { LicensePlate: licensePlate } : {}),
    },
    headers: { page: String(page), pageSize: String(clampPageSize(pageSize)) },
  });

  return response.data;
};

export const getCustomerById = async (
  customerId: string,
): Promise<Customer> => {
  const response = await api.get(`/customers/${customerId}`);

  return response.data;
};

const PLATE_LIKE = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{0,2}$/i;

/**
 * Busca de clientes com dados completos (nome e veículos).
 * `GET /customers/list` devolve só tuplas `(id, nome)`, sem veículos; por isso
 * a busca usa `GET /customers` com o filtro de nome (ou de placa).
 */
export const listCustomers = async ({
  query,
}: ListCustomersParams): Promise<Customer[]> => {
  const term = query.trim();
  const byPlate = PLATE_LIKE.test(term.replace(/[^A-Z0-9]/gi, ""));
  const result = await getCustomerData({
    page: 1,
    pageSize: 50,
    ...(byPlate
      ? { licensePlate: term.replace(/[^A-Z0-9]/gi, "").toUpperCase() }
      : { name: term }),
  });
  return result.data ?? [];
};

/** Dono do carro pela placa (para a loja): nome, contato e histórico. */
export const lookupCustomerByPlate = async (
  licensePlate: string,
): Promise<CustomerVehicleLookup> => {
  const { data } = await api.get("/customers/lookup", {
    params: { licensePlate },
  });
  return data;
};

/** Aprova o cadastro do motorista (cliente pendente). */
export const approveCustomer = async (customerId: string): Promise<void> => {
  await api.post(`/customers/${customerId}/approve`);
};
