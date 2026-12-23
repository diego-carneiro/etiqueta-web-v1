import { useMutation } from "@tanstack/react-query";
import {
  adminLogin,
  companyLogin,
  type LoginResponse,
} from "../services/loginService";
import { authStorage } from "../authStorage";
import { mutationFeedback } from "../mutationFeedback";

const INVALID_CREDENTIALS =
  "E-mail ou senha incorretos. Verifique os dados e tente novamente.";

// O sucesso do login é comunicado pela própria tela (boas-vindas ou aviso de
// cadastro em análise), por isso o toast automático fica desligado.
const loginFeedback = mutationFeedback({
  success: false,
  error: {
    title: "Não foi possível entrar",
    // 401: senha errada ou e-mail inexistente. O 400 traz o motivo da API
    // (cadastro recusado, conta desativada, campos vazios) e é exibido como veio.
    byStatus: { 401: INVALID_CREDENTIALS },
  },
});

const saveSession = (data: LoginResponse) => {
  if (data?.token) authStorage.setToken(data.token);
};

export const useCompanyLogin = () =>
  useMutation({
    mutationFn: companyLogin,
    meta: loginFeedback,
    onSuccess: saveSession,
  });

export const useAdminLogin = () =>
  useMutation({
    mutationFn: adminLogin,
    meta: loginFeedback,
    onSuccess: saveSession,
  });
