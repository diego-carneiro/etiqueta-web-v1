import { useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";
import {
  isCanceledError,
  isSessionExpiredError,
  normalizeError,
  type ErrorOverrides,
} from "@/api/errors";

/**
 * Feedback global da aplicação (erros e sucessos).
 *
 * Um store mínimo, sem dependências, que pode ser chamado de qualquer lugar —
 * componentes, hooks, QueryClient ou interceptors do axios:
 *
 *   feedback.success({ title: "Funcionário cadastrado" });
 *   feedback.error({ error, title: "Não foi possível salvar" });
 *
 * O <FeedbackHost /> (montado em main.tsx) assina este store e renderiza o
 * ErrorModal e as notificações de sucesso (SuccessToast).
 */

export type ErrorTone = "danger" | "brand";

export interface ErrorFeedbackInput extends ErrorOverrides {
  /** Erro original (AxiosError, Error, ...). Gera título e mensagem amigáveis. */
  error?: unknown;
  /** Detalhes adicionais, exibidos em lista. */
  details?: string[];
  /** Força o tom visual. Por padrão é derivado do tipo de erro. */
  tone?: ErrorTone;
  /** Ícone personalizado. Por padrão é derivado do tipo de erro. */
  icon?: LucideIcon;
  /** Quando informado, o modal oferece o botão "Tentar novamente". */
  onRetry?: () => void;
}

export interface ErrorFeedbackItem extends ErrorFeedbackInput {
  id: number;
}

export interface SuccessFeedbackInput {
  title: string;
  description?: string;
  /** Tempo de exibição em ms. Padrão: 4500. */
  duration?: number;
}

export interface SuccessFeedbackItem extends SuccessFeedbackInput {
  id: number;
  duration: number;
}

interface FeedbackState {
  errors: ErrorFeedbackItem[];
  toasts: SuccessFeedbackItem[];
}

const DEFAULT_TOAST_DURATION = 4500;
const MAX_VISIBLE_TOASTS = 3;

let nextId = 1;
let state: FeedbackState = { errors: [], toasts: [] };
const listeners = new Set<() => void>();

function setState(updater: (current: FeedbackState) => FeedbackState) {
  state = updater(state);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;

/** Chave usada para não empilhar o mesmo erro duas vezes seguidas. */
function errorKey(input: ErrorFeedbackInput) {
  const { title, message } = input.error
    ? normalizeError(input.error, input)
    : { title: input.title, message: input.message };
  return `${title}|${message}`;
}

export const feedback = {
  /** Exibe uma notificação de sucesso. Retorna o id da notificação. */
  success(input: SuccessFeedbackInput): number {
    const id = nextId++;
    const item: SuccessFeedbackItem = {
      ...input,
      id,
      duration: input.duration ?? DEFAULT_TOAST_DURATION,
    };
    setState((current) => ({
      ...current,
      toasts: [...current.toasts, item].slice(-MAX_VISIBLE_TOASTS),
    }));
    return id;
  },

  /**
   * Exibe o ErrorModal. Requisições canceladas e erros de sessão expirada
   * (já comunicados pelo interceptor) são ignorados. Erros idênticos já
   * na fila não são duplicados.
   */
  error(input: ErrorFeedbackInput): number | null {
    if (
      input.error &&
      (isCanceledError(input.error) || isSessionExpiredError(input.error))
    ) {
      return null;
    }

    const key = errorKey(input);
    if (state.errors.some((item) => errorKey(item) === key)) return null;

    const id = nextId++;
    setState((current) => ({
      ...current,
      errors: [...current.errors, { ...input, id }],
    }));
    return id;
  },

  dismissError(id: number) {
    setState((current) => ({
      ...current,
      errors: current.errors.filter((item) => item.id !== id),
    }));
  },

  dismissToast(id: number) {
    setState((current) => ({
      ...current,
      toasts: current.toasts.filter((item) => item.id !== id),
    }));
  },
};

/** Estado atual do feedback, para uso do <FeedbackHost />. */
export function useFeedbackState(): FeedbackState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
