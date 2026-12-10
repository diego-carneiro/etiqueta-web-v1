import { useMutation } from "@tanstack/react-query";
import { registerCompany } from "../services/registerService";
import { mutationFeedback } from "../mutationFeedback";

export const useRegisterCompany = () =>
  useMutation({
    mutationFn: registerCompany,
    meta: mutationFeedback({
      // O sucesso é exibido pelo SuccessModal da tela, com redirecionamento.
      success: false,
      error: { title: "Não foi possível concluir o cadastro" },
    }),
  });
