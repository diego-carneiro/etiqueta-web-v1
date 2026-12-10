import { useMutation } from "@tanstack/react-query";
import axios from "axios";
import {
  confirmPasswordRecovery,
  requestPasswordRecovery,
} from "../services/passwordRecoveryService";
import { mutationFeedback } from "../mutationFeedback";
import { feedback } from "@/lib/feedback";

const RATE_LIMIT_MESSAGE =
  "Muitas tentativas em pouco tempo. Aguarde um minuto e tente novamente.";

export const useRequestPasswordRecovery = () =>
  useMutation({
    mutationFn: requestPasswordRecovery,
    meta: mutationFeedback({
      success: {
        title: "Verifique seu e-mail",
        description:
          "Se o e-mail estiver cadastrado, você receberá um código de 6 caracteres válido por 30 minutos.",
      },
      error: {
        title: "Não foi possível enviar o código",
        byStatus: { 429: RATE_LIMIT_MESSAGE },
      },
    }),
  });

/** Traduz as mensagens de 400 conhecidas do backend (que vêm em inglês). */
function confirmErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  const status = error.response?.status;
  if (status === 429) return RATE_LIMIT_MESSAGE;
  if (status !== 400) return undefined;

  const body = error.response?.data;
  const text = typeof body === "string" ? body : JSON.stringify(body ?? "");
  if (/invalid or expired recovery code/i.test(text)) {
    return "Código inválido, já utilizado ou expirado. Solicite um novo código e tente novamente.";
  }
  // Demais 400 são erros da política de senha: exibidos como vierem da API.
  return undefined;
}

export const useConfirmPasswordRecovery = () =>
  useMutation({
    mutationFn: confirmPasswordRecovery,
    meta: mutationFeedback({
      success: {
        title: "Senha alterada",
        description: "Entre com a sua nova senha.",
      },
      // Exibido abaixo, com a tradução da mensagem do backend.
      error: false,
    }),
    onError: (error) => {
      feedback.error({
        error,
        title: "Não foi possível alterar a senha",
        message: confirmErrorMessage(error),
      });
    },
  });
