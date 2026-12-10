import { LockKeyhole } from "lucide-react";
import { feedback } from "@/lib/feedback";
import { authStorage } from "./authStorage";

/**
 * Tratamento de sessão expirada (401 em uma requisição autenticada).
 *
 * O interceptor do axios chama `handleSessionExpired()` na primeira resposta
 * 401: o token é removido, o usuário recebe um único aviso e volta para a
 * tela de login correta (loja ou admin). A navegação é feita pelo roteador,
 * registrado por <PrivateRoute />, para que o aviso continue na tela.
 */

type LoginRedirect = (path: string) => void;

let redirectToLogin: LoginRedirect | null = null;

export function registerLoginRedirect(redirect: LoginRedirect) {
  redirectToLogin = redirect;
  return () => {
    if (redirectToLogin === redirect) redirectToLogin = null;
  };
}

export function handleSessionExpired() {
  // Requisições paralelas podem retornar 401 ao mesmo tempo: só a primeira
  // (enquanto ainda há token salvo) dispara o aviso e o redirecionamento.
  if (!authStorage.getToken()) return;
  authStorage.clear();

  feedback.error({
    title: "Sua sessão expirou",
    message: "Por segurança, entre novamente para continuar de onde parou.",
    tone: "brand",
    icon: LockKeyhole,
  });

  const loginPath = window.location.pathname.startsWith("/admin")
    ? "/admin/sign-in"
    : "/sign-in";

  if (redirectToLogin) redirectToLogin(loginPath);
  else window.location.assign(loginPath);
}
