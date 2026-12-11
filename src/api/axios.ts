import axios from "axios";
import { authStorage } from "./authStorage";
import { markSessionExpired } from "./errors";
import { handleSessionExpired } from "./session";
import { MOCK_ENABLED } from "@/mock";
import { mockAdapter } from "@/mock/adapter";

declare module "axios" {
  interface AxiosRequestConfig {
    /**
     * Não trata 401 como sessão expirada. Usado no login, em que 401 significa
     * credenciais inválidas e o erro deve ser exibido normalmente.
     */
    skipSessionHandling?: boolean;
  }
}

const api = axios.create({
  baseURL: "https://etiqueta-back-production.up.railway.app",
  // Sem timeout, uma requisição travada deixaria a tela carregando para sempre.
  timeout: 30_000,
  headers: {
    "Content-Type": "application/json",
  },
  // MOCK TEST: todas as respostas vêm dos dados fictícios (src/mock).
  ...(MOCK_ENABLED ? { adapter: mockAdapter } : {}),
});

api.interceptors.request.use((config) => {
  const token = authStorage.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sentWithToken = !!error?.config?.headers?.Authorization;

    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      sentWithToken &&
      !error.config?.skipSessionHandling
    ) {
      // Marca o erro para que telas e o QueryClient não exibam um segundo aviso.
      markSessionExpired(error);
      handleSessionExpired();
    }

    return Promise.reject(error);
  },
);

export default api;
