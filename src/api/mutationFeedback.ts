import type { ErrorOverrides } from "./errors";

/**
 * Feedback automático das mutações (POST/PUT/DELETE).
 *
 * Todo `useMutation` passa pelo MutationCache do QueryClient
 * (src/api/queryClient.ts), que exibe:
 * - em respostas 2xx: uma notificação de sucesso (SuccessToast);
 * - em falhas: o ErrorModal, com a mensagem normalizada do erro.
 *
 * Cada hook descreve os textos com `meta: mutationFeedback({...})`. Sem
 * configuração, são usados textos genéricos — assim nenhuma mutação nova
 * fica sem aviso ao usuário. Use `success: false` / `error: false` apenas
 * quando a tela já der um retorno próprio (ex.: o SuccessModal do cadastro).
 */

type Text<TData, TVariables> =
  string | ((data: TData, variables: TVariables) => string);

export interface MutationFeedbackConfig<TData = unknown, TVariables = unknown> {
  success?:
    | false
    | {
        title: Text<TData, TVariables>;
        description?: Text<TData, TVariables>;
      };
  error?: false | ErrorOverrides;
}

/** Forma armazenada em `mutation.meta.feedback` (tipos apagados). */
export type MutationFeedbackMeta = MutationFeedbackConfig<unknown, unknown>;

export type AppMutationMeta = {
  feedback?: MutationFeedbackMeta;
};

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: AppMutationMeta;
  }
}

/**
 * Cria o `meta` de uma mutação com tipagem dos dados e variáveis.
 *
 *   useMutation({
 *     mutationFn: deleteEmployee,
 *     meta: mutationFeedback<void, string>({
 *       success: { title: "Funcionário removido" },
 *       error: { title: "Não foi possível remover o funcionário" },
 *     }),
 *   });
 */
export function mutationFeedback<TData = unknown, TVariables = unknown>(
  config: MutationFeedbackConfig<TData, TVariables>,
): AppMutationMeta {
  return { feedback: config as MutationFeedbackMeta };
}

export const DEFAULT_SUCCESS_FEEDBACK = {
  title: "Tudo certo!",
  description: "A operação foi concluída com sucesso.",
};

export const DEFAULT_ERROR_TITLE = "Não foi possível concluir a operação";

export function resolveText<TData, TVariables>(
  text: Text<TData, TVariables> | undefined,
  data: TData,
  variables: TVariables,
): string | undefined {
  return typeof text === "function" ? text(data, variables) : text;
}
