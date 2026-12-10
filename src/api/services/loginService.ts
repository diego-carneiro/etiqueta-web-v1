import api from "../axios";

type LoginParams = {
  email: string;
  password: string;
};

export type LoginResponse = {
  id: string;
  username: string;
  email: string;
  token: string;
  sessionTimeout: number;
  isActive: boolean;
  approvalStatus: number;
  approvalStatusDescription: string;
};

// No login, 401 significa credenciais inválidas (e não sessão expirada).
const loginConfig = { skipSessionHandling: true };

export const companyLogin = async (
  params: LoginParams,
): Promise<LoginResponse> => {
  const response = await api.post("/companies/login", params, loginConfig);
  return response.data;
};

export const adminLogin = async (
  params: LoginParams,
): Promise<LoginResponse> => {
  const response = await api.post("/admins/login", params, loginConfig);
  return response.data;
};
