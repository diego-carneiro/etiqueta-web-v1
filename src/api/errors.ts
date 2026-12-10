import axios, { type AxiosError } from "axios";

/**
 * Normalização de erros da aplicação.
 *
 * Qualquer falha (resposta 4xx/5xx da API, queda de rede, timeout ou erro de
 * JavaScript) é convertida em um `AppError`: um objeto com título e mensagem
 * prontos para o usuário, em português, além de metadados para suporte.
 * É a única fonte de verdade para "como explicar um erro" — ErrorModal,
 * ErrorState e o QueryClient consomem daqui.
 */

export type AppErrorKind =
  | "network"
  | "timeout"
  | "canceled"
  | "unauthorized"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "validation"
  | "rate-limit"
  | "server"
  | "unknown";

export interface AppError {
  kind: AppErrorKind;
  /** Status HTTP, quando houve resposta do servidor. */
  status?: number;
  title: string;
  message: string;
  /** Mensagens detalhadas (ex.: erros de validação por campo). */
  details: string[];
  /** Identificador de rastreio devolvido pela API, útil para o suporte. */
  traceId?: string;
  /** Indica se repetir a mesma requisição pode resolver o problema. */
  retryable: boolean;
}

type StatusMessage = string | { title?: string; message?: string };

/** Personalizações de texto que cada tela pode aplicar a um erro. */
export interface ErrorOverrides {
  /** Título contextual (ex.: "Não foi possível cadastrar o funcionário"). */
  title?: string;
  /** Mensagem fixa, usada no lugar da mensagem derivada do erro. */
  message?: string;
  /** Mensagens específicas por status HTTP (ex.: 404 em uma busca). */
  byStatus?: Partial<Record<number, StatusMessage>>;
}

const DEFAULT_COPY: Record<AppErrorKind, { title: string; message: string }> = {
  network: {
    title: "Sem conexão com o servidor",
    message:
      "Não conseguimos nos comunicar com o servidor. Verifique sua conexão com a internet e tente novamente.",
  },
  timeout: {
    title: "O servidor demorou para responder",
    message:
      "A solicitação levou mais tempo que o esperado. Tente novamente em alguns instantes.",
  },
  canceled: {
    title: "Solicitação cancelada",
    message: "A solicitação foi cancelada antes de terminar.",
  },
  unauthorized: {
    title: "Acesso não autorizado",
    message:
      "Suas credenciais não são válidas ou sua sessão expirou. Entre novamente para continuar.",
  },
  forbidden: {
    title: "Acesso negado",
    message: "Você não tem permissão para realizar esta ação.",
  },
  "not-found": {
    title: "Não encontrado",
    message:
      "Não encontramos o que você procurou. Confira os dados e tente novamente.",
  },
  conflict: {
    title: "Registro já existente",
    message:
      "Já existe um cadastro com essas informações. Revise os dados e tente novamente.",
  },
  validation: {
    title: "Dados inválidos",
    message:
      "Algumas informações enviadas não foram aceitas. Revise os dados e tente novamente.",
  },
  "rate-limit": {
    title: "Muitas tentativas",
    message:
      "Você fez muitas solicitações em pouco tempo. Aguarde alguns instantes e tente novamente.",
  },
  server: {
    title: "Erro no servidor",
    message:
      "Algo deu errado do nosso lado. Tente novamente em alguns instantes. Se o problema continuar, entre em contato com o suporte.",
  },
  unknown: {
    title: "Algo deu errado",
    message:
      "Ocorreu um erro inesperado. Tente novamente e, se o problema continuar, entre em contato com o suporte.",
  },
};

/* --------------------------------------------------------------------------
   Sessão expirada
   O interceptor do axios marca as respostas 401 de requisições autenticadas.
   Esses erros já são comunicados uma única vez (com redirecionamento ao
   login) e não devem gerar um segundo aviso em cada tela.
   -------------------------------------------------------------------------- */

const sessionExpiredErrors = new WeakSet<object>();

export function markSessionExpired(error: unknown) {
  if (error && typeof error === "object") sessionExpiredErrors.add(error);
}

export function isSessionExpiredError(error: unknown): boolean {
  return (
    !!error && typeof error === "object" && sessionExpiredErrors.has(error)
  );
}

export function isCanceledError(error: unknown): boolean {
  return axios.isCancel(error);
}

/* --------------------------------------------------------------------------
   Leitura do corpo de erro da API
   Suporta ProblemDetails / ValidationProblemDetails (ASP.NET), `{ message }`,
   `{ error }`, listas de erros e respostas em texto puro.
   -------------------------------------------------------------------------- */

