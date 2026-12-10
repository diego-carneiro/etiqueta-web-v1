import {
  isRouteErrorResponse,
  useNavigate,
  useRouteError,
} from "react-router-dom";
import { House, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import BrandLogo from "@/components/BrandLogo";
import { authStorage } from "@/api/authStorage";

/**
 * Tela exibida quando uma rota não existe (404) ou quando uma página quebra
 * durante a renderização. Substitui a tela padrão do React Router.
 *
 * - variant "fullscreen": páginas públicas (fundo azul elétrico, como o login;
 *   texto claro e ação em verde com texto preto, combinações do manual).
 * - variant "inline": dentro do layout do painel, mantendo a sidebar.
 */

interface RouteErrorPageProps {
  variant?: "fullscreen" | "inline";
}

export default function RouteErrorPage({
  variant = "fullscreen",
}: RouteErrorPageProps) {
  const error = useRouteError();
  const navigate = useNavigate();

  // Sem erro (rota curinga "*") ou 404 do roteador: página não encontrada.
  const isNotFound =
    error === undefined ||
    (isRouteErrorResponse(error) && error.status === 404);

  if (error && !isNotFound) {
    console.error(error);
  }

  const title = isNotFound ? "Página não encontrada" : "Algo deu errado";
  const message = isNotFound
    ? "O endereço que você tentou acessar não existe ou foi movido."
    : "Esta tela encontrou um problema inesperado. Recarregue a página ou volte ao início.";

  const isAdmin = window.location.pathname.startsWith("/admin");
  const homePath = authStorage.getToken()
    ? isAdmin
      ? "/admin/app/dashboard"
      : "/app/dashboard"
    : isAdmin
      ? "/admin/sign-in"
      : "/sign-in";

  if (variant === "inline") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-light p-6">
        <div
          role="alert"
          className="flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white px-8 py-10 text-center shadow-sm"
        >
          <p className="font-display text-5xl font-extrabold text-brand">
            {isNotFound ? "404" : "Ops!"}
          </p>
          <div className="space-y-1.5">
            <h1 className="text-xl text-brand-black">{title}</h1>
            <p className="text-sm leading-relaxed text-gray-500">{message}</p>
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            {!isNotFound && (
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="h-10 rounded-full border-brand/20 px-6 font-bold text-brand hover:bg-brand-light hover:text-brand"
              >
                <RotateCw />
                Recarregar
              </Button>
            )}
            <Button
              onClick={() => navigate(homePath)}
              className="h-10 rounded-full bg-brand px-6 font-bold text-white hover:bg-brand-hover"
            >
              <House />
              Voltar ao início
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-brand px-6 text-center">
      <BrandLogo variant="symbol" className="w-20 text-brand-light" />
      <div className="max-w-md space-y-3">
        <p className="font-display text-6xl font-extrabold text-white">
          {isNotFound ? "404" : "Ops!"}
        </p>
        <h1 className="text-2xl text-white">{title}</h1>
        <p className="leading-relaxed text-brand-light/85">{message}</p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button
          onClick={() => navigate(homePath)}
          className="h-10 rounded-full bg-brand-green font-bold text-brand-black hover:bg-brand-green-hover"
        >
          <House />
          Voltar ao início
        </Button>
        {!isNotFound && (
          <Button
            onClick={() => window.location.reload()}
            className="h-10 rounded-full border-2 border-brand-light bg-transparent font-bold text-brand-light hover:bg-white/10"
          >
            <RotateCw />
            Recarregar
          </Button>
        )}
      </div>
    </main>
  );
}
