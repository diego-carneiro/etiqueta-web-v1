/**
 * Adapter do axios da versão MOCK TEST: nenhuma requisição sai do navegador.
 * Toda chamada feita por `api` (src/api/axios.ts) é respondida pelas rotas
 * de src/mock/handlers.ts, com o mesmo formato da API real — inclusive os
 * erros (AxiosError com `response`), para que os avisos das telas funcionem.
 */
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { handle, sessionFromToken } from "./handlers";

/** Latência simulada, para os estados de "Carregando..." aparecerem. */
const delay = () =>
  new Promise((resolve) => setTimeout(resolve, 180 + Math.random() * 320));

function parseBody(data: unknown): Record<string, unknown> {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return typeof data === "object" ? (data as Record<string, unknown>) : {};
}

function readHeaders(config: InternalAxiosRequestConfig) {
  const headers: Record<string, string> = {};
  Object.entries(AxiosHeaders.from(config.headers).toJSON()).forEach(
    ([key, value]) => {
      if (value !== undefined && value !== null) {
        headers[key.toLowerCase()] = String(value);
      }
    },
  );
  return headers;
}

function readPath(url = "") {
  // Remove host (se houver) e query string.
  const withoutHost = url.replace(/^https?:\/\/[^/]+/i, "");
  const [path, search] = withoutHost.split("?");
  return {
    path: `/${path.replace(/^\/+/, "")}`,
    query: Object.fromEntries(new URLSearchParams(search ?? "")),
  };
}

const STATUS_TEXT: Record<number, string> = {
  200: "OK",
  201: "Created",
  204: "No Content",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  501: "Not Implemented",
};

export const mockAdapter: AxiosAdapter = async (config) => {
  await delay();

  const headers = readHeaders(config);
  const { path, query } = readPath(config.url);
  const token = (headers.authorization ?? "").replace(/^Bearer\s+/i, "") || null;

  const result = handle({
    method: (config.method ?? "get").toUpperCase(),
    path,
    query: { ...query, ...(config.params ?? {}) },
    headers,
    body: parseBody(config.data),
    session: sessionFromToken(token),
  });

  const response: AxiosResponse = {
    data: result.data,
    status: result.status,
    statusText: STATUS_TEXT[result.status] ?? "",
    headers: new AxiosHeaders({ "x-mock": "true" }),
    config,
    request: { mock: true },
  };

  if (result.status >= 200 && result.status < 300) {
    if (import.meta.env.DEV) {
      console.debug(`[mock] ${config.method?.toUpperCase()} ${path}`, result.data);
    }
    return response;
  }

  throw new AxiosError(
    `Request failed with status code ${result.status}`,
    result.status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    response.request,
    response,
  );
};