// Títulos genéricos (em inglês) que o ASP.NET devolve por padrão. Não são
// úteis para o usuário, então são substituídos pelos textos em português.
const GENERIC_SERVER_TITLES = [
  /^one or more validation errors occurred/i,
  /^bad request$/i,
  /^unauthorized$/i,
  /^forbidden$/i,
  /^not found$/i,
  /^conflict$/i,
  /^internal server error$/i,
  /^an error occurred while processing your request/i,
];

const isUsefulText = (value: unknown): value is string =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.length <= 500 &&
  !value.trim().startsWith("<") && // páginas HTML de proxy/gateway
  !GENERIC_SERVER_TITLES.some((pattern) => pattern.test(value.trim()));

function extractDetails(errors: unknown): string[] {
  const messages: string[] = [];

  const push = (value: unknown) => {
    if (isUsefulText(value)) messages.push(value.trim());
    else if (value && typeof value === "object") {
      const item = value as Record<string, unknown>;
      push(item.message ?? item.errorMessage ?? item.description);
    }
  };

  if (Array.isArray(errors)) {
    errors.forEach(push);
  } else if (errors && typeof errors === "object") {
    Object.values(errors as Record<string, unknown>).forEach((value) =>
      Array.isArray(value) ? value.forEach(push) : push(value),
    );
  }

  return [...new Set(messages)];
}

function readResponseBody(data: unknown) {
  if (isUsefulText(data)) return { message: data.trim(), details: [] };
  if (!data || typeof data !== "object") return { details: [] };

  const body = data as Record<string, unknown>;
  const message = [body.detail, body.message, body.error, body.title].find(
    isUsefulText,
  );
  const details = extractDetails(body.errors).filter(
    (item) => item !== message,
  );
  const traceId = [body.traceId, body.correlationId].find(
    (value): value is string => typeof value === "string" && value.length > 0,
  );

  return { message, details, traceId };
}

function kindFromStatus(status: number): AppErrorKind {
  if (status === 400 || status === 422) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not-found";
  if (status === 408) return "timeout";
  if (status === 409) return "conflict";
  if (status === 429) return "rate-limit";
  if (status >= 500) return "server";
  return "unknown";
}

function classify(error: unknown): Omit<AppError, "title" | "message"> & {
  serverMessage?: string;
} {
  if (axios.isCancel(error)) {
    return { kind: "canceled", details: [], retryable: false };
  }

  if (!axios.isAxiosError(error)) {
    return { kind: "unknown", details: [], retryable: true };
  }

  const axiosError = error as AxiosError;
  const response = axiosError.response;

  if (!response) {
    const isTimeout =
      axiosError.code === "ECONNABORTED" || axiosError.code === "ETIMEDOUT";
    return {
      kind: isTimeout ? "timeout" : "network",
      details: [],
      retryable: true,
    };
  }

  const status = response.status;
  const kind = kindFromStatus(status);
  const body = readResponseBody(response.data);
  const headerTraceId =
    response.headers?.["x-correlation-id"] ??
    response.headers?.["x-request-id"];

  return {
    kind,
    status,
    // Em erros 5xx a mensagem do servidor costuma ser técnica (stack trace,
    // texto em inglês). Mostramos a mensagem amigável e o código de rastreio.
    serverMessage: kind === "server" ? undefined : body.message,
    details: kind === "server" ? [] : body.details,
    traceId:
      body.traceId ??
      (typeof headerTraceId === "string" ? headerTraceId : undefined),
    retryable: kind === "server" || kind === "timeout" || kind === "rate-limit",
  };
}

/**
 * Converte qualquer erro em um `AppError` pronto para exibição.
 *
 * Precedência da mensagem: `overrides.message` → `overrides.byStatus[status]`
 * → mensagem enviada pela API (exceto 5xx) → texto padrão do tipo de erro.
 */
export function normalizeError(
  error: unknown,
  overrides: ErrorOverrides = {},
): AppError {
  const { serverMessage, ...classified } = classify(error);
  const defaults = DEFAULT_COPY[classified.kind];

  const statusOverride =
    classified.status !== undefined
      ? overrides.byStatus?.[classified.status]
      : undefined;
  const statusCopy =
    typeof statusOverride === "string"
      ? { message: statusOverride }
      : (statusOverride ?? {});

  return {
    ...classified,
    title: statusCopy.title ?? overrides.title ?? defaults.title,
    message:
      overrides.message ??
      statusCopy.message ??
      serverMessage ??
      defaults.message,
  };
}

/**
 * Política de nova tentativa automática das queries: só repete falhas
 * transitórias (rede, timeout, 5xx, 429). Erros 4xx não mudam ao repetir.
 */
export function isRetryableError(error: unknown): boolean {
  if (isSessionExpiredError(error)) return false;
  const { kind, status } = classify(error);
  if (status === 501) return false;
  return (
    kind === "network" ||
    kind === "timeout" ||
    kind === "server" ||
    kind === "rate-limit"
  );
}
