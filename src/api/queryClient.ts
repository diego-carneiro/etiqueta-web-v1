import { MutationCache, QueryClient } from "@tanstack/react-query";
import { feedback } from "@/lib/feedback";
import { isRetryableError } from "./errors";
import {
  DEFAULT_ERROR_TITLE,
  DEFAULT_SUCCESS_FEEDBACK,
  resolveText,
} from "./mutationFeedback";

/**
 * QueryClient da aplicação.
 *
 * - Mutações: feedback automático de sucesso e de erro, configurado por
 *   `meta.feedback` em cada hook (ver src/api/mutationFeedback.ts).
 * - Queries: os erros são exibidos na própria tela com <ErrorState />, que
 *   oferece "Tentar novamente". Novas tentativas automáticas só acontecem em
 *   falhas transitórias (rede, timeout, 5xx); erros 4xx falham na hora, sem
 *   deixar o usuário esperando por respostas que não vão mudar.
 */
export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onSuccess: (data, variables, _onMutateResult, mutation) => {
      const config = mutation.meta?.feedback?.success;
      if (config === false) return;

      const { title, description } = config ?? DEFAULT_SUCCESS_FEEDBACK;
      feedback.success({
        title:
          resolveText(title, data, variables) ?? DEFAULT_SUCCESS_FEEDBACK.title,
        description: resolveText(description, data, variables),
      });
    },

    onError: (error, _variables, _onMutateResult, mutation) => {
      const config = mutation.meta?.feedback?.error;
      if (config === false) return;

      feedback.error({
        error,
        ...config,
        title: config?.title ?? DEFAULT_ERROR_TITLE,
      });
    },
  }),

  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        failureCount < 2 && isRetryableError(error),
    },
  },
});
